// East bank of mapped Ciliwung area r11660747, not just its centreline.
// Each tangent majorises the curved water boundary only over the named host.
const clipBanks = {
  w492891564:[604,-1163,.68], w492891566:[626.5,-1200,.57], w492891568:[626.5,-1200,.57],
};
export function halfPlane(ring,signedDistance) {
  const out=[];
  for(let i=0;i<ring.length;i++){
    const a=ring[(i+ring.length-1)%ring.length],b=ring[i],u=signedDistance(a),v=signedDistance(b);
    if ((u>=0)!==(v>=0)) {const t=u/(u-v);out.push([a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])]);}
    if(v>=0)out.push(b);
  }
  return out.filter((p,i)=>!i||Math.hypot(p[0]-out[i-1][0],p[1]-out[i-1][1])>.01);
}
// Preserve the source atlas on disk. Only remove the projected overlap from
// these rendered working outlines, before roofs, OCC and public picking diverge.
export function trimPerwiraBankHost(r,q) {
  const plane=clipBanks[r.id]; if(!plane||!r.r?.[0]||!q)return false;
  const [bx,bz,k]=plane,p=r.r[0],ring=[];
  for(let i=0;i<p.length;i+=2)ring.push([p[i]*q,p[i+1]*q]);
  const signed=([x,z])=>x-bx+k*(z-bz)-1.45;
  if(ring.every(v=>signed(v)>=-.0001))return false;
  const land=halfPlane(ring,signed); if(land.length<3)return false;
  r.r=[land.flatMap(([x,z])=>[x/q,z/q]),...r.r.slice(1)];return true;
}
