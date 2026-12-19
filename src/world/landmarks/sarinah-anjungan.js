import * as THREE from 'three';
import { tubeBetween } from '../arch/tectonic-kernel.js';
import { registerWorldSeat } from '../../sim/citywide-world-intelligence.js';
import { registerWalkSurface, registerWalkLink, registerWorldObstacleBox, OBS_WALL } from '../../sim/local-crowd-nav.js';

import { SARINAH_SCRIPT } from './sarinah-script-shape.js';

// West Anjungan, inside the Sarinah parcel between Thamrin and podium.
export const SARINAH_ANJUNGAN = Object.freeze({ stairTop: 2.88, west: -469.1, east: -451.2, north: 405.8, south: 449.2 });
export function sarinahSignature(x,y,z,width,depth) {
  const polygons = SARINAH_SCRIPT.filter(([shell])=>shell).map(([,p])=>new THREE.Shape(p.map(([u,v])=>new THREE.Vector2(u*width,v*width))));
  const outer = polygons[0];
  for(const [shell,contour] of SARINAH_SCRIPT) if(!shell) outer.holes.push(new THREE.Path(contour.map(([u,v])=>new THREE.Vector2(u*width,v*width))));
  const mesh = new THREE.ExtrudeGeometry(polygons,{ depth, steps:1, bevelEnabled:false, curveSegments:1 });
  mesh.rotateY(-Math.PI/2).translate(x,y,z);
  return mesh;
}

export function buildSarinahAnjungan(ctx,fid,m) {
  const { frame, box }=ctx.LK;
  const put=(mat,g,role)=>ctx.LMK.put(mat,g,fid,{owner:'sarinah_anjungan',role,noSpatial:true});
  const {stairTop,west,east,north,south}=SARINAH_ANJUNGAN;
  const place=(mat,x,z,y,dx,dz,h,role='ground')=>put(mat,box(frame(x,z,0),0,0,y,dx,h,dz),role);
  const z=427.5;
  // A clear landing and six seating terraces. Three pedestrian aisles
  // subdivide the two outer bays and bypass the higher seat risers.
  const x0=west+3.1, going=(east-x0)/6;
  place(m.paver,(west+x0)/2,z,-.16,x0-west,south-north,.25);
  registerWalkSurface(ctx, {
    id: 'sarinah_anj_low', kind: 'landing', owner: 'sarinah_anjungan',
    x0: west, x1: x0, z0: north, z1: south, y: 0.09, solidBelow: true,
  });
  /* Semantic 3D walkable links stitching Thamrin sidewalk -> Lower Plaza -> 3 Stair Aisles -> Upper Landing -> Mall Door */
  const plazaX = (west + x0) * 0.5;
  const landX = east + 0.50;
  const topY = 0.09 + stairTop;
  registerWalkLink(ctx, {
    id: 'sarinah_anj_plaza_spine', kind: 'foot', owner: 'sarinah_anjungan', name: 'Anjungan Sarinah Plaza',
    pts: [[plazaX, z - 19.7], [plazaX, z], [plazaX, z + 19.7]], y0: 0.09, y1: 0.09, halfW: 1.35,
  });
  registerWalkLink(ctx, {
    id: 'sarinah_anj_upper_landing', kind: 'foot', owner: 'sarinah_anjungan', name: 'Anjungan Sarinah Landing',
    pts: [[landX, z - 19.7], [landX, z], [landX, z + 19.7]], y0: topY, y1: topY, halfW: 0.62,
  });
  for (const [az, w] of [[z - 19.7, 4.05], [z, 8.0], [z + 19.7, 4.05]]) {
    registerWalkSurface(ctx, {
      id: `sarinah_anj_stair_${Math.round(az)}`, kind: 'stairs', owner: 'sarinah_anjungan',
      x0, x1: east, z0: az - w * 0.5, z1: az + w * 0.5,
      y0: 0.09, y1: topY, slopeX: 1, slopeZ: 0, solidBelow: true,
    });
    registerWalkLink(ctx, {
      id: `sarinah_anj_apron_${Math.round(az)}`, kind: 'foot', owner: 'sarinah_anjungan', name: 'Akses Anjungan Sarinah',
      pts: [[west - 2.3, az], [plazaX, az]], y0: 0.24, y1: 0.09, halfW: Math.min(1.6, w * 0.38),
    });
    registerWalkLink(ctx, {
      id: `sarinah_anj_aisle_${Math.round(az)}`, kind: 'stairs', owner: 'sarinah_anjungan', name: 'Tangga Anjungan Sarinah',
      pts: [[plazaX, az], [x0, az], [east, az], [landX, az]], y0: 0.09, y1: topY, halfW: Math.min(2.8, w * 0.40),
    });
  }
  for(let i=0;i<6;i++){
    const x=x0+(i+.5)*going, h=.09+((i+1)/6)*stairTop;
    for(const [az,w] of [[z-11.0,13.0],[z+10.9,12.8]]) {
      place(m.stone,x,az,-.13,going,w,h+.060);
      place(m.wood,x-.17,az,h-.07,going-.34,w-.54,.07);
      place(m.wood,x-going/2-.022,az,h-.38,.044,w-.54,.31);
      place(m.rail,x-going/2-.018,az,h-.41,.039,w-.54,.03);
      registerWalkSurface(ctx, {
        id: `sarinah_anj_terrace_${i}_${az < z ? 'n' : 's'}`, kind: 'amphi', owner: 'sarinah_anjungan',
        x0: x0 + i * going, x1: x0 + (i + 1) * going, z0: az - w * 0.5, z1: az + w * 0.5,
        y: h, solidBelow: true,
      });
      // Register terraced Anjungan Sarinah wooden seating facing West (-X) toward Jl. M.H. Thamrin
      for (const dz of [-3.8, 0.0, 3.8]) {
        registerWorldSeat(ctx, {
          x: x - 0.17, y: h, floorY: h, z: az + dz,
          yaw: Math.PI, kind: 'amphi', venueOsmId: 'w97550317', elevated: false,
        });
      }
    }
    for(const j of [0,1,2]){
      const xx=x-going/2+(j+.5)*going/3;
      const yy=.09+i*stairTop/6+(j+1)*stairTop/18;
      for(const [az,w] of [[z-19.7,4.05],[z,8.0],[z+19.7,4.05]])place(m.paver,xx,az,-.13,going/3,w,yy+.13);
    }
  }
  for(const az of [z-21.25,z+21.25]){
    registerWorldObstacleBox(ctx, x0, az - 0.10, east - 0.15, az + 0.10, 0.0, stairTop + 1.0, OBS_WALL);
    for(let i=0;i<4;i++){
      const x=x0+(east-x0-.15)*i/3, y=.83+stairTop*i/3;
      put(m.rail,tubeBetween([x,y-.85,az],[x,y,az],.042,6),'structure');
      if(i<3)put(m.rail,tubeBetween([x,y,az],[x+(east-x0-.15)/3,y+stairTop/3,az],.057,7),'structure');
    }
  }
  const shrubs=[],trees=ctx.state?.EXTRA_TREES;
  for(const [i,az] of [[2,418.3],[3,436.8],[4,416.5]]){
    const x=x0+(i+.5)*going, y=.09+(i+1)*stairTop/6;
    place(m.stone,x,az,y,1.65,3.5,.45,'structure');
    place(m.soil,x,az,y+.45,1.46,3.22,.06);
    registerWorldObstacleBox(ctx, x - 0.825, az - 1.75, x + 0.825, az + 1.75, y - 0.10, y + 0.65, OBS_WALL);
    if(trees && x < -456)trees.push([x,az,'tabebuya',.34,.65,2,y+.51]);
    for(let k=-2;k<=2;k++)shrubs.push([x,y+.51,az+k*.61,k*1.13,.69,.47,.65,.13,.37,.14,'shrubPucuk']);
  }
  // Blade signage sits on slim rear mounting legs, not a plaque.
  put(m.red,sarinahSignature(-462.3,1.28,435.7,6.45,.16),'signage');
  for(const s of [-1,1]){
    place(m.rail,-462.27,435.7+s*1.65,.09+stairTop/3,.105,.085,.46,'structure');
    registerWorldObstacleBox(ctx, -462.39, 435.7 + s * 1.65 - 0.12, -462.15, 435.7 + s * 1.65 + 0.12, 0.09 + stairTop / 3 - 0.10, 0.09 + stairTop / 3 + 1.65, OBS_WALL);
  }
  registerWorldObstacleBox(ctx, -462.42, 435.7 - 3.22, -462.18, 435.7 + 3.22, 0.09 + stairTop / 3 + 0.15, 0.09 + stairTop / 3 + 1.95, OBS_WALL);
  if(ctx.streetStreamer?.enqueueShrubs)ctx.streetStreamer.enqueueShrubs('sarinah-anjungan',shrubs);
  else (globalThis.__EXTRA_SHRUBS ||= []).push(...shrubs);
}
