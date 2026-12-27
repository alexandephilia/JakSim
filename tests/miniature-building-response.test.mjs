import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { isFacadeGrammarPilot } from '../src/world/arch/facade-grammar-pilot.js';
import { isMiniatureMaterialPilot } from '../src/world/arch/miniature-material-pilot.js';

test('the building material pilot is enabled by default and can be opted out explicitly', async () => {
  for (const query of ['', '?materialPilot', '?materialPilot=1', '?weather=rain&materialPilot=1']) {
    assert.equal(isMiniatureMaterialPilot(query), true);
  }
  assert.equal(isMiniatureMaterialPilot('?materialPilot=0'), false);
  assert.equal(isMiniatureMaterialPilot('?weather=rain&materialPilot=0'), false);
  const module = await import('../src/world/arch/miniature-material-pilot.js');
  assert.equal(module.MINIATURE_MATERIAL_PILOT, true);
  assert.match(module.MINIATURE_BUILDING_GLSL, /#define JAKSIM_MINIATURE_MATERIAL_PILOT/);
});

test('existing near and overview programs receive exactly one unified shader contract, with no new program keys', () => {
  assert.equal(isFacadeGrammarPilot(''), true);
  assert.equal(isFacadeGrammarPilot('?facadeGrammar=0'), false);
  assert.equal(isFacadeGrammarPilot('?facadeGrammar=1&materialPilot=1'), true);
  for (const [facade, material] of [[false, false], [false, true], [true, false], [true, true]]) {
    const query = `?facadeGrammar=${Number(facade)}&materialPilot=${Number(material)}`;
    const result = spawnSync(process.execPath, ['--input-type=module', '-e', String.raw`
      import assert from 'node:assert/strict';
      import { ShaderLib } from 'three';
      globalThis.window = { location: { search: ${JSON.stringify(query)} } };
      const { initBuildingMat } = await import('./src/world/buildings/building-mat.js');
      const { createOverviewSkylineMaterial } = await import('./src/world/buildings/overview-skyline.js');
      const seen = new Map();
      const ctx = { hoverable() {},
        rep(src, anchor, repl) {
          assert.ok(src.includes(anchor), 'missing existing shader chunk ' + anchor);
          return src.replace(anchor, repl);
        },
        patch(mat, key, shaderPatch) {
          const shader = { vertexShader: ShaderLib.standard.vertexShader, fragmentShader: ShaderLib.standard.fragmentShader };
          shaderPatch(shader);
          seen.set(key, shader.fragmentShader);
          return mat;
        }
      };
      initBuildingMat(ctx);
      ctx.buildingMat();
      createOverviewSkylineMaterial(ctx);
      assert.deepEqual([...seen.keys()], ['bld', 'bldLod2']);
      for (const source of seen.values()) {
        assert.equal((source.match(/^#define JAKSIM_MINIATURE_MATERIAL_PILOT$/gm) ?? []).length, ${Number(facade || material)});
        assert.equal((source.match(/^#define JAKSIM_FACADE_GRAMMAR$/gm) ?? []).length, ${Number(facade)});
        assert.match(source, /fgRoofFinish\(_fgRoof(?:B|L2),/);
        assert.match(source, /reflectedLight\.indirectDiffuse \*= _fgContact(?:B|L2)/);
        assert.match(source, /roughnessFactor = mix\(miniPilotShellRoughness\(/);
        assert.match(source, /metalnessFactor = (?:isZincR|_zincR) \* miniBareConductor/);
        assert.match(source, /reflectedLight\.indirectSpecular \+= miniPilotPaneSky\(/);
        assert.match(source, /#else\s*(?:\/\*[^]*?\*\/\s*)?metalnessFactor = (?:max\(max\(winMask|_surf)/);
      }
    `], { cwd: new URL('..', import.meta.url), encoding: 'utf8' });
    assert.equal(result.status, 0, result.stderr);
  }
});

test('the facade role distinguishes coatings, and authored metal remapping cannot change roof classification', async () => {
  const facade = await readFile(new URL('../src/world/buildings/facade-modules.js', import.meta.url), 'utf8');
  const landmark = await readFile(new URL('../src/world/landmarks/toolkit.js', import.meta.url), 'utf8');
  assert.match(facade, /#ifdef JAKSIM_MINIATURE_MATERIAL_PILOT\s*metalnessFactor = _role == 3 \? miniBareConductor : 0\.0/);
  assert.match(landmark, /float _asPitch = [^;]*step\(0\.45, _asMetal\)/);
  assert.match(landmark, /float _asFlatClay = [^;]*step\(0\.45, _asMetal\)/);
  assert.match(landmark, /#ifdef JAKSIM_MINIATURE_MATERIAL_PILOT\s*metalnessFactor = miniBareConductor \* smoothstep\(0\.54, 0\.90, _asMetal\)/);
  assert.match(landmark, /#ifdef JAKSIM_MINIATURE_MATERIAL_PILOT\s*metalnessFactor = 0\.0;\s*#else\s*metalnessFactor = mix\(0\.10, 0\.58, _gFrame\)/);
});

test('facade pilot retains authored roof substrate and isolates only the refined cell cache', async () => {
  const near = await readFile(new URL('../src/world/buildings/building-mat.js', import.meta.url), 'utf8');
  const far = await readFile(new URL('../src/world/buildings/overview-skyline.js', import.meta.url), 'utf8');
  const albedo = await readFile(new URL('../src/world/buildings/building-albedo.js', import.meta.url), 'utf8');
  const contract = await readFile(new URL('../src/world/arch/facade-grammar-pilot.js', import.meta.url), 'utf8');
  const facade = await readFile(new URL('../src/world/buildings/facade-modules.js', import.meta.url), 'utf8');
  assert.match(near, /fgShellContact\(vUvW\.y - vMeta\.w,/);
  assert.match(far, /fgShellContact\(0\.0, 0\.0, 0\.0, 0\.0, _fgRoofAoL2,/);
  assert.match(albedo, /facadeRoof = vec2\(3\.0, 0\.0\)/);
  assert.match(albedo, /facadeRoof = vec2\(5\.0, 0\.0\)/);
  assert.match(albedo, /facadeRoof = vec2\(6\.0, 0\.0\)/);
  assert.match(albedo, /facadeRoof = vec2\(4\.0, [^;]+\(1\.0 - rust \* rustK\) \* \(1\.0 - hasPatch\)/);
  assert.match(contract, /roof\.y \* 0\.94/);
  assert.doesNotMatch(contract, /texture(?:Lod|Grad)?\(/);
  assert.match(facade, /createPlaceCellCache\([^\n]+FACADE_GRAMMAR_PILOT \? '_facadegrammar1' : ''/);
});
