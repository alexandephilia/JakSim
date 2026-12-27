// Offline only. Inputs and licence in public/assets/ground/CREDITS.txt.
import {execFileSync} from 'node:child_process';
import {join} from 'node:path';
import {buildHardscapePBRBuffers} from '../src/world/hardscape-pbr-tex.js';

const dir=process.argv[2];
if(!dir) throw Error('Pass the directory with the 1k Poly Haven JPGs');
const size=512, pixels=size*size;
const {albedo,data}=buildHardscapePBRBuffers(size);
function read(asset,kind){
  const path=join(dir,asset+'_'+kind+'_1k.jpg');
  const bytes=execFileSync('magick',[path,'-depth','8','rgb:-'],{maxBuffer:4<<20});
  if(bytes.length!==1024*1024*3)throw Error('Expecting 1024x1024 '+path);
  return bytes;
}
const clamp=v=>Math.max(0,Math.min(255,Math.round(v)));
for(const [asset,layer] of [['asphalt_02',0],['concrete_pavement',2]]){
  const maps=['diff','disp','rough','ao'].map(k=>read(asset,k));
  const fields=Array.from({length:6},()=>new Float32Array(pixels));
  const means=new Float64Array(6),weights=new Float32Array(pixels);
  // Crop inside individual pavers. Road damage and joint placement belong to the street shader.
  for(let i=0;i<pixels;i++){
    const u=i%size/size,v=Math.floor(i/size)/size;
    const x=layer?u*6:u,y=layer?v*6:v;
    const a=x%1,b=y%1,row=Math.floor(y);
    const sx=layer?((Math.floor(x)+(1-row%2))*1024/6+16+a*137)%1024:164+a*436;
    const sy=layer?row*1024/6+16+b*137:92+b*548;
    const p=(Math.floor(sy)*1024+Math.floor(sx))*3;
    weights[i]=.8*Math.min(1,Math.min(a,1-a,b,1-b)*(layer?9:24));
    for(let j=0;j<6;j++){
      const value=j<3?maps[0][p+j]:maps[j-2][p];
      fields[j][i]=value;
      means[j]+=value/pixels;
    }
  }
  for(let i=0;i<pixels;i++)for(let j=0;j<6;j++){
    const out=j<3?albedo:data, idx=(layer*pixels+i)*4+j%3;
    // Keep the calibrated linear-light response. Retain some procedural pores at every scale.
    const gain=j<3?Math.min(3,196/Math.max(1,means[j])):1;
    const base=layer===2 ? out[idx] : [199,199,199,128,211,223][j];
    const target=base+gain*(fields[j][i]-means[j]);
    out[idx]=clamp(out[idx]+weights[i]*(target-out[idx]));
  }
}
for(const [name,buf] of [['albedo',albedo],['data',data]]){
  // The GPU reads RGB only. Avoid alpha premultiplication when decoding packed physical channels.
  const rgb=Buffer.alloc(pixels*4*3);
  for(let p=0;p<pixels*4;p++) for(let c=0;c<3;c++)rgb[p*3+c]=buf[p*4+c];
  execFileSync('magick',['-size','512x2048','-depth','8','rgb:-',...(name==='data'?['-define','webp:lossless=true']:['-quality','94']),
    'public/assets/ground/hardscape_'+name+'.webp'],{input:rgb});
}
