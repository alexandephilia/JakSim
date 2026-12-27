import {computeWallAlignedOBB,ringSignedArea} from '../world/arch/tectonic-kernel.js';
import {structureMass} from './fracture-support.js';
import {constitutiveOf} from './multiphysics.js';

// Assemble only a failed span with a regular floor plan. Corners, atria,
// setbacks and special landmark sections stay on the polygon fracture path.
// Local +X follows the loaded edge, +Z points into the building.
export function storeyFrame(r,hit,e,top,capacity) {
  const {entity,arch,material}=r;
  if(r.state!==4 || r.lean || arch?.bespoke || arch?.ensemble || arch?.ground || arch?.snap ||
      (arch?.kind && !['block','curtain','frame','slab'].includes(arch.kind)) || e.implode || e.forceClear ||
      entity.rings.length!==1 || !(r.pitch>0) || top>entity.y1) return;
  const height=top-entity.y0, totalHeight=entity.y1-entity.y0;
  const n=top===entity.y1 && r.floors ? r.floors : Math.round(height/r.pitch);
  const pitch=height/n;
  const type=entity.rec?.typ||entity.rec?.t||'';
  const house=/^(house|rumah|kampung|hut|detached|terrace)$/i.test(type);
  if(!Number.isInteger(n) || n<1 || n>6 || pitch<2.2 || pitch>6 || n*(house?9:7)>capacity) return;
  const ring=entity.rings[0], box=computeWallAlignedOBB(ring);
  if(!box || Math.abs(ringSignedArea(ring))<.982*box.len*box.wid) return;
  const {boxCx:cx,boxCz:cz}=box;
  const across=Math.abs(box.u[0]*hit.tx+box.u[1]*hit.tz)>.707;
  let [ux,uz]=across?box.u:box.v;
  if((cx-hit.x)*-uz+(cz-hit.z)*ux<0){ux=-ux;uz=-uz;}
  const width=across?box.len:box.wid,depth=across?box.wid:box.len;
  if(Math.min(width,depth)<3 || Math.max(width,depth)>17) return;
  const angle=-Math.atan2(uz,ux);
  const half=width/2, back=depth/2;
  const mass=r.massKg ? r.massKg*height/totalHeight : structureMass(entity,material,n);
  const parts=[],bonds=[];
  const hot=!!e.thermalFailure, quake=!!e.quake;
  const strength=Math.min(1.5,Math.max(.1,r.pressure||r.demand||.35));
  const mat=constitutiveOf(material);
  const wall=material==='timber'?.105:.18;
  const slab=material==='timber'?.12:material==='steel'?.15:.21;
  const frontHeight=(pitch-slab)*.37;
  const seam=Math.max(-width*.22,Math.min(width*.22,((hit.x-cx)*ux+(hit.z-cz)*uz)*.64));
  const point=(x,y,z)=>({x:cx+ux*x-uz*z,y,z:cz+uz*x+ux*z});
  const layers=[];
  for(let level=0;level<n;level++){
    const y=entity.y0+level*pitch, h=pitch-slab;
    const elevation=(level+.5)/n;
    const reaction=quake?Math.cos(elevation*2.6+(e.time||0)*5.6):1;
    const start=parts.length;
    let total=0;
    function add(role,x,dy,z,sx,sy,sz,substance,color){
      const p=point(x,y+dy,z);
      const distance=Math.hypot(p.x-hit.x,p.z-hit.z,p.y-(e.y??entity.y0));
      const exposure=1/(1+distance/Math.max(width,depth));
      const m=sx*sy*sz*constitutiveOf(substance).density;
      const glass=role==='glass';
      const speed=quake?reaction*strength*(.6+elevation)*2.2:0;
      // The connection releases about the panel's edge. Gravity remains
      // entirely with Rapier. A fire has no outward pressure pulse.
      const bend=(hot?.14:quake?.35:strength)*exposure;
      const rate=role==='deck'?Math.sign(x-seam)*bend*.68:(glass?2.8:1)*bend;
      const out=quake && role==='side'?Math.sign(x)*bend:0;
      const part={...p,role,level,entityId:r.id,seed:(r.seed^Math.imul(parts.length+1,7919))>>>0,
        sx,sy,sz,angle,color,material:substance,massKg:m,chainDepth:e.chainDepth||0,
        vx:r.dx*speed+ux*out,vy:0,vz:r.dz*speed+uz*out,
        angularVelocity:{x:r.dz*rate,y:0,z:-r.dx*rate},exposure};
      total+=m;parts.push(part);
      return parts.length-1;
    }
    const axes=[];
    for(const sign of [-1,1]){
      const span=half-sign*seam;
      const deck=add('deck',(seam+sign*half)/2,pitch-slab/2,0,span-.012,slab,depth,material,
        level===n-1?0x89847c:0xafa79a);
      const side=add('side',sign*(half-wall/2),h/2,0,wall,h-.018,depth-2*wall,material,
        material==='masonry'?0xab7052:0xa89f91);
      axes.push({deck,side});
    }
    add('rear',0,h/2,back-wall/2,width,h-.018,wall,material,0x938677);
    add('sill',0,frontHeight/2,-back+wall/2,width,frontHeight-.018,wall,material,0xada394);
    // A close hit to a glazed frontage splits the loaded pane at the
    // projected contact. Preserve coverage, thickness and total glass mass.
    const split=!house && r.facing==='glass' && !hot && strength>=.4 &&
      Math.abs(y+h*.7-(e.y??entity.y0))<pitch*1.5 && parts.length+2+(n-level-1)*7<=capacity;
    const glassHalf=house?width*.23:half-.06;
    if(house){
      const jamb=half-glassHalf;
      for(const sign of [-1,1])add('jamb',sign*(half-jamb*.5),(h+frontHeight)/2,-back+wall/2,
        jamb-.012,h-frontHeight-.025,wall,material,0xada394);
    }
    const boundaries=split?[-glassHalf,seam,glassHalf]:[-glassHalf,glassHalf];
    for(let i=1;i<boundaries.length;i++){
      const x=(boundaries[i-1]+boundaries[i])*.5;
      const pane=add('glass',x,(h+frontHeight)/2,-back+.04,boundaries[i]-boundaries[i-1],
        h-frontHeight-.025,.024,'glass',0x7397a6);
      if(split)parts[pane].angularVelocity.y=Math.sign(x-seam)*strength*2.4;
    }
    const projectedWidth=depth*Math.abs(r.dx*ux+r.dz*uz)+width*Math.abs(r.dz*ux-r.dx*uz);
    const floorImpulse=strength*projectedWidth*pitch*(e.nuclear?2310:1650);
    let weight=0;
    for(let i=start;i<parts.length;i++){
      const p=parts[i];
      p.massKg*=mass/(n*total);
      p.face=p.sy*(p.sz*Math.abs(r.dx*ux+r.dz*uz)+p.sx*Math.abs(r.dz*ux-r.dx*uz));
      weight+=p.face;
    }
    // The diaphragm carries part of the facade load to the deck and
    // parallel walls. Share one projected impulse across the whole storey.
    if(!hot && !quake){
      for(let i=start;i<parts.length;i++){
        const p=parts[i];
        const impulse=floorImpulse*p.exposure*(.55*p.face/Math.max(weight,.001)+.45*p.massKg*n/mass);
        const speed=Math.min(24,impulse/p.massKg);
        const out=p.role==='side'?Math.sign((p.x-cx)*ux+(p.z-cz)*uz)*speed*.6:0;
        p.vx=r.dx*speed+ux*out;
        p.vz=r.dz*speed+uz*out;
        if(r.excavated && level===0 && (p.role==='side'||p.role==='rear'||p.role==='sill')){
          const x=p.x-e.x,z=p.z-e.z,d=Math.hypot(x,z);
          const eject=Math.sqrt(2*9.81*Math.max(0,(e.crater||0)-d))*strength;
          p.vx+=eject*x/Math.max(1,d);
          p.vz+=eject*z/Math.max(1,d);
          p.vy=eject*.35;
        }
      }
    }
    const mask=r.graph?.masks?.[level]??0;
    const live=(mask&1)+((mask>>1)&1)+((mask>>2)&1)+((mask>>3)&1);
    const lower=layers[level-1];
    const share={remaining:2,load:(n-level)/n,failed:0,below:lower?.share};
    layers.push({axes,share});
    const heatLoss=hot?Math.max(0,1-Math.abs(y+h*.5-(e.y??y))/pitch):0;
    for(let j=0;j<2;j++){
      const {deck,side}=axes[j];
      const x=(j?1:-1)*(half-wall/2);
      const capacity=(.52+.55*mat.ductility+.085*live)*(1-.35*parts[side].exposure)*(1-.46*heatLoss);
      // The wall bears on the deck below. This foot joint is distinct
      // from the head joint so a wall can hinge before it tears free.
      if(lower)bonds.push({a:side,b:lower.axes[j].deck,anchor:point(x,y,0),
        capacity:capacity*1.18,share,level,foot:true});
      bonds.push({a:deck,b:side,anchor:point(x,y+h,0),capacity,share,level});
    }
    // A yielding joint along the floor seam lets the two halves rotate
    // independently. Once an edge lets go, the other edge takes its load.
    bonds.push({a:axes[0].deck,b:axes[1].deck,anchor:point(seam,y+h+slab/2,0),
      capacity:.9+mat.ductility,level,share,seam:true});
  }
  return {parts,bonds,floors:n,mass,drive:hot?.48:quake?.62:strength};
}

// Fixed-step fatigue in gameplay units. Each bond accumulates relative
// motion and carried load. Re-evaluate survivors on the following tick.
export function failedBond(link,dt){
  const {bond,a,b}=link;
  if(!a.body || !b.body || !link.joint.isValid() || a.contacts || b.contacts)return true;
  const {share,capacity,seam}=bond;
  const v=a.body.linvel(), w=b.body.linvel();
  const av=a.body.angvel(), bv=b.body.angvel();
  const slip=Math.hypot(v.x-w.x,v.y-w.y,v.z-w.z);
  const twist=Math.hypot(av.x-bv.x,av.y-bv.y,av.z-bv.z);
  const beneath=share.below?.failed||0;
  const load=share.load*(seam?share.failed:2/Math.max(1,share.remaining))
    + beneath*(bond.foot?.7:.24);
  const stress=(link.drive+.38*load+.15*slip+.22*twist)/capacity;
  link.fatigue+=dt*stress*stress;
  return link.fatigue>=1 || stress>4;
}

// Secondary glazing failure. Split the actual pane in local coordinates.
// Each shard keeps v + ω × r, with equal and opposite separation impulses.
export function splitGlazing(p,velocity,spin,delta){
  const w=p.scale.x,h=p.scale.y,depth=p.scale.z;
  const cols=Math.max(2,Math.min(5,Math.ceil(w/1.8)));
  const parts=[];
  const a=p.rot;
  const kick=Math.min(1.8,delta*.12);
  for(let i=0;i<cols;i++){
    const cut=.28+.44*((Math.imul(p.seed^(i+1),2654435761)>>>0)/4294967296);
    const x=w*((i+.5)/cols-.5);
    for(let j=0;j<2;j++){
      const fraction=j?1-cut:cut;
      const y=h*(j?cut:cut-1)*.5;
      const offset=p.pos.clone().set(x,y,0).applyQuaternion(a);
      const v=offset.clone().crossVectors(spin,offset).add(velocity);
      const dv=offset.clone().set(0,0,kick*(j?cut:cut-1)).applyQuaternion(a);
      v.add(dv);
      const centre=offset.add(p.pos);
      parts.push({x:centre.x,y:centre.y,z:centre.z,rotation:a,angularVelocity:spin,
        vx:v.x,vy:v.y,vz:v.z,sx:w/cols-.006,sy:h*fraction-.006,sz:depth,
        material:'glass',role:'shard',level:p.level,color:p.color,massKg:p.massKg*fraction/cols,
        seed:(p.seed^Math.imul(parts.length+1,131071))>>>0,entityId:p.entityId,
        capturedBy:p.capturedBy,chainDepth:p.chainDepth,preferRigid:true});
    }
  }
  return parts;
}
