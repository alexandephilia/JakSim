import * as THREE from 'three';
import { tubeBetween } from '../arch/tectonic-kernel.js';
import { MTA_WALK_PATH } from '../streetscape/mta-access.js';
import { buildMtaSign } from './taman-anggrek-sign.js';

// Main concave entrance under the name, not the flat portico at the bend.
// Mulia Land lobby drop-off photo: shallow dipping eave, exposed triangular
// truss, banded stone sides. Supplied night aerial: wide, gridded glass fan.
// Dimensions inferred from sign/roof proportions and the mapped car path.
// Coordinates are stations along the outer gutter, north to south.
const lipX = [-3825.5,-3827.7,-3829.45,-3830.9,-3832.1,-3833.1,-3833.95,
  -3834.3,-3834.08,-3833.46,-3832.3,-3830.55,-3828.1,-3825.7];
const sections = [0,.23,.49,.75,1];
function frontAt(ring,z) {
  let x=-Infinity;
  for (let i=0;i<ring.length;i++) {
    const [x0,z0]=ring[i],[x1,z1]=ring[(i+1)%ring.length];
    if ((z0>z)!==(z1>z)) x=Math.max(x,x0+(z-z0)*(x1-x0)/(z1-z0));
  }
  return x;
}
export function mtaLobbyRibs(ring) {
  const rows=[];
  for(let i=0;i<=2*(lipX.length-1);i++){
    const z=-562+i*2, j=Math.floor(i/2);
    const x=i%2?(lipX[j]+lipX[j+1])/2:lipX[j];
    // Land in the recessed (.992 scale) mezzanine wall; spread
    // the roots so the glass grids converge toward the curved island.
    const station=z+.12*(z+536);
    const corner=ring.find(([u,v])=>Math.abs(v-station)<1.08&&u> -3850);
    const rootZ=corner?.[1]??station,rootX=frontAt(ring,rootZ)-.018;
    if(!Number.isFinite(rootX)||x-rootX<4||x-rootX>16)return [];
    const rise=Math.pow((z+536)/26,2);
    rows.push(sections.map(t=>[
      rootX+(x-rootX)*t,8.15+.42*rise-(2.15-.74*rise)*t-.28*Math.sin(t*Math.PI),rootZ+(z-rootZ)*t,
    ]));
  }
  return rows;
}

function lobbyDoors(ctx,fid,ring,{silver,stone}) {
  const {LMK,box,w1SkyGlass,w1Bronze,matAndesite,lbGlow}=ctx;
  // Project the actual end of the walk onto the glazed bay, so it finishes
  // at the middle sliding pair rather than at a jamb or in the plinth.
  const [x,z]=MTA_WALK_PATH.at(-1);
  const yaw=Math.atan2(-2,frontAt(ring,z-1)-frontAt(ring,z+1));
  const [nx,nz]=[-Math.sin(yaw),Math.cos(yaw)];
  const setback=(x-frontAt(ring,z))*nx;
  const f=ctx.LK.frame(x-nx*setback,z-nz*setback,yaw);
  const put=(mat,u,v,y,w,h,d)=>LMK.put(mat,box(f,u,v,y,w,h,d),fid);
  put(stone,0,.55,.143,8.74,.081,1.30);
  for(const u of [-3.6,0,3.6]) {
    for(const s of [-1,1]){
      put(w1SkyGlass,u+s*.869,.237,.438,1.537,2.87,.157);
      put(w1Bronze,u+s*.869,.267,.205,1.537,.24,.204);
    }
    put(silver,u,.288,.218,.216,3.125,.176);
    put(w1SkyGlass,u,.165,3.54,3.29,1.82,.16);
  }
  for(const u of [-5.4,-1.8,1.8,5.4]) put(w1Bronze,u,.235,.126,.245,5.31,.29);
  put(matAndesite,0,.212,3.28,11.2,.28,.67);
  put(lbGlow,0,.592,3.404,10.78,.089,.116);
  put(w1Bronze,0,.22,5.33,11.22,.25,.53);
}

const below=([x,y,z],d)=>[x,y-d,z];
// Glass sits between the ribs. A thin closed pane leaves a real rebate under
// its perimeter rather than intersecting every beam with a single plane.
function pane(points,radii,quad) {
  const bottom=[];
  const top=points.map((p,i)=>{
    const f=new THREE.Vector3(...points[(i+1)%4]).sub(new THREE.Vector3(...p)).normalize();
    const b=new THREE.Vector3(...points[(i+3)%4]).sub(new THREE.Vector3(...p)).normalize();
    const n=new THREE.Vector3().crossVectors(f,b),sin=n.length();
    const inset=new THREE.Vector3(...p)
      .addScaledVector(f,radii[(i+3)%4]/sin)
      .addScaledVector(b,radii[i]/sin);
    bottom.push(inset.clone().addScaledVector(n,-.063/sin).toArray());
    return inset.toArray();
  });
  const faces=[...quad(...top),...quad(...bottom.slice().reverse())];
  for(let i=0;i<4;i++) {
    const j=(i+1)%4;
    faces.push(...quad(top[i],bottom[i],bottom[j],top[j]));
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(faces.flat(),3));
  g.computeVertexNormals();
  return g;
}
export function buildMtaLobby(ctx,ring,upperRing,fid,frontage,m) {
  const {LMK,cyl,quad,w1Bronze,w1Champ,matAndesite,lbGlow,patch,rep}=ctx;
  buildMtaSign(ctx,fid);
  const rows=mtaLobbyRibs(upperRing);
  if(!rows.length)return;
  lobbyDoors(ctx,fid,ring,m);
  // Reserve the canopy and a little crown clearance in the scatter pass.
  // Group four bays at a time; keep the authored island palm positions.
  const noTrees=(ctx.CUSTOM_NO_TREE_RECTS ||= []);
  for(let i=0;i<rows.length-1;i+=4) {
    const group=rows.slice(i,i+5);
    const z0=group[0].at(-1)[2]-.12,z1=group.at(-1).at(-1)[2]+.12;
    const edge=Math.max(...group.map(r=>r.at(-1)[0]))+2.4;
    const palms=frontage.palms.filter(([,z])=>z>z0&&z<z1);
    noTrees.push([Math.min(...group.map(r=>r[0][0])),Math.min(edge,...palms.map(([x])=>x-.28)),z0,z1]);
  }
  const glass=patch(new THREE.MeshStandardMaterial({
    color:0x788481,metalness:.26,roughness:.29,
  }),'mtaEntranceGlass',sh=>{
    sh.fragmentShader=rep(sh.fragmentShader,'#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      float mtaFalloff = smoothstep(5.8,8.1,vWPos.y);
      totalEmissiveRadiance += mix(vec3(.89,.466,.17),vec3(.46,.183,.048),mtaFalloff) * smoothstep(.12,.86,uNight);`);
  });
  // The pane rebate must not open a hole when the detail bucket fades.
  const beam=(mat,a,b,r)=>LMK.put(mat,tubeBetween(a,b,r,6),fid,{keepMacro:r>=.074});
  const ribRadius=i=>i%4===2 ? .135 : .074;
  const purlinRadius=j=>j===0 ? 0 : j===4 ? .15 : .074;
  for(const [i,r] of rows.entries()) {
    const a=r.at(-1), heavy=i%4===2;
    for(let j=1;j<r.length;j++) {
      beam(heavy?w1Bronze:m.silver,r[j-1],r[j],ribRadius(i));
    }
    if(i) {
      const prev=rows[i-1],b=prev.at(-1);
      for(let j=1;j<r.length;j++) {
        const margin=[purlinRadius(j-1),ribRadius(i),purlinRadius(j),ribRadius(i-1)];
        LMK.put(glass,pane([prev[j-1],r[j-1],r[j],prev[j]],margin,quad),fid,{keepMacro:true});
        beam(j===4?w1Bronze:m.silver,prev[j],r[j],purlinRadius(j));
      }
      // Continuous return + alternating triangulated web below the gutter.
      const mid=below(a.map((v,k)=>(v+b[k])*.5),.56);
      beam(m.silver,below(b,.56),below(a,.56),.103);
      beam(w1Bronze,b,mid,.061);
      beam(w1Bronze,mid,a,.061);
      beam(lbGlow,below(b,.732),below(a,.732),.064);
    }
    if(heavy){
      // Support from the outer kerb only. The ground plan includes all
      // real drive, service, footway and building boundaries, not only cars.
      const [x,y,z]=a;
      if(!frontage.free(x,z,.65))continue;
      LMK.put(matAndesite,cyl(x,z,.12,.53,.42,.36,10),fid);
      LMK.put(w1Champ,cyl(x,z,.61,y-1.36,.263,.225,12),fid);
      LMK.put(m.silver,cyl(x,z,y-.80,.31,.25,.43,12),fid);
      beam(w1Bronze,[x,y-1.4,z],below(r[3],.09),.099);
    }
  }
}
