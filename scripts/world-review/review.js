import {ownerKey} from './owner.js';
const $=id=>document.getElementById(id);
const canvas=$('map'),ctx=canvas.getContext('2d');
let snapshot,items=[],results=[],i=0,zoom=1,cx=0,cz=0,drag,request=0;
const fmt=n=>n.toLocaleString('id-ID',{maximumFractionDigits:2});
const grid=new Map();
const notes=new Map();
const gridKey=(x,z)=>x*1048576+z;
function index(p,entry){
  const x=p.map(v=>v[0]),z=p.map(v=>v[1]);
  const X=Math.floor(Math.max(...x)/128),Z=Math.floor(Math.max(...z)/128);
  for(let a=Math.floor(Math.min(...x)/128);a<=X;a++)for(let b=Math.floor(Math.min(...z)/128);b<=Z;b++){
    const k=gridKey(a,b);
    if(!grid.has(k))grid.set(k,[]);
    grid.get(k).push(entry);
  }
}
function path(rings){
  ctx.beginPath();
  for(const p of rings){
    p.forEach(([x,z],n)=>n?ctx.lineTo(x,z):ctx.moveTo(x,z));ctx.closePath();
  }
}
function draw(){
  const w=canvas.clientWidth,h=canvas.clientHeight,d=Math.min(2,devicePixelRatio);
  canvas.width=w*d;canvas.height=h*d;
  const selected=results[i];
  if(!selected)return;
  ctx.scale(d,d);ctx.save();ctx.translate(w/2,h/2);ctx.scale(zoom,zoom);ctx.translate(-cx,-cz);
  const visible=new Set();
  for(let a=Math.floor((cx-w/(2*zoom))/128);a<=(cx+w/(2*zoom))/128;a++)
    for(let b=Math.floor((cz-h/(2*zoom))/128);b<=(cz+h/(2*zoom))/128;b++)
      for(const v of grid.get(gridKey(a,b))??[])visible.add(v);
  for(const v of visible){
    if(v.rings){
      path(v.rings);ctx.fillStyle='#c1c7bb';ctx.fill('evenodd');
    }
  }
  for(const v of visible){
    if(v.rings)continue;
    ctx.fillStyle=v.kind==='path'?'#fbfaf1':v.ground?'#849793':'#67799455';
    for(const p of v.pavement??[[v.p]]){path(p);ctx.fill('evenodd');}
    if(v.pavement?.length===0)continue;
    if(!v.ground){
      ctx.strokeStyle='#53677e';ctx.lineWidth=1/zoom;ctx.setLineDash([4/zoom,3/zoom]);ctx.stroke();ctx.setLineDash([]);
    }
  }
  if(zoom>=2){
    for(const v of visible){
      if(v.edge==null || v.kind==='path' || !v.ground)continue;
      const e=snapshot.graph.edges[v.edge],lanes=snapshot.atlas.lanes[e.way];
      if(!lanes)continue;
      const a=snapshot.graph.nodes[e.a],b=snapshot.graph.nodes[e.b];
      const length=Math.hypot(a.x-b.x,a.z-b.z);
      for(const dir of e.bidirectional?[1,-1]:[1]){
        if(dir<0 && lanes.shared)continue;
        const x=(b.x-a.x)*dir/length,z=(b.z-a.z)*dir/length;
        for(const d of lanes.offsets){
          ctx.beginPath();ctx.moveTo(a.x+z*d,a.z-x*d);ctx.lineTo(b.x+z*d,b.z-x*d);
          ctx.lineWidth=.8/zoom;ctx.strokeStyle='#f6f3e5';ctx.stroke();
          if(length*zoom>36 && !(lanes.shared&&e.bidirectional)){
            ctx.save();ctx.translate((a.x+b.x)/2+z*d,(a.z+b.z)/2-x*d);
            ctx.rotate(Math.atan2(z,x));ctx.scale(1/zoom,1/zoom);
            path([[[5,0],[-4,-3],[-4,3]]]);ctx.fillStyle='#faf8ea';ctx.fill();ctx.restore();
          }
        }
      }
    }
  }
  path(selected.rings);ctx.fillStyle='#173d36';ctx.fill('evenodd');
  ctx.save();ctx.clip('evenodd');ctx.fillStyle='#eb6740';
  for(const s of selected.regions){path([s.p]);ctx.fill();}
  ctx.restore();
  for(const hit of selected.contacts??[]){
    const edge=snapshot.graph.edges[hit.edge], a=snapshot.graph.nodes[edge.a], b=snapshot.graph.nodes[edge.b];
    const length=Math.hypot(b.x-a.x,b.z-a.z);
    const dx=(b.z-a.z)*hit.center/length,dz=(a.x-b.x)*hit.center/length;
    ctx.save();path(selected.rings);ctx.clip('evenodd');
    path([selected.regions.find(s=>s.edge===hit.edge).p]);ctx.clip();
    ctx.beginPath();ctx.moveTo(a.x+dx,a.z+dz);ctx.lineTo(b.x+dx,b.z+dz);
    ctx.lineWidth=2*hit.halfWidth;ctx.strokeStyle='#a71336';ctx.stroke();ctx.restore();
  }
  path(selected.rings);ctx.strokeStyle='#172d29';ctx.lineWidth=1.5/zoom;ctx.stroke();
  ctx.restore();ctx.fillStyle='#173d36';ctx.font='12px system-ui';
  const meters=[1,2,5,10,20,50,100,200,500].filter(x=>x*zoom<110).at(-1)??1;
  ctx.fillRect(18,36,zoom*meters,2);ctx.fillText(meters+' m',18,29);
}
function center(){
  const selected=results[i];
  if(!selected)return draw();
  const p=selected.rings[0],x=p.map(a=>a[0]),z=p.map(a=>a[1]);
  cx=(Math.min(...x)+Math.max(...x))/2;cz=(Math.min(...z)+Math.max(...z))/2;
  zoom=Math.min(22,.72*canvas.clientWidth/(Math.max(...x)-Math.min(...x)+22),
    .65*canvas.clientHeight/(Math.max(...z)-Math.min(...z)+22));
  draw();
}
function select(n){
  i=results.length?(n+results.length)%results.length:0;
  const r=results[i];
  $('position').textContent=fmt(r?i+1:0)+' / '+fmt(results.length);
  $('prev').disabled=$('next').disabled=results.length<2;
  $('name').textContent=r?.id??'Tidak ada temuan';
  $('info').textContent=r?[...(r.name?[r.name]:[]),r.status+(r.verticalReview?' · Periksa beda elevasi':''),'Irisan '+fmt(r.area)+' m² · '+fmt(r.fraction*100)+'%',...(r.contacts?.length?['Merah tua · ruang gerak '+[...new Set(r.contacts.flatMap(h=>h.modes))].join(', ')]:[]),...r.roads].join('\n'):'';
  $('evidence').textContent=r?.expected??'';
  $('reason').value=notes.get(snapshot?.report.variant+'|'+r?.index+'|'+r?.expected)??'';
  const hasNote=Boolean(r && $('reason').value.trim());
  $('save').disabled=!hasNote;
  if($('copyDecision')) $('copyDecision').disabled=!hasNote;
  center();
}
function filter(){
  const q=$('find').value.trim().toLowerCase(),f=$('filter').value;
  results=items.filter(r=>(!f || (f==='additional'?!r.previous:f==='vertical'?r.verticalReview:f==='lane'?r.contacts?.length:r.review===f)) && (!q || r.search.includes(q)));
  select(0);
}
async function load(){
  const ticket=++request;
  $('status').textContent='Memuat kandidat…';
  items=[];snapshot=null;grid.clear();filter();
  const variant=$('variant').value;
  try{
    const res=await fetch('/.cache/world-review/curation'+(variant==='core'?'':'-canonical')+'.json.gz',{cache:'no-store'});
    if(!res.ok)throw Error('Atlas tidak tersedia');
    const buf=await res.arrayBuffer();
    const stream=new Blob([buf]).stream();
    const s=await new Response(new Uint8Array(buf)[0]===31?stream.pipeThrough(new DecompressionStream('gzip')):stream).json();
    if(ticket!==request)return;
    if(!s.atlas || s.report.variant!==variant)throw Error('Kompilasi ulang kandidat');
    snapshot=s;
    const lookup=new Map(),roads=new Map();
    for(const way of s.graph.ways)roads.set(way.id,way.n);
    for(const group of [s.atlas.surfaces,s.atlas.junctions])for(const v of group){
      const key=ownerKey(v);
      if(lookup.has(key))throw Error('ID permukaan ganda '+key);
      lookup.set(key,v);index(v.p,v);
    }
    items=s.audit.reviews.map((r,k)=>{
      const rings=s.footprints[k].map(f=>Array.from({length:f.length/2},(_,i)=>[f[i*2]*s.q,f[i*2+1]*s.q]));
      const labels=r.ways.map(id=>[roads.get(id),id].filter(Boolean).join(' · '));
      const item={...r,rings,roads:labels,regions:r.owners.map(id=>{
        const surface=lookup.get(id);
        if(!surface)throw Error('ID permukaan tidak cocok. Jalankan npm run curate:world');
        return surface;
      }),search:[r.id,r.name,r.buildingType,...labels].join(' ').toLowerCase()};
      index(rings[0],item);return item;
    }).sort((a,b)=>b.area-a.area);
    $('stats').textContent=fmt(s.report.overlap.checked)+' tapak diperiksa · '+fmt(items.length)+' temuan untuk ditinjau';
    $('status').textContent='Kandidat · '+variant;filter();
  }catch(err){if(ticket===request)$('status').textContent=err.message;}
}
$('variant').onchange=load;$('filter').onchange=$('find').oninput=filter;
$('prev').onclick=()=>select(i-1);$('next').onclick=()=>select(i+1);
$('reset').onclick=center;
function scale(f){zoom=Math.min(65,Math.max(.35,zoom*f));draw();}
$('plus').onclick=()=>scale(1.4);$('minus').onclick=()=>scale(1/1.4);
canvas.onwheel=e=>{e.preventDefault();scale(Math.exp(-e.deltaY*.0015));};
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,cx,cz];};
canvas.onpointermove=e=>{if(drag){cx=drag[2]+(drag[0]-e.clientX)/zoom;cz=drag[3]+(drag[1]-e.clientY)/zoom;draw();}};
canvas.onlostpointercapture=()=>{drag=null;};
$('reason').oninput=()=>{
  if(results[i])notes.set(snapshot.report.variant+'|'+results[i].index+'|'+results[i].expected,$('reason').value);
  const ok=Boolean(results[i]&&$('reason').value.trim());
  $('save').disabled=!ok;
  if($('copyDecision')) $('copyDecision').disabled=!ok;
};
if($('copyDecision')) $('copyDecision').onclick=async()=>{
  const r=results[i]; if(!r) return;
  const entry={k:'b',id:r.id,action:'exclude',expected:r.expected,reason:$('reason').value.trim()};
  const txt=JSON.stringify(entry,null,2);
  try{await navigator.clipboard.writeText(txt);$('status').textContent='Entri decisions.json disalin ('+r.id+')';}
  catch{prompt('Salin ke world-curation/decisions.json:',txt);}
};
$('save').onclick=()=>{
  const {id,expected,index,ways,area,status,owners,contacts,verticalReview}=results[i];
  const note={variant:snapshot.report.variant,id,expected,index,ways,area,status,owners,contacts,verticalReview,reason:$('reason').value.trim()};
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([JSON.stringify(note,null,2)],{type:'application/json'}));
  a.download='review-'+id+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
};
new ResizeObserver(center).observe(canvas);
load();
