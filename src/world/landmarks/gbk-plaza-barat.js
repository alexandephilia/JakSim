import * as THREE from 'three';
// OSM owns the central pedestrian ribbon. Esri World Imagery (WV02, 2024-11-23)
// locates the circular court 56 m west of the previous model, on that same axis.
export const WEST_PLAZA_WAY = 'w555901298';
export const WEST_CROSS_WAY = 'w1487330973';
export const WEST_CIRCLE_X = -3044.3;
const radius = 25.5, promenadeHalfWidth = 9.6;
const rim = 0.76;

// Mapped way follows a nearly horizontal axis with a small real bend. Keep
// the local cross sections aligned with it rather than replacing it with a box.
export function westPlazaPlan(road,pts2,crossRoad) {
  if (!road || road.id !== WEST_PLAZA_WAY) return null;
  const pts = pts2(road.p).sort((a,b)=>a[0]-b[0]);
  if (pts.length < 2 || pts[0][0] > WEST_CIRCLE_X || pts.at(-1)[0] < WEST_CIRCLE_X) return null;
  function axis(x) {
    let i=1;
    while(i<pts.length-1 && pts[i][0]<x) i++;
    const a=pts[i-1], b=pts[i], slope=(b[1]-a[1])/(b[0]-a[0] || 1);
    return a[1]+(x-a[0])*slope;
  }
  const left=Math.max(-3167,pts[0][0]+5), right=Math.min(-2937.5,pts.at(-1)[0]-5);
  const shoulder=Math.sqrt(radius**2-promenadeHalfWidth**2);
  const xs=[left, WEST_CIRCLE_X-shoulder, WEST_CIRCLE_X+shoulder,right,
    ...pts.map(p=>p[0]).filter(x=>x>left && x<right)];
  for(let j=1;j<32;j++) xs.push(WEST_CIRCLE_X-shoulder+2*shoulder*j/32);
  const stations=[...new Set(xs)].sort((a,b)=>a-b);
  // A 5 cm joint to the OSM ribbon absorbs half-metre extract quantization;
  // outer widths and paving finish are image estimates, not a ground survey.
  const half=(road.w || 4)*0.5+0.05;
  const outline=x=>Math.max(promenadeHalfWidth, Math.sqrt(Math.max(0,radius**2-(x-WEST_CIRCLE_X)**2)));
  const cross = crossRoad?.id===WEST_CROSS_WAY ? pts2(crossRoad.p).sort((a,b)=>a[1]-b[1]) : [];
  function crossX(z) {
    let i=1;while(i<cross.length-1 && cross[i][1]<z) i++;
    const a=cross[i-1], b=cross[i];
    return a[0]+(z-a[1])*(b[0]-a[0])/(b[1]-a[1] || 1);
  }
  const crossHalf=(crossRoad?.w||2)*0.5+0.05;
  const centerCross=cross.length>1?crossX(axis(WEST_CIRCLE_X)):NaN;
  const sections=Number.isFinite(centerCross)?[
    {xs:stations.filter(x=>x<centerCross-crossHalf-0.7).concat(centerCross-crossHalf),join:-1},
    {xs:[centerCross+crossHalf].concat(stations.filter(x=>x>centerCross+crossHalf+0.7)),join:1}
  ]:[{xs:stations,join:0}];
  const rings = [];
  for(const side of [-1,1]) {
    for(const section of sections) {
    function point(x,i,d){
      const z=axis(x)+side*d;
      const seam=section.join===-1?i===section.xs.length-1:section.join===1&&i===0;
      return [seam?crossX(z)+section.join*crossHalf:x,z];
    }
    const inner=section.xs.map((x,i)=>point(x,i,half));
    const band=section.xs.map((x,i)=>point(x,i,outline(x)-rim));
    const outer=section.xs.map((x,i)=>point(x,i,outline(x)));
    rings.push({kind:'paving',ring:inner.concat(band.slice().reverse())},
      {kind:'edge',ring:band.concat(outer.slice().reverse())});
    }
  }
  // Crown groups visible on the outer verges; trunk/species are approximate.
  // No tree pit, lamp base or planting interrupts the plaza or native path.
  const trees=[[-3145,-17],[-3111,18],[-3077,-17],[-3073,17],
    [-3046,-34],[-3014,-20],[-2999,17],[-2970,-18],[-2950,18]]
    .map(([x,d])=>[x,axis(x)+d]);
  return {rings,trees,center:[WEST_CIRCLE_X,axis(WEST_CIRCLE_X)],half};
}

// Each pavement band is a strip, not an extruded overlay. Neighbouring bands
// meet along one edge without hidden coincident walls or triangulating a
// collinear inner boundary through the circular widening.
export function westPavingGeometry(ring, y=0.27) {
  const n=ring.length/2,pos=[],uv=[];
  const v=p=>{pos.push(p[0],y,p[1]);uv.push(p[0]*0.2,p[1]*0.2);};
  function tri(a,b,c) {
    const up=(b[1]-a[1])*(c[0]-a[0])-(b[0]-a[0])*(c[1]-a[1]);
    if(up===0) return;
    v(a); if(up>0){v(b);v(c);}else{v(c);v(b);}
  }
  for(let i=1;i<n;i++){
    const a=ring[i-1],b=ring[i],c=ring[2*n-1-i],d=ring[2*n-i];
    tri(a,b,c);tri(a,c,d);
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  g.computeVertexNormals();return g;
}
