import * as THREE from 'three';

// Same 840 m block as the HI crown experiment, independent A/B switch.
export function inHIWindowTile(x,z) {
  return x >= -840 && x < 0 && z >= 840 && z < 1680;
}

// Derive from the original unindexed pane and five boxes. Keep the recessed
// glass, header, projecting sill, jamb returns and exposed end caps. The
// centre sash is shaded in pane space. Outer rails sit against the wall.
export function trimWindow(source) {
  const {position:p,normal:n}=source.attributes;
  if (source.index || p.count!==186) throw Error('HI window source layout changed');
  const keep=[];
  for(let i=0;i<p.count;i+=3){
    const part=Math.floor((i-6)/36);
    if (part===4 || n.getZ(i)<0 || (part>=2 && Math.abs(n.getY(i))>.5)) continue;
    keep.push(i,i+1,i+2);
  }
  const g=new THREE.BufferGeometry();
  for(const [key,attr] of Object.entries(source.attributes)){
    const data=new Float32Array(keep.length*attr.itemSize);
    keep.forEach((v,i)=>data.set(attr.array.subarray(v*attr.itemSize,(v+1)*attr.itemSize),i*attr.itemSize));
    g.setAttribute(key,new THREE.BufferAttribute(data,attr.itemSize));
  }
  return g;
}

// Merged walls keep the original fade threshold. The normally zero roof
// byte of glass alone carries corners 1..4, all below the roof cutoff.
export const HI_PANE_VERTEX = `
  #ifndef USE_INSTANCING
    float hiCorner = floor(aModFade.y*255.0 + .5)-1.0;
    if (hiCorner >= 0.0 && hiCorner < 4.0) {
      vPane = vec4(mod(hiCorner,2.),floor(hiCorner*.5),aOrigin.xz+vec2(13.,31.)*aOrigin.y);
    }
  #endif`;

export const HI_PANE_SURFACE = `
  if (hiPane) {
    vec2 qHi = vPane.xy;
    float pxHi = max(.0001,paneFootprint.x);
    // Analytic box coverage keeps a 40 mm sash on a unit module stable in motion.
    float sashHi = clamp((min(qHi.x+.5*pxHi,.522)-max(qHi.x-.5*pxHi,.478))/pxHi,0.,1.);
    float detailHi = 1.-smoothstep(.12,.5,max(pxHi,paneFootprint.y));
    vec2 edgeHi = min(qHi,1.-qHi);
    float contactHi = 1.-smoothstep(.0,.095,min(edgeHi.x,edgeHi.y));
    float rainHi = smoothstep(.65,.96,_wPbrB) * smoothstep(.45,.96,qHi.y);
    diffuseColor.rgb *= 1.-detailHi*(.31*contactHi+.14*rainHi*(.4+.6*_wetW));
    diffuseColor.rgb = mix(diffuseColor.rgb,vec3(.12,.135,.15)*(1.-.22*_wetW),sashHi);
    isG *= 1.-sashHi;
  }`;

// Count once at mount, including cache hits, before the CPU buffer is dropped.
export function countHIWindows(fade) {
  let count=0;
  for(let i=1;i<fade.length;i+=2) if(fade[i]===1) count++;
  return count;
}
