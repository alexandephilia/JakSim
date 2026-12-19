/** Conservatively georeferenced Plaza Timur relative to the native footway. See dossier. */
export const PLAZA_TIMUR_CARRIER = 'w555901293';
export const EAST_PAVING = Object.freeze({ x0: -2578, x1: -2312, half: 6.0 });
const NORTH_X = [-2560.2, -2519.8, -2478.9, -2438.2, -2398.1, -2358.0];
const SOUTH_X = [-2561.4, -2521.3, -2480.0, -2439.1, -2398.7, -2358.0];
const N_D = [-21.9, -21.6, -21.4, -20.9, -21, -20.7];
const S_D = [21.1, 21.3, 21.8, 22, 21.3, 21.4];

export const PLAZA_TIMUR_PEDESTALS = Object.freeze([-1, 1].flatMap((side) =>
  (side < 0 ? NORTH_X : SOUTH_X).map((x, i) => Object.freeze({
    x, side, i, offset: side < 0 ? N_D[i] : S_D[i], radius: 3.3,
    height: [6, 5.48, 4.98, 4.51, 4, 3.5][i],
  }))));
export const PLAZA_TIMUR_CLEAR = Object.freeze([
  [EAST_PAVING.x0, EAST_PAVING.x1, 3860.5, 3876.3],
  ...PLAZA_TIMUR_PEDESTALS.map(({ x, offset, radius }) => [x-radius, x+radius, 3868.3+offset-radius, 3868.3+offset+radius]),
]);

export function plazaTimurPlan(way, decode){
  if (!way || way.id !== PLAZA_TIMUR_CARRIER || way.c !== 'footway' || way.underpass ||
      Math.abs(way.y || 0) > 0.5) return null;
  const pts=decode(way.p).slice().sort((a,b)=>a[0]-b[0]);
  const {x0,x1,half}=EAST_PAVING, nativeHalf=(way.w||2)*0.5;
  if(pts.length<2 || pts[0][0]>x0 || pts.at(-1)[0]<x1 || nativeHalf>=half-0.2) return null;
  const axis=(x)=>{
    let j=1;
    while(j<pts.length-1 && pts[j][0]<x) j++;
    const a=pts[j-1],b=pts[j];
    return a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0]||1);
  };
  if(Math.abs(axis(x0)-3868)>3 || Math.abs(axis(x1)-3869)>3) return null;
  // Split joints at the native way's station lines. Leave its middle ribbon in charge
  // of the pedestrian surface and pick ID; there are no touching slab side faces.
  const xs=[x0,x1];
  for(let x=x0+2.15;x<x1;x+=2.15) xs.push(x);
  for(const [x] of pts) if(x>x0&&x<x1) xs.push(x);
  xs.sort((a,b)=>a-b);
  const bands=[];
  for(let j=0;j<xs.length-1;j++){
    const a=xs[j],b=xs[j+1];
    if(b-a<0.001)continue;
    const za=axis(a),zb=axis(b),phase=Math.floor(((a+b)*0.5-x0)/2.15)%4;
    for(const side of [-1,1]) {
      const inner=side*(nativeHalf+0.035), outer=side*half;
      bands.push({phase,ring:[[a,za+inner],[a,za+outer],[b,zb+outer],[b,zb+inner]]});
    }
  }
  const pieces=PLAZA_TIMUR_PEDESTALS.map(({x,offset,...rest})=>({x,z:axis(x)+offset,...rest}));
  return {axis,nativeHalf,bands,pieces};
}

// Reserve only the bespoke strip. The unmodified parts of the long OSM footway are
// still eligible for generic lamps. Its model grade and pedestrian routing do not change.
export function onPlazaTimurSculptureWalk(x,z){
  return x>=EAST_PAVING.x0 && x<=EAST_PAVING.x1 && z>=3860.5 && z<=3876.3;
}
