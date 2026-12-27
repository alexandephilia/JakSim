import * as THREE from 'three';

// Ground-level pedestrian ribbons cross several terrain triangles even when
// their two endpoints are flat. Split at the same edges as the rendered lawn.
export function conformParkPath(g,lattice){
  const attrs=g.attributes, p=attrs.position.array, idx=g.index.array;
  const pieces=[];
  let raised=false;
  for(let i=0;i<idx.length;i+=3){
    const a=idx[i],b=idx[i+1],c=idx[i+2];
    const tri=[a,b,c].map(j=>[p[3*j],p[3*j+2]]);
    const clipped=lattice.drape(tri);
    if(!clipped.some(poly=>poly.some(v=>v[1]>.001)))continue;
    pieces.push({i,clipped});
    raised=true;
  }
  if(!raised)return g;
  const data=Object.entries(attrs).filter(([name])=>name!=='normal').map(([name,attr])=>
    ({name,n:attr.itemSize,values:Array.from(attr.array)}));
  const indices=[];
  let cursor=0, count=attrs.position.count;
  for(const {i,clipped} of pieces){
    const a=idx[i],b=idx[i+1],c=idx[i+2];
    const ax=p[3*a],az=p[3*a+2],bx=p[3*b]-ax,bz=p[3*b+2]-az,cx=p[3*c]-ax,cz=p[3*c+2]-az;
    const det=bx*cz-bz*cx;
    if(Math.abs(det)<1e-7)continue;
    while(cursor<i)indices.push(idx[cursor++]);
    cursor+=3;
    for(const poly of clipped){
      const base=count;
      for(const [x,h,z] of poly){
        const u=((x-ax)*cz-(z-az)*cx)/det,v=((z-az)*bx-(x-ax)*bz)/det;
        for(const {name,n,values} of data){
          for(let k=0;k<n;k++){
            const start=values[n*a+k];
            let value=start+(values[n*b+k]-start)*u+(values[n*c+k]-start)*v;
            // Preserve the original path datum and never pull paths into canals.
            if(name==='position' && k===1)value+=Math.max(0,h);
            values.push(value);
          }
        }
        count++;
      }
      for(let j=2;j<poly.length;j++)indices.push(base,base+j-1,base+j);
    }
  }
  while(cursor<idx.length)indices.push(idx[cursor++]);
  for(const {name,n,values} of data)g.setAttribute(name,new THREE.Float32BufferAttribute(values,n));
  g.deleteAttribute('normal');
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

// The fountain pass runs after trees. Reserve the actual footprint up front.
export function fountainFootprints(fount,q){
  const cells=new Map(), list=[];
  const insert=(x0,z0,x1,z1,ring,x,z)=>{
    const shape={x0,z0,x1,z1,ring,x,z};
    list.push(shape);
    for(let i=Math.floor((x0-1)/32);i<=Math.floor((x1+1)/32);i++)
      for(let j=Math.floor((z0-1)/32);j<=Math.floor((z1+1)/32);j++){
        const key=i*65536+j;
        if(!cells.has(key))cells.set(key,[]);
        cells.get(key).push(shape);
      }
  };
  for(const [a,b] of fount?.n??[]){
    const x=a*q,z=b*q;
    insert(x-2.6,z-2.6,x+2.6,z+2.6,null,x,z);
  }
  for(const {r} of fount?.p??[]){
    if(!r || r.length<6)continue;
    let x0=Infinity,z0=Infinity,x1=-Infinity,z1=-Infinity;
    for(let i=0;i<r.length;i+=2){
      x0=Math.min(x0,r[i]*q);x1=Math.max(x1,r[i]*q);
      z0=Math.min(z0,r[i+1]*q);z1=Math.max(z1,r[i+1]*q);
    }
    insert(x0,z0,x1,z1,[r]);
  }
  return {list,at:(x,z)=>cells.get(Math.floor(x/32)*65536+Math.floor(z/32))};
}
