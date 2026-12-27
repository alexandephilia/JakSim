import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { gzipSync, gunzipSync } from 'node:zlib';

const configUrl = new URL('../vite.config.js', import.meta.url).href;

// Exercise the production closeBundle hook with a tiny two-atlas fixture, not source-text assertions.
for (const include of [false, true]) {
  test('packaging retains exactly the requested atlas pointers and matching mobile tiles: canonical=' + include, t => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'jaksim-atlas-bundle-'));
    t.after(() => fs.rmSync(root, {recursive:true, force:true}));
    const compiled = path.join(root, 'public/compiled');
    const cohorts = path.join(root, 'src/world/buildings');
    fs.mkdirSync(compiled, {recursive:true});
    fs.mkdirSync(cohorts, {recursive:true});
    for (const suffix of ['', '-canonical']) {
      const name = 'tiny' + suffix + '.bin.gz';
      fs.writeFileSync(path.join(cohorts, 'site-cohorts' + suffix + '.json'), '{"pages":{}}');
      fs.writeFileSync(path.join(compiled, name), gzipSync('bake' + suffix));
      fs.writeFileSync(path.join(compiled, 'manifest' + suffix + '.json'), JSON.stringify({
        version:2, mobileBakes:{'core-bakes':{2:{file:name}}},
      }));
      fs.writeFileSync(path.join(compiled, 'parcels-meta' + suffix + '.json'), JSON.stringify({version:7, suffix}));
    }
    const out = path.join(root, 'dist');
    fs.mkdirSync(out);
    fs.cpSync(compiled, path.join(out, 'compiled'), {recursive:true});
    const run = spawnSync(process.execPath, ['--input-type=module', '-e',
      'const {default:c}=await import(' + JSON.stringify(configUrl) + ');const p=c.plugins.find(p=>p.name==="jaksim-content-addressed-assets");p.configResolved({root:process.cwd(),build:{outDir:"dist"}});p.closeBundle();'
    ], {cwd:root, env:{...process.env, JAKSIM_INCLUDE_CANONICAL:include?'1':'0'}, encoding:'utf8'});
    assert.equal(run.status, 0, run.stderr);
    const assets = JSON.parse(fs.readFileSync(path.join(out, 'asset-manifest.json'))).assets;
    const pointers = fs.readdirSync(path.join(out,'compiled')).sort();
    const names = ['manifest.json','parcels-meta.json',...(include?['manifest-canonical.json','parcels-meta-canonical.json']:[])].sort();
    assert.deepEqual(pointers,names);
    for (const suffix of ['', '-canonical']) {
      const e = assets['compiled/core-bakes' + suffix + '-ds2.bin.gz'];
      if (suffix && !include) { assert.equal(e, undefined); continue; }
      assert.deepEqual(e.deps, ['compiled/world' + suffix + '.json.gz']);
      assert.equal(gunzipSync(fs.readFileSync(path.join(out,e.url))).toString(), 'bake' + suffix);
    }
  });
}
