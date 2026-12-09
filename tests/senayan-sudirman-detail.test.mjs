import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { SENAYAN_SUDIRMAN_CURATION } from '../src/world/landmarks/senayan-sudirman-detail.js';
import { SENAYAN_GBK_DPR_CURATION } from '../src/world/landmarks/senayan-gbk-dpr.js';
import { SCBD_ENV_CURATION } from '../src/world/landmarks/scbd-district-env.js';

const senayanGbkSrc = fs.readFileSync('src/world/landmarks/senayan-gbk-dpr.js', 'utf8');
const senayanDetailSrc = fs.readFileSync('src/world/landmarks/senayan-sudirman-detail.js', 'utf8');
const propsSrc = fs.readFileSync('src/world/landmarks/jakarta-urban-props.js', 'utf8');
const scbdEnvSrc = fs.readFileSync('src/world/landmarks/scbd-district-env.js', 'utf8');
const roadsSrc = fs.readFileSync('src/world/roads.js', 'utf8');

test('Senayan roofscape & architectural overhaul enforces zero duplicate ownership and zero crooked Ratu Plaza slabs', () => {
  /* 1) Summitmas I (w227442903) must NOT be duplicated in senayan-gbk-dpr.js (sole owner: scbd-district-env.js) */
  assert.equal(SENAYAN_GBK_DPR_CURATION.w227442903, undefined, 'w227442903 must be removed from SENAYAN_GBK_DPR_CURATION');
  assert.ok(SCBD_ENV_CURATION.w227442903?.own, 'w227442903 must be owned exclusively by SCBD_ENV_CURATION');
  assert.equal(senayanGbkSrc.includes("'w227442903'"), false, 'senayan-gbk-dpr.js must not register duplicate builder for w227442903');

  /* 2) Ratu Plaza crooked hardcoded 0.45 / 0.42 boxes must stay purged and real REC.p towers w656621448 & w656621449 must be handled */
  assert.equal(senayanGbkSrc.includes('frame(cx - 12, cz + 6, 0.45)'), false, 'Crooked +0.45 Ratu Plaza skylight box must be removed');
  assert.equal(senayanGbkSrc.includes('frame(txR, tzR, 0.42)'), false, 'Crooked +0.42 fake Ratu Plaza 3rd tower must be removed');
  assert.ok(senayanGbkSrc.includes('w656621448'), 'Ratu Plaza Office Tower REC.p part w656621448 must be built bespoke');
  assert.ok(senayanGbkSrc.includes('w656621449'), 'Apartemen Ratu Plaza REC.p part w656621449 must be built bespoke');
  assert.ok(senayanGbkSrc.includes('w1068757718'), 'fX Residence / Sudirman Place REC.p part w1068757718 must be built bespoke');
  assert.ok(senayanGbkSrc.includes('putRoofPoolAndCourt'), 'fX Sudirman must include verified rooftop pool & tennis court deck');
});

test('Senayan-Sudirman detail module has zero overlap with existing curation maps, zero Math.random(), and zero new patch() keys', () => {
  const newIds = Object.keys(SENAYAN_SUDIRMAN_CURATION);
  assert.ok(newIds.length >= 27, `Expected at least 27 curated Senayan-Sudirman buildings, got ${newIds.length}`);
  for (const id of newIds) {
    assert.equal(SENAYAN_GBK_DPR_CURATION[id], undefined, `${id} collides with SENAYAN_GBK_DPR_CURATION`);
    assert.equal(SCBD_ENV_CURATION[id], undefined, `${id} collides with SCBD_ENV_CURATION`);
    assert.equal(SENAYAN_SUDIRMAN_CURATION[id].own, true, `${id} must set own: true`);
  }
  assert.equal(/\bMath\.random\s*\(/.test(senayanDetailSrc), false, 'senayan-sudirman-detail.js must not call Math.random()');
  assert.equal(/\bMath\.random\s*\(/.test(propsSrc), false, 'jakarta-urban-props.js must not call Math.random()');
  assert.equal(/\bpatch\s*\(/.test(senayanDetailSrc), false, 'senayan-sudirman-detail.js must not add new shader patch() keys');
  assert.equal(/\bpatch\s*\(/.test(propsSrc), false, 'jakarta-urban-props.js must not add new shader patch() keys');
  assert.ok(senayanDetailSrc.includes('CUSTOM_NO_TREE_RECTS'), 'must suppress Stage-0 wild scatter trees inside redesigned Senayan park zone');
  assert.ok(senayanDetailSrc.includes('put3DText'), 'must use true 3D channel lettering signage');
});

test('Reusable Roofscape & Streetscape Kit and park-safe perimeter road stitches are exported and wired cleanly', () => {
  for (const fn of [
    'putRoofMepYard',
    'putRoofSkyGarden',
    'putRoofSolarArray',
    'putRoofPoolAndCourt',
    'putRoofSkylightAtrium',
    'putRoofHelipadDeck',
    'putRoofMaintenanceWalkway',
    'putMultiLayerGreenPatch',
    'putFloralParterreBed',
    'putCompoundFenceSegment',
    'putBoulevardSidewalkSuite',
  ]) {
    assert.ok(propsSrc.includes(fn), `jakarta-urban-props.js must export ${fn}`);
  }
  for (const sid of ['syn_sen_jpo_senopati', 'syn_sen_kemenpanrb_link', 'syn_sen_dalam_w', 'syn_sen_dalam_n']) {
    assert.ok(roadsSrc.includes(sid), `roads.js must include perimeter stitch ${sid}`);
  }
  assert.equal(roadsSrc.includes('syn_sen_jpo_summitmas'), false, 'diagonal park-slicing road syn_sen_jpo_summitmas must stay removed');
  assert.ok(scbdEnvSrc.includes('putRoofMepYard'), 'scbd-district-env.js must apply roofscape zoning to Summitmas I & Sudirman Mansion');
});
