import * as THREE from 'three';
import { MAT_ROLE, roleToByte } from '../arch/material-roles.js';
import {put3DText} from './text-3d.js';
import {BORO} from './borobudur-site-plan.js';
// Frontage monument, not roof signage: owner's 2018 photo and street-level detail, 2024.
// WORLD polygons and letters have one author and permanent thickness; no co-planar decals.
export function putBorobudurMonument(ctx,fid,m){
 const {LMK,box,cyl}=ctx,{frame}=ctx.LK,{x,z,nx,nz,w}=BORO.monument,f=frame(x,z,Math.atan2(-nx,nz));
 const put=(mat,g)=>{g.translate(0,.30,0); const role=mat===m.brass?MAT_ROLE.BRUSHED_METAL:MAT_ROLE.CONCRETE;
   g.setAttribute('aMatRole',new THREE.Uint8BufferAttribute(new Uint8Array(g.attributes.position.count).fill(roleToByte(role)),1,true));LMK.put(mat,g,fid);};
 const basis=new THREE.Matrix4().makeBasis(new THREE.Vector3(f.u[0],0,f.u[1]),new THREE.Vector3(0,1,0),new THREE.Vector3(f.v[0],0,f.v[1]));
 const shape=(mat,outer,holes,y,v,depth)=>{const s=new THREE.Shape(outer.map(([a,b])=>new THREE.Vector2(a,b)));
   for(const h of holes)s.holes.push(new THREE.Path(h.map(([a,b])=>new THREE.Vector2(a,b))));
   const g=new THREE.ExtrudeGeometry(s,{depth,bevelEnabled:false,curveSegments:3});g.applyMatrix4(basis);const p=f.P(0,v);g.translate(p[0],y,p[1]);put(mat,g);};
 const width=w/2;
 put(m.stone,box(f,0,0,-.12,w+.24,.43,1.22));
 shape(m.stone,[[-width,.31],[width,.31],[width,2.35],[2.21,2.35],[2.21,2.71],[1.31,2.71],[1.31,2.92],[.45,2.92],[.45,3.10],[-.45,3.10],[-.45,2.92],[-1.31,2.92],[-1.31,2.71],[-2.21,2.71],[-2.21,2.35],[-width,2.35]],[],0,-.46,.9);
 for(let k=-2;k<=2;k++){const u=k*1.08,top=3.22-.28*Math.abs(k);
   put(m.trim,box(f,u,0,top-.35,1.01,.23,.99));put(m.stone,box(f,u,0,top-.12,.83,.14,.85));
   const [cx,cz]=f.P(u,0);put(m.stone,cyl(cx,cz,top+.02,.15,.27,.22,12));put(m.trim,cyl(cx,cz,top+.17,.20,.22,.11,12));put(m.stone,cyl(cx,cz,top+.37,.14,.11,.047,12));
 }
 // Two curved mouldings flank the inscribed recessed panel; palette remains matte in sun.
 for(const a of [-1,1]){let rev=v=>v.map(([x,y])=>[a*x,y]);shape(m.trim,rev([[2.1,.31],[2.36,.31],[2.36,1.75],[2.19,2.04],[1.84,2.16],[1.59,2.35],[1.48,2.28],[1.60,2.05],[1.98,1.89],[2.10,1.70]]),[],0,.44,.13);}
 // The central crest is a carved kala-type face with paired curls, not another brass badge.
 const crest=[[-.49,.07],[-.54,.20],[-.42,.31],[-.31,.32],[-.23,.48],[-.13,.42],[0,.62],[.12,.43],[.23,.48],[.31,.32],[.42,.31],[.53,.19],[.49,.07],[.30,.01],[.23,-.06],[0,-.10],[-.23,-.06],[-.31,.01]];
 shape(m.trim,crest,[],2.48,.44,.14);
 for(const a of [-1,1]){
   const eye=[[.08,.15],[.15,.24],[.30,.25],[.37,.19],[.26,.18],[.16,.13]].map(([u,y])=>[u*a,y]);
   shape(m.stone,eye,[],2.48,.57,.055);
   const wing=[[.56,.08],[.75,.14],[.91,.26],[1.16,.28],[1.38,.17],[1.50,.01],[1.45,-.12],[1.28,-.16],[1.19,-.09],[1.21,.02],[1.31,.04],[1.32,-.03],[1.40,-.02],[1.37,.09],[1.19,.14],[1.00,.09],[.82,-.02],[.59,-.03]].map(([u,y])=>[a*u,y]);
   shape(m.trim,wing,[],2.45,.44,.13);
 }
 const cy=1.75,stepSquare=r=>{const quadrant=[[r*.78,r],[r*.78,r*.93],[r*.93,r*.93],[r*.93,r*.78],[r,r*.78]];let p=[];for(let i=0;i<4;i++)for(let [u,y] of quadrant){for(let j=0;j<i;j++)[u,y]=[y,-u];p.push([u,y]);}return p;};
 const circle=(r,n=32)=>Array.from({length:n},(_,i)=>[Math.cos(i*Math.PI*2/n)*r,Math.sin(i*Math.PI*2/n)*r]);
 for(const r of [.39,.341,.293])shape(m.brass,stepSquare(r),[stepSquare(r-.018)],cy,.438,.049);
 for(const r of [.251,.183,.119])shape(m.brass,circle(r),[circle(r-.015)],cy,.438,.049);
 for(const [r,n] of [[.213,16],[.15,12],[.081,8]])for(let i=0;i<n;i++){const th=2*Math.PI*i/n;
   shape(m.brass,circle(.013,6).map(([u,y])=>[u+Math.cos(th)*r,y+Math.sin(th)*r]),[],cy,.438,.049);}
 shape(m.brass,circle(.033,12),[],cy,.438,.049);
 // Wide, thin terminals matching the entrance photograph, with a separate smaller tracked city line.
 const draw=(word,h,base,track,target,u)=>{const [wx,wz]=f.P(u,.443);const sink={put:(mat,g)=>{g.translate(-wx,-base,-wz);g.applyMatrix4(basis.clone().transpose());g.scale(target,1,1);g.applyMatrix4(basis);g.translate(wx,base,wz);put(mat,g);}};
   put3DText(sink,m.brass,word,wx,base,wz,nx,nz,h,.052,fid,track,.012,{maxBevel:0});};
 draw('HOTEL',.185,.93,.105,1.25,-1.16);draw('BOROBUDUR',.239,.93,.13,1.23,.56);draw('JAKARTA',.134,.65,.58,1.20,0);
}

