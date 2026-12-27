import {VEH_OBB_DIM} from '../../src/sim/vehicle-spatial-physics.js';

// Clip in vehicle coordinates, retaining vertical faces and overhead slabs.
export function headroom(triangle,pose,dim){
  const c=Math.cos(pose.yaw),s=Math.sin(pose.yaw);
  let p=triangle.map(([x,y,z])=>[(x-pose.x)*c-(z-pose.z)*s,y-pose.y,(x-pose.x)*s+(z-pose.z)*c]);
  for(const [axis,sign,limit] of [[0,1,dim.front],[0,-1,dim.rear],[2,1,dim.hw],[2,-1,dim.hw],[1,-1,0]]){
    const clipped=[];
    let prev=p.at(-1),a=sign*prev[axis]-limit;
    for(const point of p){
      const b=sign*point[axis]-limit;
      if((a>0)!==(b>0)){
        const t=a/(a-b);
        clipped.push(prev.map((v,i)=>v+t*(point[i]-v)));
      }
      if(b<=0)clipped.push(point);
      prev=point;a=b;
    }
    if(!clipped.length)return Infinity;
    p=clipped;
  }
  return Math.max(0,Math.min(...p.map(v=>v[1])));
}

export function captureLandmark(ctx,build){
  const fid=ctx.BID.get('w974882100'),batch=ctx.LMK,put=batch.put;
  const triangles=[];
  function collect(g){
    const a=g.attributes.position,index=g.index?.array;
    const vertex=i=>{
      const j=(index?index[i]:i)*a.itemSize;
      return [a.array[j],a.array[j+1],a.array[j+2]];
    };
    for(let i=0;i<(index?.length??a.count);i+=3){
      const p=[vertex(i),vertex(i+1),vertex(i+2)];
      if(p.every(v=>v[1]>14) || p.every(v=>v[1]<0))continue;
      const x=p.map(v=>v[0]),z=p.map(v=>v[2]);
      const x0=Math.min(...x),x1=Math.max(...x),z0=Math.min(...z),z1=Math.max(...z);
      if(x1< -805 || x0> -700 || z1<1220 || z0>1335)continue;
      triangles.push({p,x0,x1,z0,z1});
    }
  }
  batch.put=function(...args){
    if(Number.isInteger(fid) && fid>=0 && args[2]===fid)collect(args[1]);
    return put.apply(this,args);
  };
  try{build();}finally{batch.put=put;}
  const last=new Map(),observed=new Set(),roads=new Map();
  let samples=0,under=0,minimum=Infinity,closest=null;
  function sample(){
    for(const v of ctx.VEH??[]){
      const dim=VEH_OBB_DIM[v.type],x=v._sX,y=v._sY,z=v._sZ,yaw=v._sYaw;
      if(!dim || !v.hasRp || v._wreck || !v.e || last.get(v.uid)===v._renF ||
        ![x,y,z,yaw].every(Number.isFinite) || Math.abs(x+752.5)>40 || Math.abs(z-1277.5)>42)continue;
      last.set(v.uid,v._renF);
      samples++;
      const pose={x,y,z,yaw},radius=Math.hypot(Math.max(dim.front,dim.rear),dim.hw);
      let gap=Infinity,face;
      for(const t of triangles){
        if(t.x1<x-radius || t.x0>x+radius || t.z1<z-radius || t.z0>z+radius)continue;
        const height=headroom(t.p,pose,dim);
        if(height<gap){gap=height;face=t.p;}
      }
      if(!Number.isFinite(gap))continue;
      observed.add(v.uid);
      under++;
      const id=v.e.r.id;
      const row=roads.get(id)??{samples:0,ground:0,minimum:Infinity,maximum:0};
      row.samples++;
      if(gap<.01)row.ground++;
      if(gap<row.minimum){
        row.minimum=gap;
        row.closest={...pose,id,type:v.type,uid:v.uid,face};
      }
      row.maximum=Math.max(row.maximum,gap);
      roads.set(id,row);
      if(gap<minimum){minimum=gap;closest=row.closest;}
    }
    return {fid,triangles:triangles.length,samples,under,vehicles:observed.size,roads:Object.fromEntries(roads),
      minimum:closest?minimum:null,closest};
  }
  window.__landmarkClearance=sample;
}
