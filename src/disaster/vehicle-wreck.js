// Shared game-world pose and layer-aware obstruction for both moving and parked wrecks.
import { riftAt } from './quake-rift.js';

const CELL = 16;
const near = (a, b) => Math.abs(a - b) < 1e-6;
const lengths = { moto: [1.05, 1.05], bajaj: [1.45, 1.45], bus: [4.95, 14.65],
  container: [3.05, 14.6], truck: [4.1, 4.2], coach: [5.8, 5.8], boxvan: [2.55, 2.55] };
const finite = (v, fallback) => Number.isFinite(v) ? v : fallback;

export function vehicleMass(type,halfLength=2.4){
  if(/moto|bike|ojol/.test(type)) return 180;
  if(/bajaj/.test(type)) return 410;
  if(/truck|bus|coach|container|semi|^tj$/.test(type)) return 9500;
  return halfLength>4 ? 9500 : halfLength<1.5 ? 180 : 1400;
}

// Permanent loss of space in the struck face. Keep the opposite end
// fixed in both the obstruction footprint and the instance transform.
export function crushVehicle(w,nx,nz,speed,roof=false){
  if(!(speed>3) || !w._occupancy) return;
  const b=w._occupancy;
  const c=Math.cos(w.heading+w.yaw),s=Math.sin(w.heading+w.yaw);
  const along=nx*c-nz*s,side=nx*s+nz*c;
  const face=roof?'roof':Math.abs(along)>Math.abs(side)?(along<0?'front':'rear'):(side<0?'right':'left');
  const d=w.crush ??= {front:0,rear:0,left:0,right:0,roof:0,energy:0};
  const energy=.5*w.massKg*(speed*speed-9);
  d.energy+=energy;
  const extent=roof?w.h:(face==='front'||face==='rear')?Math.min(3,b[face]):w.w*.5;
  d[face]=Math.min(extent*.42,d[face]+energy/(w.massKg*(roof?155:105)));
  d.scaleX=1-(d.front+d.rear)/(b.front+b.rear);
  d.scaleZ=1-(d.left+d.right)/w.w;
  d.scaleY=1-d.roof/w.h;
  d.offsetX=b.front*(1-d.scaleX)-d.front;
  d.offsetZ=(d.left-d.right)*.5;
  b.x=NaN;
}

export function wallContact(w,hit){
  const n=Math.hypot(hit.nx,hit.nz);
  const speed=Math.hypot(w.vx,w.vz) || 1;
  const nx=n?hit.nx/n:-w.vx/speed,nz=n?hit.nz/n:-w.vz/speed;
  const approach=-(w.vx*nx+w.vz*nz);
  if(!(approach>0)) return;
  crushVehicle(w,nx,nz,approach);
  const slip=Math.max(0,1-.28*approach/Math.max(.001,Math.abs(w.vx*nz-w.vz*nx)));
  w.vx=(w.vx+approach*nx)*slip+.12*approach*nx;
  w.vz=(w.vz+approach*nz)*slip+.12*approach*nz;
  w.spin*=.4;
}

export function deformWreck(matrix,d){
  if(!d) return;
  const m=matrix.elements;
  for(let i=0;i<3;i++){
    m[12+i]+=m[i]*d.offsetX+m[8+i]*d.offsetZ;
    m[i]*=d.scaleX;
    m[4+i]*=d.scaleY;
    m[8+i]*=d.scaleZ;
  }
}

export function wreckRearPose(w, x, y, z, yaw, roll, out) {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  const r = Math.cos(roll), t = Math.sin(roll);
  const lateral = w.rearZ * r + w.rearY * t;
  out.x = x + w.rearX * c + lateral * s;
  out.y = y + w.rearY * r - w.rearZ * t;
  out.z = z - w.rearX * s + lateral * c;
  out.yaw = yaw + w.rearYaw;
  return out;
}

export function createVehicleWrecks(ctx, sim, records) {
  const cells = new Map(), changed = [], detach = [], traffic = [], parked = [];
  const at = new Float64Array(4);

  function unlink(item) {
    for (const k of item.keys) {
      const bin = cells.get(k);
      bin.delete(item);
      if (!bin.size) cells.delete(k);
    }
    item.keys.length = 0;
  }
  function place(w, actor, stationary) {
    const road = !stationary && !actor.spbu ? actor.e : null;
    const lane = road?.lanes?.[actor.lane];
    let heading = actor.yaw || 0;
    if (lane) {
      lane.atInto(actor.s, at);
      heading = Math.atan2(-at[3], at[2]);
    } else if (!stationary && actor.spbu && ctx.trafficHazards?.sample) {
      const sp = actor.spbu;
      ctx.trafficHazards.sample(sp.dock, sp.ln, sp.s, at);
      heading = Math.atan2(-at[3], at[2]);
    }
    w.heading = stationary ? heading : finite(actor.ry, heading);
    w.roadHeading = heading;
    w.road = road;
    w.roadS = actor.s || 0;
    const type = w.type?.startsWith('moto') ? 'moto' : w.type;
    const [front, rear] = lengths[type] || [2.4, 2.4];
    const x = w.x + (w.ox || 0), z = w.z + (w.oz || 0);
    if (type === 'bus' || type === 'container') {
      const c = Math.cos(w.heading), s = Math.sin(w.heading);
      const ox = (actor._hasRearSnap ? actor._sRX - x : NaN);
      const oz = (actor._hasRearSnap ? actor._sRZ - z : NaN);
      w.rearX = finite(c * ox - s * oz, -(type === 'bus' ? 9.8 : 8.35));
      w.rearZ = finite(s * ox + c * oz, 0);
      w.rearY = actor._hasRearSnap ? finite(actor._sRY - w.y, 0) : 0;
      w.rearYaw = actor._hasRearSnap ? finite(actor._sRYaw - w.heading, 0) : 0;
    }
    w._occupancy = { w, front, rear, keys: [], x: NaN, y: NaN, z: NaN, yaw: NaN, roll: NaN, queued: false };
    // Keep the traffic actor available for renderer/Reset, but release its
    // lane (or fuel queue) after the active disaster iteration completes.
    if (stationary) parked.push(actor);
    else {
      traffic.push(actor);
      detach.push(actor);
    }
    mark(w);
  }
  function mark(w) {
    const b = w._occupancy;
    if (b && !b.queued) { b.queued = true; changed.push(b); }
  }
  function sync() {
    for (const v of detach) ctx.trafficHazards?.detachBody?.(v);
    detach.length = 0;
    for (const b of changed) {
      b.queued = false;
      const w = b.w;
      if (w.absorbed) {
        unlink(b);
        b.x0 = b.x1 = b.z0 = b.z1 = NaN;
        continue;
      }
      const x = w.x + w.ox, z = w.z + w.oz, yaw = w.heading + w.yaw, roll = w.roll;
      if (near(x, b.x) && near(z, b.z) && near(w.y, b.y) && near(yaw, b.yaw) && near(roll, b.roll)) continue;
      b.x = x; b.y = w.y; b.z = z; b.yaw = yaw; b.roll = roll;
      b.c = Math.cos(yaw); b.s = Math.sin(yaw);
      const c = Math.cos(roll), s = Math.sin(roll);
      const left=-w.w*.5+(w.crush?.left||0),right=w.w*.5-(w.crush?.right||0);
      const height=w.h-(w.crush?.roof||0);
      b.left = Math.min(left*c,right*c) + Math.min(0,height*s);
      b.right = Math.max(left*c,right*c) + Math.max(0,height*s);
      b.bottom = w.y + Math.min(-left*s,-right*s) + Math.min(0,height*c);
      b.top = w.y + Math.max(-left*s,-right*s) + Math.max(0,height*c);
      // Quantize only the broad phase. The contact query tests the oriented
      // footprint and height, so a wreck on a deck cannot block below it.
      const r = Math.max(b.front, b.rear) + Math.max(Math.abs(b.left), Math.abs(b.right));
      const x0 = Math.floor((x - r) / CELL), x1 = Math.floor((x + r) / CELL);
      const z0 = Math.floor((z - r) / CELL), z1 = Math.floor((z + r) / CELL);
      if (x0 === b.x0 && x1 === b.x1 && z0 === b.z0 && z1 === b.z1) continue;
      unlink(b);
      b.x0 = x0; b.x1 = x1; b.z0 = z0; b.z1 = z1;
      for (let i = x0; i <= x1; i++) {
        for (let j = z0; j <= z1; j++) {
          const k = i * 65536 + j;
          let bin = cells.get(k);
          if (!bin) cells.set(k, bin = new Set());
          b.keys.push(k);
          bin.add(b);
        }
      }
    }
    changed.length = 0;
  }

  function blocked(x, y, z, pad = 0, ignore = null) {
    if (!cells.size || !Number.isFinite(x + y + z)) return false;
    for (let i = Math.floor((x - pad) / CELL); i <= Math.floor((x + pad) / CELL); i++) {
      for (let j = Math.floor((z - pad) / CELL); j <= Math.floor((z + pad) / CELL); j++) {
        const bin = cells.get(i * 65536 + j);
        if (!bin) continue;
        for (const b of bin) {
          if (b.w === ignore || y + 1.5 < b.bottom || y + 0.1 > b.top) continue;
          const dx = x - b.x, dz = z - b.z;
          const along = dx * b.c - dz * b.s, lateral = dx * b.s + dz * b.c;
          if (along >= -b.rear+(b.w.crush?.rear||0)-pad && along <= b.front-(b.w.crush?.front||0)+pad &&
              lateral >= b.left - pad && lateral <= b.right + pad) return true;
        }
      }
    }
    return false;
  }

  function terrainFloorAt(x, z) {
    const ground = ctx.getGroundY ? ctx.getGroundY(x, z) : 0;
    if (sim.quake?.blocked?.(x, z, 0)) {
      const segs = sim.quake.rifts?.();
      let drop = 3.5;
      if (segs?.length) {
        const since = sim.quake.main?.q ? (sim.time - sim.quake.main.q.time) : Infinity;
        const r = riftAt(segs, x, z, since, true);
        if (r && segs[r.seg]?.depth > 0) drop = Math.min(8, segs[r.seg].depth * 0.85);
      }
      return ground - drop;
    }
    return ground;
  }

  function groundAt(w, x, z) {
    const floor = terrainFloorAt(x, z);
    const e = w.road;
    if (e) {
      const dx = x - w.x, dz = z - w.z;
      const c = Math.cos(w.roadHeading), s = Math.sin(w.roadHeading);
      const along = dx * c - dz * s, lat = dx * s + dz * c;
      const nextS = w.roadS + along;
      const halfWidth = Math.max(2.2, (e.r?.w || 4) * .5 + .35);
      if (nextS >= 0 && nextS <= e.pl.L && Math.abs(lat) <= halfWidth) {
        const y = e.yat(nextS);
        if (y <= w.base + .35 && !sim.mobility?.supportLost?.(e, nextS, x, y, z, 0)) return y;
      }
      return floor;
    }
    return (w._wasVoidPulled || sim.terrain?.blocked?.(x, z, 0) || sim.quake?.blocked?.(x, z, 0)) ? floor : w.base;
  }

  let lastRecheck = -Infinity, lastCutScan = -Infinity;
  function recheck(wrecks, thrown) {
    if (sim.time - lastRecheck < .1) return;
    lastRecheck = sim.time;
    for (const w of wrecks) {
      if (w._activeWreck || w.absorbed) continue;
      const floor = groundAt(w, w.x + w.ox, w.z + w.oz);
      if (Math.abs(floor - w.base) <= .025) continue;
      w.lift = Math.max(0, w.base + w.lift - floor);
      w.base = floor;
      w._activeWreck = true;
      w.moving = true;
      thrown.push(w);
    }
  }

  function cutTraffic(edges, wreck) {
    if (sim.time - lastCutScan < .05) return;
    lastCutScan = sim.time;
    for (const e of edges) {
      if (!e._cut || !e._vehCnt) continue;
      for (let li = 0; li < e.veh.length; li++) for (const v of e.veh[li]) {
        if (v._wreck) continue;
        e.lanes[li].atInto(v.s, at);
        const lat = (v.lat || 0) + (v.laneSlide || 0);
        const x = at[0] + lat * at[3], z = at[1] - lat * at[2], y = e.yat(v.s);
        if (sim.mobility?.supportLost?.(e, v.s, x, y, z, 0)) wreck(v, x, y, z, at[2], at[3]);
      }
    }
  }

  function reset() {
    for (const v of traffic) ctx.trafficHazards?.restoreBody?.(v);
    cells.clear();
    changed.length = detach.length = traffic.length = parked.length = 0;
    lastRecheck = lastCutScan = -Infinity;
  }
  return { place, mark, sync, blocked, cutTraffic, groundAt, recheck, reset, traffic, parked };
}

// Choose the next support face from the cross-section and residual spin.
// Rolling over a corner costs m*g*Δh. Energy below that barrier rocks back.
export function settleRoll(w,dt){
  const width=w.w*(w.crush?.scaleZ??1), height=w.h*(w.crush?.scaleY??1);
  const mass=w.massKg||vehicleMass(w.type);
  const inertia=mass*(width*width+height*height)/3;
  const quarter=Math.PI/2;
  if(!w._groundContact){
    w._groundContact=true;
    if(/^moto/.test(w.type)){
      w.rest=(Math.sign(Math.sin(w.roll))||Math.sign(w.spin)||1)*quarter;
      w.roll=w.rest+Math.atan2(Math.sin(w.roll-w.rest),Math.cos(w.roll-w.rest));
    }else{
      const corner=Math.atan2(width,height);
      const turns=Math.round(w.roll/Math.PI);
      const tilt=w.roll-turns*Math.PI;
      let face=2*turns+(Math.abs(tilt)>corner?Math.sign(tilt):0);
      const com=(height*Math.abs(Math.cos(w.roll))+width*Math.abs(Math.sin(w.roll)))*.5;
      const barrier=mass*9.81*Math.max(0,Math.hypot(width,height)*.5-com);
      const energy=.5*inertia*w.spin*w.spin;
      if(energy>barrier && w.spin*(w.roll-face*quarter)>0){
        face+=Math.sign(w.spin);
        w.spin*=Math.sqrt(1-barrier/energy)*.55;
      }
      w.rest=face*quarter;
    }
  }
  const arm=(Math.abs(Math.round(w.rest/quarter))%2?height:width)*.5;
  const rate=Math.sqrt(9.81*mass*arm/(.12*inertia));
  const n=Math.max(1,Math.ceil(dt*120)), sub=dt/n;
  for(let i=0;i<n;i++){
    w.spin+=((w.rest-w.roll)*rate*rate-1.25*rate*w.spin)*sub;
    w.roll+=w.spin*sub;
    w.pitchRate=((w.pitchRate||0)-w.pitch*rate*rate*sub)*Math.exp(-rate*1.2*sub);
    w.pitch+=w.pitchRate*sub;
  }
  if(Math.abs(w.rest-w.roll)<.002 && Math.abs(w.spin)<.02){w.roll=w.rest;w.spin=0;}
  if(Math.abs(w.pitch)<.002 && Math.abs(w.pitchRate)<.02)w.pitch=w.pitchRate=0;
}
