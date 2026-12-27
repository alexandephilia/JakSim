import { Quaternion, Vector3 } from 'three';
import { pieceMass } from './physical-piece.js';
import { HEALTH_CASUALTY } from '../sim/citizen-ledger.js';

// Swept boxes in the fragment's local frame. The narrow phase uses the
// final orientation for one fixed tick, with three padded anatomical zones.
const hash=(x,z)=>(Math.imul(x,73856093)^Math.imul(z,19349663))&2047;
const zones=['legs','torso','head'];
const heights=[.4,1.05,1.57], pads=[.34,.32,.17];
function entry(x,v,r){
  if(Math.abs(v)<1e-9) return Math.abs(x)<=r ? -Infinity : Infinity;
  return (-Math.sign(v)*r-x)/v;
}
export function createCitizenContacts(){
  const heads=new Int32Array(2048), inverse=new Quaternion();
  const origin=new Vector3(), delta=new Vector3();
  let next=new Int32Array(512), people, count=0;
  function begin(peds){
    people=peds; count=0;
    if(!people?.length) return;
    heads.fill(-1);
    if(next.length<people.length) next=new Int32Array(people.length*2);
    for(let i=0;i<people.length;i++){
      const h=people[i];
      if(!h?.active || h.st==='indoor' || h.st==='in_vehicle' || h._absorbedByVoid ||
         h._disintegrated || (h.healthState===HEALTH_CASUALTY && !h._fallen && !h._physActive)) continue;
      const key=hash(Math.floor(h.x/4),Math.floor(h.z/4));
      next[i]=heads[key]; heads[key]=i; count++;
    }
  }
  function sweep(p,dt){
    if(!count || !(dt>0) || p.visualUntil!=null) return;
    const a=p.prev,b=p.pos,s=p.scale,r=p.radius+1.2;
    const vx=(b.x-a.x)/dt,vy=(b.y-a.y)/dt,vz=(b.z-a.z)/dt;
    if(vx*vx+vy*vy+vz*vz<4) return;
    inverse.copy(p.rot).invert();
    delta.subVectors(a,b).applyQuaternion(inverse);
    const x1=Math.floor((Math.max(a.x,b.x)+r)/4),z1=Math.floor((Math.max(a.z,b.z)+r)/4);
    for(let x=Math.floor((Math.min(a.x,b.x)-r)/4);x<=x1;x++)
    for(let z=Math.floor((Math.min(a.z,b.z)-r)/4);z<=z1;z++)
    for(let i=heads[hash(x,z)];i>=0;i=next[i]){
      const h=people[i];
      if(Math.floor(h.x/4)!==x || Math.floor(h.z/4)!==z) continue;
      let first=Infinity,zone=-1;
      for(let j=0;j<3;j++){
        if(h._fallen){
          const offset=(heights[j]-.9)*-Math.sin(h._fallen.pitch);
          origin.set(h.x+offset*Math.cos(h.yaw||0)-a.x,h.y+h._fallen.height-a.y,
            h.z-offset*Math.sin(h.yaw||0)-a.z).applyQuaternion(inverse);
        } else origin.set(h.x-a.x,h.y+heights[j]-a.y,h.z-a.z).applyQuaternion(inverse);
        const rx=s.x*.5+pads[j],ry=s.y*.5+pads[j],rz=s.z*.5+pads[j];
        const t=Math.max(entry(origin.x,delta.x,rx),entry(origin.y,delta.y,ry),entry(origin.z,delta.z,rz));
        if(t<0){ // Avoid reapplying a continuous contact across ticks.
          if(Math.abs(origin.x)<=rx && Math.abs(origin.y)<=ry && Math.abs(origin.z)<=rz){zone=-1;break;}
          continue;
        }
        if(t>1 || t>=first || Math.abs(origin.x+t*delta.x)>rx+1e-6 ||
           Math.abs(origin.y+t*delta.y)>ry+1e-6 || Math.abs(origin.z+t*delta.z)>rz+1e-6) continue;
        first=t; zone=j;
      }
      if(zone<0) continue;
      const mass=pieceMass(p), transfer=mass/(mass+70);
      const ux=vx-(h.vx||0),uz=vz-(h.vz||0),uy=vy-(h._physVy||0);
      const crush=mass>140 && vy<-3 && s.x*s.z>.7;
      // Normalised simulation dose, calibrated against fall and wall contacts.
      const dose=transfer*(ux*ux+uy*uy+uz*uz)/130*(crush?4:zone===2?1.7:zone===0?.6:1);
      if(dose<.025) continue;
      if(dose>(h._fragmentPeak||0)){
        h._fragmentPeak=dose; h._fragmentCause=crush?'crush':'debris';
        h._fragmentZone=zones[zone]; h._fragmentMaterial=p.material;
      }
      h._fragmentDose=(h._fragmentDose||0)+dose;
      h._fragmentX=(h._fragmentX||0)+ux*transfer;
      h._fragmentY=(h._fragmentY||0)+uy*transfer;
      h._fragmentZ=(h._fragmentZ||0)+uz*transfer;
    }
  }
  return {begin,sweep};
}
