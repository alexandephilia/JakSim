/**
 * Container-scale tropical foliage using low-order folded leaf geometry.
 * A container supplies evidence of planting, not botanical species identity.
 * All coordinates are metres relative to the container's soil. No scatter or runtime actors.
 */
const TAU=2*Math.PI;
const MATURE=[.047,.147,.039], NEW=[.095,.206,.061], SHADED=[.029,.089,.030];
const WOOD=[.112,.085,.040], MULCH=[.122,.084,.043];

const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
function rng(seed){
  let v=seed>>>0;
  return()=>{v=(Math.imul(v,1664525)+1013904223)>>>0;return v/4294967296;};
}

export function makeKacangContainerFoliage(form, seed, limit=.4, rootRadius=.16) {
  const rnd=rng(seed), xyz=[], color=[];
  const tri=(a,b,c,ca,cb=ca,cc=ca)=>{xyz.push(...a,...b,...c);color.push(...ca,...cb,...cc);};
  const stem=(a,b,r)=>{
    for(let i=0;i<3;i++){
      const s=i*TAU/3,t=(i+1)*TAU/3;
      const p=(n,q,h)=>[n[0]+Math.cos(q)*h,n[1],n[2]+Math.sin(q)*h];
      tri(p(a,s,r),p(b,s,r*.64),p(b,t,r*.64),WOOD);
      tri(p(a,s,r),p(b,t,r*.64),p(a,t,r),WOOD);
    }
  };
  const leaf=(a,ang,len,width,rise,bow,c,contrast=.23)=>{
    const co=Math.cos(ang),si=Math.sin(ang);
    const P=(t,v,h=0)=>[a[0]+co*len*t-si*v,a[1]+rise*t+Math.sin(t*Math.PI)*bow+h,a[2]+si*len*t+co*v];
    const p=P(1,0), l1=P(.34,width),r1=P(.34,-width),m1=P(.34,0,width*.32);
    const l2=P(.73,width*.64),r2=P(.73,-width*.64),m2=P(.73,0,width*.24);
    const edge=mix(c,SHADED,contrast), lit=mix(c,NEW,contrast*.62);
    tri(a,l1,m1,c,edge,lit);tri(a,m1,r1,c,lit,edge);
    tri(l1,l2,m2,edge,edge,lit);tri(l1,m2,m1,edge,lit,lit);
    tri(m1,m2,r2,lit,lit,edge);tri(m1,r2,r1,lit,edge,edge);
    tri(l2,p,m2,edge,c,lit);tri(m2,p,r2,lit,c,edge);
  };

  const orient=rnd()*TAU;
  // Separate stems first, with mature foliage, new tips and shaded leaves at each grade.
  if(form==='palm'){
    const head=[.013,.31,0];
    stem([0,0,0],head,.017);
    for(let i=0;i<5;i++){
      const a=orient+i*TAU/5+(rnd()-.5)*.5, co=Math.cos(a), si=Math.sin(a);
      const A=t=>[head[0]+co*t*.38,head[1]+.25*t-.20*t*t,head[2]+si*t*.38];
      stem(head,A(.55),.007);stem(A(.55),A(1),.004);
      for(let row=0;row<3;row++)for(const side of [-1,1]){
        const t=.26+row*.21, len=.148-row*.027;
        leaf(A(t),a+side*(.91+row*.12),len,.020-row*.003,-.042,.017,mix(MATURE,NEW,rnd()*.46));
      }
      if((i&1)===0)leaf(A(.77),a,.112,.012,-.05,.012,NEW);
    }
  }else if(form==='ficus'){
    const head=[.023,.34,-.007];
    stem([0,0,0],head,.020);
    for(let i=0;i<4;i++){
      const a=orient+i*TAU*.381966+(rnd()-.5)*.45, r=.10+rnd()*.11;
      const b=[Math.cos(a)*r,.29+i*.051,Math.sin(a)*r];
      stem([head[0]*.8,head[1]*(.58+i*.13),head[2]],b,.011-i*.001);
      for(let j=0;j<5;j++){
        const phi=a+(-.9+j*.63)+(rnd()-.5)*.28;
        leaf([b[0]*(.54+j*.10),b[1]-.045+j*.016,b[2]*(.54+j*.10)],phi,.12+rnd()*.105,.030+rnd()*.018,
          (rnd()-.25)*.091,.018+rnd()*.032,mix(MATURE,NEW,i===3?.30+rnd()*.30:rnd()*.27));
      }
    }
  }
  // Tight understory: group leaf clusters beside their container's primary stem, never neighbours in a grid.
  for(let i=0;i<5;i++){
    const a=orient+i*TAU*.381966, r=(.35+.33*rnd())*rootRadius;
    const p=[Math.cos(a)*r,.013,Math.sin(a)*r], dz=form==='roof'?.18:.112;
    leaf(p,a-.44,dz*(.65+rnd()*.30),.016+rnd()*.021,.076+rnd()*.102,.028,mix(SHADED,MATURE,rnd()));
    leaf(p,a+.36,dz*(.48+rnd()*.35),.020,.103+rnd()*.10,.025,mix(MATURE,NEW,rnd()*.43));
  }
  if(form==='roof'){
    const h=[.012,.22,-.013];
    stem([0,0,0],h,.012);
    for(let i=0;i<6;i++)leaf([h[0],h[1]*(.48+.075*i),h[2]],orient+i*TAU*.381966,.13+rnd()*.115,.027+rnd()*.020,
      .042+rnd()*.102,.03,mix(MATURE,NEW,rnd()*.48));
  }
  // Small old leaf fragments begin on actual soil; no leaves strewn over paths or streets.
  for(let i=0;i<5;i++){
    const a=rnd()*TAU,r=rootRadius*(.37+.47*rnd()),p=[Math.cos(a)*r,.005+i*.001,Math.sin(a)*r];
    const t=a+(rnd()-.5)*1.6, dx=Math.cos(t), dz=Math.sin(t), l=.019+rnd()*.025, c=mix(MULCH,WOOD,rnd()*.6);
    const fa=[p[0]+dx*l*.45-dz*.007,p[1]+.004,p[2]+dz*l*.45+dx*.007];
    const fb=[p[0]+dx*l*.45+dz*.007,p[1]+.002,p[2]+dz*l*.45-dx*.007];
    const tip=[p[0]+dx*l,p[1]+.005,p[2]+dz*l];
    tri(p,fa,tip,c);tri(p,tip,fb,c);
  }
  let outer=0;
  for(let i=0;i<xyz.length;i+=3)outer=Math.max(outer,Math.hypot(xyz[i],xyz[i+2]));
  if(outer>limit)for(let i=0;i<xyz.length;i+=3){xyz[i]*=limit/outer;xyz[i+2]*=limit/outer;}
  return {xyz,color,triangles:xyz.length/9};
}

