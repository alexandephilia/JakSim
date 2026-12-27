import { sweepPrism } from '../../../disaster/contact.js';
import { pointInRing } from '../../../world/arch/tectonic-kernel.js';

// The heat flash, pressure crest and trailing wind can come from different impacts.
const a={x:0,y:0,z:0}, b={x:0,y:0,z:0};
function shielded(h,sim,x,z){
  if(!Number.isFinite(x+z)) return false;
  const dx=x-h.x,dz=z-h.z,d=Math.hypot(dx,dz);
  if(d<1) return false;
  const r=Math.min(18,d), k=r/d;
  a.x=h.x; a.y=h.y+1.15; a.z=h.z;
  b.x=h.x+dx*k; b.y=a.y; b.z=h.z+dz*k;
  if(sim.wallBetween) return sim.wallBetween(a,b);
  for(const wall of sim.query((a.x+b.x)/2,(a.z+b.z)/2,r*.5)){
    const top=sim.ledger?.entities?.get(wall.id)?.cutY ?? wall.y1;
    if(wall.rings?.length && sweepPrism(a,b,0,wall,top,pointInRing)<=1) return true;
  }
  return false;
}

export function applyLocalCover(h,haz,sim){
  if(!sim?.query) return;
  const pressure=haz.overpressure>=.04 && !String(haz.blastId).startsWith('rift:');
  const cover=pressure && shielded(h,sim,haz.blastX,haz.blastZ);
  if(cover) haz.overpressure*=.45;
  if(haz.thermalFlux>=.05 && (pressure && haz.thermalX===haz.blastX && haz.thermalZ===haz.blastZ
      ? cover : shielded(h,sim,haz.thermalX,haz.thermalZ))) haz.thermalFlux*=.18;
  if(Math.abs(haz.windX)+Math.abs(haz.windZ)>.2 && (pressure && haz.gustX===haz.blastX && haz.gustZ===haz.blastZ
      ? cover : shielded(h,sim,haz.gustX,haz.gustZ))){
    haz.windX*=.28; haz.windZ*=.28;
  }
}

export function injuredExit(h,out,x,z){
  h._disState='injured';
  out.active=true; out.pose=h.disasterPose='injured_limp';
  out.fleeDirX=x; out.fleeDirZ=z;
  out.speedCap=.92; out.shelterPref='away_radial';
  h.currentActivity='Berjalan pincang mengevakuasi diri';
  return out;
}

// One reflex per front. Never hold a prone pose in rising water or a fire.
export function blastReflex(h,haz,p,awayX,awayZ,courage,dt,out) {
  if (p>=.24 || h._burningT>0 || haz?.fireHeat>=.22 || haz?.collapseRisk>=.65 || haz?.waterDepth>=.22) {
    h._reflexT=0;
    return false;
  }
  const key=haz?.blastId ?? haz?.eventId;
  if(p>=.04 && key!=null && h._reflexKey!==key){
    h._reflexKey=key;
    const moving=(h.speed||0)>1.6;
    const exposure=p*(moving?1.22:1)*(1.18-.36*courage);
    const prone=exposure>.185 && !(haz.waterDepth>=.15 || haz.fireHeat>=.15);
    h._reflexPose=prone?'fall_prone':moving && exposure>.09?'stumble':exposure>.068?'duck_cover':'quake_brace';
    h._reflexT=(prone?1.25:.34)+exposure*2+.22*(1-courage);
    const dx=h.x-haz.blastX,dz=h.z-haz.blastZ,d=Math.hypot(dx,dz);
    h._reflexX=d>.001?dx/d:awayX;
    h._reflexZ=d>.001?dz/d:awayZ;
  }
  if(!(h._reflexT>0)) return false;
  h._reflexT=Math.max(0,h._reflexT-dt);
  out.active=true; out.pose=h.disasterPose=h._reflexPose;
  out.fleeDirX=h._reflexX; out.fleeDirZ=h._reflexZ;
  out.isImmobilized=out.pose!=='stumble'; out.speedCap=out.isImmobilized?0:1.1;
  h.currentActivity=out.pose==='fall_prone'?'Tiarap menghadapi gelombang kejut':
    out.pose==='stumble'?'Kehilangan keseimbangan':'Merunduk melindungi kepala';
  return true;
}
