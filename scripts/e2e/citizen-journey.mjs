import { chromium } from 'playwright';
import assert from 'node:assert/strict';

const browser = await chromium.launch({channel:'chrome', headless:true, args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']});
try {
  const page = await browser.newPage({viewport:{width:1024,height:640}});
  const errors = [];
  page.on('pageerror', e => { errors.push(e.message); console.error(e.message.slice(0,300)); });
  // Capture the actual game context in this disposable Vite page only.
  await page.route('**/src/sim/citizen-journey.js*', async route => {
    const response = await route.fetch();
    const body = (await response.text()).replace(/function stepCitizenJourneys\(ctx, dt\)\s*\{/, '$& window.__testCity = ctx;');
    await route.fulfill({response,body});
  });
  await page.goto(process.env.JAKSIM_URL || 'http://127.0.0.1:8146/?npcAudit=1',{waitUntil:'domcontentloaded',timeout:120000});
  await page.waitForFunction(()=>window.__testCity?.citizenLedger && document.querySelector('#naSarinahAnj') && document.documentElement.dataset.sandboxAudit,null,{timeout:300000});
  console.log('JakSim ready');
  const presets = process.env.JAKSIM_TRACK ? process.env.JAKSIM_TRACK.split(',') : ['naSarinahAnj','naHourNight','naBundaran','naHalteGrogol','naGbk','naTanahAbang','naCentralPark'];
  for (const id of presets) {
    await page.evaluate(id=>document.getElementById(id).click(),id);
    await page.waitForTimeout(2200);
    await page.evaluate(()=>window.__resetPedMotionTelemetry());
    if (process.env.JAKSIM_TRACK) {
      const report = await page.evaluate(async()=>{
        const ctx=window.__testCity, start=ctx.state.simT, traces=new Map();
        const cam=ctx.CAM.cur;
        let last=-1;
        while(ctx.state.simT-start < 30){
          await new Promise(requestAnimationFrame);
          const t=ctx.state.simT-start;
          if(t-last<0.12) continue;
          last=t;
          for(const p of ctx.PEDS){
            const id=p.citizenId;
            if(!(id>=0)) continue;
            let r=traces.get(id);
            if(!r){
              if(Math.hypot(p.x-cam.x,p.z-cam.z)>220) continue;
              r={id,ll:p._llCount||0,x:p.x,z:p.z,last:t,events:0,peak:0,jump:0};
              traces.set(id,r);
            }
            if((p._llCount||0)>r.ll && t<=17){
              if(!r.events){
                r.state=p.st;
                r.seg=p.seg?.kind;
                r.s=p.seg?.id;
                r.sx=p.x; r.sz=p.z;
                r.first=t;
              }
              r.events++;
            }
            r.ll=p._llCount||0;
            if(r.events){
              r.jump=Math.max(r.jump,Math.hypot(p.x-r.x,p.z-r.z));
              r.peak=Math.max(r.peak,Math.hypot(p.x-r.sx,p.z-r.sz));
              r.end=p.st;
              r.block=p.blockEvidence?.obstacle;
            }
            r.x=p.x; r.z=p.z; r.last=t;
          }
        }
        const flagged=[...traces.values()].filter(r=>r.events);
        const continuous=flagged.filter(r=>r.last-r.first>=12 && r.jump<2);
        const trapped=continuous.filter(r=>r.peak<3 && ['walk','to_portal','from_portal'].includes(r.end));
        return {flagged:flagged.length,continuous:continuous.length,advanced:continuous.filter(r=>r.peak>=3).length,
          jumped:flagged.filter(r=>r.jump>=2).length,trapped:trapped.length,examples:trapped.slice(0,2)};
      });
      console.log(id,'30s',JSON.stringify(report));
    } else await page.waitForTimeout(7800);
    const sample = await page.evaluate(()=>{
      const a = JSON.parse(document.documentElement.dataset.sandboxAudit);
      const {PEDS, citizenLedger:l, state, worldContext:w} = window.__testCity;
      const ids = PEDS.map(p=>p.citizenId).filter(cid=>cid>=0);
      return {cam:a.cam, hour:w.hour, time:state.simT, near:a.nearPeds, stuck:a.pedStuckTotal, floating:a.pedFloating,
        stairs:a.stairPenPeds, oscillating:a.pedLivelocksNear, snaps:a.pedSilentTeleportsNear, faults:a.loopFaultCount,
        details:[a.floatOff?.[0],a.stairPenOff?.[0],a.pedSilentTelOff?.[0],a.stuckOff?.[0]],
        duplicateIds:ids.length-new Set(ids).size, tracked:PEDS.filter(p=>p._journeyCid===p.citizenId && p.citizenId>=0).length,
        recoveries:PEDS.reduce((sum,p)=>sum+(p._journeyStalls||0),0),
        headedHome:PEDS.filter(p=>p.homeAffId>=0 && p.destAffId===p.homeAffId && p.st==='walk').length,
        population:l.count, completed:l.completedTrips};
    });
    console.log(id,JSON.stringify(sample));
    assert.ok(sample.tracked>0 && sample.near>0);
    assert.equal(sample.duplicateIds,0);
    assert.equal(sample.faults,0);
  }
  // Accelerate only the off-camera clock after the visual checks. Never force a destination or admission.
  const trip = await page.evaluate(()=>{
    const {citizenLedger:l,worldContext:w}=window.__testCity;
    const start=l._lastSimT, departures=new Map(), arrivals=[], workers=new Map();
    let roundTrips=0, example=null;
    const exit=l.exitBuilding, enter=l.enterBuilding;
    l.exitBuilding=function(cid,...args){
      const aff=exit.call(this,cid,...args);
      const home=this.households.homeAffId[this.householdId[cid]];
      if (aff && home>=0 && this.tripSlot[cid]>=0) {
        departures.set(cid,{cid,origin:aff.id,kind:aff.kind,home,t:this._lastSimT});
      }
      return aff;
    };
    l.enterBuilding=function(cid,id,...args){
      const d=departures.get(cid), slot=this.tripSlot[cid];
      const travelled=d && slot>=0 && this.destAffId[cid]===id && Math.hypot(this.posX[cid]-this.trips.originX[slot],this.posZ[cid]-this.trips.originZ[slot])>2;
      const ok=enter.call(this,cid,id,...args);
      if(ok && d){
        const arrived=this._lastSimT;
        const worker=workers.get(cid);
        workers.delete(cid);
        if(travelled && this.insideAffId[cid]===id && arrived>d.t) {
          if(d.origin===d.home && id!==d.home && id===this.workAffId[cid] && this.registry.items[id].kind==='office') {
            workers.set(cid,{leftHome:d.t,atWork:arrived,office:id});
          }
          if(id===d.home && d.origin!==id && d.kind!=='home' && d.kind!=='hotel') {
            arrivals.push({...d,arrived});
            if(worker && worker.office===d.origin && d.t>worker.atWork){
              roundTrips++;
              example ??= {cid,home:id,...worker,leftWork:d.t,returned:arrived};
            }
          }
        }
        departures.delete(cid);
      }
      return ok;
    };
    try {
      const morning={...w,hour:10.5,dayMode:'work',dayModeCode:0,isWeekend:false,lateNight:0,lunchK:0};
      l.onTimeScrub(start,morning);
      for(let s=1;s<=300 && workers.size<100;s++){
        morning.simTimeSec=start+s;
        l.stepMacro(start+s,1,morning,6000);
      }
      const endOfDay=l._lastSimT;
      const night={...morning,hour:23.5,lateNight:1};
      l.onTimeScrub(endOfDay,night);
      for(let s=1;s<=480 && (roundTrips<3 || arrivals.length<25);s++){
        night.simTimeSec=endOfDay+s;
        l.stepMacro(endOfDay+s,1,night,6000);
      }
      return {returns:arrivals.length,roundTrips,example,elapsed:l._lastSimT-start,unaccounted:l.count-l.indoorCount-l.inTripCount-l.casualtyCount};
    } finally { l.exitBuilding=exit; l.enterBuilding=enter; }
  });
  console.log('macro',JSON.stringify(trip));
  assert.ok(trip.returns>0);
  assert.ok(trip.roundTrips>0);
  assert.equal(trip.unaccounted,0);
  assert.deepEqual(errors,[]);
} finally { await browser.close(); }
