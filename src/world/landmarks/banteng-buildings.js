import * as THREE from 'three';
import { civicKit } from './civic-kit.js';
import { createJakartaUrbanProps } from './jakarta-urban-props.js';
import { mk3DChannelMat } from './text-3d.js';
import { parkVehicle } from '../../sim/parked-cars.js';
import { BORO, fromAerial, parcelDetails, arrivalFootprint, entranceBed } from './borobudur-site-plan.js';
import { putBorobudurMonument } from './borobudur-monument.js';
import { HOTEL } from './banteng-plan.js';

/* Hotel Borobudur, the Pertamina podium and the plain blocks round Lapangan Banteng.
   VERIFIED: white balcony-banded slab with a heavier crown, low podium and a separate ballroom block to the east, pool garden on the south (photographs and satellite view).
   INFERRED: storey heights, roof plant, the unnamed offices. */
export function initBantengBuildings(ctx, clear, tennis) {
  const { BID, LMK, REC, addDet, box, cyl, edges, ext, lampLM, orient, patch, pts2, rep, spireM, stoneLM } = ctx, { frame, hollowParapet, safeInset } = ctx.LK;
  const K = civicKit(ctx), { civicBlock, colonial, deck, glass, hedge, iron, outFrame, outward, solid, text, turf, white } = K;
  const props = createJakartaUrbanProps(ctx);
  const ivory = solid(0xe0dccf, 'lbIvory', 0.6), shade = solid(0x8c8f8c, 'lbLouver', 0.7), water = solid(0x2f9fb8, 'rePool', 0.14, 0.1), tiles = solid(0xcfd6d4, 'reTile', 0.5), wood = solid(0x8a6140, 'reWood', 0.8), seatM = [solid(0xb5302b, 'reSeat0', 0.6), solid(0x1f5f9e, 'reSeat1', 0.6)], steel = solid(0xaab2b8, 'reSteel', 0.4, 0.45), red = solid(0x9a4a30, 'lbTile', 0.8);
  const gold = mk3DChannelMat(patch, rep, 'lbGold', 0xb98d3e, 'vec3(1.3, 0.95, 0.45)'), dark = mk3DChannelMat(patch, rep, 'lbDark', 0x3a3f45, 'vec3(0.9, 0.9, 0.9)');
  const inR = (W, x, z) => { let c = false; for (let i = 0, j = W.length - 1; i < W.length; j = i++) if ((W[i][1] > z) !== (W[j][1] > z) && x < (W[j][0] - W[i][0]) * (z - W[i][1]) / (W[j][1] - W[i][1]) + W[i][0]) c = !c; return c; };
  const flatRoof = (put, ring, y, wall, yaw, every = 13) => {
    put(deck, ext([safeInset(ring, 0.3)], y - 0.1, y + 0.08)); put(wall, hollowParapet(ring, y - 0.2, y + 1.1, 0, 0.45));
    const safe = safeInset(ring, 1.8), m = [0, 1].map(k => ring.reduce((s, p) => s + p[k], 0) / ring.length), G = frame(m[0], m[1], yaw);
    let n = 0; for (let u = -130; u <= 130; u += every) for (let v = -60; v <= 60; v += every) { if (![[-4, -3], [4, -3], [4, 3], [-4, 3]].every(([a, b]) => inR(safe, ...G.P(u + a, v + b)))) continue; const k = n++ % 4;
      if (k === 0) { put(shade, box(G, u, v, y, 5, 1.8, 3.4)); for (const a of [-1.2, 1.2]) put(iron, cyl(...G.P(u + a, v), y + 1.8, 0.12, 0.8, 0.8, 12)); } else if (k === 1) { put(stoneLM, box(G, u, v, y, 7, 0.5, 4)); put(hedge, box(G, u, v, y + 0.4, 6.5, 0.45, 3.5)); } else if (k === 2) { put(wall, box(G, u, v, y, 4, 2.6, 3)); put(deck, box(G, u, v, y + 2.6, 4.4, 0.18, 3.4)); } else for (const a of [-2, 0, 2]) { put(ivory, box(G, u + a, v, y, 1.5, 1.1, 1.2)); put(iron, cyl(...G.P(u + a, v), y + 1.1, 0.06, 0.42, 0.42, 10)); } }
  };

  addDet('w121706052', ({ fid, ring }) => {
    const put = (m, g) => LMK.put(m, g, fid), F = frame(HOTEL.x, HOTEL.z, HOTEL.yaw), H = 60, u0 = -83, u1 = 68, um = (u0 + u1) / 2, L = u1 - u0, vm = -4, D = 21, B = 9;
    /* podium */
    const arrival=arrivalFootprint(ring,REC.r,pts2);
    for(const part of arrival){put(stoneLM,ext(part,-.15,.9));
      put(glass,ext(part,.9,B-1.40));put(white,ext(part,B-1.40,B));}
    for(const e of edges(ring,5)){const fr=outward(e,ring),n=Math.max(1,Math.round(e.l/5));
      for(let i=0;i<=n;i++){const u=-e.l/2+i*e.l/n,[x,z]=fr.P(u,-.52);
        if(clear.road(x,z)>.92)put(white,box(fr,u,-.52,-.1,.60,B,.65));}}
    put(deck, ext([safeInset(ring, .45)], B, B+.14)); put(white, hollowParapet(ring, B-.17, B+.85, 0, .40));
    /* guest slab: recessed glass, balcony ledges, slim walls between rooms */
    put(glass, box(F, um, vm, B, L - 2, H - B, D - 4.4)); const floors = 15, fh = (H - 9 - B) / floors;
    for (const s of [-1, 1]) {
      for (let k = 0; k <= floors; k++) { const y = B + k * fh; put(white, box(F, um, vm + s * (D / 2 - 1.1), y - 0.15, L, 0.3, 2.2)); put(white, box(F, um, vm + s * (D / 2 - 0.1), y, L, 1, 0.2)); }
      for (let u = u0; u <= u1 + 0.1; u += L / 44) put(ivory, box(F, u, vm + s * (D / 2 - 1.2), B, 0.35, H - 9 - B, 2));
      /* crown: three storeys pushed outward behind deep vertical fins */
      put(white, box(F, um, vm + s * (D / 2 + 0.2), H - 9.4, L + 1.6, 1.3, 1.8)); put(white, box(F, um, vm + s * (D / 2 + 0.2), H - 0.9, L + 1.6, 1.5, 1.8));
      for (let u = u0; u <= u1 + 0.1; u += L / 66) put(white, box(F, u, vm + s * (D / 2 + 0.1), H - 8.4, 0.5, 7.8, 1.6));
    }
    put(white, box(F, um, vm, H - 9.4, L - 1, 1.2, D - 1)); put(deck, box(F, um, vm, H - 0.2, L, 0.4, D));
    // The end elevations have deep vertical window bays below a projecting banded head.
    // The photographs do not show four-metre-high letters on either residential crown.
    for(const side of [-1,1]){const u=side<0?u0:u1, dat=u+side*1.6;
      put(glass,box(F,u,vm,B,3.1,H-B,D-.52));
      for(const edge of [-1,1])put(white,box(F,dat,vm+edge*(D/2-1.05),B,2.35,H-B+1.0,2.1));
      for(let k=-3;k<=3;k++)put(ivory,box(F,dat,vm+k*2.05,B+1.4,1.56,H-B-13.1,.50));
      for(let y=H-12;y<H+1;y+=2.85)put(white,box(F,dat+.52*side,vm,y,2.35,1.21,D));
      put(deck,box(F,dat,vm,H+1,2.8,.21,D+.30));
    }
    const mid=-10;
    put(white,box(F,mid,vm+D/2+1.25,B,6.8,H-B+1.42,3.1));
    // Stepped service/roof spine with two uncovered strips; omit the prior speculative mast,
    // rooftop garden grid and banks of freestanding tanks across the occupied tower.
    for(const [u,w,v,d,h] of [[-47,49,-2,8.5,2.5],[21,48,-2.7,8.6,2.5],[mid,10,0,13.6,3.4]]){
      put(ivory,box(F,u,vm+v,H+.22,w,h,d));put(deck,box(F,u,vm+v,H+.22+h,w+.25,.13,d+.25));}
    for(const side of [-1,1])put(white,box(F,um,vm+side*(D/2-.2),H+.23,L,.55,.38));
    // Ballroom footprint digitised on the low east podium, not a conditional box that
    // disappears when one guessed corner falls outside an irregular OSM polygon.
    const hall = BORO.hall;
    put(ivory,ext([hall],B+.12,16.3));put(white,hollowParapet(hall,16.0,16.78,0,.37));
    put(tiles,ext([safeInset(hall,.48)],16.27,16.41));
    for(const [i,j] of [[0,1],[3,2]]){const [x0,z0]=hall[i],[x1,z1]=hall[j];
      const f=frame((x0+x1)/2,(z0+z1)/2,Math.atan2(z1-z0,x1-x0));
      put(ivory,box(f,0,0,14.9,Math.hypot(x1-x0,z1-z0),.58,.54));}
    // Main hotel vehicle loop w556967373: take the cover to the mapped inner arm.
    const C=frame(853.0,-1271.0,HOTEL.yaw);
    put(white,box(C,0,0,5.45,28,1.03,10.1));put(deck,box(C,0,0,6.48,27.6,.13,9.8));
    put(tiles,box(C,0,0,5.33,26.45,.12,8.5));
    for (const u of [-11.4,0,11.4]) for (const v of [-4.35,4.35]) {
      const [x,z]=C.P(u,v);if(clear.road(x,z)>.5)put(white,box(C,u,v,-.15,.72,5.64,.72));}
    const nameBed=entranceBed(clear);
    if(nameBed.length>=6){
      put(stoneLM,ext([nameBed],-.12,.465));put(turf,ext([safeInset(nameBed,.16)],.455,.53));
      // Low groundcover behind, not a new palm obscuring the inscription.
      for(let i=0;i<8;i++){const x=757+i*.62,z=-1243.73-.11*i+.55*Math.sin(i*2);
        if(clear.road(x,z)>1.08)(window.__EXTRA_SHRUBS||=[]).push([x,.53,z,i*.61,.83,.42,.72,.18,.34,.14,'shrubBloom']);}
    }
    putBorobudurMonument(ctx,fid,{stone:solid(0x414347,'boroAndesite',.94),
      trim:solid(0x4e5050,'boroAndesiteTrim',.88),brass:solid(0xb29355,'boroBrass',.42,.54)});
    // The old second canopy was wholly inside the east ballroom; no physical east entrance is established.
    /* south garden: checkered pool deck, Olympic pool, SW kids pool, cabanas, white tensile sail, fountain & 6 outdoor tennis courts! */
    const site = (m, g) => LMK.put(m, g, -1), q = BORO.pool, G = frame(q.x, q.z, q.yaw);
    const charBand = solid(0x3a3e44, 'reChar', 0.78), tanPave = solid(0xc9bda6, 'reTanP', 0.68), greenCourt = solid(0x286e4a, 'reCrtG', 0.76), greyCourt = solid(0x52575e, 'reCrtGr', 0.80);
    // Native ground and canopy between wings remain continuous; no overprinted rectangular lawn.
    site(tanPave, box(G, 0, 0, -0.15, q.l + 10, 0.36, q.w + 10));
    // Stone pool rim is a ring; the water is not two solid overlapping lids.
    const rr=(L,W)=>[[-L/2,-W/2],[L/2,-W/2],[L/2,W/2],[-L/2,W/2]].map(([u,v])=>G.P(u,v));
    site(white,ext([rr(q.l+1.2,q.w+1.2),rr(q.l,q.w).reverse()],.16,.37));
    site(water,box(G,0,0,.11,q.l,.20,q.w));
    // Children's pool sits on the west/south side of the long pool, separate from the main basin.
    const cq=frame(...fromAerial([397,665]),q.yaw);site(white,box(cq,0,0,.03,7.9,.27,6.65));site(water,box(cq,0,0,.30,6.96,.035,5.70));
    // A single low, pale shade roof sits east of the pool; aerial imagery does not
    // support the old circular fountain or duplicate cone-shaped tents on this strip.
    const cab=frame(...fromAerial([452,615]),q.yaw);
    site(tiles,box(cab,0,0,2.68,13.4,.25,4.6));
    for(const u of [-5.7,0,5.7])for(const v of [-1.8,1.8]){const [x,z]=cab.P(u,v);site(steel,cyl(x,z,.10,2.65,.085,.085,8));}
    /* Pool deck furniture, not additional architectural masses */
    for (let u = -18; u <= 18; u += 4) for (const s of [-1, 1]) {
      site(wood, box(G, u, s * (q.w / 2 + 2.2), 0.2, 0.7, 0.4, 1.9));
      if (u % 8 === 2 || u % 8 === -6) {
        const [x, z] = G.P(u + 1.6, s * (q.w / 2 + 2.4));
        site(steel, cyl(x, z, 0.2, 2.4, 0.05, 0.05, 5));
        site(charBand, new THREE.ConeGeometry(1.75, 0.65, 8).translate(x, 2.9, z));
      }
    }
    // The two OSM pitch enclosures contain two visible side-by-side courts each.
    // Do not stamp six guessed courts, a disconnected track or a tennis grid over the garden.
    for(const bank of BORO.courts)for(const [x,z] of bank.centres)
      tennis(LMK,ctx.LK,frame(x,z,bank.yaw),.14,{apronW:12.65,apronL:27.3,fenceH:2.75,withLights:false},
        {apron:turf,court:greenCourt,line:white,post:steel,wood,light:lampLM},-1);
    site(greenCourt,ext([BORO.narrowCourt],.01,.15));
    // Road data own the driving lanes. Paving stops at the aerial lot edges; all short
    // islands and each individual bay separator have horizontal clearance on both atlases.
    for(const ring of BORO.parking)site(charBand,ext([ring],-.10,.125));
    const planned=parcelDetails(clear);
    for(const [x,z,yaw] of planned.bays)site(tiles,box(frame(x,z,yaw),0,0,.126,.095,.014,4.4));
    for(const [x,z,yaw] of planned.islands){const fr=frame(x,z,yaw);site(stoneLM,box(fr,0,0,.095,2.48,.15,1.18));site(turf,box(fr,0,0,.245,2.24,.055,.97));}
    planned.carBays.forEach(([x,z,a],i)=>parkVehicle(ctx,x,z,a,.147,'car',null,{occupied:i%3===1||i%7===0}));
    (ctx.state.EXTRA_TREES||=[]).push(...planned.trees);

  });

  addDet('w1178759822', ({ fid, ring, o }) => {
    const put = (m, g) => LMK.put(m, g, fid), um = (o.u0 + o.u1) / 2, vm = (o.v0 + o.v1) / 2, [x, z] = o.P(um, vm), long = o.L >= o.W, n = long ? o.v : o.u, s = n[0] * (853 - x) + n[1] * (-1592.5 - z) > 0 ? 1 : -1, f = outFrame(x, z, n[0] * s, n[1] * s), L = Math.max(o.L, o.W), D = Math.min(o.L, o.W);
    put(stoneLM, box(f, 0, 0, -0.15, L, 0.5, D)); for (let k = 0; k < 5; k++) { const v = D / 2 - (k + 0.5) * D / 6; put(white, box(f, 0, v, 0.2, L - 1, 0.4 + k * 0.45, D / 6)); for (let u = -L / 2 + 1.2; u < L / 2 - 1; u += 0.9) put(seatM[Math.floor((u + L / 2) / 6) % 2], box(f, u, v, 0.6 + k * 0.45, 0.55, 0.45, 0.5)); }
    put(white, box(f, 0, -D / 2 + 0.3, 0, L, 5.6, 0.5)); for (let i = 0; i <= 6; i++) { const u = -L / 2 + 0.5 + i * (L - 1) / 6; put(steel, box(f, u, -D / 2 + 0.6, 0, 0.4, 7, 0.5)); put(steel, box(f, u, 0.6, 6.6, 0.25, 0.4, D + 1)); } put(white, box(f, 0, 0.6, 6.95, L + 1.4, 0.25, D + 2)); put(red, box(f, 0, D / 2 + 1.5, 6.7, L + 1.4, 0.7, 0.2)); text(dark, 'STADION BANTENG', f, 0, D / 2 + 1.65, 6.78, 0.5, fid);
  });

  const office = (b, H, floors, name, roof = 'hip') => { const put = civicBlock(b, { H, floors, roof, tile: red, rise: 4.5, wall: H > 15 ? white : ivory }); const e = edges(b.ring, 8).sort((p, q) => q.l - p.l)[0]; if (e && name) text(dark, name, outward(e, b.ring), 0, 0.3, H - 1.6, 0.8, b.fid); return put; };
  addDet('w155242951', b => office(b, 18, 5, '', 'flat'));
  addDet('w28705693', b => office(b, 16, 4, ''));
  addDet('w501941669', b => office(b, 14, 4, ''));
  /* Musro (w1162337667 — cruciform multi-wing building east of pool, dark brownish-grey hipped roof & light ridge caps!) */
  addDet('w1162337667', b => {
    const darkBrownTile = solid(0x52413a, 'lbMusRf', 0.78);
    const put = colonial(b, { H: 8.8, rise: 3.8, tile: darkBrownTile });
    const eEnt = edges(b.ring, 8).sort((p, q) => q.l - p.l)[0];
    if (eEnt) {
      const f = outward(eEnt, b.ring);
      put(deck, box(f, 0, 1.4, -0.15, Math.min(18, eEnt.l * 0.7), 0.42, 3.8));
      put(white, box(f, 0, 1.4, 3.4, Math.min(14, eEnt.l * 0.55), 0.28, 3.2));
      text(gold, 'MUSRO', f, 0, 3.05, 3.55, 0.72, b.fid);
    }
    return put;
  });
  /* Klub & Spa Borobudur (w490040115 — white vertical-ribbed fitness center right beside Olympic Pool!) */
  addDet('w490040115', b => {
    const put = civicBlock(b, { H: 12.0, floors: 3, roof: 'flat', tile: red, rise: 0, wall: white });
    for (const e of edges(b.ring, 5)) {
      const f = outward(e, b.ring);
      const n = Math.max(2, Math.round(e.l / 3.0));
      for (let i = 0; i <= n; i++) put(white, box(f, -e.l * 0.5 + i * e.l / n, 0.22, 0.2, 0.36, 11.6, 0.48));
    }
    const ePool = edges(b.ring, 8).sort((p, q) => q.l - p.l)[0];
    if (ePool) {
      const f = outward(ePool, b.ring);
      put(glass, box(f, 0, 1.2, 3.6, Math.min(12, ePool.l * 0.6), 0.16, 2.8));
      text(dark, 'KLUB & SPA BOROBUDUR', f, 0, 0.38, 10.6, 0.68, b.fid);
    }
    return put;
  });

  // Pertamina podium is part of the shared Perwira building owner.
}
