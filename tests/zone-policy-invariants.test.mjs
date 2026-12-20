import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

import {
  RESTRICTED_COMPOUNDS,
  queryRestrictedCompound,
  isForbiddenTypology,
  enforceZonePolicyOnRecord,
} from '../src/world/arch/zone-policy.js';
import { applySiteRoles } from '../scripts/world-compiler/site-ownership.mjs';
import { INFERRED_LU, INFERRED_TYP } from '../src/world/buildings/civic-taxonomy.js';

const ROOT = process.cwd();
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

function ringAreaM2(flat, q) {
  let a = 0;
  const n = flat.length / 2;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    a += (flat[i * 2] * q) * (flat[j * 2 + 1] * q) - (flat[j * 2] * q) * (flat[i * 2 + 1] * q);
  }
  return Math.abs(a) * 0.5;
}

function ringCenter(flat, q) {
  let sx = 0, sz = 0;
  const n = flat.length / 2;
  for (let i = 0; i < n; i++) {
    sx += flat[i * 2] * q;
    sz += flat[i * 2 + 1] * q;
  }
  return [sx / Math.max(1, n), sz / Math.max(1, n)];
}

test('1. RESTRICTED_COMPOUNDS bboxes are well-formed and cover real OSM buildings in jakpus.json.gz', () => {
  assert.ok(RESTRICTED_COMPOUNDS.length >= 10, 'expected >= 10 authoritative restricted compounds');
  const raw = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(ROOT, 'public/data/jakpus.json.gz'))));
  const q = raw[0].q;
  const buildings = raw.filter(r => r && r.k === 'b' && r.r?.[0]?.length >= 6);

  for (const c of RESTRICTED_COMPOUNDS) {
    const [x0, z0, x1, z1] = c.bbox;
    assert.ok(x1 > x0 && z1 > z0, `invalid bbox for ${c.id}`);
    assert.equal(c.allowResidential, false, `${c.id} must forbid residential fallback`);
    assert.equal(c.allowSimulatedRetail, false, `${c.id} must forbid simulated retail`);
    const hits = buildings.filter(b => {
      const [cx, cz] = ringCenter(b.r[0], q);
      return cx >= x0 && cx <= x1 && cz >= z0 && cz <= z1;
    });
    assert.ok(hits.length > 0, `restricted compound ${c.id} must cover real OSM buildings`);
  }
});

test('2. Zero untyped/unnamed buildings inside any restricted compound resolve to rumah/kampung/ruko or keep village roof rf=1', () => {
  const raw = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(ROOT, 'public/data/jakpus.json.gz'))));
  const q = raw[0].q;
  const buildings = raw.filter(r => r && r.k === 'b' && r.r?.[0]?.length >= 6);

  let checked = 0;
  let normalizedRoofs = 0;
  let quarantinedCount = 0;
  let w493608132Checked = false;

  for (const b of buildings) {
    const [cx, cz] = ringCenter(b.r[0], q);
    const policy = queryRestrictedCompound(cx, cz);
    if (!policy || b.lm || b.mon) continue;
    const areaM2 = ringAreaM2(b.r[0], q);
    const untyped = !b.t || b.t === 'yes';

    // Simulate worst-case procedural diorama guess ('rumah' or 'kampung')
    const res = enforceZonePolicyOnRecord(b, cx, cz, areaM2, b.rf === 1 ? 'kampung' : 'rumah');
    checked++;

    if (b.id === 'w493608132') {
      w493608132Checked = true;
      assert.equal(res.policy?.id, 'mahkamah_agung');
      assert.equal(res.enforced, true, 'w493608132 must be enforced by zone policy without manual ID blacklist');
      assert.equal(res.typ, 'ancillary');
      assert.equal(res.roofNormalized, true, 'w493608132 village roof rf=1 must normalize to rf=0');
      assert.equal(res.styleNormalized, true, 'w493608132 kampung style st=6 must normalize to st=3');
    }

    if (untyped && !b.n) {
      assert.equal(isForbiddenTypology(policy, res.typ), false, `${b.id} inside ${policy.id} leaked forbidden typ=${res.typ}`);
      if (b.rf === 1) {
        assert.equal(res.roofNormalized, true, `${b.id} inside ${policy.id} kept village rf=1`);
        normalizedRoofs++;
      }
      if (res.quarantined) quarantinedCount++;
    }
  }

  assert.ok(checked >= 150, `expected >= 150 buildings checked across restricted compounds, got ${checked}`);
  assert.ok(normalizedRoofs >= 50, `expected >= 50 village roofs normalized across restricted compounds, got ${normalizedRoofs}`);
  assert.ok(quarantinedCount >= 1, `expected tiny micro-noise polygons quarantined, got ${quarantinedCount}`);
  assert.equal(w493608132Checked, true, 'real anomaly w493608132 must be verified');
});

test('3. Legitimate residential neighborhoods outside restricted compounds remain completely untouched', () => {
  // Menteng & Tanah Abang coordinates outside all restricted compounds
  const outsideSamples = [
    { id: 'sim_menteng_house', x: 520, z: 1200, area: 240, typ: 'rumah', rf: 1, st: 6 },
    { id: 'sim_tanah_abang_kampung', x: -1650, z: 120, area: 48, typ: 'kampung', rf: 1, st: 6 },
  ];
  for (const s of outsideSamples) {
    assert.equal(queryRestrictedCompound(s.x, s.z), null, `${s.id} must not fall inside a restricted compound`);
    const res = enforceZonePolicyOnRecord({ id: s.id, rf: s.rf, st: s.st }, s.x, s.z, s.area, s.typ);
    assert.equal(res.enforced, false);
    assert.equal(res.typ, s.typ);
    assert.equal(res.quarantined, false);
    assert.equal(res.roofNormalized, false);
  }
});

test('4. Build-time applySiteRoles vetoes residential/strip fallbacks inside Istana/MA without manual IDs', () => {
  const rec = { id: 'w493608132', rf: 1, st: 6, t: '', n: '' };
  const parsed = [{
    r: rec,
    cx: -198,
    cz: -1552,
    rdtrIdx: 0,
    envelope: false,
    civicKind: 0,
    hasOverturePlace: false,
    inferredTyp: INFERRED_TYP.RUMAH,
    inferredLu: INFERRED_LU.RES_SUBURBAN,
    frontConf: 180,
  }];
  const spatial = { counts: {} };
  applySiteRoles(parsed, spatial);

  assert.equal(rec.siteRole, 'ancillary');
  assert.equal(rec.rf, 0);
  assert.equal(rec.st, 3);
  assert.equal(parsed[0].inferredTyp, INFERRED_TYP.ANCILLARY);
  assert.equal(parsed[0].inferredLu, INFERRED_LU.CIVIC_INST);
  assert.equal(parsed[0].frontConf, 0);
  assert.equal(spatial.counts.compoundPolicyVeto, 1);
});

test('5. Compiler, runtime osm-buildings.js, and place-emitter.js all enforce the single shared zone-policy.js module', () => {
  const osm = read('src/world/buildings/osm-buildings.js');
  const pe = read('src/world/buildings/place-emitter.js');
  const so = read('scripts/world-compiler/site-ownership.mjs');
  const cp = read('scripts/compile-parcels.mjs');

  assert.match(osm, /import \{ enforceZonePolicyOnRecord, RESTRICTED_COMPOUNDS \} from '\.\.\/arch\/zone-policy\.js';/);
  assert.match(osm, /window\.__zonePolicyAudit\s*=/);
  assert.match(osm, /r\._zoneQuarantined/);
  assert.match(pe, /import \{ queryRestrictedCompound \} from '\.\.\/arch\/zone-policy\.js';/);
  assert.match(pe, /allowSimulatedRetail === false/);
  assert.match(so, /import \{ queryRestrictedCompound, isForbiddenTypology(?:, evaluateRegionalSuppression)? \} from '\.\.\/\.\.\/src\/world\/arch\/zone-policy\.js';/);
  assert.match(cp, /'src\/world\/arch\/zone-policy\.js'/);
});

test('Mapped compounds exclude public bus stops outside the OSM land-use polygon', () => {
  const raw = JSON.parse(zlib.gunzipSync(fs.readFileSync('public/data/jakpus.json.gz')));
  const expected = new Map([
    ['w201183532', 'stasiun_gambir'],
    ['w201183535', 'stasiun_gambir'],
    ['w1213999352', undefined],
    ['w1214031147', undefined],
  ]);
  for (const b of raw) {
    if (b.k !== 'b' || !expected.has(b.id)) continue;
    const [x, z] = ringCenter(b.r[0], raw[0].q);
    assert.equal(queryRestrictedCompound(x, z)?.id, expected.get(b.id), b.id);
    expected.delete(b.id);
  }
  assert.equal(expected.size, 0);
  assert.equal(queryRestrictedCompound(600, -1620).id, 'katedral_jakarta');
  assert.equal(queryRestrictedCompound(200, -800).id, 'monas_medan_merdeka');
  assert.equal(queryRestrictedCompound(290, -800).fallbackLu, INFERRED_LU.TRANSIT_IND);
});

import { corridorGuard, diskHitsRing } from '../src/world/arch/zone-clearance.js';

test('Palace boundary excludes the southwest corner and covers the western compound', () => {
  assert.equal(queryRestrictedCompound(-630,-1400),null);
  assert.equal(queryRestrictedCompound(-635,-1715).source,'w499205074');
  assert.equal(queryRestrictedCompound(380,-1500).source,'w1582428321');
});

test('A minority overlap reserves space without reclassifying the building. Courtyards subtract area.', () => {
  const rect=(x,z,X,Z)=>[[x,z],[X,z],[X,Z],[x,Z],[x,z]];
  const outer=rect(-150,-1622,-140,-1612);
  const hole=rect(-149,-1617,-141,-1613);
  assert.equal(queryRestrictedCompound(-145,-1621,[outer]).id,'mahkamah_agung');
  assert.equal(queryRestrictedCompound(-145,-1616,[outer,hole]),null);
  assert.equal(queryRestrictedCompound(-145,-1616,[outer,hole],true).id,'mahkamah_agung');
  assert.equal(queryRestrictedCompound(-145,-1616,[rect(-150,-1622,-140,-1618)],true),null);
});

test('Road and paint strips catch thin blockers, respect courtyards and ignore raised floors', () => {
  const obstacle=[[[5,1.4],[5.1,1.4],[5.1,2],[5,2]]];
  const guard=corridorGuard([{r:obstacle}],r=>r);
  assert.equal(guard(0,0,10,0,3.2),true);
  assert.equal(guard(10,0,0,0,2),false);
  assert.equal(corridorGuard([{r:obstacle,mh:8}],r=>r)(0,0,10,0,6),false);
  const rings=[[[0,0],[20,0],[20,20],[0,20]],[[2,2],[18,2],[18,18],[2,18]]];
  assert.equal(corridorGuard([{r:rings}],r=>r)(4,4,16,16,3.4),false);
});

test('Prop radius checks agree for compact and live geometry at every approach angle', () => {
  const ring=[[0,0],[4,0],[4,4],[0,4]];
  const flat=new Float32Array([20,20,...ring.flat()]);
  for(let i=0;i<360;i++) {
    const x=2+4*Math.cos(i*Math.PI/180),z=2+4*Math.sin(i*Math.PI/180);
    const expected=Math.hypot(Math.max(0,-x,x-4),Math.max(0,-z,z-4))<=1.5;
    assert.equal(diskHitsRing(x,z,1.5,ring),expected);
    assert.equal(diskHitsRing(x,z,1.5,flat,1,4,true),expected);
  }
});

import { filletGroundRoad } from '../src/world/roads.js';
import { fitPalaceAccess } from '../src/world/arch/zone-clearance.js';
import { createPredictiveWorldStreamer } from '../src/core/world-streamer.js';

test('Palace drive and office walk clear every ground footprint without moving junctions', () => {
  const raw=JSON.parse(zlib.gunzipSync(fs.readFileSync('public/data/jakpus.json.gz')));
  const decode=h=>Array.from({length:h.length/2},(_,i)=>[h[2*i]*raw[0].q,h[2*i+1]*raw[0].q]);
  const blocked=corridorGuard(raw.filter(b=>b.k==='b' && b.r?.[0] && b.r[0][0]<0 && b.r[0][1]*raw[0].q < -1200),decode);
  for(const id of ['w916231051','w1223659739']) {
    const road=raw.find(r=>r.id===id), before=decode(road.p);
    const after=fitPalaceAccess(road,before,blocked);
    const hits=path=>path.filter(([x,z],i)=>i && blocked(...path[i-1],x,z,road.w)).length;
    assert.equal(hits(before),id==='w916231051'?3:1);
    assert.equal(hits(after),0);
    assert.deepEqual(after[0],before[0]);
    if(road.c==='service') {
      assert.deepEqual(after.at(-1),before.at(-1));
      for (const lite of [false,true]) assert.equal(hits(filletGroundRoad(road,after,lite)),0);
    }
    assert.deepEqual(fitPalaceAccess(road,after,blocked),after);
    assert.deepEqual(decode(road.p),before);
  }
});

test('A focused region wins a shared extent even if listed second and releases the loading indicator', async () => {
  const built=[];
  const streamer=createPredictiveWorldStreamer({
    regions:[0,400].map((cx,i)=>({id:'r'+i,bundle:'south',cx,cz:0,r:500,tasks:['t'+i]})),
    loadBundle:async()=>[0,1].map(i=>['t'+i,()=>built.push(i)]),
    buildTask:async(id,name,fn)=>fn(),flushSubzone:async()=>{},
  });
  assert.equal(streamer.statusAt(400,0),'unloaded');
  assert.equal(streamer.statusAt(2000,0),null);
  streamer.update(400,0,1,1000);
  await new Promise(resolve=>setImmediate(resolve));
  streamer.update(400,0,1,1100);
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(built[0],1);
  assert.equal(streamer.statusAt(400,0),'resident');
});
