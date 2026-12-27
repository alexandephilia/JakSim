import {BatchedMesh,BufferGeometry,Float32BufferAttribute,MeshStandardMaterial,Matrix4,Color} from 'three';
import {createHumanGeometry} from '../../human-rig-bat.js';
import {impactHash} from '../locomotion/blast-impulse.js';

// Use the same bind mesh and dominant bones as the colour and shadow passes.
// Build the six reusable surfaces only on the first destructive contact.
function createSurfaces(capacity){
  const source=createHumanGeometry(),geo=source.index ? source.toNonIndexed() : source;
  const {aSkinIdx,aPaint,position,color}=geo.attributes;
  const groups=Array.from({length:6},()=>({pos:[],rgb:[]}));
  const base=[0xb57351,0xba8580,0x53404a,0x322422].map(hex=>new Color(hex));
  const batch=new BatchedMesh(capacity,position.count,0,new MeshStandardMaterial({vertexColors:true,roughness:.69}));
  for(let i=0;i<position.count;i+=3){
    const bone=aSkinIdx.getX(i),paint=aPaint.getX(i);
    if(paint>3)continue;
    const j=bone===3||bone===4?4:bone>=6&&bone<=8?0:bone>=10&&bone<=12?1:bone>=13&&bone<=16?2:bone>=17&&bone<=20?3:5;
    const {pos,rgb}=groups[j];
    for(let k=i;k<i+3;k++){
      const c=base[paint];
      pos.push(position.getX(k),position.getY(k),position.getZ(k));
      rgb.push(c.r*color.getX(k),c.g*color.getY(k),c.b*color.getZ(k));
    }
  }
  for(const {pos,rgb} of groups){
    const g=new BufferGeometry();
    g.setAttribute('position',new Float32BufferAttribute(pos,3));
    g.setAttribute('color',new Float32BufferAttribute(rgb,3));
    g.computeVertexNormals();g.center();g.computeBoundingBox();
    const {min,max}=g.boundingBox;
    g.scale(1/(max.x-min.x),2/(max.y-min.y),1/(max.z-min.z));
    batch.addGeometry(g);g.dispose();
  }
  if(geo!==source)geo.dispose();
  source.dispose();
  return batch;
}

// Pooled visual fragments. The injury and removal mask belong to the citizen.
// Integrate at the simulation clock, including settling and a second stain.
export function bodyFragments(ctx,capacity,land){
  const pieces=[],m=new Matrix4(),color=new Color();
  let mesh,slot=0;
  function detach(h,now,mask,strength){
    if(!ctx.scene)return;
    if(!mesh){
      mesh=createSurfaces(capacity);
      mesh.name='citizen-detached-parts';mesh.frustumCulled=false;mesh.castShadow=mesh.receiveShadow=true;
      ctx.scene.add(mesh);
    }
    const seed=(h.id||0)^Math.floor(now*60);
    const ground=ctx.getGroundY?.(h.x,h.z)??h.y;
    for(let j=0;j<6;j++){
      if(!(mask&(1<<j)))continue;
      const i=slot++%capacity, angle=impactHash(seed,j)*Math.PI*2;
      const mass=[3.8,3.8,11,11,5,34][j], speed=strength*(2+impactHash(seed,12+j)*4)/Math.sqrt(mass*.23);
      const r=[.07,.07,.1,.1,.13,.19][j],half=[.29,.29,.37,.37,.14,.31][j];
      pieces[i]={x:h.x,y:h.y+.4+(j===4?.46:0),z:h.z,r,half,
        vx:(h._contactVx||0)*.22+speed*Math.cos(angle),vz:(h._contactVz||0)*.22+speed*Math.sin(angle),
        vy:2+speed*.53,spin:speed/half,angle,time:now,deck:!h._physActive && h.y-ground>.55?h.y:null};
      if(i===mesh.instanceCount)mesh.addInstance(j);
      else mesh.setGeometryIdAt(i,j);
      mesh.setVisibleAt(i,false);
      mesh.setColorAt(i,color.setRGB(1,.54,.49));
    }

  }
  function age(now){
    if(!mesh)return;

    for(let i=0;i<pieces.length;i++){
      const p=pieces[i];
      if(!p || p.sleep)continue;
      // Analytic gravity between swept samples. Bound catch-up after suspension.
      const ticks=Math.min(180,Math.ceil(Math.max(0,now-p.time)*90));
      const dt=Math.min(1/90,(now-p.time)/Math.max(1,ticks));
      p.time=now;
      for(let k=0;k<ticks;k++){
        p.x+=p.vx*dt;p.z+=p.vz*dt;p.y+=dt*(p.vy-4.905*dt);p.vy-=9.81*dt;p.angle+=p.spin*dt;
        const ground=p.deck??ctx.getGroundY?.(p.x,p.z)??0;
        const rubble=ctx.disaster?.rubbleHeight?.(p.x,p.z);
        const floor=rubble<=p.y+.3?Math.max(ground,rubble):ground;
        const bottom=p.r+(p.half-p.r)*Math.abs(Math.cos(p.angle));
        if(p.y>floor+bottom || p.vy>0)continue;
        if(!p.hit){p.hit=true;land(p.x,floor,p.z,p.r,p.vx,p.vz,now);}
        p.y=floor+bottom;p.vy*=-.22;p.vx*=.51;p.vz*=.51;p.spin*=.48;
        if(p.vy<.5){p.angle=Math.PI/2;p.y=floor+p.r;p.sleep=true;break;}
      }
      m.makeRotationZ(p.angle);m.scale({x:2*p.r,y:p.half,z:2*p.r});m.setPosition(p.x,p.y,p.z);
      mesh.setMatrixAt(i,m);mesh.setVisibleAt(i,true);
    }

  }
  function clearDisc(x,z,r){
    for(let i=0;i<pieces.length;i++){
      const p=pieces[i];
      if(p && (x-p.x)**2+(z-p.z)**2<=r*r){
        pieces[i]=null;mesh.setVisibleAt(i,false);
      }
    }
  }
  function reset(){
    if(mesh)for(let i=0;i<pieces.length;i++)mesh.setVisibleAt(i,false);
    pieces.length=slot=0;
  }
  function dispose(){
    reset();if(!mesh)return;
    mesh.removeFromParent();mesh.material.dispose();mesh.dispose();mesh=null;
  }
  return {detach,age,clearDisc,reset,dispose};
}
