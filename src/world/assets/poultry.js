import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// Local +X forward. All breeds share the part channels of the fauna shader.
// Body length, girth, neck rise, tail length and crown height in metres.
export const POULTRY = Object.freeze([
  ['kampung',.16,.116,.19,.18,.036],
  ['jago',.178,.125,.238,.31,.069],
  ['cemani',.145,.105,.21,.225,.046],
  ['kate',.121,.102,.145,.138,.027],
  ['brahma',.198,.151,.179,.2,.042],
  ['angsa',.265,.153,.402,.146,0],
].map(([name,length,width,rise,tail,crown])=>Object.freeze({name,length,width,rise,tail,crown})));

export function buildPoultryGeometry(index=0){
  const {name,length:l,width:w,rise,tail,crown}=POULTRY[index];
  const goose=name==='angsa',parts=[];
  const add=(g,x,y,z,part,angle=0)=>{
    g.rotateZ(angle).translate(x,y,z);
    const mesh=g.index ? g.toNonIndexed() : g;
    mesh.deleteAttribute('uv');
    mesh.setAttribute('aPart',new THREE.BufferAttribute(new Float32Array(mesh.attributes.position.count).fill(part),1));
    parts.push(mesh);
  };
  const oval=(x,y,z,a,b,c,part,angle=0)=>add(new THREE.SphereGeometry(1,8,5).scale(a,b,c),x,y,z,part,angle);
  const h=.114+w*.84,head=h+rise,front=l*.84;
  oval(0,h,0,l,w,w,0,.09);
  if(goose){
    const curve=new THREE.CatmullRomCurve3([[.11,h,0],[.19,h+.13,0],[.16,head-.09,0],[front,head,0]].map(p=>new THREE.Vector3(...p)));
    add(new THREE.TubeGeometry(curve,9,.044,7,false),0,0,0,3);
    oval(front+.087,head-.012,0,.072,.022,.036,5);
  }else{
    add(new THREE.CylinderGeometry(.049,.081,Math.hypot(rise,l*.46),7),l*.61,h+rise*.5,0,3,-Math.atan2(l*.46,rise));
    add(new THREE.ConeGeometry(.027,.078,6),front+.079,head-.006,0,5,-Math.PI*.52);
    for(let j=-1;j<=1;j++)oval(front+j*.027,head+.048,0,.021,crown*(1-.19*Math.abs(j)),.012,6);
    oval(front+.035,head-.055,0,.019,crown*.65,.015,6);
  }
  oval(front,head,0,.065,.058,.055,3);
  for(let j=-1;j<=1;j++){
    const a=(goose?.2:index===1?.96:.63)+.19*j;
    oval(-l*.65-tail*.34*Math.cos(a),h+tail*.45*Math.sin(a),.029*j,tail*.57,.03,.032,4,-a);
  }
  for(const s of [-1,1]){
    const leg=s<0?1:2;
    add(new THREE.CylinderGeometry(.013,.009,h-.04,5),0,(h-.04)/2+.012,s*.052,leg);
    oval(.025,.012,.052*s,goose?.062:.046,.012,goose?.038:.018,leg);
    if(index===4)oval(0,.075,s*.055,.036,.057,.032,leg);
    oval(front+.026,head+.014,.048*s,.009,.01,.009,7);
    oval(-.027,h+.006,w*s*.8,l*.76,w*.57,.042,4,-.19);
  }
  const g=mergeGeometries(parts);
  g.name=name;g.computeBoundingBox();
  return g;
}
