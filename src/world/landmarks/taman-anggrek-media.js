import * as THREE from 'three';
import { tubeBetween } from '../arch/tectonic-kernel.js';

// The exposed media skin is one installation, not a separate retail
// billboard in front of the curving centre. Sources:
// https://davysukamta.com/portfolio/mal-taman-anggrek-media-facade/
// https://standardvision.com/taman-anggrek
// https://www.mulialand.com/storage/app/media/Portfolio/Retail/Taman%20Anggrek/Compressed/Eksterior-Lobby-dropoff-Mall-Taman-Anggrek.jpg
// The facade consultant quotes a 280m run; the media designer quotes a
// longer run. Follow the mapped east arc; never rescale to either number.
const NE = [-3777,-700], SE = [-3822,-455.5];
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
export function planMtaMedia(ring){
  if(!ring||ring.length<6)return [];
  const closest=pt=>ring.reduce((best,p,i)=>distance(p,pt)<distance(ring[best],pt)?i:best,0);
  const n=ring.length,start=closest(NE),end=closest(SE);
  if(start===end||distance(ring[start],NE)>8||distance(ring[end],SE)>8)return [];
  const chain=step=>{
    const a=[];
    for(let i=start;i!==end;i=(n+i+step)%n)a.push(ring[i]);
    a.push(ring[end]);return a;
  };
  const area2=ring.reduce((a,[x,z],i)=>a+x*ring[(i+1)%n][1]-z*ring[(i+1)%n][0],0);
  const sign=area2>0?1:-1;
  const path=chain(sign); // A positive XZ boundary faces out to the right.
  const result=[];const m=path.length;
  if(m<8||path.some(([x])=>x<-3848))return [];
  // Lightly soften consecutive segments without adding spline overshoot.
  const edge=path.flatMap((b,i)=>{
    if(i===0||i===m-1)return [b];
    const a=path[i-1],c=path[i+1],k=.20;
    return [[b[0]+(a[0]-b[0])*k,b[1]+(a[1]-b[1])*k],[b[0]+(c[0]-b[0])*k,b[1]+(c[1]-b[1])*k]];
  });
  for(let i=0;i<edge.length;i++){
    if(i===0){result.push(edge[i]);continue;}
    const a=edge[i-1],b=edge[i],k=Math.ceil(distance(a,b)/4.2);
    for(let j=1;j<=k;j++)result.push([a[0]+(b[0]-a[0])*j/k,a[1]+(b[1]-a[1])*j/k]);
  }
  let s=0;
  return result.map((p,i)=>{
    const a=result[Math.max(0,i-1)],b=result[Math.min(result.length-1,i+1)],l=distance(a,b)||1;
    const normal=[(b[1]-a[1])/l,(a[0]-b[0])/l];
    if(i>0)s+=distance(result[i-1],p);
    const recess=Math.exp(-Math.pow((p[1]+542)/22,4));
    const endFade=Math.max(0,1-Math.min(s/17,(result.length-1-i)/6,1));
    const depth=4.05-1.8*recess-1.98*endFade;
    return {p,normal,s,depth,low:8.95+2.12*recess+.35*endFade,top:26.7+.66*recess-.28*endFade};
  });
}
function ribbon(plan, a, b) {
  const pos=[],uv=[],indices=[];
  for(const f of plan)for(const [j,fn] of [a,b].entries()){
    const [y,d]=fn(f);
    pos.push(f.p[0]+f.normal[0]*d,y,f.p[1]+f.normal[1]*d);uv.push(f.s,j);
  }
  for(let i=2;i<pos.length/3;i+=2)indices.push(i-2,i-1,i+1,i-2,i+1,i);
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  g.setIndex(indices);g.computeVertexNormals();return g;
}
const mount=(f,y,d)=>new THREE.Vector3(f.p[0]+f.normal[0]*d,y,f.p[1]+f.normal[1]*d);
export function buildMtaMedia(ctx, ring, fid){
  const rows=planMtaMedia(ring);
  if(rows.length<2)return null;
  const {LMK,patch,rep,scene,archSolidPBR}=ctx;
  const shell=patch(new THREE.MeshStandardMaterial({
    color:0x3b485c,roughness:.34,metalness:.44,side:THREE.FrontSide,
  }), 'mtaMediaV2', sh=>{
    const varying='#include <common>\nvarying vec2 vMtaMediaUv;';
    sh.vertexShader=rep(sh.vertexShader,'#include <common>',varying);
    sh.vertexShader=rep(sh.vertexShader,'#include <begin_vertex>','#include <begin_vertex>\nvMtaMediaUv=uv;');
    sh.fragmentShader=rep(sh.fragmentShader,'#include <common>',varying);
    sh.fragmentShader=rep(sh.fragmentShader,'#include <color_fragment>',`#include <color_fragment>
      float mtaU=vMtaMediaUv.x, mtaV=vMtaMediaUv.y;
      float mtaFinS = mtaU / 0.85;
      float mtaFin = mix(0.68, smoothstep(0.18, 0.34, abs(fract(mtaFinS) - 0.5)), 1.0 - smoothstep(0.16, 0.52, fwidth(mtaFinS)));
      float mtaBody = smoothstep(0.02, 0.04, mtaV) * (1.0 - smoothstep(0.96, 0.98, mtaV));
      float mtaW1 = sin(mtaU * 0.055 - uTime * 0.72 + sin(mtaV * 4.2 + uTime * 0.35) * 1.4);
      float mtaW2 = cos(mtaU * 0.095 + uTime * 0.48 - mtaV * 3.1);
      float mtaW3 = sin((mtaU * 0.032 + mtaV * 2.4) - uTime * 0.28);
      vec3 mtaArt = mix(srgb(vec3(0.16, 0.44, 0.96)), srgb(vec3(0.24, 0.78, 0.96)), smoothstep(-0.3, 0.6, mtaW1));
      mtaArt = mix(mtaArt, srgb(vec3(0.92, 0.32, 0.62)), smoothstep(0.28, 0.82, mtaW2) * 0.72);
      mtaArt = mix(mtaArt, srgb(vec3(0.98, 0.58, 0.38)), smoothstep(0.52, 0.92, mtaW1 * mtaW3) * 0.65);
      vec3 mtaAlu = srgb(vec3(0.26, 0.31, 0.39)) * (0.72 + 0.35 * mtaFin);
      diffuseColor.rgb = mix(mtaAlu, mix(mtaAlu, mtaArt, 0.55), mtaBody) * (0.78 + 0.22 * mtaFin);`);
    sh.fragmentShader=rep(sh.fragmentShader,'#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      float mtaEBody = smoothstep(0.025, 0.05, mtaV) * (1.0 - smoothstep(0.95, 0.975, mtaV));
      float mtaEFin = mix(0.75, smoothstep(0.14, 0.32, abs(fract(mtaU / 0.85) - 0.5)), 1.0 - smoothstep(0.16, 0.52, fwidth(mtaU / 0.85)));
      float mtaGain = mix(0.28, 1.85, smoothstep(0.04, 0.78, uNight));
      totalEmissiveRadiance += mtaArt * mtaEBody * mtaEFin * mtaGain * (1.0 - uCel * 0.45);`);
  });
  const girder=archSolidPBR(new THREE.MeshStandardMaterial({color:0xa9a5a0,roughness:.63,metalness:.25}),
    'mtaTubeV2',{scale:.4,wetK:.19});
  const cap=archSolidPBR(new THREE.MeshStandardMaterial({color:0x474341,roughness:.76,metalness:.17}),
    'mtaFoldV2',{scale:.4,wetK:.18});
  const g=ribbon(rows,f=>[f.low,f.depth],f=>[f.top,f.depth]);
  const mesh=new THREE.Mesh(g,shell);
  mesh.name='Mall Taman Anggrek • Curved media facade';
  mesh.castShadow=true;mesh.receiveShadow=true;mesh.matrixAutoUpdate=false;
  mesh.updateMatrix();mesh.userData.staticFreeze=true;scene.add(mesh);
  // Continuous folded edge, instead of dozens of overlapping rectangles at
  // corners. The soffit returns to the facade, with actual wall connections.
  const y0=f=>[f.low,f.depth], y1=f=>[f.top,f.depth];
  for(const [lo,hi] of [
    [f=>[f.low-.14,.05],y0], [y1,f=>[f.top+.09,f.depth-1.12]], [f=>[f.top+.09,f.depth-1.12],f=>[f.top+.09,.03]],
  ])LMK.put(cap,ribbon(rows,lo,hi),fid);
  // Exposed hollow-section triangles from public project photos. Shorter
  // sections in the recess leave the central canopy and lobby unobstructed.
  let last=null;
  for(const f of rows){
    if(last && f.s-last.s<7.2 && f!==rows.at(-1))continue;
    const upper=mount(f,f.top+.18,f.depth-.13),wall=mount(f,27.13,.10);
    const stem=mount(f,Math.min(28.43,f.top+1.64),.46);
    const lower=mount(f,f.low+.58,f.depth-.16),base=mount(f,f.low+1.79,.10);
    for(const [a,b,r] of [[upper,stem,.085],[stem,wall,.081],[lower,base,.069]])
      LMK.put(girder,tubeBetween(a,b,r,6),fid);
    if(last){
      LMK.put(girder,tubeBetween(mount(last,last.top+.18,last.depth-.13),upper,.083,6),fid);
      LMK.put(girder,tubeBetween(mount(last,Math.min(28.43,last.top+1.64),.46),stem,.064,6),fid);
    }
    last=f;
  }
  return mesh;
}
