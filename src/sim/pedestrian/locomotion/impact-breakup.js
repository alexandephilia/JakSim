import {clamp} from '../../unified-agent-kernel.js';
// Five detachable groups (left/right arm, left/right leg, head), plus
// the trunk. Use the peak of ONE contact, never accumulated minor injuries.
export function impactBreakup(h,speed,peak,ctx,now){
  if(!h._physLethal || h._absorbedByVoid || h._disintegrated || h._injuryCause==='fire')return;
  const severity=Math.max(speed/24,Math.sqrt(peak/2));
  if(!(severity>=1))return;
  const side=(h._contactVx||0)*Math.sin(h.yaw||0)+(h._contactVz||0)*Math.cos(h.yaw||0);
  const right=side===0?(h.id&1):Number(side>0);
  const group=h._injuryZone==='head'?4:(h._injuryZone==='legs'?2:0)+right;
  const mask=severity>=1.62?63:1<<group;
  const released=mask & ~(h._lostParts||0);
  if(!released)return;
  h._lostParts=(h._lostParts||0)|released;
  ctx?.contactMarks?.detach?.(h,now,released,Math.min(2.5,severity));
}

export function clearFragment(h){
  h._fragmentPeak=h._fragmentDose=h._fragmentX=h._fragmentY=h._fragmentZ=0;
  h._fragmentCause=h._fragmentZone=h._fragmentMaterial=null;
}
export function resolveFragment(h){
  if(!h._physLethal){
    h._injuryCause=h._fragmentCause; h._injuryZone=h._fragmentZone; h._injuryMaterial=h._fragmentMaterial;
  }
  h._impactDose=(h._impactDose||0)+h._fragmentDose;
  h._physLethal ||= h._impactDose>=1;
  if(h._physActive || h._impactDose>=.1){
    const vx=h._physActive?h._physVx:h.vx||0, vz=h._physActive?h._physVz:h.vz||0;
    const vy=h._physActive?h._physVy:0;
    h._physVx=clamp(vx+h._fragmentX,-30,30); h._physVz=clamp(vz+h._fragmentZ,-30,30);
    h._physVy=clamp(vy+h._fragmentY,-32,14);
    h._kickX=(h._kickX||0)+h._physVx-vx; h._kickZ=(h._kickZ||0)+h._physVz-vz;
    h._kickY=(h._kickY||0)+h._physVy-vy;
    if(!h._physActive) h._physBounces=0;
    h._physActive=true;
  }
  clearFragment(h);
}
