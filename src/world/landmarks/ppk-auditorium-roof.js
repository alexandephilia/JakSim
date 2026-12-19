import {BufferGeometry, Float32BufferAttribute} from 'three';
// Surveyed-in-map footprint of w119772934 has an appendage on the office
// side. The aerial and exterior show one square pyramid over the main hall;
// the lower connector should not produce an eccentric double hip or spire.
const cornerAnchors=[[-3003.5,4213.5],[-2974,4224.5],[-2985,4253],[-3015,4242.5]];
export function ppkAuditoriumRoof(ring) {
  const nearest=([x,z])=>ring.reduce((a,b)=>Math.hypot(b[0]-x,b[1]-z)<Math.hypot(a[0]-x,a[1]-z)?b:a);
  const base=cornerAnchors.map(nearest);
  const mid=base.reduce(([x,z],[a,b])=>[x+a/4,z+b/4],[0,0]);
  const foot=base.map(([x,z])=>[x,8.30,z]),tip=[mid[0],19.80,mid[1]];
  const mix=(a,b,f)=>a.map((x,i)=>x+(b[i]-x)*f);
  const joint=foot.map(p=>mix(p,tip,.75));
  const geom=faces=>{
    const pos=[],uv=[];
    for(const [A,B,C] of faces) {
      const ny=(B[2]-A[2])*(C[0]-A[0])-(B[0]-A[0])*(C[2]-A[2]);
      for(const p of ny>0?[A,B,C]:[C,B,A]){pos.push(...p);uv.push(p[0]*.22,p[2]*.22);}
    }
    const g=new BufferGeometry();g.setAttribute('position',new Float32BufferAttribute(pos,3));g.setAttribute('uv',new Float32BufferAttribute(uv,2));g.computeVertexNormals();return g;
  };
  const main=[],cap=[];
  for(let i=0;i<4;i++){
    const j=(i+1)%4;
    main.push([foot[i],foot[j],joint[j]],[foot[i],joint[j],joint[i]]);
    cap.push([joint[i],joint[j],tip]);
  }
  return {main:geom(main),cap:geom(cap)};
}
