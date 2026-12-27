import { INTENT_EVACUATE, ST_CROSS_ROAD } from '../contracts/states.js';

// Local flood fill only for walkers losing net progress. A route can start
// toward the threat when that is the only exit from a courtyard.
const width=25, center=12, origin=312, cell=.6, count=width*width;
const offsets=[1,-1,width,-width];
export function createEscapeRouter(ctx,nav,crowd,hash,stats) {
  const queue=new Uint16Array(count), parent=new Int16Array(count);
  const depth=new Uint8Array(count), sample={}, vehicle={}, curb={};
  let budget=0, localBudget=0, bendBudget=0;
  function beginTick(){ budget=3; localBudget=48; bendBudget=1; }
  // Keep newly promoted walkers on a contiguous piece of pavement while
  // the district planner works through the initial population.
  function approach(h,now){
    if(!localBudget || h._localRetryAt>now || !h.wpX || !h.wpZ) return false;
    localBudget--;
    const sign=h.id&1?1:-1;
    let best=-Infinity;
    for(let i=0;i<8;i++){
      const a=(h.yaw||0)+sign*(i&1?1:-1)*Math.ceil(i/2)*Math.PI/4;
      const dx=Math.cos(a),dz=-Math.sin(a);
      const retrace=h._travelX!=null && dx*h._travelX+dz*h._travelZ<-.25;
      for(let j=1;j<=16;j++){
        const d=.4*j,x=h.x+dx*d,z=h.z+dz*d;
        if(!open(h,x,z) || (j<=3 && hash?.hasBodyCollision?.(h,x,z,h.y,.5)))break;
        if(j<6)continue;
        const backtrack=(x-h._approachX)**2+(z-h._approachZ)**2<6.25;
        const score=d-.3*i+Math.min(1,sample.clearanceM||0)-(retrace?5:0)-(backtrack?4:0);
        if(score>best){ best=score; h.wpX[0]=x; h.wpZ[0]=z; }
      }
      if(best>=6)break;
    }
    if(best===-Infinity){
      // A straight probe can miss the only way out of a crowded corner.
      // Reserve the evacuation budget for people facing an actual hazard.
      const bend=h._localRetryAt>0 && bendBudget>0 && plan(h,Math.cos(h.yaw||0),-Math.sin(h.yaw||0),true);
      if(!bend){
        h._localRetryAt=now+.7;
        h.currentActivity='Menunggu jalur pejalan kaki terbuka';
        return false;
      }
    }else{
      h.goalX=h.wpX[0];h.goalZ=h.wpZ[0];
      h.wpIdx=0;h.wpLen=1;
    }
    h._localRetryAt=0;
    h._approachX=h.x;h._approachZ=h.z;
    h.goalObj=null;h.goalType='approach';
    h.currentActivity='Menyusuri trotoar';
    h.needsReplan=false;
    h.progRefX=h.x;h.progRefZ=h.z;h.progT=now;
    h.progGoalD=Math.hypot(h.goalX-h.x,h.goalZ-h.z);
    h.turnAccum=h.blockedT=0;
    return true;
  }
  function open(h,x,z) {
    if(!nav.isInCertifiedRegion(x,z)) return false;
    nav.sample(x,z,h.y,sample);
    if(!sample.walkable || sample.isBusway || sample.isRoad || Math.abs(sample.y-h.y)>.65) return false;
    if(ctx.disaster?.blocked?.(x,z,.22,sample.y)) return false;
    return !crowd?.queryVehicleBlock?.(x,z,sample.y,.42,vehicle)?.hit;
  }
  function plan(h,rx,rz,local=false) {
    if(local){if(!bendBudget)return false;bendBudget--;}
    else {if(!budget)return false;budget--;}
    parent.fill(-1); parent[origin]=origin; queue[0]=origin;
    let best=origin, score=-Infinity, tail=1;
    for(let head=0;head<tail;head++){
      const p=queue[head];
      if(depth[p]>=40) continue;
      for(let j=0;j<4;j++){
        const off=offsets[(j+(h.id&3))&3], i=p+off;
        if(i<0 || i>=count || parent[i]!==-1 || (off===1 && i%width===0) || (off===-1 && p%width===0)) continue;
        const dx=(i%width-center)*cell, dz=(Math.floor(i/width)-center)*cell;
        const x=h.x+dx,z=h.z+dz;
        if(!open(h,x,z) || !open(h,x-(off%width)*cell*.5,z-Math.trunc(off/width)*cell*.5)) continue;
        const crowded=hash?.hasBodyCollision?.(h,x,z,h.y,.58);
        if(crowded && depth[p]<2) continue;
        parent[i]=p; depth[i]=depth[p]+1; queue[tail++]=i;
        const dist=Math.hypot(dx,dz);
        if(dist<1.8) continue;
        const value=dist+.74*(rx*dx+rz*dz)+Math.min(2,sample.clearanceM||0)*.46
          -.045*depth[i]-(crowded?3:0);
        if(value>score){ score=value; best=i; }
      }
    }
    if(best===origin) return false;
    let n=0, previous=0;
    for(let i=best;i!==origin;i=parent[i]){
      const p=parent[i];
      if(previous===i-p) continue;
      previous=i-p;
      queue[n++]=i;
    }
    for(let j=0;j<n;j++){
      const i=queue[n-j-1];
      h.wpX[j]=h.x+(i%width-center)*cell;
      h.wpZ[j]=h.z+(Math.floor(i/width)-center)*cell;
    }
    h.wpIdx=0; h.wpLen=n;
    h.goalX=h.wpX[n-1]; h.goalZ=h.wpZ[n-1];
    if(local)return true;
    h.goalType='evacuate'; h.goalObj=null;
    h._escapePath=true;
    stats.trapEscapes=(stats.trapEscapes||0)+1;
    return true;
  }
  function update(h,dis,dt,now){
    if(h._trapT>0) h._trapT=Math.max(0,h._trapT-dt);
    if(h.intentKind!==INTENT_EVACUATE){
      h.wpIdx=h.wpLen=h._escHoldT=h._evacPlanCD=h.blockedT=0;
      h._escapePath=false; h._exitAge=h._trapT=0;
      h.intentKind=INTENT_EVACUATE;
      h.goalType='evacuate'; h.goalObj=null;
    }
    if(h.wpIdx>=h.wpLen) {
      if(h._escapePath && !h._roadExit){
        h._evacPlanCD=2.5;
        h._fleeHoldT=1.5;
        h._fleeUx=h.smDirX; h._fleeUz=h.smDirZ;
      }
      h._escapePath=false;
    }
    if(h._checkLanding || h._roadExit){
      if(h._checkLanding) {
        h.wpIdx=h.wpLen=h._exitAge=h.blockedT=0;
        h._escapePath=false;
      }
      nav.sample(h.x,h.z,h.y,sample);
      h._checkLanding=false;
      h._roadExit=!!sample.isRoad;
      if(h._roadExit){
        h.st=ST_CROSS_ROAD;
        if(!h._escapePath || h.blockedT>.65){
          h._escapePath=false; h.wpLen=h.wpIdx=0;
          curb.found=false;
          nav.findNearestWalkable?.(h.x,h.z,18,.3,curb);
          if(curb.found && Math.abs(curb.y-h.y)<.7 && nav.isInCertifiedRegion(curb.x,curb.z)){
            h.wpX[0]=curb.x; h.wpZ[0]=curb.z; h.wpLen=1; h.wpIdx=0;
            h._escapePath=true; h.blockedT=0;
            h.goalType='evacuate'; h.goalObj=null;
          }
        }
        return;
      }
      h._escapePath=false; h.wpIdx=h.wpLen=0;
    }
    if(!h._exitAge){h._exitX=h.x;h._exitZ=h.z;h._exitAge=0;h._exitYaw=h.turnAccum||0;}
    h._exitAge+=dt;
    const slow=Math.hypot(h.x-h._exitX,h.z-h._exitZ)<Math.min(.9,dis.speedCap*.65);
    const spin=h._exitAge>=.7 && (h.turnAccum||0)-h._exitYaw>3.7 && Math.hypot(h.x-h._exitX,h.z-h._exitZ)<1.35;
    const loop=spin || (h._exitAge>=1.6 && slow);
    if(h._exitAge>=1.6 && !loop) h._exitAge=0;
    if(!(loop || h.blockedT>=.45) || budget<=0 || dis.speedCap<.3 || h._retryEscapeAt>now) return;
    h.routeMem?.markBlockedCell(h.x+Math.cos(h.yaw)*.85,h.z-Math.sin(h.yaw)*.85,now,12);
    h.wpLen=h.wpIdx=h._exitAge=h.blockedT=h._fleeHoldT=h.dodgeLockT=0;
    h._escapePath=false;
    h._evacPlanCD=plan(h,dis.fleeDirX,dis.fleeDirZ)?0:.4;
    h._retryEscapeAt=now+(h._escapePath ? .6 : 1.2)+(h.id%7)*.04;
    if(h._escapePath){
      h._trapX=h.x; h._trapZ=h.z; h._trapT=6;
    }
  }
  function move(h,committer,steer,dx,dz,speed,dt){
    if(!dx && !dz) return committer.commitStep(h,0,0,0,dt,true);
    if(h._escapePath && h.wpIdx<h.wpLen){
      // Avoid coasting through a corner on the preceding segment's
      // smoothed heading. The committer still checks bodies and dampens yaw.
      const d=Math.hypot(h.wpX[h.wpIdx]-h.x,h.wpZ[h.wpIdx]-h.z);
      h.smDirX=dx; h.smDirZ=dz;
      return committer.commitStep(h,dx,dz,Math.min(speed,d/Math.max(dt,.001)),dt,true);
    }
    return committer.commitStep(h,steer.dirX,steer.dirZ,speed*steer.speedScale,dt,true);
  }
  return {beginTick,update,plan,move,approach};
}
