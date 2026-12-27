// Local metres: +Z faces the street. The front two metres are shared, even in front
// of a private gate. A block is admitted as one envelope before any child is owned.
import {TYPOLOGIES,validateTypology,assembly} from './jakarta-grammar.js';
export const BLOCK_DEPTH = 14.5;
const front = BLOCK_DEPTH / 2;
const walkBack = front - 2;

function parcel(w, floors, roof, facade, side = 0, setback = 5.8, type=side?'urban':'ruko') {
  const rule=TYPOLOGIES[type];
  const home = side !== 0;
  const double=home && w>=11;
  const veranda=type==='betawi';
  const edge = w / 2;
  const wall = front - setback;
  const entry = home ? -side * (double?1.32:.95) : 0;
  const drive = home ? side * (edge - (double?3.22:1.84)) : null;
  const levels = [];
  let y = 0.32;
  for (let i = 0; i < floors; i++) {
    const tower=type==='tower' && i>=2;
    const step = tower?1.85:i>0 && i === floors - 1 && (facade === 'loggia' || facade === 'terrace') ? 1.15 : 0;
    const top = y + (i === 0 && ['ruko','tower','warung'].includes(type) ? 3.8 : 3.2);
    levels.push({ base: y, top, face: wall - step, slab: 0.18, inset:tower?2.2:0 });
    y = top;
  }
  const plan = {
    type,frontType:rule.front,rearUse:double?'none':rule.rear,palette:rule.palette,
    foundation: { bottom: -0.18, top: 0.14 }, levels, facade, roof, side,
    roofBase: y, halfWidth: edge - 0.23, rear: -front + 0.72,
    entry, walkBack, walkY: 0.14, frontage: front, drive,
    porch: wall + (veranda?2.52:1.14),
    awning: { bottom: home || veranda || type==='kampung' ? 2.92 : 3.22, depth: veranda?2.62:home || type==='kampung'?1.12:1.72 },
    parking: home ? (double?[-1.39,1.39]:[0]).map(dx=>({kind:'car',x:drive+dx,z:walkBack-2.85})) :
      type==='ruko'?[-1, 1].map(sign => ({ kind: 'moto', x: sign * (edge - 0.96), z: walkBack - 1.38 })):[],
  };
  plan.parts=assembly(plan);
  const spec = { zone: home ? 'R-med' : type==='tower'?'R-apt':veranda||type==='kampung'?'R-low':'C-ruko', w, d: BLOCK_DEPTH, h: y + (roof === 'flat' ? 0.96 : roof === 'hip' ? 1.67 : 1.65),
    pitched: roof !== 'flat', corner: false, plan };
  validateBlockParcel(spec);
  return spec;
}

export function validateBlockParcel({ w, d, plan: p }) {
  const check = (ok, code) => { if (!ok) throw new Error(`Urban block: ${code}`); };
  check(p.foundation.bottom <= -0.15 && p.foundation.top === p.walkY && p.walkY === 0.14, 'elevation');
  check(p.frontage === d / 2 && p.frontage - p.walkBack >= 1.8 &&
    Math.abs(p.entry) + 0.8 < p.halfWidth, 'access');
  check(p.halfWidth + 0.15 < w / 2 && p.rear > -d / 2 && p.levels.length > 0, 'containment');
  let top = p.foundation.top + 0.18;
  let face = p.walkBack;
  let inset=0;
  for (const floor of p.levels) {
    check(floor.base === top && floor.slab > 0 && floor.top - floor.base > 2.8, 'floor support');
    check(floor.face <= face && floor.face > p.rear + 3, 'massing');
    check(floor.inset>=inset && floor.inset<p.halfWidth-1.5,'upper floor support');
    inset=floor.inset;
    top = floor.top;
    face = floor.face;
  }
  const ground = p.levels[0];
  check(p.roofBase === top && ['flat','gable','hip'].includes(p.roof), 'roof support');
  check(p.awning.bottom > ground.base + 2.4 && p.awning.bottom + 0.25 <= ground.top &&
    p.awning.depth > 0 && ground.face + p.awning.depth < p.walkBack, 'attachment');
  check(p.porch > ground.face && p.porch < p.walkBack, 'terrace');
  for (let i = 0; i < p.parking.length; i++) {
    const { x, z, kind } = p.parking[i];
    const dx = kind === 'car' ? 1.11 : 0.37, dz = kind === 'car' ? 2.64 : 1;
    check(Math.abs(x) + dx < w / 2 && z + dz < p.walkBack &&
      z - dz > (kind === 'car' ? ground.face : p.porch), 'parking containment');
    check(Math.abs(x - p.entry) > dx + 0.8, 'blocked entry');
    for (let j = 0; j < i; j++) {
      const other = p.parking[j];
      check(Math.abs(other.x - x) > dx + (other.kind === 'car' ? 1.11 : 0.37) ||
        Math.abs(other.z - z) > dz + (other.kind === 'car' ? 2.64 : 1), 'parking overlap');
    }
  }
  validateTypology(w,p);
  return true;
}

export const BLOCK_ASSETS = Object.freeze({
  row_kedai: parcel(5, 2, 'gable', 'shutters', 0, 6.15),
  row_studio: parcel(5, 3, 'flat', 'terrace'),
  row_gallery: parcel(6, 3, 'flat', 'fins'),
  row_bakery: parcel(6, 2, 'hip', 'shutters', 0, 6.35),
  row_office: parcel(6, 4, 'flat', 'loggia', 0, 6.1),
  row_workshop: parcel(6, 2, 'gable', 'screen'),
  row_garden_east: parcel(8, 2, 'hip', 'garden', 1, 7.9),
  row_garden_west: parcel(8, 2, 'gable', 'shutters', -1, 7.9),
  row_house_east: parcel(8, 3, 'flat', 'terrace', 1, 8.2),
  row_house_west: parcel(8, 2, 'flat', 'loggia', -1, 8.2),
  row_carport_pair: parcel(12, 2, 'hip', 'terrace', 1, 9.15),
  row_pelataran: parcel(10, 1, 'gable', 'garden', -1, 8.65),
  row_serambi: parcel(9, 1, 'hip', 'serambi', 0, 5.45,'betawi'),
  row_kampung: parcel(5, 1, 'gable', 'shutters', 0, 3.85,'kampung'),
  row_kampung_screen: parcel(5.6, 2, 'hip', 'screen', 0, 4.65,'kampung'),
  row_warung: parcel(5, 1, 'gable', 'counter', 0, 5.1,'warung'),
  row_podium: parcel(14, 7, 'flat', 'podium', 0, 7.1,'tower'),
});

// Carports face one another across the shared boundary; gardens face the outer ends.
const layouts = {
  market: [
    ['row_warung','row_kedai'], ['row_gallery','row_podium'],
    ['row_kedai','row_gallery','row_studio'], ['row_studio','row_bakery','row_kedai'],
    ['row_bakery','row_office','row_gallery'], ['row_workshop','row_gallery','row_bakery'],
    ['row_gallery','row_bakery'], ['row_workshop','row_office'], ['row_kedai','row_studio'],
  ],
  mixed: [
    ['row_kampung','row_warung','row_kampung_screen'],['row_serambi','row_kedai'],
    ['row_garden_west','row_kedai','row_gallery'], ['row_bakery','row_studio','row_house_east'],
    ['row_house_west','row_workshop'], ['row_bakery','row_garden_east'],
  ],
  homes: [
    ['row_carport_pair','row_pelataran'],['row_kampung_screen','row_serambi'],
    ['row_kampung','row_kampung_screen'],['row_serambi','row_garden_west'],
    ['row_garden_east','row_house_west'], ['row_house_east','row_garden_west'],
    ['row_garden_east','row_garden_west'], ['row_house_east','row_house_west'],
  ],
};
for (const family of Object.values(layouts)) {
  for (const [i, ids] of family.entries()) {
    family[i] = { ids, w: ids.reduce((n,id) => n + BLOCK_ASSETS[id].w, 0), d: BLOCK_DEPTH };
  }
}

export function blockLayout(family, seed, previous = null) {
  const pool = layouts[family];
  const start = Math.floor(seed * pool.length) % pool.length;
  if (previous) {
    for (let i = 0; i < pool.length; i++) {
      const candidate = pool[(start+i)%pool.length];
      if (candidate.ids.every(id => !previous.ids.includes(id))) return candidate;
    }
  }
  return pool[start];
}

export function connectBlock(members, blockId) {
  const first = members[0];
  if (!blockId || !first?.roadId || members.length < 2) throw new Error('Urban block: missing owner');
  const c = Math.cos(first.yaw), s = Math.sin(first.yaw);
  for (let i = 0; i < members.length; i++) {
    const lot = members[i], spec = BLOCK_ASSETS[lot.assetId];
    if (!spec || lot.roadId !== first.roadId || lot.yaw !== first.yaw || lot.lotW !== spec.w ||
        lot.lotD !== spec.d || !Number.isFinite(lot.cx + lot.cz + lot.yaw)) throw new Error('Urban block: frontage mismatch');
    if (!i) continue;
    const prev = members[i-1], dx = lot.cx - prev.cx, dz = lot.cz - prev.cz;
    if (Math.abs(dx*c - dz*s - (prev.lotW + lot.lotW)/2) > 1e-5 || Math.abs(dx*s + dz*c) > 1e-5)
      throw new Error('Urban block: gap or overlap');
  }
  for (const [i, lot] of members.entries()) {
    const plan = BLOCK_ASSETS[lot.assetId].plan;
    lot.blockId = blockId;
    lot.typology=plan.type;
    lot.assembly=plan.parts;
    lot.leftId = members[i-1]?.id ?? null;
    lot.rightId = members[i+1]?.id ?? null;
    lot.entryX = plan.entry;
    lot.walkBack = plan.walkBack;
    lot.thresholdZ = plan.levels[0].face;
    lot.porchZ = plan.porch;
    // Stand on the porch, clear of the solid wall's navigation buffer.
    const landing = lot.thresholdZ + 0.76;
    lot.doorX = lot.cx + c*plan.entry + s*landing;
    lot.doorZ = lot.cz - s*plan.entry + c*landing;
    lot.outX = lot.cx + c*plan.entry + s*(plan.frontage + 0.25);
    lot.outZ = lot.cz - s*plan.entry + c*(plan.frontage + 0.25);
  }
}

// Called after rear growth: frontage is the invariant origin for both neighbours.
export function sharedShopWall(left,right){
  if(!left?.blockId || left.blockId!==right?.blockId || left.rightId!==right.id ||
     right.leftId!==left.id || left.typology!=='ruko'||right.typology!=='ruko')return null;
  const a=BLOCK_ASSETS[left.assetId].plan,b=BLOCK_ASSETS[right.assetId].plan;
  const start=Math.max(a.rear-(left.rearDepth??0),b.rear-(right.rearDepth??0));
  const end=Math.min(a.levels.at(-1).face,b.levels.at(-1).face);
  const c=Math.cos(left.yaw),s=Math.sin(left.yaw),x=left.lotW/2,z=(start+end+(left.rearDepth??0))/2;
  return {id:`${left.id}:party:${right.id}`,owner:left.id,neighbour:right.id,provenance:'simulated',
    cx:left.cx+x*c+z*s,cz:left.cz-x*s+z*c,yaw:left.yaw,depth:end-start,
    storeys:Math.min(a.levels.length,b.levels.length)};
}
