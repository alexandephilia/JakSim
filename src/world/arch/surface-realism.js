// Opt-in, fixed for one page lifetime: no extra render pass, sampler or mesh.
export const SURFACE_REALISM = typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('surfaceRealism') === '1';
export function surfaceAtlas(path, on = SURFACE_REALISM) {
  return on ? path.replace(/(assets\/buildings\/(?:wall|roof-tile)-pbr)\.webp$/, '$1-surface.webp') : path;
}
export function injectSurface(sh) {
  if (SURFACE_REALISM) sh.fragmentShader = sh.fragmentShader.replace(/void\s+main\s*\(\s*\)\s*\{/, m => SURFACE_GLSL + '\n' + m);
}
export const SURFACE_GLSL = SURFACE_REALISM ? `
#define JAKSIM_SURFACE_REALISM
// Material work in metres. Low frequencies describe trades (formwork, repairs, reroofing);
// the packed atlas specifies height / grain / crevice / roughness, never an RGB overlay.
vec2 jsSurfaceWallUv(vec3 w, vec3 n) {
  vec2 t = vec2(-n.z, n.x); t *= inversesqrt(max(dot(t,t), 1e-6));
  return vec2(dot(w.xz,t),w.y);
}
float jsSurfaceKey(vec3 w, vec3 n) {
  return hash11(floor(dot(w.xz,n.xz)*2.0+0.5) * 0.19 + dot(n.xz,vec2(17.,91.)));
}
float jsSurfaceLine(float d, float halfWidth, float fw) {
  fw=max(fw,0.006);
  return (1.0-smoothstep(max(0.0,halfWidth-0.5*fw),halfWidth+0.5*fw,abs(d))) * min(1.0,2.0*halfWidth/fw);
}
// kind 0 = precast, 1 = brick, 2 = coated panel, 3 = plaster. No decorations, windows,
// sign faces or extra AO. A zero physical-sill mask never invents a drain or window.
void jsSurfaceWall(vec2 m, float seed, float kind, float fw, float sill, vec4 atlas,
                   float amount, inout vec3 pigment, inout float relief, inout float rough) {
  if(amount <= 0.01) return;
  float s=hash11(seed*7.13+0.31);
  vec2 span=kind < 0.5 ? vec2(2.8,1.55) : (kind < 1.5 ? vec2(0.235,0.081) : (kind < 2.5 ? vec2(1.22,2.44) : vec2(6.2,3.25)));
  vec2 c=m/span+vec2(9.73*s,0.0);
  if(kind>0.5 && kind<1.5) c.x+=mod(floor(c.y),2.)*0.5;
  vec2 f=fract(c); vec2 edge=min(f,1.0-f)*span;
  float freq=1.0-smoothstep(0.20,0.68,fw/min(span.x,span.y));
  float unit=(hash12(floor(c)+s*31.)-0.5)*freq;
  float joinMm=kind < 0.5 ? .014 : (kind<1.5 ? .007 : .012);
  float joint=(kind<2.5 ? jsSurfaceLine(min(edge.x,edge.y),joinMm,fw)*freq : 0.);
  vec2 bays=m/vec2(6.2,3.25)+vec2(s*13.21,0.0);
  vec2 bc=floor(bays); vec2 bf=fract(bays);
  float h=hash12(bc+vec2(s*27.,4.19)), batch=hash12(vec2(bc.x,s*81.));
  float detail=1.0-smoothstep(0.65,2.0,fw);
  float rag=(vnoise(m*2.9+s)-0.5)*0.08*detail;
  vec2 rem=(vec2(0.32,0.29)-abs(bf-vec2(0.47+0.13*(h-.5),0.49))) * vec2(6.2,3.25);
  float band=smoothstep(-max(.035,fw),max(.035,fw),min(rem.x,rem.y)+rag);
  float painted=step(2.5,kind);
  float repair=band*smoothstep(.76,.93,h)*painted*smoothstep(.23,.65,vnoise(m*.16+s));
  float mineral=kind<1.5||kind>2.5?1.:0.;
  float runoff=clamp(sill,0.,1.)*(.44+.56*vnoise(vec2(m.x*.69+s,m.y*.058)));
  float openPore=clamp((1.0-atlas.b)*1.85+(.51-atlas.r)*.62,0.,1.)*detail;
  float bayAA=1.0-smoothstep(.8,3.,fw);
  float macroBatch=(batch-.5)*bayAA;
  float hue=dot(pigment,vec3(.2126,.7152,.0722));
  vec3 substrate=pigment*(1.0 + unit*(kind<.5?.09:(kind<1.5?.20:.07))+macroBatch*(painted>.5?.07:.06));
  if(kind<0.5) substrate=mix(substrate,substrate*vec3(.61,.65,.66),joint*.8);
  else if(kind<1.5) substrate=mix(substrate,vec3(.32,.29,.24),joint*.86);
  else if(kind<2.5) substrate*=1.0-joint*.55;
  else {
    vec3 fresh=mix(pigment,vec3(hue)*vec3(1.07,1.03,.94),.28)*1.23;
    substrate=mix(substrate,fresh,repair*.92);
  }
  substrate*=mix(vec3(1.),vec3(.53,.55,.54),runoff*(.56+.44*mineral));
  substrate*=1.0-mineral*openPore*.22*(1.-repair*.83);
  pigment=mix(pigment,substrate,amount);
  relief+=amount*(repair*.16-joint*.32-openPore*.20);
  rough=clamp(rough+amount*(mineral*openPore*.14+joint*.12-repair*.16),0.06,0.97);
}
// Exterior sill projection and render return, in metres relative to the actual opening.
// An annular jamb is not a second opening. Subpixel profiles conserve fractional coverage.
vec4 jsOpeningEdges(vec2 pc, vec2 halfPane, vec2 footprint, vec3 lightT, float age){
  vec2 fw=max(footprint,vec2(.014));
  vec2 d=abs(pc)-halfPane;
  float sillY=-pc.y-halfPane.y;
  float ledgeWidth=1.-smoothstep(.16-fw.x*.5,.16+fw.x*.5,d.x);
  float sill=jsSurfaceLine(sillY-.095,.095,fw.y)*ledgeWidth;
  float direct=smoothstep(.05,.43,lightT.z)*smoothstep(.0,.45,lightT.y);
  float shadowL=clamp(.18*max(lightT.y,0.)/max(lightT.z,.22),.02,.64);
  float under=jsSurfaceLine(sillY-.19-shadowL*.5,shadowL*.5,fw.y)*ledgeWidth*direct;
  float j=jsSurfaceLine(d.x-.057,.057,fw.x)*(1.-smoothstep(-fw.y*.5,fw.y*.5,d.y));
  float run=jsSurfaceLine(d.x+.07,.085,fw.x)*(1.-smoothstep(.23,.93+.65*age,sillY))*smoothstep(.16,.29,sillY)*age;
  return vec4(sill,under,j,run);
}
// A cement wainscot is continuous along a grounded wall and has one mineral tide line;
// no height gradient on raised tiers. No tile/brick/panel can generate a second opening.
void jsRenderedSkirt(vec2 m,float y,float yr,float grounded,float kind,float seed,float fw,float weight,inout vec3 col) {
  if(kind<2.5||grounded<.5||weight<.01) return;
  float age=hash11(seed*7.17+2.);
  float cut=mix(.48,1.14,age);
  float bed=(1.-smoothstep(cut-.05-fw*.5,cut+.05+fw*.5,y))*smoothstep(-fw,fw,y);
  float mineral=vnoise(vec2(m.x*.26+seed*.37,m.y*.13));
  float tide=cut*.56+.29*(mineral-.5);
  float chalk=jsSurfaceLine(y-tide,.043,fw)*smoothstep(.32,.73,mineral);
  float l=dot(col,vec3(.2126,.7152,.0722));
  vec3 render=mix(col,vec3(l)*vec3(1.04,1.025,.96),.72)*mix(.56,.77,mineral);
  col=mix(col,render,bed*weight);
  col*=1.+(chalk*.31+jsSurfaceLine(y-cut,.023,fw)*.14)*weight;
}
void jsSurfaceRoof(vec2 m, float seed, float fw, vec4 atlas, bool clay,
                   inout vec3 pigment, inout float relief, inout float rough) {
  float s=hash11(seed*5.17+.63);
  // Coherent downslope weather; one short replacement run in a small minority of tracts.
  // No per-cell colour assignments. Replacement is the SAME glaze/stone hue.
  float wash=smoothstep(.30,.77,vnoise(m*vec2(.19,.051)+s*9.));
  float season=smoothstep(.26,.79,vnoise(m*vec2(.058,.082)+s*16.));
  float toe=clamp((.88-atlas.b)*2.2+(.50-atlas.r)*.28,0.,1.)*(1.-smoothstep(.45,1.45,fw));
  if(clay){
    vec2 grid=m/vec2(22.,27.)+s*vec2(3.73,7.29);
    float lotto=hash12(floor(grid)+vec2(10.1,17.6));
    vec2 pt=(fract(grid)-vec2(.45+.10*s,.48))*vec2(22.,27.);
    float taper=abs(pt.x)/(2.0+2.5*lotto);
    float run=step(.82,lotto)*(1.-smoothstep(.72,1.05,taper))
       *jsSurfaceLine(pt.y+.17*taper,.44,fw)*(1.-smoothstep(.50,1.60,fw));
    float weather=clamp(.44*wash+.56*season,0.,1.);
    pigment*=mix(vec3(1.015),vec3(.82,.84,.85),weather)*(1.-toe*.20);
    pigment*=1.+run*.14;
    rough=clamp(rough+weather*.065+toe*.11-run*.06,.16,.97);
  }else{
    pigment*=1.-.10*toe*wash;
    rough=clamp(rough+toe*.09+wash*.025,.18,.98);
  }
  relief-=toe*.12;
}
` : '';

