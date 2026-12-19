import * as THREE from 'three';
import { halfPlane } from './perwira-canal-bank.js';
import { wingRoof } from './wing-roof.js';
import { pointInPoly } from './monas-park-plan.js';
import { put3DText } from './text-3d.js';

// Colours/roof rhythms: Esri World Imagery, 2025-07-21. Names of the
// riverside outbuildings are unknown; do not infer tenants from the ministry.
export const PERWIRA_ANNEX_CURATION={
 w492891564:{h:7,st:3,own:true},w492891565:{h:7,st:3,own:true},
 w492891566:{h:3.5,st:3,own:true},w492891568:{h:3.5,st:3,own:true},
 w492891569:{h:7,st:3,own:true},w492891571:{h:7,st:3,own:true},
 w492891573:{h:10,st:3,own:true},w504920506:{h:7,st:3,own:true},
};
const schoolDepth=([x,z])=>(x-563)*.454+(z+1321)*.891;
export function perwiraSchoolWings(ring){
 // The tall mapped street wing and much lower courtyard/gallery do not
 // rise from the same eave. Trace on the concave host, never its OBB.
 return [halfPlane(ring,p=>12.2-schoolDepth(p)),halfPlane(ring,p=>schoolDepth(p)-12.2)];
}
// A flush eave has no horizontal soffit width. Do not submit zero-area
// triangles for that optional strip returned by the shared overhang builder.
function flushRoof(ring,h,rise) {
 const g=wingRoof([ring],h,rise,0),p=g.attributes.position,ids=[];
 const a=new THREE.Vector3(),ab=new THREE.Vector3(),ac=new THREE.Vector3();
 for(let i=0;i<p.count;i+=3){
  a.fromBufferAttribute(p,i);ab.fromBufferAttribute(p,i+1).sub(a);ac.fromBufferAttribute(p,i+2).sub(a);
  if(ab.cross(ac).lengthSq()>1e-10)ids.push(i,i+1,i+2);
 }
 return g.setIndex(ids);
}
export function drawPerwiraNeighbors(ctx,m) {
 const {LMK,addDet,ext,box,edges}=ctx;
 const sky=ctx.archSolidPBR(new THREE.MeshStandardMaterial({color:0x579ec3,roughness:.78}), 'prwSchoolBlue', {scale:.38,wetK:.24});
 const navy=ctx.archSolidPBR(new THREE.MeshStandardMaterial({color:0x2d5779,roughness:.72}), 'prwSchoolSkirt',{scale:.38,wetK:.22});
 const put=(mt,g,fid)=>LMK.put(mt,g,fid);
 const adjacent=Object.keys(PERWIRA_ANNEX_CURATION).map(id=>ctx.getB?.(id)).filter(Boolean);
 const facade=(ring,fid,levels,photoBlue=false)=>{
   let sign=null;
   for(const e of edges(ring,4.6)){
     const mx=(e.a[0]+e.b[0])/2, mz=(e.a[1]+e.b[1])/2;
     const out=pointInPoly(mx+e.fr.v[0]*.12,mz+e.fr.v[1]*.12,ring)?-1:1;
     if(photoBlue && schoolDepth([mx,mz])>30 && e.l>15 && e.fr.v[1]*out<-.6)sign=e;
     // A shared range wall is not a decorative glass curtain. Only exposed bays.
     const n=Math.max(1,Math.floor(e.l/4.1)),floorN=levels(mx,mz);
     for(let l=0;l<floorN;l++)for(let b=0;b<n;b++){
       const u=(b+.5)*e.l/n,base=1+l*3.34,w=Math.min(2.0,e.l/n*.55);
       const [x,z]=e.fr.P(u,.14*out);
       const [wx,wz]=e.fr.P(u,.50*out);
       if(pointInPoly(x,z,ring)||adjacent.some(b=>b.fid!==fid&&pointInPoly(wx,wz,b.ring)))continue;
       put(m.trim,box(e.fr,u,.045*out,base-.07,w+.17,1.48,.14),fid);
       put(m.glass,box(e.fr,u,.145*out,base,w,1.33,.06),fid);
       put(m.trim,box(e.fr,u,.198*out,base+.08,.055,1.16,.05),fid);
     }
   }
   if(sign){const x=(sign.a[0]+sign.b[0])/2,z=(sign.a[1]+sign.b[1])/2;
    const s=pointInPoly(x+sign.fr.v[0]*.12,z+sign.fr.v[1]*.12,ring)?-1:1,nx=sign.fr.v[0]*s,nz=sign.fr.v[1]*s;
    // School's public assembly photo shows dark letters on blue on the courtyard side.
    put3DText(LMK,m.dark,'SMP NEGERI 4 JAKARTA',x+nx*.12,3.03,z+nz*.12,nx,nz,.38,.09,fid,.07,.07);
   }
 };
 addDet('w155110690',({ring,fid})=>{
   const [front,rear]=perwiraSchoolWings(ring),H=11.5,L=3.9;
   put(navy,ext([ring],-.1,.60),fid);put(sky,ext([ring],.60,L),fid);
   if(front.length>=3){
    put(m.cream,ext([front],L,H),fid);
    put(m.clay,flushRoof(front,H,2.5),fid);
   }
   if(rear.length>=3) put(m.clay,flushRoof(rear,L,2.55),fid);
   facade(ring,fid,(x,z)=>schoolDepth([x,z])<12.1?3:1,true);
   if(ctx.FT?.[fid])ctx.FT[fid].top=14.15;
 });
 const profiles={
   w492891564:['metal',0,2], w492891565:['dark',0,2],
   w492891566:['light',.38,1],w492891568:['light',.38,1],
   w492891569:['dark',0,2],w492891571:['light',0,2],
   w492891573:['clay',2.75,2],w504920506:['brown',1.65,2],
 };
 for(const [id,[role,rise,levels]] of Object.entries(profiles)){
  addDet(id,({ring,fid})=>{
   const h=PERWIRA_ANNEX_CURATION[id].h, eave=h-Math.max(rise,.30);
   put(m.stone,ext([ring],-.08,.43),fid); put(m.cream,ext([ring],.43,eave),fid);
   if(rise>0)put(m[role],flushRoof(ring,eave,rise),fid);
   else {
    // Slab and drip edge, no arbitrary hipped roof or machinery under canopy.
    put(m[role],ext([ring],eave,eave+.30),fid);
   }
   facade(ring,fid,()=>levels);
   if(ctx.FT?.[fid])ctx.FT[fid].top=h+.14;
  });
 }
}
