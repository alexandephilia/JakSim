// Run from repository root with Node and ImageMagick 7. No browser/GPU needed.
import { execFileSync } from 'node:child_process';
import { Vector3 } from 'three';
import { loadTreeGenerators } from './tree-models.mjs';
import { crownBasis, VIEWS, SIZE, ATLAS, PAD } from '../src/world/vegetation/crown-impostor.js';

const { SPEC, genTree } = loadTreeGenerators();
const dir = 'public/assets/vegetation/';
const tex = execFileSync('magick', [dir+'foliage-atlas.webp','-flip','-depth','8','rgba:-'], {maxBuffer:8<<20});
if (SPEC.length !== 16 || tex.length !== 1024*1024*4) throw Error('Unexpected foliage layout');
const ss = 3, side = ss*SIZE, half = ATLAS*ATLAS*4;
const out = Buffer.alloc(2*half), samples = new Float32Array(side*side*8);
const clip = x => Math.min(1023, Math.max(0,Math.floor(1024*x)));
function triangle(a,b,c) {
  const det=(b.y-c.y)*(a.x-c.x)+(c.x-b.x)*(a.y-c.y);
  if (Math.abs(det)<1e-7) return;
  for(let y=Math.floor(Math.min(a.y,b.y,c.y));y<Math.max(a.y,b.y,c.y);y++){
    for(let x=Math.floor(Math.min(a.x,b.x,c.x));x<Math.max(a.x,b.x,c.x);x++){
      const dx=x+.5-c.x, dy=y+.5-c.y;
      const u=((b.y-c.y)*dx+(c.x-b.x)*dy)/det;
      const v=((c.y-a.y)*dx+(a.x-c.x)*dy)/det, w=1-u-v;
      if (Math.min(u,v,w)<0) continue;
      const k=8*(x+y*side), depth=255*(a.d*u+b.d*v+c.d*w);
      if (depth<=samples[k+7]) continue;
      const t=4*(clip(a.s*u+b.s*v+c.s*w)+1024*clip(a.t*u+b.t*v+c.t*w));
      if(tex[t+3]<100) continue;
      const n=a.n.clone().multiplyScalar(u).addScaledVector(b.n,v).addScaledVector(c.n,w).normalize();
      for(let q=0;q<3;q++){
        const tint=a.rgb[q]*u+b.rgb[q]*v+c.rgb[q]*w;
        samples[k+q]=Math.min(255,tex[t+q]*Math.pow(Math.max(0,tint),1/2.2));
        samples[k+4+q]=127.5*(1+n.getComponent(q));
      }
      samples[k+3]=255;
      samples[k+7]=depth;
    }
  }
}
function frame(leaf,sp,i,j) {
  const {eye,right,up}=crownBasis(i,j), {center,radius}=leaf.boundingSphere;
  const {position,normal,color,uv}=leaf.attributes;
  const vertices=Array.from({length:position.count},(_,k)=>{
    const p=new Vector3().fromBufferAttribute(position,k).sub(center).divideScalar(radius);
    const project=axis=>side/2+ss*(SIZE/2-PAD)*p.dot(axis);
    return {x:project(right),y:project(up),d:.5+.5*p.dot(eye),s:uv.getX(k),t:uv.getY(k),
      n:new Vector3().fromBufferAttribute(normal,k),rgb:new Vector3().fromBufferAttribute(color,k).toArray()};
  });
  samples.fill(0);
  const ids=leaf.index.array;
  for(let k=0;k<ids.length;k+=3) triangle(vertices[ids[k]],vertices[ids[k+1]],vertices[ids[k+2]]);
  let coverage=0;
  for(let y=0;y<SIZE;y++) for(let x=0;x<SIZE;x++){
    const o=4*((Math.floor(sp/4)*VIEWS*SIZE+j*SIZE+y)*ATLAS+sp%4*VIEWS*SIZE+i*SIZE+x);
    for(let q=0;q<8;q++){
      let sum=0;
      for(let dy=0;dy<ss;dy++) for(let dx=0;dx<ss;dx++)
        sum+=samples[8*((y*ss+dy)*side+x*ss+dx)+q];
      out[o+(q>=4?half:0)+q%4]=Math.round(sum/(ss*ss));
    }
    coverage+=out[o+3];
  }
  if (!coverage) throw Error('Empty view '+[sp,i,j]);
  // Simulate aligned box-filter mip texels. An entire view below the cutout
  // threshold would lose its crown even before camera motion or subpixel jitter.
  const origin=4*((Math.floor(sp/4)*VIEWS+j)*SIZE*ATLAS+(sp%4*VIEWS+i)*SIZE);
  for (const stride of [1,2,4]) {
    let peak=0;
    for(let y=PAD;y<SIZE-PAD;y+=stride) for(let x=PAD;x<SIZE-PAD;x+=stride) {
      let total=0;
      for(let r=0;r<stride;r++) for(let c=0;c<stride;c++)
        total+=out[origin+4*((y+r)*ATLAS+x+c)+3];
      peak=Math.max(peak,total/(255*stride*stride));
    }
    if (peak<(stride === 4 ? .24 : .44)) throw Error('Invisible mip '+[sp,i,j,stride]);
  }
}
for(const [sp,s] of SPEC.entries()){
  const {leaf}=genTree(s,sp*101+1,1);
  for(let i=0;i<VIEWS;i++) for(let j=0;j<VIEWS;j++) frame(leaf,sp,i,j);
}
execFileSync('magick',['-size',ATLAS+'x'+2*ATLAS,'-depth','8','rgba:-','-flip','-strip',
  '-define','png:color-type=6','-define','png:exclude-chunk=date,time',dir+'hi-crowns.png'],{input:out});
