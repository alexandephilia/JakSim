import {Euler, Quaternion, Vector3} from 'three';

// The flight sweep supplies a reference trajectory for a dynamic pelvis.
// Fourteen constrained links share the debris world. Their
// local hinge axes and bind pivots are the same as _pedSampleBlendedBone.
const Z = new Vector3(0,0,1);
const order = [8,9,0,1,10,2,3,11,4,5,12,6,7,13];
const radii = [.057,.049,.057,.049,.087,.069,.087,.069,.144,.108,.043,.043,.044,.044];
const v = (x=0,y=0,z=0)=>new Vector3(x,y,z);
const ROOT=14, GROUP=0x40003; // terrain and debris, never another limb
const local = new Quaternion(), relative = new Quaternion(), euler = new Euler();
const correction = v(), angular = v();
function rootPose(h,rig) {
  rig.pos.set(h.x,h.y+.9,h.z);
  rig.rot.setFromEuler(euler.set(h.tumbleRoll||0,h.yaw||0,h.tumblePitch||0,'YXZ'));
}
function pivot(j) {
  if(j===8)return v();
  if(j===9)return v(0,.28);
  if(j===0 || j===2)return v(0,.225,j===0?-.21:.21);
  if(j===4 || j===6)return v(0,0,j===4?-.095:.095);
  return null;
}
function build(R,world,h,s,spec){
  const rig={bodies:[],joints:[],slot:s,owner:h,pos:v(),rot:new Quaternion(),radius:1.4};
  rootPose(h,rig);
  const bodies=rig.bodies;
  bodies[ROOT]=world.createRigidBody(R.RigidBodyDesc.dynamic()
    .setTranslation(...rig.pos.toArray()).setRotation(rig.rot)
    .setLinvel(h._physVx??h._vx??0,h._physVy??h._vy??0,h._physVz??h._vz??0)
    .setAngularDamping(1.4).setCcdEnabled(true));
  world.createCollider(R.ColliderDesc.cuboid(.105,.09,.148).setMass(10).setCollisionGroups(GROUP),bodies[ROOT]);
  const centres=[],rotations=[],ends=[];
  centres[ROOT]=rig.pos; rotations[ROOT]=rig.rot;
  for(const j of order){
    const parent=spec.parent[j]<0?ROOT:spec.parent[j];
    const anchor=pivot(j)??ends[parent];
    const last=j>=12;
    const half=spec.lengths[j]*.5;
    const end=last?v(.0575,-.0305):v(0,j===8||j===9?half:-half);
    ends[j]=end;
    const q=rotations[j]=rotations[parent].clone().multiply(local.setFromAxisAngle(Z,s.q[j]));
    const pos=centres[j]=anchor.clone().applyQuaternion(rotations[parent]).add(centres[parent])
      .add(end.clone().applyQuaternion(q));
    const rb=bodies[j]=world.createRigidBody(R.RigidBodyDesc.dynamic()
      .setTranslation(pos.x,pos.y,pos.z).setRotation(q)
      .setLinvel(h._physVx??h._vx??0,h._physVy??h._vy??0,h._physVz??h._vz??0)
      .setAngularDamping(1.4).setLinearDamping(.18).setCcdEnabled(true));
    const radius=radii[j];
    const shape=last ? R.ColliderDesc.cuboid(.072,.036,.045)
      : R.ColliderDesc.capsule(Math.max(.001,half-radius),radius);
    world.createCollider(shape.setMass(spec.mass[j]).setFriction(.68).setRestitution(.06).setCollisionGroups(GROUP),rb);
    const joint=rig.joints[j]=world.createImpulseJoint(
      R.JointData.revolute(anchor,end.clone().negate(),Z),bodies[parent],rb,true);
    joint.setContactsEnabled(false);
    joint.setLimits(spec.low[j],spec.high[j]);
  }
  return rig;
}

export function createCitizenArticulations(R,world,limit){
  const active=new Map();
  function release(s){
    const rig=active.get(s);
    if(!rig)return;
    active.delete(s);
    s.releaseBody=null;
    for(const body of rig.bodies)world.removeRigidBody(body);
  }
  function drive(h,s,spec){
    let rig=active.get(s);
    if(!rig){
      if(active.size>=limit || !Number.isFinite(h.x+h.y+h.z))return;
      rig=build(R,world,h,s,spec);
      active.set(s,rig);
      s.releaseBody=()=>release(s);
    }
    // Read local angles from Rapier, leaving the interpolator's previous
    // pose intact. Fatal trauma disengages every motor.
    const passive=h._physLethal||h._casualty;
    for(const j of order){
      const a=rig.bodies[spec.parent[j]<0?ROOT:spec.parent[j]].rotation();
      const b=rig.bodies[j].rotation();
      relative.copy(a).invert().multiply(local.copy(b));
      const angle=2*Math.atan2(relative.z,relative.w);
      const target=s.q[j];
      rig.joints[j].configureMotorPosition(target,passive?0:j<4?32:48,passive?0:6);
      const q=Math.atan2(Math.sin(angle),Math.cos(angle));
      if(Number.isFinite(q))s.q[j]=Math.max(spec.low[j],Math.min(spec.high[j],q));
    }
  }
  function prepare(terrain,dt){
    for(const [s,rig] of active){
      const h=rig.owner;
      if(!h.active || h._impactRig!==s || h._absorbedByVoid || h._disintegrated ||
         !(h._physActive || h._inVoidPull) || !Number.isFinite(h.x+h.y+h.z) ||
         Math.hypot(h.x-rig.pos.x,h.y+.9-rig.pos.y,h.z-rig.pos.z)>6){
        release(s);continue;
      }
      rootPose(h,rig);
      const root=rig.bodies[ROOT];
      // Limit the impulse so contacts can displace the pelvis. Sudden
      // changes of the flight solution must never teleport its children.
      const velocity=root.linvel();
      correction.copy(rig.pos).sub(root.translation()).multiplyScalar(12);
      correction.x+=(h._physVx??h._vx??0)-velocity.x;
      correction.y+=(h._physVy??h._vy??0)-velocity.y;
      correction.z+=(h._physVz??h._vz??0)-velocity.z;
      correction.multiplyScalar(1-Math.exp(-48*dt)).clampLength(0,180*dt);
      root.applyImpulse(correction.multiplyScalar(root.mass()),true);
      if(!h._physLethal && !h._casualty){
        relative.copy(rig.rot).multiply(local.copy(root.rotation()).invert());
        const spin=root.angvel();
        angular.set(relative.x,relative.y,relative.z).multiplyScalar(relative.w<0?-24:24)
          .sub(spin).clampLength(0,48*dt).add(spin);
        root.setAngvel(angular,true);
      }
      terrain.cover(rig);
    }
  }
  function clear(){for(const slot of active.keys())release(slot);}
  return {drive,prepare,clear,get count(){return active.size;}};
}
