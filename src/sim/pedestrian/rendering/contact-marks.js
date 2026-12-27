import {bodyFragments} from './body-fragments.js';
import { BufferGeometry, Float32BufferAttribute, InstancedMesh, Matrix4, MeshStandardMaterial, Color } from 'three';
import {impactHash} from '../locomotion/blast-impulse.js';

// A single shared irregular stain with a fringe of satellite drops. The local
// +X axis follows the incoming horizontal velocity. Each desktop pool is
// one draw call, allocated on first contact and cleared with its disaster.
function footprint(){
  const pos=[],colors=[];
  function patch(x,z,r,aspect,n,seed) {
    for(let i=0;i<n;i++){
      pos.push(x,0,z);
      colors.push(.52,.34,.3);
      for(let j=i+1;j>=i;j--){
        const a=j*2*Math.PI/n, f=.79+.4*impactHash(seed,j%n);
        pos.push(x+r*f*Math.cos(a),0,z+r*f*aspect*Math.sin(a));
        colors.push(.95,.63,.5);
      }
    }
  }
  patch(0,0,.42,.75,32,36);
  for(let i=0;i<25;i++){
    const u=impactHash(i,31);
    patch(.24+u*.84,(impactHash(i,41)-.5)*.94,.011+.042*impactHash(i,7),.54,6,i);
  }
  const geo=new BufferGeometry();
  geo.setAttribute('position',new Float32BufferAttribute(pos,3));
  geo.setAttribute('color',new Float32BufferAttribute(colors,3));
  geo.computeVertexNormals();
  return geo;
}

export function createContactMarks(ctx){
  const capacity=ctx.CFG?.mobileLite?80:256;
  const m=new Matrix4(), color=new Color(), born=new Float64Array(capacity);
  const drops=Array.from({length:capacity*2},()=>({active:false}));
  let mesh=null, spray=null, index=0, last=-1, cursor=0, flying=0;
  function land(x,y,z,r,vx,vz,now){
    stamp({x,y,z,_injuryZone:'contact',_impactDose:1,_contactVx:vx,_contactVz:vz},now,r*2.2);
  }
  const parts=bodyFragments(ctx,capacity,land);
  function detach(h,now,mask,strength){
    parts.detach(h,now,mask,strength);
    if(ctx.scene)burst(h,now,h.x,h.y+.45,h.z,Math.atan2(h._contactVz||0,h._contactVx||0),.35,strength);
  }
  function burst(h,now,x,y,z,dir,stretch,dose){
    if(!spray){
      const geo=new BufferGeometry();
      geo.setAttribute('position',new Float32BufferAttribute([
        0,1,0, 0,0,1, 1,0,0, 0,1,0, -1,0,0, 0,0,1,
        0,1,0, 1,0,0, -1,0,-1, 0,1,0, -1,0,-1, -1,0,0,
        0,0,1, -1,0,0, -1,0,-1, 0,0,1, -1,0,-1, 1,0,0
      ],3));
      geo.computeVertexNormals();
      spray=new InstancedMesh(geo,new MeshStandardMaterial({color:0xb41912,roughness:.32}),drops.length);
      spray.count=0; spray.name='citizen-impact-spray';spray.frustumCulled=false;
      ctx.scene.add(spray);
    }
    const energy=dose*Math.min(1,(h._contactSpeed||14)/14);
    const seed=(h.id||0)^Math.round(now*60);
    for(let j=0;j<4+energy*16;j++){
      const d=drops[cursor++%drops.length];
      if(!d.active)flying++;
      const a=dir+(impactHash(seed,j*4)-.5)*(6.28-4.5*stretch);
      const speed=(.6+impactHash(seed,j*4+1)*3.3)*energy;
      d.active=true;d.born=now;d.x=x;d.y=y;d.z=z;
      d.vx=Math.cos(a)*speed;d.vz=Math.sin(a)*speed;
      d.vy=.8+impactHash(seed,j*4+2)*4.8*energy;
      d.r=.016+.034*impactHash(seed,j*4+3)*energy;
      const floor=ctx.getGroundY?.(x,z)??h.y;
      d.floor=!h._physActive && h.y-floor>.45?h.y:null;
      d.originFloor=floor;
    }
  }
  function stamp(h,now,scale=1,offset=0){
    if(!ctx.scene || !h._injuryZone || !(h._impactDose>=.1) || h._absorbedByVoid || h._disintegrated) return;
    if(!mesh){
      const material=new MeshStandardMaterial({vertexColors:true,roughness:.52,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2});
      mesh=new InstancedMesh(footprint(),material,capacity);
      mesh.name='citizen-contact-marks'; mesh.count=0; mesh.frustumCulled=false;
      ctx.scene.add(mesh);
      ctx.resources?.createScope?.('citizen-contact-marks')?.trackCleanup?.(dispose);
    }
    const dose=Math.min(1,h._impactDose), slot=index++%capacity;
    const dir=Math.atan2(h._contactVz||0,h._contactVx||0);
    const stretch=Math.min(1,Math.hypot(h._contactVx||0,h._contactVz||0)/13);
    const size=scale*(.12+.72*dose), sx=size*(1+stretch*.9), sz=size*(1-.35*stretch);
    const c=Math.cos(dir),s=Math.sin(dir);
    // Sample only the same terrain layer. A deck must never inherit the slope below.
    const x=h.x+offset*Math.cos(h.yaw||0),z=h.z-offset*Math.sin(h.yaw||0);
    const ground=ctx.getGroundY;
    let gx=0,gz=0;
    if(ground && Math.abs(ground(h.x,h.z)-h.y)<.15){
      const dx=ground(h.x+.2,h.z)-ground(h.x-.2,h.z);
      const dz=ground(h.x,h.z+.2)-ground(h.x,h.z-.2);
      if(Math.abs(dx)+Math.abs(dz)<.18){gx=dx/.4;gz=dz/.4;}
    }
    const y=h.y+.022+gx*(x-h.x)+gz*(z-h.z);
    if(scale===1 && h._contactSpeed>6 && h._injuryCause!=='fire')burst(h,now,x,y,z,dir,stretch,dose);
    m.set(c*sx,0,-s*sz,x,(gx*c+gz*s)*sx,1,(gz*c-gx*s)*sz,y,s*sx,0,c*sz,z,0,0,0,1);
    mesh.setMatrixAt(slot,m);
    mesh.setColorAt(slot,color.setHex(0x831611));
    born[slot]=now; mesh.count=Math.min(capacity,index); mesh.visible=true;
    mesh.instanceMatrix.needsUpdate=mesh.instanceColor.needsUpdate=true;
  }
  function age(now){
    parts.age(now);
    if(flying){
      let n=0;
      for(const d of drops){
        if(!d.active)continue;
        const t=Math.max(0,now-d.born), x=d.x+d.vx*t,z=d.z+d.vz*t;
        const y=d.y+t*(d.vy-4.905*t);
        const floor=d.floor??ctx.getGroundY?.(x,z)??d.originFloor;
        if(y<=floor || t>1.6){
          if(y<=floor && d.r>.055)land(x,floor,z,d.r,d.vx,d.vz,now);
          d.active=false;flying--;
          continue;
        }
        const r=d.r;
        m.set(r,d.vx*.012,0,x,0,(d.vy-9.81*t)*.014,0,y,0,d.vz*.012,r,z,0,0,0,1);
        spray.setMatrixAt(n++,m);
      }
      spray.count=n;spray.instanceMatrix.needsUpdate=true;
    }
    if(!mesh?.count || now-last<1) return;
    last=now;
    for(let i=0;i<mesh.count;i++){
      const t=Math.min(1,Math.max(0,now-born[i])/65);
      mesh.setColorAt(i,color.setRGB(.227-.17*t,.008-.004*t,.006-.004*t));
    }
    mesh.instanceColor.needsUpdate=true;
  }
  function reset(){
    parts.reset();
    index=cursor=flying=0;last=-1;
    for(const d of drops)d.active=false;
    if(spray)spray.count=0;
    if(mesh){mesh.count=0;mesh.visible=false;}
  }
  function dispose(){
    reset();parts.dispose();
    for(const item of [mesh,spray])if(item){
      item.removeFromParent();item.geometry.dispose();item.material.dispose();item.dispose();
    }
    mesh=spray=null;
  }
  function clearDisc(x,z,r){
    parts.clearDisc(x,z,r);
    for(const d of drops)if(d.active && (d.x-x)**2+(d.z-z)**2<=r*r){d.active=false;flying--;}
    if(spray)spray.count=0;
    if(!mesh?.count)return;
    const a=mesh.instanceMatrix.array;
    for(let i=0;i<mesh.count;i++){
      const offset=i*16;
      if((a[offset+12]-x)**2+(a[offset+14]-z)**2>r*r)continue;
      mesh.setMatrixAt(i,m.makeScale(0,0,0));
    }
    mesh.instanceMatrix.needsUpdate=true;
  }
  return {detach,stamp,age,reset,dispose,clearDisc};
}
