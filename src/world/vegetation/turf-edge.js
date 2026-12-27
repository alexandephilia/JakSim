import * as THREE from 'three';
import {TERRAIN_MATERIALS} from '../terrain-material-registry.js';

// Tile index only for accepted zoning envelopes. Source hardscape and
// authored gardens use the terrain engine's own spatial hash.
export function lotMask(lots){
  const cells=new Map();
  for(const lot of lots??[]){
    const {cx,cz,lotW,lotD,yaw}=lot;
    if(!Number.isFinite(cx+cz+lotW+lotD+yaw)||lot.zone==='Park')continue;
    const r=Math.hypot(lotW,lotD)*.5+1;
    const box={cx,cz,w:lotW*.5,d:lotD*.5,c:Math.cos(yaw),s:Math.sin(yaw)};
    for(let i=Math.floor((cx-r)/32);i<=Math.floor((cx+r)/32);i++)
      for(let j=Math.floor((cz-r)/32);j<=Math.floor((cz+r)/32);j++){
        const k=i*65536+j;
        if(!cells.has(k))cells.set(k,[]);
        cells.get(k).push(box);
      }
  }
  return (x,z,pad)=>{
    const a=cells.get(Math.floor(x/32)*65536+Math.floor(z/32));
    if(!a)return false;
    for(const b of a){
      const dx=x-b.cx,dz=z-b.cz;
      if(Math.abs(dx*b.c-dz*b.s)<b.w+pad && Math.abs(dx*b.s+dz*b.c)<b.d+pad)return true;
    }
    return false;
  };
}

// Shared linear standard material. Reuse the renderer's geometry pipeline,
// including its city shadow, diffuse GI, fog and weather uniforms. The define
// separates the blade program from uniform architectural concrete.
export function createTurfMaterial(ctx,base){
  const {dry,damp,wet}=TERRAIN_MATERIALS.tropical_grass.roughness;
  const mat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:dry});
  mat.defines={...mat.defines,JAKSIM_TURF:1};
  mat.name='Tropical grass fringe';
  if(!ctx.patch)return mat;
  return ctx.patch(mat,base.userData.patchKey,sh=>{
    sh.vertexShader=sh.vertexShader.replace('#include <common>',`#include <common>
      varying vec3 vTurf;`).replace('#include <begin_vertex>',`#include <begin_vertex>
      vec2 rootXZ=instanceMatrix[3].xz;
      float bladeT=smoothstep(.0,.21,position.y);
      float nearFade=(1.-smoothstep(85.,255.,length(rootXZ-uCamXZ)))*smoothstep(.75,1.8,uZoom);
      float seed=fract(dot(rootXZ,vec2(.787718,.56131)));
      float presence=smoothstep(seed*.82,seed*.82+.18,nearFade);
      vec2 flow=windAt(rootXZ,uTime)+pushAt(rootXZ);
      float localWet=wetAt(rootXZ);
      vec2 bend=flow*(.018/(1.+.19*length(flow)))*bladeT*bladeT;
      vec2 axis=normalize(instanceMatrix[0].xz);
      transformed.xz+=vec2(dot(bend,axis),dot(bend,vec2(-axis.y,axis.x)));
      transformed.y-=bladeT*(dot(bend,bend)*1.6+.023*localWet);
      transformed*=presence;
      vTurf=vec3(bladeT,localWet,presence);`);
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>',`#include <common>
      varying vec3 vTurf;`).replace('#include <color_fragment>',`#include <color_fragment>
      if(vTurf.z<.999 && vTurf.z<fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837)))))discard;
      diffuseColor.rgb*=mix(.61,1.,vTurf.x)*(1.-.17*vTurf.y);`)
      .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
        float surfaceR=mix(mix(${dry},${damp},min(1.,2.*vTurf.y)),${wet},max(0.,2.*vTurf.y-1.));
        roughnessFactor=clamp(surfaceR+.05-.14*vTurf.x,.58,1.);`)
      .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
        float throughLeaf=pow(max(0.,dot(normalize(vViewPosition),-mat3(viewMatrix)*uSunDir)),2.);
        reflectedLight.directDiffuse*=1.+throughLeaf*vTurf.x*.56;
        reflectedLight.indirectDiffuse*=mix(.58,1.,vTurf.x);`);
  },{tier:'prop'});
}
