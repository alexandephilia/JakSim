import { syncCaster, releaseCaster } from './destruction-shadow.js';
import { plateSection, pieceProperties } from './physical-piece.js';
import {BatchedMesh, BufferAttribute, BufferGeometry, Color, Matrix4, MeshStandardMaterial, Quaternion, ShapeUtils, Vector2, Vector3} from 'three';
import {computeWallAlignedOBB} from '../world/arch/tectonic-kernel.js';
import {rng} from './random.js';

// Voronoi sites are sampled inside the original floor plate, weighted by
// area. Clip convex polygons only. Triangulating courtyards first preserves
// the empty space without a 3D boolean operation on the merged city mesh.
function area(p) {
  let sum=0;
  for(let i=0,j=p.length-1;i<p.length;j=i++) sum+=p[j][0]*p[i][1]-p[i][0]*p[j][1];
  return sum*.5;
}
function convex(p){
  const sign=Math.sign(area(p));
  return p.every(([x,z],i)=>{
    const a=p[(i+p.length-1)%p.length], b=p[(i+1)%p.length];
    return sign*((x-a[0])*(b[1]-z)-(z-a[1])*(b[0]-x))>=-1e-7;
  });
}
function clip(p,a,b){
  const x=(a[0]+b[0])*.5,z=(a[1]+b[1])*.5,dx=b[0]-a[0],dz=b[1]-a[1];
  const out=[];
  let u=p[p.length-1],du=(u[0]-x)*dx+(u[1]-z)*dz;
  for(const v of p){
    const dv=(v[0]-x)*dx+(v[1]-z)*dz;
    if((du<0 && dv>0)||(du>0 && dv<0)){
      const t=du/(du-dv);
      out.push([u[0]+(v[0]-u[0])*t,u[1]+(v[1]-u[1])*t]);
    }
    if(dv<=0) out.push(v);
    du=dv;u=v;
  }
  return out;
}
// A terminal roof can be wider than a city block. Subdivide oversized
// convex cells along the longest axis. Keep the full parent area for mass
// accounting even when only the first few pieces fit the rigid-body pool.
export function boundedPlates(cells,budget=128){
  const ready=[],queue=cells.slice();
  for(let k=0;k<queue.length;k++){
    const c=queue[k];
    if(Math.max(c.sx,c.sz)<16 && c.p.length<=14){ready.push(c);continue;}
    if(budget--<=0)continue;
    const x=c.sx>=c.sz?1:0,z=1-x;
    const a=[c.x-x,c.z-z],b=[c.x+x,c.z+z];
    for(const p of [clip(c.p,a,b),clip(c.p,b,a)]){
      if(p.length<3)continue;
      const section=plateSection(p);
      if(!section || section.area<1e-6)continue;
      const xs=p.map(v=>v[0]),zs=p.map(v=>v[1]);
      queue.push({p,section,x:section.x,z:section.z,area:section.area,
        sx:Math.max(...xs)-Math.min(...xs),sz:Math.max(...zs)-Math.min(...zs)});
    }
  }
  return ready;
}

export function fracturePlate(rings,seed,n=7){
  const loops=rings.map(r=>r.filter(([x,z],i)=>!i || x!==r[i-1][0] || z!==r[i-1][1])
    .map(([x,z])=>new Vector2(x,z)));
  if(!loops[0] || loops[0].length<3) return [];
  const triangles=ShapeUtils.triangulateShape(loops[0],loops.slice(1));
  const coords=loops.flat().map(p=>[p.x,p.y]);
  const cells=triangles.map(t=>t.map(i=>coords[i]));
  const cumulative=[];
  let total=0;
  for(const cell of cells) cumulative.push(total+=Math.abs(area(cell)));
  if(total<.1) return [];
  const random=rng(seed), sites=[];
  for(let i=0;i<n;i++){
    const r=random()*total;
    const [a,b,c]=cells[cumulative.findIndex(v=>v>=r)];
    const u=Math.sqrt(random()),v=random();
    sites.push([a[0]*(1-u)+u*((1-v)*b[0]+v*c[0]),a[1]*(1-u)+u*((1-v)*b[1]+v*c[1])]);
  }
  const base=loops.length===1 && convex(coords)?[coords]:cells, parts=[];
  for(const a of sites) for(const original of base){
    let p=original;
    for(const b of sites){
      if(p.length<3) break;
      if(a!==b) p=clip(p,a,b);
    }
    const signed=area(p);
    if(p.length<3 || Math.abs(signed)<1e-6) continue;
    if(signed<0) p.reverse();
    let xmin=Infinity,zmin=Infinity,xmax=-Infinity,zmax=-Infinity;
    for(const [x,z] of p){
      xmin=Math.min(xmin,x);xmax=Math.max(xmax,x);
      zmin=Math.min(zmin,z);zmax=Math.max(zmax,z);
    }
    const section=plateSection(p);
    if(!section) continue;
    parts.push({p,x:section.x,z:section.z,sx:xmax-xmin,sz:zmax-zmin,area:section.area,section});
  }
  return parts;
}

function prism(cell,thickness){
  const points=[], vertices=[];
  for(const [x,z] of cell.p) points.push(x-cell.x,-thickness*.5,z-cell.z,x-cell.x,thickness*.5,z-cell.z);
  const tri=(a,b,c)=>{for(const i of [a,b,c]) vertices.push(points[i*3],points[i*3+1],points[i*3+2]);};
  const n=cell.p.length*2;
  for(let i=0;i<n;i+=2){
    const j=(i+2)%n;
    tri(i,i+1,j);tri(j,i+1,j+1);
    if(i>0 && j){tri(0,i,j);tri(1,j+1,i+1);}
  }
  const geo=new BufferGeometry();
  geo.setAttribute('position',new BufferAttribute(new Float32Array(vertices),3));
  geo.computeVertexNormals();
  return {geo,hull:new Float32Array(points)};
}
const tint={steel:0x696767,concrete:0xa49c90,timber:0x936544,masonry:0x9d6652};
const unit=new Vector3(1,1,1);
export function createPlateFailures(ctx,sim){
  const lite=!!ctx.CFG?.mobileLite, limit=lite?72:260;
  const matrix=new Matrix4(), color=new Color(), axis=new Vector3(), q=new Quaternion();
  let batch,vertices=0,used=0,clock=-1,budget=0,moving=0,visible=0;
  function plan(b,r,e,wave){
    // Reserve from the original burst, leaving room for glazing and fixtures.
    const allowance=wave ? Math.floor(wave.pieces*.5) : limit;
    if(!(allowance>0))return;
    const well = b.implodeWell;
    const shaft=r.arch?.kind==='monument' || r.arch?.kind==='statue';
    if(!(b.pitch>0) || !sim.debris?.spawn || !ctx.scene || (b.persist && !shaft) || (e?.implode && !well) || (r.arch?.ground && !well) ||
       (r.arch?.section && !shaft) || b.L<1.6 || r.entity.rings.length>12 || r.entity.rings.reduce((n,p)=>n+p.length,0)>96 || used>=limit) return;
    const masks=r.graph?.masks;
    const box=computeWallAlignedOBB(r.entity.rings[0]);
    if(!box) return;
    const hot=!!e?.thermalFailure, quake=!!e?.quake;
    const count=Math.min(lite?6:12,Math.max(3,Math.round(b.w/3)+(hot?0:2)));
    // A detached crown inherits the shaft section, never the plaza footprint.
    const scale=shaft?Math.min(1,b.w/Math.max(box.len,box.wid)):1;
    const rings=shaft?r.entity.rings.map(loop=>loop.map(([x,z])=>
      [b.cx+(x-b.cx)*scale,b.cz+(z-b.cz)*scale])):r.entity.rings;
    const original=fracturePlate(rings,r.seed^Math.round(b.cut*64),count);
    const cells=boundedPlates(original,lite?48:160);
    const x=r.contactX??b.cx,z=r.contactZ??b.cz;
    // A plate shares a single storey datum. Pick the compromised band
    // nearest the heat source or impact within this particular section.
    const base=r.entity.y0, span=r.entity.y1-base;
    const target=hot && Number.isFinite(e.y) ? e.y : b.cut + b.L*(quake ? .48 : .68);
    let h=b.L-.15, mask=0, best=Infinity;
    const first=Math.ceil((b.cut+.3-base)/b.pitch);
    for(let floor=first;floor*b.pitch+base<b.top-.1;floor++){
      const y=base+floor*b.pitch;
      const band=Math.floor((y-base)*(masks?.length||0)/span);
      const live=masks?.[band]??0;
      const cost=Math.abs(target-y)+(live===31 ? b.L : 0);
      if(cost<best){best=cost;mask=live;h=y-b.cut;}
    }
    // The unsupported bay separates first. Heat adds delay while shaking
    // adds transverse shear to the released fragments.
    for(const c of cells){
      const dx=c.x-box.boxCx,dz=c.z-box.boxCz;
      const u=dx*box.u[0]+dz*box.u[1];
      const v=dx*box.v[0]+dz*box.v[1];
      const bit=1<<(u>=0?(v>=0?0:3):(v>=0?1:2));
      const held=(mask&bit)?1:0;
      const range=Math.min(1,Math.hypot(c.x-x,c.z-z)/Math.max(1,b.w));
      c.load=(.25+.75*range)+held*.45;
      c.h=h;
      // A tensile crack runs from the near face toward the back. Detached
      // cells inherit the local velocity of their deforming parent.
      c.at=well ? b.cageFractureAt+.025+range*.23 : Math.sqrt(2*Math.max(.05,c.h*.18)/9.81)*c.load*(hot?1.4:quake?.8:.64);
    }
    b.plate={area:original.reduce((sum,c)=>sum+c.area,0),massBudget:.8*b.initialMassKg,
      cells:cells.filter(c=>c.area>.22 && c.p.length<=14 && Math.max(c.sx,c.sz)<35)
      .sort((a,b)=>a.at-b.at).slice(0,Math.min(count,allowance)),next:0,hot,quake,power:Math.min(1.5,r.pressure||r.demand||.35)};
    if(wave)wave.pieces-=b.plate.cells.length;
  }
  function init(){
    const material=new MeshStandardMaterial({roughness:.91,clippingPlanes:ctx.SLAB_CLIP??null});
    batch=new BatchedMesh(limit,limit*168,limit*168,material);
    batch.name='fractured-floor-plates';batch.frustumCulled=false;
    batch.castShadow=batch.receiveShadow=true;
    batch.userData.noCold=batch.userData.noSplit=true;
    ctx.scene.add(batch);
  }
  function emit(b,c,plan,i){
    const t=b.material==='timber'?.12:b.material==='steel'?.16:.235;
    const {geo,hull}=prism(c,t);
    const a=(c.x-b.px)*b.dx+(c.z-b.pz)*b.dz;
    const ca=Math.cos(b.theta),sa=Math.sin(b.theta),offset=a*(ca-1)+c.h*sa+(b.shift||0);
    let x=c.x+offset*b.dx,z=c.z+offset*b.dz;
    let y=b.py-b.drop+c.h*ca-a*sa;
    const spin=b.omega*(c.h*ca-a*sa)+(b.slideSpeed||0);
    const scatter=(plan.hot?.35:plan.quake?1.6:4.8)*plan.power/(.65+c.load);
    const shear=plan.quake?(i%2?1:-1)*2.7:0;
    let vx=b.dx*(spin+scatter)-b.dz*shear,vy=-b.vy-b.omega*(a*ca+c.h*sa),vz=b.dz*(spin+scatter)+b.dx*shear;
    if(b.ffd && b.implodeWell){
      const {origin:o,axis:u,invSpan,pts,blend}=b.ffd;
      const w=b.implodeWell;
      const s=Math.max(0,Math.min(3,3*((x-o[0])*u[0]+(y-o[1])*u[1]+(z-o[2])*u[2])*invSpan));
      const k=Math.min(2,Math.floor(s)),f=s-k,p=pts[k],v=pts[k+1];
      if(p.absorbed && v.absorbed){geo.dispose();return;}
      const d=s/(invSpan*3);
      x+=blend*(p.x+(v.x-p.x)*f-o[0]-u[0]*d);
      y+=blend*(p.y+(v.y-p.y)*f-o[1]-u[1]*d);
      z+=blend*(p.z+(v.z-p.z)*f-o[2]-u[2]*d);
      const dx=w.x-x,dz=w.z-z,dist=Math.max(1,Math.hypot(dx,dz));
      const pull=Math.min(34,8+100*(w.strength??1)/Math.sqrt(dist));
      const swirl=(w.spinSign||1)*pull*.28;
      vx=p.vx*(1-f)+v.vx*f+(dx*pull-dz*swirl)/dist;
      vy=p.vy*(1-f)+v.vy*f+pull*.38;
      vz=p.vz*(1-f)+v.vz*f+(dz*pull+dx*swirl)/dist;
    }
    const angle=q.setFromAxisAngle(axis.set(b.dz,0,-b.dx).normalize(),b.theta);
    let id=-1, settled=false;
    const pose=(pos,rot)=>{if(id>=0 && batch) batch.setMatrixAt(id,matrix.compose(pos,rot,unit));};
    pose.onSettle=()=>{
      if(settled || id<0 || !batch) return;
      settled=true;
      if(--moving===0) syncCaster(ctx,batch,false);
    };
    pose.onWake=()=>{
      if(!settled || id<0 || !batch) return;
      settled=false;
      if(++moving===1) syncCaster(ctx,batch,true);
    };
    pose.hide=()=>{
      if(id<0 || !batch) return;
      batch.setVisibleAt(id,false);
      if(!settled) moving--;
      id=-1;
      batch.visible=--visible>0;
      if(!moving) syncCaster(ctx,batch,false);
      if(ctx.SH) ctx.SH.localCutDirty=ctx.SH.damageDirty=true;
    };
    pose.moveY=dy=>{
      if(id<0 || !batch) return;
      batch.getMatrixAt(id,matrix);
      matrix.elements[13]=dy;
      batch.setMatrixAt(id,matrix);
      if(ctx.SH) ctx.SH.localCutDirty=ctx.SH.damageDirty=true;
    };
    // Angular velocity inherited from the parent plus the eccentric
    // release impulse about the plate centroid. Use the polygon moments
    // instead of assigning the same spin range to chips and entire slabs.
    const armX=(c.x-b.cx)*.25,armZ=(c.z-b.cz)*.25;
    const moment=Math.max(.1,c.section.xx+c.section.zz);
    const torque=armX*vz-armZ*vx;
    const angularVelocity={x:b.dz*b.omega,y:Math.max(-4,Math.min(4,-torque/moment)),z:-b.dx*b.omega};
    const piece={x,y,z,sx:c.sx,sy:t,sz:c.sz,hull,section:c.section,rotation:angle,pose,
      vx,vy,vz,angularVelocity,capturedBy:b.capturedBy,
      material:b.material,color:tint[b.material]??tint.concrete,seed:(b.seed^Math.imul(i+1,733))>>>0,
      entityId:b.id,chainDepth:b.chainDepth};
    // Reserve the perimeter and vertical supports even for a thin crown.
    const share=c.area/plan.area;
    piece.massKg=Math.min(pieceProperties(piece).massKg,share*plan.massBudget);
    const ok=piece.massKg>0 && sim.debris.spawn(piece);
    if(ok){
      b.inertia*=1-piece.massKg/b.massKg;
      b.massKg-=piece.massKg;
      if(!batch) init();
      if(++moving===1) syncCaster(ctx,batch,true);
      visible++;
      batch.visible=true;
      id=batch.addInstance(batch.addGeometry(geo));
      vertices+=geo.attributes.position.count;
      batch.geometry.setDrawRange(0,vertices);
      // The vertex pool is append-only. Merge contiguous dirty ranges until
      // the renderer consumes them, including multiple simulation substeps.
      for(const attr of Object.values(batch.geometry.attributes)){
        const ranges=attr.updateRanges;
        if(ranges.length<2) continue;
        ranges[0].count=vertices*attr.itemSize-ranges[0].start;
        ranges.length=1;
      }
      batch.setColorAt(id,color.setHex(tint[b.material]??tint.concrete).multiplyScalar(plan.hot?.38:.76+.18*c.load));
      pose(axis.set(x,y,z),angle); used++;
    }
    geo.dispose();
  }
  function step(b){
    const plan=b.plate;
    if(!plan || used>=limit) return;
    if(clock!==sim.time){clock=sim.time;budget=lite?3:8;}
    while(budget>0 && used<limit && plan.next<plan.cells.length){
      const i=plan.next,c=plan.cells[i];
      if(c.at>b.t && !b.done) break;
      emit(b,c,plan,i); plan.next++; budget--;
    }
    if(plan.next===plan.cells.length)b.plate=null;
  }
  function reset(){
    if(batch){releaseCaster(ctx,batch);batch.removeFromParent();batch.material.dispose();batch.dispose();batch=null;}
    clock=-1;vertices=used=budget=moving=visible=0;
  }
  return {plan,step,reset};
}
