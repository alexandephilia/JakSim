import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { resolvePbrStyle } from '../src/core/pbr-styles.js';
import { emitApartmentRooftop } from '../src/world/buildings/jakarta-apartment-kits.js';
import { ZONE_FABRIC_DEFAULTS } from '../src/world/buildings/zone-block-fabric.js';

test('1. Mini Dead PBR & Grounding: un-choked PBR filter, macro roof patina, deep basal contact AO & tightened shadow normalBias', () => {
  const albSrc = fs.readFileSync('src/world/buildings/building-albedo.js', 'utf8');
  assert.ok(albSrc.includes('smoothstep(0.18, 0.58, rate)'), 'sampleWallPBRFilt must not wipe wall PBR to flat mean at miniature zoom');
  assert.ok(albSrc.includes('_tarPatch'), 'flat concrete roofs must include macro tar patches/staining legible at city zoom');

  const matSrc = fs.readFileSync('src/world/buildings/building-mat.js', 'utf8');
  assert.ok(matSrc.includes('mix(0.56, 1.0, smoothstep(0.0, 1.75'), 'basal wall _plinthAO skirt must lock buildings into sidewalk');
  assert.ok(/mix\(1\.0,\s*0\.(?:4[0-9]|5[0-9]|62),\s*revSide\)/.test(matSrc), 'window reveal side cavity must darken crisply');

  const siteSrc = fs.readFileSync('src/world/buildings/site-surface-mat.js', 'utf8');
  assert.ok(siteSrc.includes('mix(0.54, 1.0, smoothstep(0.0, 0.24, vEdge.y))'), 'site apron _wallAO must ground building bases');
  assert.ok(siteSrc.includes('_curbContactAO'), 'site apron perimeter must carry curb contact darkening');

  const shSrc = fs.readFileSync('src/loop/shadows-wind-aq.js', 'utf8');
  assert.ok(shSrc.includes('Math.min(0.42, Math.max(0.018, tex * 0.14))'), 'sun.shadow.normalBias must stay <= 0.42m to eliminate Peter-Panning float');

  const ps = resolvePbrStyle(3);
  assert.ok(ps.shDensity >= 0.24 && ps.shDensity <= 0.44, `expected rich miniature shDensity in [0.24..0.44], got ${ps.shDensity}`);
  assert.ok(ps.cavCcv >= 0.08 && ps.cavCcv <= 0.11, `expected balanced crevice cavity in [0.08..0.11], got ${ps.cavCcv}`);
  assert.ok(ps.chromaLo >= 1.04 && ps.kneeDay >= 3.6, `expected un-choked chromaLo >= 1.04 & creamy kneeDay >= 3.6, got ${ps.chromaLo}/${ps.kneeDay}`);

  const renSrc = fs.readFileSync('src/engine/renderer.js', 'utf8');
  assert.ok(renSrc.includes('smoothstep(0.085, 0.300, rate)'), 'renderer.js sampleWallPBR must not kill baked PBR to flat mean at city zoom');
  assert.ok(renSrc.includes('smoothstep(0.075, 0.280, rate)'), 'renderer.js sampleTilePBR must not kill baked roof PBR to flat mean');
  assert.ok(renSrc.includes('float tar = step(0.72'), 'renderer.js archFlatDeckMod must render weathered concrete tar/crack patina on landmark roofs');

  const osmSrc2 = fs.readFileSync('src/world/buildings/osm-buildings.js', 'utf8');
  assert.ok(osmSrc2.includes('if (r.dome && (Array.isArray(r.dome) || r.lm || BESPOKE_DET_IDS.has(r.id)))'), 'legacy domes.push must skip generic MODB mosques owned by emitCivicMacro (zero colliding dome+tajug!)');
});

test('2. Un-Float & Weather Signage/Logos/Decor: zero daytime self-glow, tight modBiasV & shared grime blend', () => {
  const fmSrc = fs.readFileSync('src/world/buildings/facade-modules.js', 'utf8');
  assert.ok(!/patchArchRoleMat\(sh,\s*0\.0[4-9]/.test(fmSrc), 'archC/archM/archP must not pull > 0.03m toward camera in depth buffer');
  assert.ok(!/modBiasV\(sh,\s*0\.098\)/.test(fmSrc), 'jktBrandSign must not pull 9.8cm forward in depth buffer');
  assert.ok(fmSrc.includes('mix(0.0, nGain * _brLive'), 'jktBrandSign must have 0 daytime self-lit sticker glow');
  assert.ok(fmSrc.includes('_sGrime * _sRim'), 'jktBrandSign must blend weathered dust & contact rim into facade');

  const logoSrc = fs.readFileSync('src/world/landmarks/official-logos.js', 'utf8');
  assert.ok(!/polygonOffsetUnits:\s*-24/.test(logoSrc), 'official logos must not use excessive -24 polygonOffsetUnits float');
  assert.ok(logoSrc.includes('mix(0.0, uLogoGlow.y'), 'official logos & cutout wordmarks must have 0 daytime self-lit glow');
  assert.ok(logoSrc.includes('_lGrime'), 'official logos must absorb shared facade weathering & wetness');

  const signSrc = fs.readFileSync('src/world/landmarks/sign-atlas-batcher.js', 'utf8');
  assert.ok(signSrc.includes('mix(0.0, 1.55, _asNight)'), 'sign-atlas-batcher must emit 0 daytime self-lit glow');
  assert.ok(signSrc.includes('_asG'), 'sign-atlas-batcher must apply shared world-space grime & rain darkening');
});

test('3. Single-Owner Deterministic Apartment Rooftops: ZERO 3-stack collision in place-emitter & cohesive 1-pass emitApartmentRooftop', () => {
  const peSrc = fs.readFileSync('src/world/buildings/place-emitter.js', 'utf8');
  assert.ok(peSrc.includes('!(typ === \'apartemen\' && aptRoofHandled)'), 'Zone C reusable roof kit must skip handled apartemen roofs');
  assert.ok(!/typ === 'rumah' \|\| typ === 'apartemen'\)\s*&& At >= 55/.test(peSrc), 'loose rooftop tank pass must skip apartemen');

  const emitted = [];
  const top = [[0, 0], [22, 0], [22, 16], [0, 16]];
  const handled = emitApartmentRooftop({
    r: { id: 'apt_rusun_1', n: 'Rusunami Benhil', t: 'apartments', h: 24 },
    H: 24,
    At: 352,
    top,
    placedHeli: false,
    add: (...a) => emitted.push(a),
    hs: n => ((Math.sin(n * 12.9898) * 43758.5453) % 1 + 1) % 1,
    DARK: [0.22, 0.24, 0.26],
  });
  assert.equal(handled, true, 'emitApartmentRooftop must always claim single-owner responsibility for apartemen roofs');
  assert.ok(emitted.length >= 2 && emitted.length <= 12, `expected cohesive single-pass roof assembly (2..12 parts), got ${emitted.length}`);
});

test('4. Parcel-First Residential Unity: source-locked footprints, tighter contiguous subdivision & service/living_street trees unlocked', () => {
  const osmSrc = fs.readFileSync('src/world/buildings/osm-buildings.js', 'utf8');
  assert.ok(!osmSrc.includes('purgeStats.roadSnapped++'), 'generic road direction must not rotate mapped buildings');

  assert.ok(ZONE_FABRIC_DEFAULTS.MAX_LOTS >= 4000, 'zone-block-fabric MAX_LOTS must support citywide contiguous residential subdivision');
  assert.ok(ZONE_FABRIC_DEFAULTS.MIN_SIBLING_GAP_M <= 1.25, 'sibling lots must sit tightly along residential streets without wide grass moats');

  const treeSrc = fs.readFileSync('src/world/vegetation/trees-wind-bakes.js', 'utf8');
  assert.ok(treeSrc.includes('living_street|service'), 'trees-wind-bakes must plant compact trees along residential living_street & service roads');
  assert.ok(treeSrc.includes('PAL_RES_COMPACT'), 'narrow residential/service roads must use compact urban tree species');
});
