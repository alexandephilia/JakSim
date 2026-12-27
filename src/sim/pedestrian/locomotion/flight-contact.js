import {impactBreakup} from './impact-breakup.js';
import { SURF_SOLID } from '../contracts/states.js';

const _physSmp = { walkable: false, surf: 0, y: 0.24, isRoad: false, isBusway: false };

// Gameplay thresholds in m/s. Count only energy normal to the contact.
function recordContact(h, speed, limit) {
  const excess = Math.max(0, speed - 3) / (limit - 3);
  h._impactDose = (h._impactDose || 0) + excess * excess;
  if (h._impactDose >= 1) h._physLethal = true;
}

export function bounceAtSupport(h,startY,floor) {
  // Remove kinetic energy gained below the crossing within the last tick.
  const speed = Math.sqrt(Math.max(0,h._physVy*h._physVy-19.62*(floor-h.y)));
  h._contactSpeed = startY >= floor && h._physVy < 0 ? speed : 0;
  h._contactVx=h._physVx; h._contactVz=h._physVz;
  h.y = floor;
  if (startY >= floor && h._physVy < 0) {
    if (speed>6 && !h._injuryZone) {
      h._injuryZone=Math.cos(h.tumblePitch||0)<-.65?'head':'legs';
      h._injuryCause ??= 'fall';
    }
    recordContact(h,speed,13);
  }
  if (h._injuryCause === 'crush' || h._physBounces >= 1 || h._physVy >= 0 || speed <= 3.2) return false;
  h._kickY += speed*1.24;
  h._kickX -= h._physVx*.58; h._kickZ -= h._physVz*.58;
  h._physBounces++; h._physVy = speed*.24;
  h._physVx *= .42; h._physVz *= .42;
  h._spinPitch = (h._spinPitch||0)*.35; h._spinRoll = (h._spinRoll||0)*.35;
  h.disasterPose = 'airborne_flail';
  return true;
}

const vehicle = {};
export function obstacleContact(ctx,x,y,z,r,meta) {
  const crowd=ctx?.localCrowdNav;
  if(!crowd) return false;
  return crowd.measureVehicleClearance?.(x,y,z,r,meta)<0 ||
    crowd.measureStaticClearance?.(x,y,z,r,NaN,NaN,0,y-r,y+r)<0;
}

function blocked(ctx,nav,x,z,y) {
  if (obstacleContact(ctx,x,y,z,.16)) return true;
  if (ctx?.disaster?.vehicleWrecks?.blocked?.(x,y,z,.16)) return true;
  if (ctx?.disaster?.rubbleBlocked?.(x,y,z,.16)) return true;
  if ((ctx?.getGroundY?.(x,z) ?? .24) > y+.45) return true;
  if (!nav) return false;
  nav.sample(x,z,y,_physSmp);
  return _physSmp.surf===SURF_SOLID;
}

export function sweepFlight(h, ctx, navWorld, dx, dy, dz) {
  // Sweep short chords so a long tick cannot skip a solid cell or
  // settle on the far side of a wall. Only accept reachable support.
  const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy, dz) / 0.32));
  let gY = ctx?.getGroundY?.(h.x, h.z) ?? 0.24;
  const surface=ctx?.disaster?.rubbleHeight;
  const initial=surface?.(h.x,h.z);
  if(initial<=h.y+.45)gY=Math.max(gY,initial);
  if (navWorld) {
    navWorld.sample(h.x,h.z,h.y,_physSmp);
    if (_physSmp.walkable && _physSmp.y <= h.y + 0.45) gY = Math.max(gY,_physSmp.y);
  }
  for (let i = 0; i < steps; i++) {
    const nx = h.x + dx / steps, nz = h.z + dz / steps;
    let floor = ctx?.getGroundY?.(nx, nz) ?? 0.24;
    const sweptY = h.y + dy * (i + 1) / steps;
    if (navWorld) {
      navWorld.sample(nx, nz, sweptY, _physSmp);
      if (_physSmp.walkable && _physSmp.y <= Math.max(h.y,sweptY) + 0.45) floor = Math.max(floor, _physSmp.y);
    }
    const rubble = ctx?.disaster?.rubbleBlocked;
    const roof=surface?.(nx,nz);
    const fromAbove=dy<=0 && roof>floor && roof<=h.y+dy*i/steps+.16;
    if(fromAbove)floor=roof;
    const entering = !fromAbove && rubble && rubble(nx,sweptY,nz,.16) && !rubble(h.x,h.y+dy*i/steps,h.z,.16);
    const wrecks=ctx?.disaster?.vehicleWrecks;
    const wreck=wrecks?.blocked?.(nx,sweptY,nz,.16) && !wrecks.blocked(h.x,h.y+dy*i/steps,h.z,.16);
    const crowd=ctx?.localCrowdNav;
    const car=crowd?.measureVehicleClearance?.(nx,sweptY,nz,.16,vehicle)<0 &&
      !(crowd.measureVehicleClearance(h.x,h.y+dy*i/steps,h.z,.16)<0);
    const prop=crowd?.measureStaticClearance?.(nx,sweptY,nz,.16,NaN,NaN,0,sweptY,sweptY+1.1)<0 &&
      !(crowd.measureStaticClearance(h.x,h.y+dy*i/steps,h.z,.16)<0);
    if (car || prop || wreck || entering || (navWorld && _physSmp.surf === SURF_SOLID) || floor > Math.max(h.y,sweptY) + 0.45) {
        const hitX = blocked(ctx,navWorld,nx,h.z,sweptY);
        const hitZ = blocked(ctx,navWorld,h.x,nz,sweptY);
        const vx=h._physVx, vz=h._physVz;
        const stopX=hitX || !hitZ, stopZ=hitZ || !hitX;
        const normal=car ? (vx-vehicle.vx)*vehicle.nx+(vz-vehicle.vz)*vehicle.nz : 0;
        const speed=car ? Math.max(0,-normal) : Math.hypot(stopX?vx:0,stopZ?vz:0);
        if(!h._physLethal && speed>5) {
          h._injuryCause=car?'vehicle':prop?'obstacle':wreck?'wreck':entering?'rubble':'wall';
          h._injuryZone='torso';
        }
        recordContact(h,speed,10);
        if(speed>=24){
          h._contactVx=vx;h._contactVz=vz;h._contactSpeed=speed;
          impactBreakup(h,speed,0,ctx,ctx?.state?.simT||0);
        }
        if(car) {
          h._physVx += 1.18*speed*vehicle.nx;
          h._physVz += 1.18*speed*vehicle.nz;
        } else {
          h._physVx *= stopX ? -.25 : .82;
          h._physVz *= stopZ ? -.25 : .82;
        }
        h._kickX += h._physVx-vx; h._kickZ += h._physVz-vz;
        h._spinPitch = (h._spinPitch||0)*.4;
        break;
    }
    gY = floor;
    h.x = nx; h.z = nz;
    if (dy < 0 && sweptY <= floor) break;
  }
  return gY;
}
