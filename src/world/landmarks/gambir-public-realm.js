import * as THREE from 'three';
import { registerParcelExclusion } from '../arch/parcel-ledger.js';
import { ensureWorldSimRegistry } from '../arch/world-sim-registry.js';
import { renderGambirStreetLinks } from './gambir-street-links.js';
import { measure3DText, put3DText } from './text-3d.js';
import { GAMBIR_COACH, GAMBIR_PORTICO, gambirFasciaSignPlan, gambirFrame, kaiRelief } from '../streetscape/gambir-station.js';
import { gambirTransfers } from '../streetscape/gambir-station-cuts.js';

// Light green ceramic entrance piers, ivory screen, silver arched verandas.
// Extents and paths are in the real frontage frames, not the camera axes.
export function gambirPublicRealm(ctx, mat) {
  const { LMK, state, pts2, roadIntel:roads, LK:{frame,box,cyl,ext} }=ctx;
  const st=state.GAMBIR;
  if (!st || !roads) return;
  const F=gambirFrame(st.rings[0]), id=st.id;
  const {white,cream,ink,navy,glass,green,lime,alu,amber,orange,pave,stone,lawn,tile,light}=mat;
  const slate=mat.slate||ink, kaiMag=mat.kaiMag||orange, kaiIndigo=mat.kaiIndigo||navy;
  const put=(m,g,owner=id)=>LMK.put(m,g,owner);
  const block=(o,m,u,v,y,w,h,d,owner)=>put(m,box(o,u,v,y,w,h,d),owner);
  const word=(o,m,txt,u,v,y,h,owner=id)=>{
    const [x,z]=o.P(u,v);
    put3DText(LMK,m,txt,x,y,z,...o.v,h,.115,owner,.095,.05);
  };
  const run=(a,b,m,width,y,h,owner=-1)=>{
    const dx=b[0]-a[0], dz=b[1]-a[1];
    const o=frame((a[0]+b[0])/2,(a[1]+b[1])/2,Math.atan2(dz,dx));
    block(o,m,0,0,y,Math.hypot(dx,dz),h,width,owner);
  };
  const beds=[], palms=[];
  function plant(o,u,v,w,d,tree=false,low=false) {
    const [x,z]=o.P(u,v);
    if (roads.findGroundRoadAtFootprint(x,z,...o.u,w/2,d/2,.32,true) ||
        ctx.inBld?.(x,z,d*.5+.5)) return;
    const pt={x,z,w,d,u:o.u}; beds.push(pt);
    const kerbH=low?.43:.61, soilY=low?.28:.46;
    block(o,stone,u,v,-.15,w,kerbH,d,-1);
    block(o,lawn,u,v,soilY,w-.22,.08,d-.22,-1);
    const count=Math.max(1,Math.floor(w/1.3));
    for(let i=0;i<count;i++) {
      const [X,Z]=o.P(u+w*((i+.5)/count-.5),v);
      globalThis.window?.__EXTRA_SHRUBS?.push([X,soilY+.07,Z,o.ry,.75,.55+.11*(i%3),.58,.28,.46,.18]);
    }
    if(tree&&!ctx.inBld?.(x,z,3.5)) {
      state.EXTRA_TREES?.push([x,z,3,.80,.54,2]); palms.push(pt);
    }
  }

  for (const [wall,side] of [[F.w,1],[F.e,-1]]) {
    const o=frame(wall.x,wall.z,Math.atan2(wall.tz*side,wall.tx*side));
    const b=(...a)=>block(o,...a), mid=side*6.85;
    const reach=u=>roads.minGroundEdgeClearance(...o.P(u,0),{driveOnly:true,maxDist:10});
    // Keep each walk at the actual setback. The west service lane curves
    // away north of the court. Its curb must not continue through the lobby.
    const inner=[o.P(-72,0),o.P(72,0)],outer=[];
    for(let i=0;i<=36;i++) {
      const s=-72+i*4;
      const pt=o.P(s,Math.max(.6,reach(s)-.325));
      // Keep the bends but drop collinear 4 m samples. Earcut would emit
      // zero-area triangles after converting these coordinates to Float32.
      if(outer.length>1){
        const a=outer.at(-2), b=outer.at(-1);
        const area=Math.abs((b[0]-a[0])*(pt[1]-a[1])-(b[1]-a[1])*(pt[0]-a[0]));
        if(area<.038)outer.pop();
      }
      outer.push(pt);
    }
    put(pave,ext([[...inner,...outer.reverse()]],-.076,.38));
    b(amber,0,1.24,.38,143,.024,.27);
    // Ventilated horizontal screen over recessed ground glazing. The upper
    // register hides the generic small punched windows of the old extrusion.
    for(let j=-12;j<12;j++)b(glass,j*6+3,.024,.38,5.54,6.36,.12);
    b(lime,0,.22,6.74,150,.42,.45);
    for(let j=-12;j<=12;j++) {
      const s=j*6;
      b(cream,s,.335,.39,.48,6.35,.63);
      b(alu,s-1.6,.139,.40,.075,6.29,.128);
      b(alu,s+1.6,.139,.40,.075,6.29,.128);
    }
    for(const [lo,hi] of [[-74.9,mid-18.95],[mid+18.95,74.9]]) {
      const u=(lo+hi)/2,l=hi-lo;
      b(cream,u,.44,7.16,l,4.55,.48);
      b(ink,u,.52,11.71,l,.14,.43);
      for(let j=lo+2.8;j<hi-.3;j+=2.8)b(stone,j,.69,7.18,.064,4.49,.048);
    }
    // Photo shows one common green carrier with KAI to the left of Gambir.
    // Share the actual piers and fascia dimensions with the sign fitter.
    const {inner:innerPier,radius,fasciaBack,fasciaFace,fasciaBase,fasciaHeight}=GAMBIR_PORTICO;
    b(cream,mid,.26,7.16,37.9,4.84,.52);
    b(lime,mid,(fasciaBack+fasciaFace)*.5,fasciaBase,37.9,fasciaHeight,fasciaFace-fasciaBack);
    const label='Gambir', mark=gambirFasciaSignPlan(measure3DText(label,1,.095));
    const {logo,word:L}=mark;
    const [LX,LZ]=o.P(mid+logo.u,logo.v);
    kaiRelief(logo.w,logo.depth,(g,col)=>put(col===0xed6b23?orange:navy,g.rotateY(o.ry).translate(LX,logo.y,LZ)));
    const [wx,wz]=o.P(mid+L.u,L.v);
    put3DText(LMK,white,label,wx,L.y,wz,...o.v,L.h,L.depth,id,L.track,L.embed);
    for(const j of [-17.7,-innerPier,innerPier,17.7]) {
      const u=mid+j;
      put(lime,cyl(...o.P(u,.63),-.15,10.75,radius,.82,12));
      put(green,cyl(...o.P(u,.63),10.5,6.16,.52,.48,10));
      b(lime,u,.64,9.96,1.85,.81,1.69);
      b(ink,u,.31,16.24,1.75,.37,1.75);
    }
    // Arched metal skin segmented at the raised centre portico, with a
    // separate intrados, edge gutter, supports and warm downlight strip.
    for (const [a,bEnd,top,depth] of [[-70,mid-18.8,4.67,3.3],[mid-18.8,mid+18.8,6.11,4.05],[mid+18.8,71,4.67,3.3]]) {
      const width=bEnd-a, centre=(a+bEnd)/2;
      const curve=t=>top+2.2*t*(1-t);
      for(let i=0;i<8;i++) {
        const t=i/8,T=(i+1)/8, y=curve(t),Y=curve(T), dv=depth/8;
        const [x,z]=o.P(centre,(t+T)*depth*.5);
        put(alu,new THREE.BoxGeometry(width,.13,Math.hypot(dv,Y-y)+.014)
          .rotateX(-Math.atan2(Y-y,dv)).rotateY(o.ry).translate(x,(y+Y)*.5,z));
      }
      b(green,centre,depth,top-.32,width,.35,.23);
      b(green,centre,depth-.72,top-.33,width,.24,1.56);
      const count=Math.ceil(width/7.8);
      for(let j=0;j<count;j++) {
        const s=a+(j+.5)*width/count;
        const d=Math.min(depth-.55,reach(s)-.61);
        if(d<1.6)continue;
        put(green,cyl(...o.P(s,d),-.15,top-.27,.115,.11,8));
        b(green,s,depth*.5,top-.27,.15,.24,depth);
        b(light,s,1.74,top-.35,1.02,.085,.18);
      }
    }
    // Transfer signs under the eaves, sharing the same bracket as the canopy.
    for(const [s,text] of [[-43*side,'TAXI PICK-UP NORTH'],[44*side,'DROP OFF']]) {
      b(navy,s,3.225,3.24,5.55,.92,.12);
      word(o,white,text,s,3.29,3.49,text.length>10?.29:.51);
      for(const du of [-2.35,2.35])b(ink,s+du,3.22,4.12,.065,.46,.065);
    }
    // Mei 2025 Street View (east frontage): twin Access by KAI billboards flanking
    // the lime portico fascia + centered circular station clock.
    if (side === -1) {
      for (const bu of [mid - 26.8, mid + 26.8]) {
        b(ink,bu,.69,7.48,13.6,3.84,.16);
        b(kaiIndigo,bu-3.2,.77,7.58,6.9,3.64,.08);
        b(kaiMag,bu+3.4,.77,7.58,6.3,3.64,.08);
        b(orange,bu,.81,7.58,13.2,.24,.06);
        b(white,bu+5.3,.82,10.65,1.9,.38,.05);
        const [bx,bz]=o.P(bu-1.2,.84);
        kaiRelief(3.1,.08,(g,col)=>put(col===0xed6b23?orange:white,g.rotateY(o.ry).translate(bx,9.55,bz)));
        b(white,bu+2.6,.83,8.55,4.2,.30,.04);
        b(amber,bu+2.6,.83,8.12,3.0,.18,.04);
      }
      const [cx,cz]=o.P(mid,.58), [cx2,cz2]=o.P(mid,.63);
      // Mount cleanly on the cream upper band strictly ABOVE the lime fascia top (8.15 + 1.92 = 10.07 m).
      put(ink,new THREE.CylinderGeometry(.76,.76,.14,12).rotateX(Math.PI*.5).rotateY(o.ry).translate(cx,11.08,cz));
      put(white,new THREE.CylinderGeometry(.64,.64,.08,12).rotateX(Math.PI*.5).rotateY(o.ry).translate(cx2,11.08,cz2));
      b(ink,mid,.69,11.08,.06,.44,.04);
      b(ink,mid+.17,.69,11.22,.36,.055,.04);
    }
  }

  const coach=ctx.REC.b.find(r=>r.id===GAMBIR_COACH);
  if (coach) {
    const d=gambirFrame(pts2(coach.r[0])), o=frame(d.cx,d.cz,d.yaw);
    const owner=ctx.BID?.get(GAMBIR_COACH)??-1;
    const b=(...args)=>block(o,...args,owner);
    const L=Math.min(d.w.l,d.e.l)-.42;
    // Separate ground-level intercity shelter, open on both sides, not a
    // TransJakarta high-platform station. Two tiled strips seen from Monas.
    b(pave,0,0,-.15,L,.51,6.84);
    b(amber,0,2.28,.36,L-.14,.023,.24);
    for(const side of [-1,1]) {
      const [x,z]=o.P(0,side*1.82);
      put(tile,new THREE.BoxGeometry(L+.45,.16,3.77).rotateX(side*.215).rotateY(o.ry).translate(x,4.31,z),owner);
      b(cream,0,side*3.6,3.69,L+.48,.25,.17);
      b(green,0,side*2.79,3.51,L,.28,.14);
      for(let i=-4;i<=4;i++) put(green,cyl(...o.P(i*5,side*2.79),-.15,3.76,.117,.117,8),owner);
    }
    b(ink,0,0,4.59,L+.55,.17,.40);
    for(let i=-4;i<=4;i++) b(cream,i*5,0,3.59,.15,.23,6.85);
    b(glass,4.4,0,.36,8.2,2.94,3.15);
    b(cream,4.4,0,3.30,8.9,.32,3.48);
    b(navy,4.4,1.68,2.29,8.42,1,.28);
    word(o,white,'DAMRI',4.4,1.84,2.45,.66,owner);
    for(const u of [-18,-10,-5,13,18]){
      b(ink,u,0,.36,3,.44,.74);
      b(cream,u,0,.8,3.1,.1,.85);
      b(green,u,0,.85,3,.5,.095);
    }
    for (const v of [4.94,-4.56]) b(stone,v<0?-3:0,v,-.08,v<0?36:L,.43,v<0?2.24:3.04);
    for (const u of [-8,0,9]) plant(o,u,-6.48,5.2,1.29,u===0);
  }

  const verge=frame(F.cx,F.cz,F.yaw);
  // Claim Stasiun Gambir's east frontage, Pintu Timur, waterfall, yellow-tactile sidewalk (w1160588272),
  // triangular island (w1376518785 / w1376567027), central boulevard median, and Pejambon splitter in
  // CUSTOM_STERILE_RECTS so generic street-furniture.js never spawns random ojol tents, scooters,
  // blank green RPPJ gantries, stray planters, benches, bollards, or grates onto our authored frontage.
  {
    const [ecx, ecz] = verge.P(4, -33.6);
    registerParcelExclusion(ctx, ecx, ecz, 88, 12.6, -verge.a, 'gambir_east_frontage');
    registerParcelExclusion(ctx, 408, -779, 21, 16, 0, 'gambir_east_triangle');
    const [mcx, mcz] = verge.P(115, -56.0);
    registerParcelExclusion(ctx, mcx, mcz, 92, 4.2, -verge.a, 'gambir_merdeka_median');
    registerParcelExclusion(ctx, 442, -803, 24, 9, -0.186, 'gambir_pejambon_splitter');
  }
  // The eastern public footway continues north/south behind the service drive.
  // At its far side the paved leads terminate ON the two mapped footways.
  block(verge,pave,0,-30.61,-.11,151,.455,2.66,-1);
  block(verge,amber,0,-30.54,.345,150,.021,.26,-1);
  // Open Pintu Timur access apron (u = +3.0..+13.5, cleared of blocking wall w1160588281,
  // fences, planters, benches & trees so citizens can enter cleanly on foot or by motorbike).
  // Stops at v = -42.9 flush with w1160588272's concrete walk; perpendicular yellow tactile joins
  // w1160588272's continuous yellow tactile strip (v = -43.48) cleanly with zero duplicate crossbar.
  block(verge,pave,8.4,-37.2,-.10,10.6,.43,11.4,-1);
  block(verge,amber,8.5,-36.9,.335,.28,.020,12.6,-1);
  // Four short grey square concrete bollards at the outer curb lip strictly EAST of the yellow
  // tactile strip (v = -43.98: +0.27 m clear of yellow strip, +0.14 m clear of w29713020 asphalt; Mei 2025 SV).
  for(const bu of [5.6,7.4,9.6,11.4]) block(verge,stone,bu,-43.98,-.15,.22,1.18,.22,-1);
  // Single-Emitter WorldSimRegistry: register Gambir East pedestrian plaza, waterfall solid obstacle,
  // bollard posts, and verified station portals so both pedestrians & traffic read the exact same world!
  {
    const simReg = ensureWorldSimRegistry(ctx);
    const emitBoxObs = (id, kind, u0, u1, v0, v1, y0, y1) => {
      const c0 = verge.P(u0, v0), c1 = verge.P(u1, v0), c2 = verge.P(u1, v1), c3 = verge.P(u0, v1);
      simReg?.emitSolidObstacle?.({
        id, owner: 'gambir-public-realm', kind,
        x0: Math.min(c0[0], c1[0], c2[0], c3[0]),
        x1: Math.max(c0[0], c1[0], c2[0], c3[0]),
        z0: Math.min(c0[1], c1[1], c2[1], c3[1]),
        z1: Math.max(c0[1], c1[1], c2[1], c3[1]),
        y0, y1,
      });
    };
    // Open Pintu Timur pedestrian plaza walkable surface
    const pA = verge.P(3.1, -42.9), pB = verge.P(13.5, -42.9), pC = verge.P(13.5, -31.5), pD = verge.P(3.1, -31.5);
    simReg?.emitWalkSurface?.({
      id: 'gambir_pintu_timur_plaza', owner: 'gambir-public-realm', kind: 'plaza',
      x0: Math.min(pA[0], pB[0], pC[0], pD[0]), x1: Math.max(pA[0], pB[0], pC[0], pD[0]),
      z0: Math.min(pA[1], pB[1], pC[1], pD[1]), z1: Math.max(pA[1], pB[1], pC[1], pD[1]),
      y: 0.33, solidBelow: true,
    });
    // Waterfall feature wall + wing planter solid obstacles (blocks both pedestrians & vehicles!)
    emitBoxObs('gambir_waterfall_wall_obs', 'wall', 13.7, 28.9, -41.4, -39.0, 0, 2.28);
    emitBoxObs('gambir_north_hedge_border_obs', 'fence', -5.0, 2.6, -41.4, -40.2, 0, 1.15);
    // Verified Stasiun Gambir pedestrian entrance portals
    const [eInX, eInZ] = verge.P(8.4, -31.0);
    const [eOutX, eOutZ] = verge.P(8.4, -43.2);
    simReg?.emitPortal?.({
      id: 'gambir_east_ped_portal', owner: 'gambir-public-realm', kind: 'station_entrance',
      x: eInX, y: 0.33, z: eInZ, outX: eOutX, outZ: eOutZ, widthM: 8.0,
    });
  }
  // Dark-andesite tiered waterfall feature wall + KAI Gambir coping lettering strictly SOUTH
  // of the open entrance (u = +13.7..+23.3, never blocking w1376567027 crossing).
  block(verge,slate,18.5,-39.55,-.15,9.6,2.28,.96,-1);
  block(verge,glass,18.5,-40.08,.56,8.0,1.24,.10,-1);
  block(verge,slate,18.5,-40.18,-.15,8.4,.72,.68,-1);
  block(verge,glass,18.5,-40.55,.22,7.2,.46,.08,-1);
  // Wing stone-block planter wall further south (u = +23.3..+28.9).
  block(verge,stone,26.1,-39.55,-.15,5.6,1.72,.82,-1);
  // 3D KAI + Gambir lettering atop the waterfall coping facing east toward Jl. Medan Merdeka Timur.
  const wfEast=frame(...verge.P(18.5,-39.95),verge.a+Math.PI);
  const [wkx,wkz]=wfEast.P(-2.2,.20);
  kaiRelief(2.45,.14,(g,col)=>put(col===0xed6b23?orange:navy,g.rotateY(wfEast.ry).translate(wkx,2.52,wkz),-1));
  word(wfEast,white,'GAMBIR',1.55,.22,2.19,.66,-1);
  // Raised stone-curbed hedge border directly under the waterfall + wing wall (v = -40.82, > 2.1 m west of yellow line).
  block(verge,stone,21.3,-40.82,-.15,15.2,.42,1.12,-1);
  block(verge,lawn,21.3,-40.82,.27,14.96,.08,.90,-1);
  // Standalone black-and-orange vertical KAI wayfinding totem anchored at the north-east tip of the
  // waterfall curb planter (v = -41.18, > 2.3 m west of w1160588272 yellow tactile strip; Mei 2025 SV).
  block(verge,stone,14.3,-41.18,-.15,.60,.44,.52,-1);
  block(verge,ink,14.3,-41.18,.29,.52,1.98,.18,-1);
  block(verge,orange,14.3,-41.18,2.10,.54,.12,.20,-1);
  // Low stone-curbed hedge border immediately north of Pintu Timur housing the warning pole & curb PJU (Mei 2025 SV).
  block(verge,stone,-1.2,-40.82,-.15,7.4,.42,1.12,-1);
  block(verge,lawn,-1.2,-40.82,.27,7.16,.08,.90,-1);
  for(const [i,nu] of [-4.1,-2.6,-1.1,.4,1.9].entries()) {
    const [sx,sz]=verge.P(nu,-40.82);
    if(!roads.findGroundRoadAtFootprint(sx,sz,...verge.u,.42,.42,.25,true)) {
      globalThis.window?.__EXTRA_SHRUBS?.push([sx,.32,sz,verge.ry,.76,.50,.66,...(i%3===1?[.74,.34,.28]:[.23,.48,.19])]);
    }
  }
  // Silver steel cantilever warning sign north of Pintu Timur ("Hati-Hati Lintasan Bus Transjakarta"):
  // grounded strictly inside the planted verge strip (v = -40.85, > 2.5 m clear west of yellow line),
  // with overhead arm reaching east at y = 4.54 m and bright yellow warning face oriented PERPENDICULAR
  // to Jl. Medan Merdeka Timur facing SOUTH (+u) toward oncoming northbound traffic (Mei 2025 SV).
  put(alu,cyl(...verge.P(2.1,-40.85),-.15,4.90,.08,.09,6),-1);
  block(verge,alu,2.1,-42.90,4.54,.10,.10,4.20,-1);
  block(verge,ink,2.08,-43.75,3.82,.08,.98,1.94,-1);
  block(verge,amber,2.14,-43.75,3.88,.06,.86,1.82,-1);
  block(verge,ink,2.18,-43.75,4.38,.03,.08,1.34,-1);
  block(verge,ink,2.18,-43.75,4.14,.03,.08,1.46,-1);
  // Authentic Stasiun Gambir east-frontage galvanized curb PJU streetlamps (Mei 2025 SV):
  // anchored strictly inside the planted verge strip (v = -40.85, 1.6..2.9 m clear WEST of yellow tactile line,
  // driveOnly: true road clearance >= 1.85 m), angled luminaire reaching east over Jl. Medan Merdeka Timur,
  // zero poles inside Pintu Timur (u = 3..13.5) or blocking the waterfall face (u = 13.7..23.3).
  for(const lu of [-70,-48,-24,.4,25.5,49.5]) {
    const [lx,lz]=verge.P(lu,-40.85);
    if(roads.minGroundEdgeClearance(lx,lz,{driveOnly:true,maxDist:16})<1.85||ctx.inBld?.(lx,lz,1.2)) continue;
    put(alu,cyl(lx,lz,-.15,7.35,.068,.095,5),-1);
    block(verge,alu,lu,-42.20,7.16,.09,.09,2.80,-1);
    block(verge,light,lu,-43.45,7.08,.38,.09,.62,-1);
  }
  // Inner planted verge strip (shifted away from Pintu Timur gate u=3..13.5 & waterfall u=13.6..28.9).
  for(const s of [-69,-56,-43,-30,-17,-4,29,41,52,62]) {
    plant(verge,s,-33.33,8.63,2.18,true);
  }
  // Low roadside hedge planter beds strictly outside the open Pintu Timur gate, north-gate curb & waterfall.
  for(const s of [-69,-56,-43,-30,-17,34,47]) {
    plant(verge,s,-40.35,6.8,1.25,false,true);
  }
  // Grounded paved bench alcoves flanking the inner walk (zero lonely benches on raw grass!).
  const wa = ctx.WORLD_ANCHORS;
  for(const s of [-56,-30,-17,34,47]) {
    block(verge,pave,s,-35.8,-.10,4.2,.38,1.55,-1);
    block(verge,stone,s,-35.8,-.15,3.6,.82,.68,-1);
    block(verge,ink,s,-35.8,.67,3.69,.10,.76,-1);
    if (wa) {
      if (!wa.seats) wa.seats = [];
      if (!wa._seatKeys) wa._seatKeys = new Set();
      for (const du of [-0.95, 0.95]) {
        const [bx, bz] = verge.P(s + du, -35.8);
        const [ax, az] = verge.P(s + du, -36.65);
        const floorY = 0.28, seatY = 0.67;
        const key = `${Math.round(bx * 4)},${Math.round(floorY * 4)},${Math.round(bz * 4)}`;
        if (wa._seatKeys.has(key)) continue;
        wa._seatKeys.add(key);
        wa.seats.push({
          x: bx, y: floorY, seatY, floorY, z: bz,
          appX: ax, appZ: az,
          yaw: verge.ry + Math.PI,
          kind: 'bench', tableId: '', tableX: bx, tableZ: bz,
          venueOsmId: 'gambir_east_plaza', cellKey: '',
          streamedActive: true, damaged: false, elevated: false, occ: -1,
        });
        wa._anchorsVersion = (wa._anchorsVersion || 0) + 1;
      }
    }
  }
  // Straight, disciplined tropical hedge border seated inside the waterfall stone planter bed (Mei 2025 SV).
  for(const [i,wu] of [15.8,17.4,19.0,20.6,22.2,24.2,26.0,27.8].entries()) {
    const [sx,sz]=verge.P(wu,-40.82);
    if(!roads.findGroundRoadAtFootprint(sx,sz,...verge.u,.42,.42,.25,true)) {
      const col=i%4===1?[.74,.34,.28]:[.23,.48,.19];
      globalThis.window?.__EXTRA_SHRUBS?.push([sx,.32,sz,verge.ry,.78,.52,.68,...col]);
    }
  }
  // Formal Jakarta civic boulevard landscaping & median lighting opposite Stasiun Gambir
  // (disciplined raised stone median planters, uniform royal-palm rhythm, straight trimmed hedges,
  // and strictly road-clear twin-arm boulevard PJU lamps — zero random scatter or lane-clipping poles).
  const addMedianTree=(x,z,sp=3,sc=.86)=>{
    const clr=roads.minGroundEdgeClearance(x,z,{driveOnly:false,maxDist:20});
    if(clr<2.25||ctx.inBld?.(x,z,2.5))return false;
    state.EXTRA_TREES?.push([x,z,sp,sc,.52,2]);
    return true;
  };
  const addMedianShrub=(x,z,yaw,sx,sy,sz,bloom=false,y=.28)=>{
    const clr=roads.minGroundEdgeClearance(x,z,{driveOnly:false,maxDist:16});
    if(clr<1.35||ctx.inBld?.(x,z,.8))return;
    const col=bloom?[.76,.35,.28]:[.22,.49,.20];
    globalThis.window?.__EXTRA_SHRUBS?.push([x,y,z,yaw,sx,sy,sz,...col]);
  };
  const addBoulevardLamp=(x,z,yaw)=>{
    const clr=roads.minGroundEdgeClearance(x,z,{driveOnly:false,maxDist:20});
    if(clr<2.45||ctx.inBld?.(x,z,1.2))return false;
    const lf=frame(x,z,yaw);
    // Verify BOTH cantilevered lamp heads stay clear of adjacent carriageways.
    for(const dv of [-1.25,1.25]){
      const [hx,hz]=lf.P(0,dv);
      if(roads.minGroundEdgeClearance(hx,hz,{driveOnly:false,maxDist:16})<1.15)return false;
    }
    put(alu,cyl(x,z,-.15,6.45,.08,.11,6),-1);
    block(lf,alu,0,0,6.22,.10,.10,2.45,-1);
    block(lf,light,0,-1.16,6.14,.36,.09,.54,-1);
    block(lf,light,0,1.16,6.14,.36,.09,.54,-1);
    return true;
  };
  let _medianObsIdx = 0;
  const _emitBedObstacle = (o, u, v, w, d, tag) => {
    const sr = ctx.worldSimRegistry;
    if (!sr?.emitSolidObstacle) return;
    const hw = w * 0.5 + 0.14, hd = d * 0.5 + 0.14;
    const pts = [o.P(u - hw, v - hd), o.P(u + hw, v - hd), o.P(u + hw, v + hd), o.P(u - hw, v + hd)];
    let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
    for (const [px, pz] of pts) { if (px < x0) x0 = px; if (px > x1) x1 = px; if (pz < z0) z0 = pz; if (pz > z1) z1 = pz; }
    sr.emitSolidObstacle({ id: `${tag}_${_medianObsIdx++}`, owner: 'gambir_public_realm', kind: 'planter', x0, z0, x1, z1, y0: 0, y1: 0.95 });
  };
  const addMedianBed=(o,u,v,w,d,hasPalm=true)=>{
    const [bx,bz]=o.P(u,v);
    if(roads.findGroundRoadAtFootprint(bx,bz,...o.u,w*.5,d*.5,.55,false)||ctx.inBld?.(bx,bz,d*.5+.5))return false;
    block(o,stone,u,v,-.15,w,.44,d,-1);
    block(o,lawn,u,v,.29,w-.22,.08,d-.22,-1);
    _emitBedObstacle(o, u, v, w, d, 'gambir_median_bed');
    const n=Math.max(2,Math.floor(w/1.45));
    for(let k=0;k<n;k++){
      const [sx,sz]=o.P(u+w*((k+.5)/n-.5),v);
      const isEdge=k===0||k===n-1;
      addMedianShrub(sx,sz,o.ry,.78,.52,.68,isEdge,.34);
    }
    if(hasPalm) addMedianTree(bx,bz,3,.86);
    return true;
  };
  // 1) Main triangular east traffic island (w1376518785) directly opposite Pintu Timur:
  //    formal axial parterre bed, 3 aligned royal palms, straight edge hedges, 1 centered PJU, directional sign.
  const triO=frame(405.5,-771.2,verge.a);
  if(roads.minGroundEdgeClearance(405.5,-771.2,{driveOnly:false,maxDist:20})>5.2){
    // Axial stone-curbed island garden (12.8 m long x 3.2 m wide, strictly inside triangle).
    block(triO,stone,0,0,-.15,12.8,.44,3.2,-1);
    block(triO,lawn,0,0,.29,12.56,.08,2.96,-1);
    _emitBedObstacle(triO, 0, 0, 12.8, 3.2, 'gambir_tri_island');
    // Symmetrical 3-palm civic avenue spine along the island centerline.
    for(const pu of [-4.6,0,4.6]){
      const [px,pz]=triO.P(pu,0);
      addMedianTree(px,pz,3,.88);
    }
    // Crisp trimmed perimeter hedge rows running straight along BOTH long edges of the parterre.
    for(const sv of [-1.05,1.05]){
      for(let k=0;k<8;k++){
        const su=-5.25+k*1.50;
        const [sx,sz]=triO.P(su,sv);
        addMedianShrub(sx,sz,triO.ry,.80,.50,.68,k===0||k===7,.34);
      }
    }
    // Single centered twin-arm boulevard PJU lamp halfway between palms (clr > 6 m!).
    const [lx,lz]=triO.P(-2.3,0);
    addBoulevardLamp(lx,lz,verge.a);
    // Brown/dark directional street signpost cleanly tucked at the south-west approach corner.
    const sf=frame(402.4,-777.8,verge.a+Math.PI);
    if(roads.minGroundEdgeClearance(402.4,-777.8,{driveOnly:false,maxDist:16})>2.6){
      put(alu,cyl(...sf.P(-.55,0),-.15,2.65,.045,.055,6),-1);
      put(alu,cyl(...sf.P(.55,0),-.15,2.65,.045,.055,6),-1);
      block(sf,slate,0,0,1.95,1.55,.72,.08,-1);
      block(sf,white,0,.048,2.08,1.28,.12,.03,-1);
      block(sf,amber,0,.048,1.84,.96,.10,.03,-1);
    }
  }
  // 2) Jl. Medan Merdeka Timur central boulevard median (between w29713020 & w109069460, z=-744..-592):
  //    segmented raised stone-curbed median beds, uniform royal-palm rhythm (15 m), centered hedges & lamps.
  const wMerW=ctx.ROADS.find(r=>r.r.id==='w29713020'&&!r.r.y&&!r.r.underpass);
  const wMerE=ctx.ROADS.find(r=>r.r.id==='w109069460'&&!r.r.y&&!r.r.underpass);
  if(wMerW&&wMerE){
    const xAtZ=(pl,tz)=>{
      for(let i=1;i<pl.p.length;i++){
        const [ax,az]=pl.p[i-1],[bx,bz]=pl.p[i];
        if((az<=tz&&tz<=bz)||(bz<=tz&&tz<=az)) return ax+(bx-ax)*((tz-az)/(bz-az||1));
      }
      return null;
    };
    let medIdx=0;
    for(let tz=-742;tz<=-592;tz+=15.0,medIdx++){
      const x1=xAtZ(wMerW.pl,tz), x2=xAtZ(wMerE.pl,tz);
      if(x1===null||x2===null)continue;
      const mx=(x1+x2)*.5;
      const clr=roads.minGroundEdgeClearance(mx,tz,{driveOnly:false,maxDist:20});
      if(clr<2.25)continue; // skips z=-619 U-turn cut cleanly
      const x1n=xAtZ(wMerW.pl,tz+6), x2n=xAtZ(wMerE.pl,tz+6);
      const yaw=(x1n!==null&&x2n!==null)?Math.atan2(6,(x1n+x2n)*.5-mx):verge.a;
      const mo=frame(mx,tz,yaw);
      addMedianBed(mo,0,0,9.2,1.38,true);
      if(medIdx%2===0){
        const [lx,lz]=mo.P(7.5,0);
        addBoulevardLamp(lx,lz,yaw);
      }
    }
  }
  // 3) Jl. Pejambon / Transjakarta busway splitter median (x=422..460, z=-800..-807):
  //    3 aligned raised stone-curbed median beds (yaw = atan2(-3.1, 16.5) = -0.186 rad), uniform palms & 1 centered PJU.
  for(const [i,[px,pz]] of [[425.0,-800.2],[441.5,-803.2],[458.0,-806.4]].entries()){
    const po=frame(px,pz,-.186);
    addMedianBed(po,0,0,7.8,1.38,true);
    if(i===1){
      const [lx,lz]=po.P(8.25,0);
      addBoulevardLamp(lx,lz,-.186);
    }
  }
  // The knee of the east sidewalk is the signalised Pejambon intersection,
  // NOT a third invented BRT station. Walk links span only the service lanes.
  const crossings=[];
  for (const rd of ctx.ROADS) for(const link of gambirTransfers(rd)) {
    const [x,z,tx,tz]=rd.pl.at(link.at), road=frame(x,z,Math.atan2(tz,tx));
    const sign=Math.sign((link.end[1]-z)*tx-(link.end[0]-x)*tz);
    const hw=rd.r.w*.5, y=rd.y0, p=road.P(0,sign*(hw+.79));
    const b=(...args)=>block(road,...args,-1);
    // Flush landings at the lowered curb rather than a slab across traffic.
    for (const side of [-1,1]) {
      b(stone,0,side*(hw+.415)+.0001,-.14,3.68,y+.175,.808);
      b(amber,0,side*(hw+.22),y+.035,3.36,.016,.27);
    }
    for(let j=-2;j<=2;j++) b(white,j*.67,0,y+.017,.38,.014,2*hw-.2);
    // At the diagonal south path, align the landing end with the kerb;
    // a centred rectangular stroke would clip the drive at the inside turn.
    const a=road.P(-1.64,sign*(hw+.79)), corner=road.P(1.64,sign*(hw+.79));
    const delta=[link.end[0]-p[0],link.end[1]-p[1]];
    const far=([x,z])=>[x+delta[0],z+delta[1]];
    put(pave,ext([[a,corner,far(corner),far(a)]],-.061,.322),-1);
    run(road.P(0,sign*(hw+.62)),link.end,amber,.29,.322,.021);
    if(rd.r.id==='w201183598'){
      const land=road.P(0,-sign*(hw+.8)), gate=[277.45,-771.8];
      run(land,gate,pave,3.12,-.058,.382);
      run(land,gate,amber,.29,.324,.016);
    }
    crossings.push([rd.r.id,x,z]);
  }
  return {crossings,beds,palms,links:renderGambirStreetLinks(ctx,mat)};
}

