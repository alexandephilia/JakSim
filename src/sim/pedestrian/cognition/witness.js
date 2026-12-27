import {HEALTH_INCAPACITATED,HEALTH_CASUALTY} from '../../citizen-ledger.js';
import {ST_WALK_SURFACE} from '../contracts/states.js';

// React once per witness. Immediate danger always overrides helping.
export function createWitnessResponse(hash,simContext,stats){
  const a={},b={};
  let witness,closest,range;
  function inspect(other,dx,dz){
    if(other===witness || !other.active || other._physActive || other._disintegrated ||
       other._absorbedByVoid || other._aidReported || Math.abs(other.y-witness.y)>.85 ||
       !(other.healthState===HEALTH_INCAPACITATED || other.healthState===HEALTH_CASUALTY)) return;
    const d=dx*dx+dz*dz;
    if(d>=range) return;
    a.x=witness.x; a.y=witness.y+1.4; a.z=witness.z;
    b.x=other.x; b.y=other.y+.35; b.z=other.z;
    if(simContext.disaster?.wallBetween?.(a,b)) return;
    range=d; closest=other;
  }
  return function respond(h,out,haz,dt,tick,active){
    if(out.active || h.healthState>0 || h.st!==ST_WALK_SURFACE || h._burningT>0 ||
       haz.fireHeat>.1 || haz.overpressure>.02 || haz.collapseRisk>.15){
      h._witnessT=0;
      return;
    }
    if(!h._witnessed && active && (tick+h.id)%8===0){
      witness=h; closest=null; range=36;
      hash.forEachNeighbor(h.x,h.z,6,inspect);
      if(closest){
        h._witnessed=true;
        h._witnessT=.8+(h.id%5)*.12;
        h._witnessYaw=Math.atan2(h.z-closest.z,closest.x-h.x);
        closest._aidReported=true;
        stats.witnessReports=(stats.witnessReports||0)+1;
        simContext.disaster?.mobility?.reportCasualty?.(closest,h);
      }
    }
    if(!(h._witnessT>0)){
      if(h._witnessed && h.disasterPose==='quake_brace') h.disasterPose='none';
      return;
    }
    h._witnessT=Math.max(0,h._witnessT-dt);
    out.active=out.isImmobilized=true;
    out.facingYaw=h._witnessYaw;
    out.pose=h.disasterPose='quake_brace';
    h.currentActivity='Memanggil bantuan untuk korban';
  };
}
