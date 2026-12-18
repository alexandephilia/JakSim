import * as THREE from 'three';
import { computeBrandNightGainHex } from '../arch/material-roles.js';
import { mk3DChannelMat, put3DText } from './text-3d.js';

// Raised east-lobby capitals. Coordinates in hundredths of the cap height,
// fitted to the supplied close view (MEksterior-Mall-Taman-Anggrek.jpg).
// The T overhangs the foot of the A. M is wide; R has a narrow open bowl.
// This is a contour reconstruction, not a claim to know the typeface file.
function outline(points, path = new THREE.Shape()) {
  path.moveTo(points[0][0]/100,points[0][1]/100);
  for (const p of points.slice(1)) {
    const xy=p.map(n=>n/100);
    if (p.length===2) path.lineTo(...xy);
    else path.bezierCurveTo(...xy);
  }
  path.closePath();
  return path;
}
function letter(advance, points, counter) {
  return () => {
    const s=outline(points);
    if (counter) s.holes.push(outline(counter,new THREE.Path()));
    return {adv:advance/100, shapes:[s]};
  };
}
const capitals = {
  T:letter(66, [[0,100],[76,100],[76,73],[72,73],[69,87,65,94,49,94],[49,11],[51,6],
    [60,4],[60,0],[16,0],[16,4],[25,6],[27,11],[27,94],[10,94,8,88,4,73],[0,73]]),
  A:letter(87, [[0,0],[0,4],[6,7],[10,14],[40,101],[46,101],[77,10],[81,5],[85,4],
    [85,0],[44,0],[44,4],[53,6],[54,10],[48,28],[23,28],[17,10],[19,6],[28,4],[28,0]],
    [[25,35],[46,35],[36,68]]),
  M:letter(109, [[0,0],[0,4],[9,7],[11,13],[11,89],[9,95],[1,96],[1,100],[36,100],
    [55,35],[76,100],[106,100],[106,96],[99,94],[97,89],[97,11],[99,6],[106,4],
    [106,0],[65,0],[65,4],[74,6],[76,11],[76,82],[49,0],[44,0],[18,83],[18,13],[21,7],[30,4],[30,0]]),
  N:letter(88, [[0,0],[0,4],[8,6],[11,13],[11,88],[6,95],[0,96],[0,100],[29,100],
    [68,39],[68,87],[65,94],[56,96],[56,100],[85,100],[85,96],[78,94],[75,87],
    [75,0],[69,0],[18,79],[18,13],[21,6],[30,4],[30,0]]),
  ' ':()=>({adv:.4,shapes:[]}),
  G:letter(92, [[83,99],[83,65],[79,65],[74,84,64,95,49,95],[31,95,25,75,25,51],
    [25,21,32,5,48,5],[54,5,58,6,60,9],[60,34],[58,38],[49,40],[49,44],[88,44],
    [88,40],[82,38],[81,34],[81,9],[74,4,61,-2,46,-2],[17,-2,0,18,0,49],
    [0,81,19,102,47,102],[61,102,68,96,74,95],[79,99]]),
  R:letter(89, [[0,0],[0,4],[8,6],[10,11],[10,89],[8,94],[0,96],[0,100],[42,100],
    [64,100,78,92,78,74],[78,61,69,52,56,48],[78,9],[82,5],[86,4],[86,0],
    [58,0],[34,45],[31,45],[31,11],[33,6],[41,4],[41,0]],[[31,52],[35,52],
    [49,52,54,59,54,74],[54,87,49,94,37,94],[31,93]]),
  E:letter(80, [[0,0],[0,4],[8,6],[10,11],[10,89],[8,94],[0,96],[0,100],[73,100],
    [74,72],[70,72],[65,90,59,94,45,94],[31,94],[31,55],[38,55],[48,55,50,61,52,74],
    [56,74],[56,31],[52,31],[50,44,48,48,38,48],[31,48],[31,11],[34,6],[46,6],
    [60,6,68,15,73,32],[77,32],[74,0]]),
  K:letter(95, [[0,0],[0,4],[8,6],[10,11],[10,89],[8,94],[0,96],[0,100],[41,100],
    [41,96],[33,94],[31,89],[31,51],[66,89],[65,94],[56,96],[56,100],[93,100],
    [93,96],[84,94],[76,89],[50,61],[86,9],[91,5],[95,4],[95,0],[49,0],[49,4],
    [57,6],[58,10],[35,46],[31,41],[31,11],[33,6],[41,4],[41,0]]),
};

// Partition one bevelled extrusion, rather than placing an ivory decal on
// a second set of letters. ExtrudeGeometry emits rear + front, then returns.
function channelParts(geo) {
  const [{count: caps}, {start: sides}] = geo.groups;
  const front=new THREE.BufferGeometry(), casing=new THREE.BufferGeometry();
  for(const key of ['position','normal']) {
    const attr=geo.getAttribute(key), a=attr.array;
    const faceStart=caps/2*3, sideStart=sides*3;
    front.setAttribute(key,new THREE.BufferAttribute(a.subarray(faceStart,sideStart),3));
    const rest=new Float32Array(a.length-(sideStart-faceStart));
    rest.set(a.subarray(0,faceStart));rest.set(a.subarray(sideStart),faceStart);
    casing.setAttribute(key,new THREE.BufferAttribute(rest,3));
  }
  return [front,casing];
}

export function buildMtaSign(ctx,fid) {
  const {LMK,box,w1Bronze,matAndesite,patch,rep}=ctx;
  const frame=ctx.LK.frame(-3837.5,-541.5,-1.48); // same bearing as the atrium
  const ivory='#d2cec1';
  const face=mk3DChannelMat(patch,rep,'mtaIvory',ivory,'vec3(1.0,0.936,0.81)',{
    roughness:.48,metalness:.09,dayGlow:.012,nightGlow:computeBrandNightGainHex(ivory),
  });
  const sign={put(mat,g){
    const [front,casing]=channelParts(g);
    LMK.put(mat,front,fid,{keepMacro:true});
    LMK.put(w1Bronze,casing,fid,{keepMacro:true});
  }};
  const [x,z]=frame.P(0,2.6);
  const span=put3DText(sign,face,'TAMAN ANGGREK',x,29.86,z,...frame.v,2.92,.56,fid,0,.14,
    {glyphs:capitals,maxBevel:.009,curveSegments:5});
  // The sign stands clear of the parapet on an open dark rack, not a
  // gold-edged billboard. The rail feet key into the atrium deck.
  for(const u of [-15,-10,-5,0,5,10,15]) {
    LMK.put(matAndesite,box(frame,u,2.2,28.54,.19,3.48,.42),fid);
  }
  for(const y of [30.06,31.85]) LMK.put(w1Bronze,box(frame,0,2.43,y,span+.28,.14,.27),fid);
}
