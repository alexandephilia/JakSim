import fs from 'node:fs';
import path from 'node:path';

function walk(dir, out = []) {
  for (const name of fs.readdirSync(dir)) {
    const p = path.join(dir, name);
    if (fs.statSync(p).isDirectory()) walk(p, out);
    else if (name.endsWith('.js')) out.push(p);
  }
  return out;
}

const files = walk('src');
const findings = [];
const warnings = [];

// 1. Check URL.createObjectURL has matching URL.revokeObjectURL
for (const f of files) {
  const s = fs.readFileSync(f, 'utf8');
  if (s.includes('createObjectURL') && !s.includes('revokeObjectURL')) {
    findings.push(`[LEAK] ${f}: calls URL.createObjectURL without URL.revokeObjectURL`);
  }
}

// 2. Check temporary render/scene/camera state mutations without try/finally
function checkTryFinally(file, fnName) {
  const s = fs.readFileSync(file, 'utf8');
  const idx = s.indexOf(fnName);
  if (idx < 0) return;
  const slice = s.slice(idx, idx + 16000);
  if (!slice.includes('finally')) {
    findings.push(`[STATE-GUARD] ${file}: ${fnName} mutates render/scene/camera state without try/finally`);
  }
}
checkTryFinally('src/loop/shadows-wind-aq.js', 'function renderCityShadow');
checkTryFinally('src/loop/shadows-wind-aq.js', 'function renderDynShadow');
checkTryFinally('src/post/pipeline.js', 'CLOUD_OVL_U.tDepth.value = sceneDepthTex');

// 3. Check mid-frame material.needsUpdate = true inside frame-loop.js tick()
{
  const fl = fs.readFileSync('src/loop/frame-loop.js', 'utf8');
  const tickStart = fl.indexOf('function tick(');
  const tickEnd = fl.indexOf('const __fl0', tickStart);
  if (tickStart >= 0 && tickEnd > tickStart) {
    const tickBody = fl.slice(tickStart, tickEnd);
    if (/\.needsUpdate\s*=\s*true/.test(tickBody)) {
      findings.push(`[SHADER-STALL] src/loop/frame-loop.js: tick() sets .needsUpdate = true mid-frame`);
    }
  }
}

// 4. Check unique patch keys & mkArchSign keys
{
  const patchKeys = new Set();
  const signKeys = new Set();
  let logoCalls = 0;
  for (const f of files) {
    const s = fs.readFileSync(f, 'utf8');
    for (const m of s.matchAll(/\bpatch\([^,]+,\s*['"]([^'"]+)['"]/g)) patchKeys.add(m[1]);
    for (const m of s.matchAll(/\bmkArchSign\([^,]+,[^,]+,\s*['"]([^'"]+)['"]/g)) signKeys.add(m[1]);
    logoCalls += (s.match(/\bmkOfficialLogoMat\(/g) || []).length;
  }
  warnings.push(`[INFO] Unique patch() keys: ${patchKeys.size}, mkArchSign() keys: ${signKeys.size}, mkOfficialLogoMat() calls: ${logoCalls}`);
  if (signKeys.size > 15) {
    warnings.push(`[SHADER-VARIANTS] ${signKeys.size} unique mkArchSign shader keys (target <= 1 shared key in Phase 3)`);
  }
}

// 5. Check surf-loader / osm-loader transfer lists
{
  const sl = fs.readFileSync('src/data/surf-loader.js', 'utf8');
  if (sl.includes('postMessage(') && !sl.includes('transfer')) {
    warnings.push(`[CLONE] src/data/surf-loader.js: worker payload cloned without transfer list`);
  }
}

console.log('=== JakSim Performance & Lifecycle Invariant Audit ===');
for (const w of warnings) console.log(w);
for (const f of findings) console.log(f);
console.log(`Summary: ${findings.length} violation(s), ${warnings.length} note(s).`);
if (findings.length > 0 && process.argv.includes('--strict')) process.exit(1);
