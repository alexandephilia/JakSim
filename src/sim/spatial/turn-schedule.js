// Local civil time. Bit 0 is Monday, bit 6 Sunday, bit 7 public holiday.
// This is a strict subset of the source syntax. Leave unknown clauses for review.
const days=['Mo','Tu','We','Th','Fr','Sa','Su','PH'];
function maskOf(input){
  let bits=0;
  for(const word of input.split(',')){
    const range=word.split('-'),a=days.indexOf(range[0]),b=days.indexOf(range.at(-1));
    if(a<0 || b<a || range.length>2 || (b===7 && a!==7))return 0;
    for(let i=a;i<=b;i++)bits|=1<<i;
  }
  return bits;
}

export function turnSchedule(text){
  if(typeof text!=='string')return null;
  const m=/^(no_(?:left_turn|right_turn|straight_on|u_turn))\s*@\s*(.+)$/.exec(text.trim());
  if(!m)return null;
  let raw=m[2];
  if(raw.startsWith('(')&&raw.endsWith(')'))raw=raw.slice(1,-1);
  const clauses=raw.replace(/\s*,\s*/g,',').replace(/(\d:\d\d),(?=[A-Z])/g,'$1;')
    .replace(/([a-z]),(?=\d)/g,'$1 ').split(';');
  const windows=[];
  let inherited=255,off=0;
  for(const part of clauses){
    const words=part.trim().split(/\s+/);
    if(words.length===2){
      inherited=maskOf(words.shift());
      if(!inherited)return null;
    }
    if(words.length!==1)return null;
    if(/^off$/i.test(words[0])){off|=inherited;continue;}
    for(const pair of words[0].split(',')){
      const r=/^([01]\d|2[0-3]):([0-5]\d)-([01]\d|2[0-3]):([0-5]\d)$/.exec(pair);
      if(!r)return null;
      const start=60*r[1]+Number(r[2]),end=60*r[3]+Number(r[4]);
      if(start>=end)return null;
      windows.push({days:inherited,start,end});
    }
  }
  return windows.length?{kind:m[1],windows,off}:null;
}

export function turnActive(schedule,hour,weekday,holiday=false){
  if(!schedule)return true;
  if(!Number.isFinite(hour)||weekday<0||weekday>6||!Number.isInteger(weekday))return false;
  const mask=(1<<weekday)|(holiday?128:0);
  if(mask&schedule.off)return false;
  const minute=hour*60;
  return schedule.windows.some(w=>(mask&w.days) && minute>=w.start && minute<w.end);
}

// The runtime may subdivide a source way into many lane edges. Advance
// history only at committed source changes, never while scoring candidates.
const idOf=e=>e?.r?.sourceWay??e?.r?.id;
export function routeRestrictions(rules){
  const indexed=new Map(),starts=new Set(),history=new WeakMap();
  const prefixes=[[]],prefixIds=new Map();
  let limit=0;
  for(const r of rules??[]){
    const via=r.viaMembers??[r.via];
    const chain=r.via?.startsWith('w');
    const schedule=r.schedule??turnSchedule(r.sourceRules?.['restriction:conditional']);
    if(!r.from || !r.to || (!chain && (!schedule || !r.viaXZ)) ||
       (chain && (!via.length || via.some(id=>!id.startsWith('w')))) ||
       !/^no_(left_turn|right_turn|straight_on|u_turn)$/.test(schedule?.kind??r.kind) ||
       Object.keys(r.sourceRules??{}).some(k=>!['restriction','restriction:conditional'].includes(k)))continue;
    const prefix=chain?[r.from,...via]:[r.from];
    const key=prefix.at(-1);
    if(!indexed.has(key))indexed.set(key,[]);
    indexed.get(key).push({prefix,schedule,rule:r});
    if(chain){
      starts.add(r.from);
      for(let i=1;i<=prefix.length;i++){
        const ids=prefix.slice(0,i),key=ids.join('/');
        if(!prefixIds.has(key))prefixIds.set(key,prefixes.push(ids)-1);
      }
    }
    limit=Math.max(limit,prefix.length);
  }
  function commit(v,next){
    const from=idOf(v.e),to=idOf(next);
    let state=history.get(v);
    if(state && state.edge!==v.e){history.delete(v);state=null;}
    if(!state && starts.has(from)){
      state={ids:[from]};history.set(v,state);
    }
    if(!state)return;
    state.edge=next;
    if(from===to)return;
    state.ids.push(to);
    if(state.ids.length>limit)state.ids.shift();
    while(state.ids.length && !starts.has(state.ids[0]))state.ids.shift();
    if(!state.ids.length)history.delete(v);
  }
  // A suffix that matches no rule prefix cannot affect future turns.
  function suffix(ids){
    for(let i=0;i<ids.length;i++){
      const match=prefixIds.get(ids.slice(i).join('/'));
      if(match)return match;
    }
    return 0;
  }
  function initial(driver,edge){
    const state=driver && history.get(driver);
    if(state?.edge===edge && driver?.e===edge)return suffix(state.ids);
    return prefixIds.get(idOf(edge))??0;
  }
  function advance(token,current,next){
    const id=idOf(next);
    if(!token)return prefixIds.get(id)??0;
    if(idOf(current)===id)return token;
    return suffix([...prefixes[token],id]);
  }
  function allows(v,next,hour,day,holiday,token){
    const rules=indexed.get(idOf(v.e));
    if(!rules || !next)return true;
    for(const {rule:r,schedule,prefix} of rules){
      if(r.to!==idOf(next) || !turnActive(schedule,hour,day,holiday))continue;
      if(r.except?.some(x=>x===v.type || (x==='motorcycle'&&v.type==='moto') ||
         (x==='psv'&&['taxi','bus','mikro'].includes(v.type)) || x==='motor_vehicle'))continue;
      if(prefix.length===1){
        const [x,z]=v.e.pl.at(v.e.pl.L);
        if(Math.hypot(x-r.viaXZ[0],z-r.viaXZ[1])>.75)continue;
        if(r.from===r.to && v.e.uTurn!==next)continue;
      }else{
        const state=history.get(v);
        const ids=token!==undefined?prefixes[token]:state?.edge===v.e?state?.ids:null;
        if(!ids || ids.length<prefix.length ||
          !prefix.every((id,k)=>id===ids[ids.length-prefix.length+k]))continue;
      }
      return false;
    }
    return true;
  }
  // Replay only the predecessor chain of a restricted approach. Never let
  // an explored branch advance the driver's committed traversal history.
  function preview(driver,type,current,next,parents,edges,hour,day,holiday){
    if(!indexed.has(idOf(current)))return true;
    const path=[];
    let start=current;
    while(parents.has(start.i)){
      path.push(start);
      start=edges[parents.get(start.i)];
      if(!start || path.length>parents.size)return false;
    }
    const probe={type,e:start};
    const state=driver && history.get(driver);
    if(state && state.edge===start && driver.e===start)
      history.set(probe,{ids:state.ids.slice(),edge:start});
    for(let i=path.length-1;i>=0;i--){
      commit(probe,path[i]);
      probe.e=path[i];
    }
    return allows(probe,next,hour,day,holiday);
  }
  return {commit,allows,preview,initial,advance,applies:edge=>indexed.has(idOf(edge))};
}

export function scheduledRoadAccess(rules,ctx,calendar){
  const policy=routeRestrictions(rules);
  const hour=()=>ctx.ENV?.hour??ctx.worldContext?.hour??ctx.CFG?.hour;
  function legalTurn(v,next){
    const wc=ctx.worldContext;
    const day=wc?.weekdayIndex??(calendar.dayMode===2?6:calendar.dayMode===1?4:0);
    return policy.allows(v,next,hour(),day,wc?.publicHoliday);
  }
  function allowedExits(v){
    const options=v.e.out;
    if(!policy.applies(v.e))return options;
    for(const edge of options)if(!legalTurn(v,edge))return options.filter(e=>legalTurn(v,e));
    return options;
  }
  function plannedTurn(driver,type,current,next,parents,edges,token){
    if(!policy.applies(current))return true;
    const wc=ctx.worldContext;
    const day=wc?.weekdayIndex??(calendar.dayMode===2?6:calendar.dayMode===1?4:0);
    if(token!==undefined)return policy.allows({type,e:current},next,hour(),day,wc?.publicHoliday,token);
    return policy.preview(driver,type,current,next,parents,edges,hour(),day,wc?.publicHoliday);
  }
  plannedTurn.initial=policy.initial;
  plannedTurn.advance=policy.advance;
  return {legalTurn,allowedExits,plannedTurn,commitTurn:policy.commit};
}
