import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { lateralLensFringeGLSL, useLateralLensFringe } from '../src/post/lens-fringe.js';

test('lateral lens fringe is absent on light/software profiles and follows the existing active tilt lens', () => {
  const cfg = { bokehMode: 'full' };
  const gpu = { tier: 3 };
  assert.equal(useLateralLensFringe(cfg, gpu, false), true);
  for (const override of [{bokehMode:'lite'}, {bokehMode:'off'}, {fastMobile:true}, {mobileShader:true}]) {
    assert.equal(useLateralLensFringe({...cfg,...override}, gpu, false), false);
  }
  for (const override of [{tier:0}, {tier:1}, {isIOS:true}, {isSoftware:true}]) {
    assert.equal(useLateralLensFringe(cfg, {...gpu,...override}, false), false);
  }
  assert.equal(useLateralLensFringe(cfg, gpu, true), false);
  const code=readFileSync(new URL('../src/post/pipeline.js',import.meta.url),'utf8');
  assert.equal(code.match(/applyLateralLensFringe\(/g)?.length,1);
  assert.match(code,/if \(uBokehOn > 0\.5 && uStr > 0\.001 && rW > 0\.01\) \{\s*hdr0 = applyLateralLensFringe/);
  assert.match(code,/GRADE\.uniforms\.uBokehOn = bokehPass\.uBokehOn;/);
  assert.ok(code.indexOf('hdr0 = applyLateralLensFringe') < code.indexOf('DEPTH-AWARE LINEAR HDR OPTICAL BOKEH COMPOSITE'));
});

test('real GL reads a faint stable chromatic edge without a duplicate sign or border streak', {skip: !process.env.JAKSIM_GL_TEST}, async () => {
  const { chromium } = await import('playwright');
  const angle = process.env.JAKSIM_GL_ANGLE || 'metal';
  const browser = await chromium.launch({channel:'chrome',headless:true,
    args:[`--use-angle=${angle}`,'--enable-gpu','--ignore-gpu-blocklist']});
  try {
    const page=await browser.newPage({viewport:{width:640,height:360}});
    const data=await page.evaluate(fragment=>{
      const w=256,h=144,xs=[128,231], c=document.createElement('canvas');c.width=w;c.height=h;
      const gl=c.getContext('webgl2',{antialias:false});
      const prog=gl.createProgram();
      function attach(type,src) {
        const sh=gl.createShader(type); gl.shaderSource(sh,'#version 300 es\n'+src);gl.compileShader(sh);
        if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));
        gl.attachShader(prog,sh);
      }
      attach(gl.VERTEX_SHADER,'void main(){gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0.,1.);}');
      attach(gl.FRAGMENT_SHADER,`precision highp float;
      #define texture2D texture
      uniform sampler2D img;
      uniform vec2 uRes;
      uniform float phase, strength;
      out vec4 outColor;
      ${fragment}
      void main(){
        vec2 vp=1.0/uRes;
        vec2 uv=gl_FragCoord.xy*vp;
        vec2 su=clamp(uv+vec2(phase*vp.x,0.),vp*0.5,1.-vp*0.5);
        vec3 x0=texture(img,su).rgb;
        outColor=vec4(applyLateralLensFringe(img,x0,su,uv,vp,strength),1.);
      }`);
      gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));
      gl.useProgram(prog);gl.disable(gl.DITHER);
      gl.uniform2f(gl.getUniformLocation(prog,'uRes'),w,h);
      const txt=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,txt);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
      const bytes=new Uint8Array(w*h*4);
      for(let j=0;j<h;j++)for(let i=0;i<w;i++){
        const value=xs.includes(i)||i===0||i===w-1?238:36;
        bytes.set([value,value,value,255],(j*w+i)*4);
      }
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,bytes);
      const snapshot=(on,t)=>{
        gl.uniform1f(gl.getUniformLocation(prog,'strength'),on);
        gl.uniform1f(gl.getUniformLocation(prog,'phase'),t);
        gl.drawArrays(gl.TRIANGLES,0,3);
        const result=new Uint8Array(w*h*4); gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,result);
        const p=(x,y)=>Array.from(result.slice((y*w+x)*4,(y*w+x)*4+3));
        return {center:[127,128,129].map(x=>p(x,72)),edge:[229,230,231,232,233].map(x=>p(x,18)),
          border:[p(0,9),p(w-1,h-9)]};
      };
      const a=snapshot(0,0),b=snapshot(1,0);
      const movement=Array.from({length:9},(_,i)=>{
        const a=snapshot(0,i/8),b=snapshot(1,i/8);
        return b.edge.flatMap((v,i)=>v.map((c,j)=>c-a.edge[i][j]));
      });
      const ext=gl.getExtension('WEBGL_debug_renderer_info');
      return {a,b,movement,gl:gl.getError(),lost:gl.isContextLost(),hardware:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'unknown'};
    },lateralLensFringeGLSL);
    assert.deepEqual(data.a.center,data.b.center);
    assert.deepEqual(data.a.border,data.b.border);
    assert.deepEqual(data.a.edge[0],data.b.edge[0]);
    assert.deepEqual(data.a.edge[4],data.b.edge[4]);
    assert.notDeepEqual(data.a.edge[1],data.b.edge[1]);
    assert.deepEqual(data.a.edge.map(x=>x[1]),data.b.edge.map(x=>x[1]));
    const span=data.a.edge.flatMap((x,i)=>x.map((k,j)=>Math.abs(k-data.b.edge[i][j])));
    assert.ok(Math.max(...span)>=3 && Math.max(...span)<=29, 'fringe must be visible but restrained');
    assert.equal(data.b.edge.filter(x=>x[1]>100).length,1,'green carries one unchanged edge image');
    const drift=data.movement.slice(1).flatMap((p,i)=>p.map((x,j)=>Math.abs(x-data.movement[i][j])));
    assert.ok(Math.max(...drift) <= 9, `fringe changes smoothly during fractional motion (observed ${Math.max(...drift)} byte levels)`);
    assert.equal(data.gl,0);assert.equal(data.lost,false);
    console.log(JSON.stringify({hardware:data.hardware, maxRGBDelta:Math.max(...span), maxTemporalStep:Math.max(...drift)}));
  } finally { await browser.close(); }
});
