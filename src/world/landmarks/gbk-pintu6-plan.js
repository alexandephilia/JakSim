// Sudirman-facing portal: the end of w403721014 meets the TOP of w1487319435,
// not the sidewalk/primary-road crossing at the opposite end of this approach.
export const PINTU6 = Object.freeze({ x:-2365, z:4392.5, yaw:Math.atan2(9.5,7), halfSpan:8.05 });
const ca=Math.cos(PINTU6.yaw), sa=Math.sin(PINTU6.yaw);
export const gate6Point=(u,v)=>[PINTU6.x+ca*u-sa*v,PINTU6.z+sa*u+ca*v];
// Interior pink landing flares into a darker fan in front of the stairs.
// Relative coordinates fitted to the aerial; side routes retain their native paving.
export const GATE6_APRON=Object.freeze([
  [-4,-13.1],[-1,-14.0],[4.2,-12.4],[7,-13.2],[12,-16.8],[18,-18.0],
  [24,-19.6],[23.3,27.0],[18.0,26.0],[9.0,19.4],[1.2,16.4],[-4,11.5],
].map(([u,v])=>gate6Point(u,v)));
const xs=GATE6_APRON.map(p=>p[0]), zs=GATE6_APRON.map(p=>p[1]);
const limits=[Math.min(...xs),Math.max(...xs),Math.min(...zs),Math.max(...zs)];
export function inGate6Apron(x,z) {
  if(x<limits[0]||x>limits[1]||z<limits[2]||z>limits[3])return false;
  let inside=false;
  for(let i=0,j=GATE6_APRON.length-1;i<GATE6_APRON.length;j=i++) {
    const [ax,az]=GATE6_APRON[j],[bx,bz]=GATE6_APRON[i];
    if ((az>z)!==(bz>z) && x<ax+(z-az)*(bx-ax)/(bz-az))inside=!inside;
  }
  return inside;
}
