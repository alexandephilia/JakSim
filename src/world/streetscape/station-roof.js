import { BufferAttribute } from 'three';
import { stampDamageOwners } from '../../disaster/damage-gpu.js';

// Keep the concourse, platforms, columns and detachable roof on the same
// feature in colour, shadow, fracture and ghost passes, including mobile.
export function bindStationBatch(geometry, fid) {
  geometry.userData.fid = fid;
  stampDamageOwners(geometry, [geometry]);
  return geometry;
}

// Compile sheet coordinates in metres, following the slope of each hip.
// The third component marks a surface role, never inferred from lit pixels.
export function stationFinish(g, frame, hex) {
  const p=g.attributes.position, n=g.attributes.normal;
  const attr=new Float32Array(3*p.count);
  const role=hex===0xb56045 || hex===0xa35a44 || hex===0x974632 ? 1 :
    hex===0x263249 ? 2 : hex===0xc7c4ae || hex===0x70788c ? 3 : 0;
  if(frame) for(let i=0;i<p.count;i++){
    const nx=n.getX(i), nz=n.getZ(i), ny=n.getY(i);
    const u=nx*frame.tx+nz*frame.tz, v=nz*frame.tx-nx*frame.tz;
    const [x,z]=frame.UV(p.getX(i),p.getZ(i));
    const along=Math.abs(u)>Math.abs(v);
    attr[i*3]=along?z:x;
    attr[i*3+1]=(along?x:z)*ny-p.getY(i)*(along?u:v);
    attr[i*3+2]=role===1 && ny<0.3 ? 0 : role;
  }
  g.setAttribute('aStationFinish',new BufferAttribute(attr,3));
  return g;
}

export function patchStationRoof(sh) {
  sh.vertexShader=sh.vertexShader.replace('#include <common>',`#include <common>
    attribute vec3 aStationFinish;
    varying vec3 vStationFinish;`).replace('#include <begin_vertex>',`#include <begin_vertex>
    vStationFinish = aStationFinish;`);
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>',`#include <common>
    varying vec3 vStationFinish;`).replace('#include <color_fragment>',`#include <color_fragment>
    // Keep train station roofs solid/opaque at all zoom levels (zoom-in cutaway disabled).
    vec2 tileUV = vStationFinish.xy / vec2(0.32,0.41);
    vec2 pixel = fwidth(tileUV);
    float skin = vStationFinish.z;
    float clay = float(abs(skin-1.0)<0.5);
    float solar = float(abs(skin-2.0)<0.5);
    float trim = float(abs(skin-3.0)<0.5);
    float detail = 1.0-smoothstep(0.32,0.95,max(pixel.x,pixel.y));
    vec2 edge = abs(fract(tileUV)-0.5);
    vec2 grout = smoothstep(vec2(0.38),vec2(0.50)+pixel*0.4,edge);
    float courses = max(grout.x*0.65,grout.y)*detail;
    diffuseColor.rgb *= 1.0 - clay*(0.12+0.25*courses) - trim*0.14;
    `).replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
    roughnessFactor = clamp(roughnessFactor + clay*(0.32 + courses*0.07) - solar*0.19,0.17,0.96);
    `).replace('#include <metalnessmap_fragment>',`#include <metalnessmap_fragment>
    metalnessFactor = 0.04 + 0.62*trim;
    `).replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
    vec3 roofNormal = inverseTransformDirection(normal,viewMatrix);
    float underLight = smoothstep(0.35,0.82,-roofNormal.y);
    totalEmissiveRadiance += diffuseColor.rgb * max(uNight,uStormDark*0.90)
      * (0.035 + 1.45*underLight) * (1.0-solar) * vec3(1.0,0.92,0.76);`);
}
