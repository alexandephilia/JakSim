import * as THREE from 'three';

// 2024 WV02 plan + 2025 street elevation. Longitudinal datum comes from the
// mapped pitch, not the grandstand footprint whose north concourse skews its centre.
export const MADYA_PITCH = 'w403720904';
export const MADYA_PLAZA_WALK = 'w1487330973';
export const MADYA_WEST_DRIVE = 'w403721033';
export const MADYA_SHELL = Object.freeze({
  roofLength: 150,
  trackStraightHalf: 42.2,
  trackOuter: 47.1,
  trackInner: 36.7,
  stands: [
    { side: 1, inner: 52.5, outer: 88.0 }, // west, deeper canopy
    { side: -1, inner: 52.7, outer: 76.7 },
  ],
});

export function madyaFrame(pitch, pts2, frame, fallback) {
  const ring = pitch?.r?.[0] && pts2(pitch.r[0]);
  if (!ring?.length) return fallback;
  const x = ring.map(p=>p[0]), z = ring.map(p=>p[1]);
  return frame((Math.max(...x)+Math.min(...x))*0.5,(Math.max(...z)+Math.min(...z))*0.5,Math.PI*0.5);
}

// Distinct pavement parcels: the front terrace follows the mapped campus
// drive, and the southeast wing walk connects to the existing Plaza Barat walk.
// Preserve the actual service lanes, a gap to the driveway, and the central lawn.
export function madyaFrontage(fr,roads,pts2) {
  function find(id) {
    const road=roads?.find(r=>r.id===id && r.p);
    return road ? pts2(road.p) : [];
  }
  const drive=find(MADYA_WEST_DRIVE), walk=find(MADYA_PLAZA_WALK);
  const paving=[], hedge=[];
  if(drive.length>1) {
    const x=Math.max(drive[0][0],drive[1][0]);
    const inEdge=x+2.1;
    const outerEdge=fr.cx-(MADYA_SHELL.stands[0].outer-0.9); // meet the colonnade apron
    if(outerEdge-inEdge<2) return {paving,hedge};
    // Street photo shows low shrub islands separated by cross-paths, not a fence.
    const first=fr.cz-72,last=Math.min(fr.cz+72,drive[1][1]-1);
    paving.push({kind:'west',ring:[[inEdge,first],[outerEdge,first],[outerEdge,last],[inEdge,last]]});
    for(let z=first+3;z<last-2;z+=1.05) {
      if(Math.abs(z-drive[0][1])<5 || Math.abs(z-(fr.cz-44))<2.1 ||
          Math.abs(z-(fr.cz+44))<2.1) continue;
      hedge.push([inEdge+0.45,z]);
    }
  }
  if(walk.length>1) {
    const [doorX,doorZ]=walk[0];
    const fromZ=fr.cz+74,half=1.55;
    // No new road or inferred vehicle entrance. Paving joins the mapped walk at its
    // nose and widens toward the open east concourse threshold.
    if(doorZ>fromZ+3) paving.push({kind:'south',ring:[
      [doorX-half,doorZ],[doorX+half,doorZ],
      [doorX+7,fromZ],[doorX+2,fromZ],
    ]});
  }
  return {paving,hedge};
}

// Open curved cap under single row of track markings, with matched subdivisions
// for inner and outer edges. Does not create overlapping slabs at tangencies.
export function madyaOval(fr,r,segments=32){
  const points=[],h=MADYA_SHELL.trackStraightHalf;
  for(const sign of [1,-1]){
    for(let i=0;i<=segments;i++){
      const t=-Math.PI/2+i/segments*Math.PI+(sign<0?Math.PI:0);
      points.push(fr.P(sign*h+Math.cos(t)*r,Math.sin(t)*r));
    }
  }
  return points;
}

function surfaces(polys,center){
  const pos=[],uv=[];
  const push=p=>{pos.push(...p);uv.push(p[0]*0.23,p[2]*0.23);};
  for(const [a,b,c,d,wanted] of polys){
    const n=new THREE.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2])
      .cross(new THREE.Vector3(c[0]-a[0],c[1]-a[1],c[2]-a[2]));
    const q=wanted||[a[0]-center[0],a[1]-center[1],a[2]-center[2]];
    const dir=n.x*q[0]+n.y*q[1]+n.z*q[2];
    if(dir>=0){push(a);push(b);push(c);push(a);push(c);push(d);}
    else {push(a);push(c);push(b);push(a);push(d);push(c);}
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  g.computeVertexNormals(); return g;
}

export function madyaMarking(fr,r,y=0.330,w=0.07){
  const a=madyaOval(fr,r-w/2),b=madyaOval(fr,r+w/2),q=[];
  const p=([x,z])=>[x,y,z];
  for(let i=0;i<a.length;i++){
    const j=(i+1)%a.length;
    q.push([p(a[i]),p(b[i]),p(b[j]),p(a[j])]);
  }
  return surfaces(q,[fr.cx,y-1,fr.cz]);
}

// Shallow curved canopy with white fascia and a real continuous underside.
// One closed shell for each stand, sharing vertices section-to-section.
export function madyaRoof(fr,{side,inner,outer},length=MADYA_SHELL.roofLength) {
  const half=length/2, steps=12, quads=[],sides=[];
  for(let i=0;i<=steps;i++){
    const t=i/steps;
    const v=side*(inner+(outer-inner)*t);
    const y=14.25-1.1*t+0.27*Math.sin(t*Math.PI);
    const thick=0.61+0.27*Math.sin(t*Math.PI);
    const V=(u,k)=>{const [x,z]=fr.P(u,v);return [x,k,z];};
    sides.push([V(-half,y),V(half,y),V(half,y-thick),V(-half,y-thick)]);
  }
  const D=(u,v)=>{const [x,z]=fr.P(u,v);return [x-fr.cx,0,z-fr.cz];};
  quads.push([...sides[0],D(0,-side)],[...sides.at(-1),D(0,side)]);
  const outward=[[0,1,0],D(1,0),[0,-1,0],D(-1,0)];
  for(let i=1;i<sides.length;i++){
    for(let j=0;j<4;j++){
      const k=(j+1)%4;
      quads.push([sides[i-1][j],sides[i-1][k],sides[i][k],sides[i][j],outward[j]]);
    }
  }
  const [x,z]=fr.P(0,side*(outer+inner)*0.5);
  return surfaces(quads,[x,13.4,z]);
}
