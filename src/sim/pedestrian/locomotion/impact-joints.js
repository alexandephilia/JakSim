import { sweepFlight } from './flight-contact.js';
import { resolveSegmentContacts } from './segment-contact.js';

// Pelvis is the free root. Shoulders/elbows, hips/knees, spine, neck,
// wrists and ankles inherit its 3D rotation.
// The root sweep owns injuries at every LOD. Detail never feeds back into health.
const low = [-1.25,0,-1.25,0,-.85,-2.35,-.85,-2.35,-.78,-.65,-.9,-.9,-.65,-.65];
const high = [2.85,2.4,2.85,2.4,1.95,0,1.95,0,.46,.62,.9,.9,.48,.48];
const rest = [.36,.65,.36,.65,.32,-.56,.32,-.56,0,0,0,0,0,0];
const mass = [2.1,1.25,2.1,1.25,7,3.5,7,3.5,24,5,.45,.45,1,1];

// Inertia about each proximal hinge (slender link, I = m L² / 3).
// Contact impulses are shared with the adjacent link in segment-contact.
const lengths=[.255,.25,.255,.25,.42,.395,.42,.395,.56,.22,.11,.11,.13,.13];
const inertia=lengths.map((length,i)=>mass[i]*length*length/3);
const parent=[8,0,8,2,-1,4,-1,6,-1,8,1,3,5,7];

const spec={parent,low,high,lengths,mass};

export function createImpactJoints(capacity = 32) {
  const slots = Array.from({length:capacity},()=>({
    owner:null, q:new Float32Array(14), v:new Float32Array(14), prev:new Float32Array(14),
    sample:{}, contacts:0, inertia, parent,
  }));
  let count = 0;
  function begin() {
    for (let i=0;i<count;i++) {
      const s=slots[i], h=s.owner;
      if (h && (h._impactRig!==s || !h.active || !(h._physActive || h._inVoidPull) || h._absorbedByVoid || h._disintegrated)) {
        s.releaseBody?.();
        h._impactRig=null;
        s.owner=null;
      }
    }
  }
  function reset() {
    for (const s of slots) {
      s.releaseBody?.();
      if (s.owner) s.owner._impactRig=null;
      s.owner=null;
    }
    count=0;
  }
  function step(h, camera, dt, stats, ctx, nav) {
    let s=h._impactRig;
    const dx=h.x-camera?.x, dz=h.z-camera?.z;
    if (!(dx*dx+dz*dz<=14400) || !(dt>0)) {
      if (s) { s.releaseBody?.(); s.owner=null; h._impactRig=null; }
      return;
    }
    if (!s) {
      let i=0;
      while(i<count && slots[i].owner) i++;
      if (i===capacity) return;
      count=Math.max(count,i+1);
      s=slots[i]; s.owner=h; h._impactRig=s;
      s.q.set(h._fallen?.q??rest); s.v.fill(0);
      if(stats) stats.jointActivations=(stats.jointActivations||0)+1;
    }
    s.prev.set(s.q);
    const yaw=h.yaw||0, c=Math.cos(yaw), sn=Math.sin(yaw);
    const x=h._kickX||0, z=h._kickZ||0;
    const forward=c*x-sn*z, side=sn*x+c*z;
    const pitch=h.tumblePitch||0, roll=h.tumbleRoll||0;
    const n=Math.ceil(Math.min(dt,.12)*120), sub=Math.min(dt,.12)/n;
    for(let j=0;j<rest.length;j++){
      const sign=j>=10?(j%2?1:-1):(j&2)?1:-1, distal=j<8?(j&1):j>=10;
      const k=j<4?19:29;
      const drive=-forward*Math.cos(pitch)-(h._kickY||0)*Math.sin(pitch)+sign*side*.46;
      const response=j<8 ? (distal ? .61 : 1.15) : (j===8 ? -.38 : j===9 ? .55 : .33);
      // Δω = (r × impulse) / I. Project the root velocity change
      // onto the hinge plane, with less active muscle drive after fatal trauma.
      const impulse=drive * response * mass[j] * lengths[j] * .1;
      let v=s.v[j]+impulse/inertia[j]+(h._spinRoll||0)*sign*dt*1.6;
      let q=s.q[j];
      const target=rest[j]+sign*Math.sin(roll)*.23+(distal?-.25:1)*Math.sin(pitch)*.42;
      for(let i=0;i<n;i++){
        // No corrective muscle torque after death. Keep joint damping and
        // the same angular stops while the root continues its flight.
        const driveK=h._physLethal?0:k;
        v+=(driveK*(target-q)-(h._physLethal?1.85:3.9)*v)*sub;
        q+=v*sub;
        if(q<low[j] || q>high[j]) {
          q=Math.max(low[j],Math.min(high[j],q));
          v*=-.16;
        }
      }
      s.q[j]=q; s.v[j]=v;
    }
    if(dx*dx+dz*dz<=55*55)ctx?.disaster?.debris?.driveCitizen?.(h,s,spec);
    else s.releaseBody?.();
    s.contacts=ctx ? resolveSegmentContacts(s,h,ctx,nav,mass,low,high) : 0;
    s.lift=0;
    if(ctx && !h._inVoidPull)resolveSegmentContacts(s,h,ctx,nav,mass,low,high,true);
  }
  function update(h,camera,dt,stats,ctx,nav,mode,dead){
    if(h._physActive || mode==='void_pull'){
      if(h._fallen && mode==='void_pull'){h.tumblePitch=h._fallen.pitch;h.tumbleRoll=h._fallen.roll;}
      step(h,camera,dt,stats,ctx,nav);
      h._fallen=null;
    }else if(dead && mode!=='disintegrating'){
      if(mode==='ballistic' && h._fallen){
        const previous=h._fallen;
        h._fallen=null;
        settleCitizen(h,dt,ctx,nav,previous);
      }else settleCitizen(h,dt,ctx,nav);
    }
    else h._fallen=null;
  }
  return {begin,reset,step,update};
}

// Six extra joint angles share the integral bits of channels 1..6.
// The first channel remains an unquantised sentinel in both render passes.
export function writeImpactPose(s,t,pose,body,o) {
  for(let i=0;i<8;i++) {
    let a=s.prev[i]+(s.q[i]-s.prev[i])*t;
    if(i>0 && i<7){
      const j=i+7, extra=s.prev[j]+(s.q[j]-s.prev[j])*t;
      a+=8*Math.round((extra+1)*512);
    }
    if(i<4) pose[o+i]=i===0?a-8:a;
    else body[o+i-4]=a;
  }
}

// A sleeping body owns a snapshot, never a reference to a recycled Rapier
// slot. Keep the last contact pose available for both rendering and re-launch.
export function settleCitizen(h,dt,ctx,nav,previous=null) {
  if (h._absorbedByVoid || h._disintegrated || h._inVoidPull || h._physActive) return;
  let s=h._fallen;
  if(!s){
    const src=h._impactRig??previous;
    const pitch=h.tumblePitch||0, roll=h.tumbleRoll||0;
    const spin=h._spinPitch||0, twist=h._spinRoll||0;
    const forward=(h._contactVx||h.vx||0)*Math.cos(h.yaw||0)-(h._contactVz||h.vz||0)*Math.sin(h.yaw||0);
    const direction=Math.sign(Math.sin(pitch)+spin*.11-forward*.08)||-1;
    const end=direction*Math.PI*.5;
    const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
    s=h._fallen={q:new Float32Array(src?.q||rest),prev:new Float32Array(14),v:new Float32Array(src?.v||14),
      parent,inertia,sample:{},age:0,height:.9,pitch,roll,spin,twist,
      vx:h._injuryCause==='crush'?0:(h._contactVx||h.vx||0)*.38,
      vz:h._injuryCause==='crush'?0:(h._contactVz||h.vz||0)*.38,travel:0,
      end:pitch+wrap(end-pitch),flat:roll+wrap(-roll)};
  }
  if(!(dt>0))return;
  if(s.asleep){
    // Previously sleeping poses stayed buried after terrain/rubble changed.
    // Recheck the root cheaply, refresh the whole skeleton only on a change.
    const ground=ctx.getGroundY?.(h.x,h.z)??h.y;
    const rubble=ctx.disaster?.rubbleHeight?.(h.x,h.z);
    const surface=Number.isFinite(rubble)?Math.max(ground,rubble):ground;
    if(Math.abs(surface-s.restSurface)<.015)return;
    s.asleep=false;s.sample={};
    if(surface<h.y-.45 && Math.abs(h.y-s.restSurface)<.45){
      h._physActive=true;h._physVy=h._physVx=h._physVz=h._physBounces=0;
      return;
    }
    if(surface>h.y || Math.abs(h.y-s.restSurface)<.45)h.y=surface;
  }
  const speed=Math.hypot(s.vx,s.vz);
  if(speed>.02){
    const friction=9.81*.63;
    const t=Math.min(dt,speed/friction);
    const distance=t*(speed-.5*t*friction);
    const x=h.x,z=h.z;
    h._physVx=s.vx;h._physVz=s.vz;
    h._kickX=h._kickZ=0;
    const y=sweepFlight(h,ctx,nav,s.vx*distance/speed,0,s.vz*distance/speed);
    if(y<h.y-.45){
      h._physActive=true; h._physVy=0; h._physBounces=0;
      return;
    }
    h.y=y;
    const decay=Math.max(0,1-t*friction/speed);
    s.vx=h._physVx*decay;s.vz=h._physVz*decay;
    h._physVx=h._physVz=0;
    s.travel+=Math.hypot(h.x-x,h.z-z);
    if(s.travel>.24){
      ctx.contactMarks?.stamp(h,ctx.state?.simT||0,.32);
      s.travel=0;
    }
  }
  s.prev.set(s.q);
  const friction=Math.min(1,Math.max(0,(s.age-.12)*2.6));
  const n=Math.ceil(Math.min(.12,dt)*120);
  const sub=Math.min(.12,dt)/n;
  for(let i=0;i<n;i++){
    // Damped ground response. Keep angular velocity across the first contact.
    s.spin+=((s.end-s.pitch)*85-14*s.spin)*sub;
    // Friction arrests twisting once a shoulder or hip bears weight.
    s.twist+=((s.flat-s.roll)*38*(1-friction)-10*s.twist)*sub;
    s.pitch+=s.spin*sub; s.roll+=s.twist*sub;
    for(let j=0;j<14;j++){
      const p=parent[j];
      const angle=s.pitch+s.q[j]+(p>=0?s.q[p]:0)+(p>=0 && parent[p]>=0?s.q[parent[p]]:0);
      const upward=j===8||j===9;
      const torque=(upward?1:-1)*9.81*mass[j]*lengths[j]*.5*Math.sin(angle)*Math.cos(s.roll);
      s.v[j]+=(torque/inertia[j]*(1-friction)-(6+friction*15)*s.v[j])*sub;
      const a=s.q[j]+s.v[j]*sub;
      s.q[j]=Math.min(high[j],Math.max(low[j],a));
      if(a<low[j]||a>high[j])s.v[j]*=-.09;
    }
  }
  s.age+=dt;
  s.height=Math.max(.14,.9*Math.abs(Math.cos(s.pitch)*Math.cos(s.roll)));
  // Solve contacts on the actual deck, then lift only by remaining penetration.
  for(let pass=0;pass<3;pass++){
    resolveSegmentContacts(s,h,ctx,nav,mass,low,high);
  }
  // The last joint correction also moves distal links. Measure the final pose
  // without further changing angles or imposing a fixed maximum lift.
  s.lift=0;
  resolveSegmentContacts(s,h,ctx,nav,mass,low,high,true);
  s.height+=s.lift;
  if(s.age>=1.35 && Math.hypot(s.vx,s.vz)<.025){
    if(h._impactDose>=.45 && h._injuryZone && h._injuryCause!=='fire'){
      const offset=-(h._injuryZone==='head'?.65:h._injuryZone==='legs'?-.42:.17)*Math.sin(s.pitch);
      ctx.contactMarks?.stamp(h,ctx.state?.simT||0,1.12,offset);
    }
    s.restSurface=Math.max(ctx.getGroundY?.(h.x,h.z)??h.y,ctx.disaster?.rubbleHeight?.(h.x,h.z)??-Infinity);
    s.asleep=true;
    s.prev.set(s.q);
    s.v.fill(0);
    s.sample=null;
  }
}
