import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

import { PedSeparationGrid, TrafficInterpPool, stepVehicleKinematics, VEH_KINEMATICS, chooseContextualPedAction, scoreOdNextEdge, evaluateWorldContext } from '../src/sim/unified-agent-kernel.js';
import { createHumanPropGeometries, bakeHumanAnimationTexture, sampleBatHandWorldInto, UPPER_PHONE } from '../src/sim/human-rig-bat.js';
import { evalHermiteTurnInto, evalUTurnBulbInto, solveStanleySteer } from '../src/sim/vehicle-ledger.js';
import { createLocalCrowdNavigator, OBS_VEHICLE, VEH_STRIDE } from '../src/sim/local-crowd-nav.js';
import { isLaneAllowedForTurn, parseOsmTurnLanes, TURN_LEFT, TURN_STRAIGHT, TURN_RIGHT, TURN_UTURN } from '../src/sim/junction-control.js';
import { doesVehicleWinCloseTie, VSP_FLAG_IN_BOX, VSP_FLAG_GREEN_PROT } from '../src/sim/vehicle-spatial-physics.js';
import { parseAst } from 'rollup/parseAst';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

test('1. PedSeparationGrid.solvePbd eliminates horizontal overlaps, breaks coincident ties deterministically, and respects elevation slabs', () => {
  const n = 24;
  const grid = new PedSeparationGrid(64, 128, 2.5);
  const ids = new Int32Array(n);
  const xs = new Float32Array(n);
  const ys = new Float32Array(n);
  const zs = new Float32Array(n);
  const rs = new Float32Array(n);
  const invM = new Float32Array(n);

  // Pack 20 pedestrians tightly onto the same 0.5m spot (including exact duplicates)
  for (let i = 0; i < 20; i++) {
    ids[i] = 100 + i;
    xs[i] = i < 4 ? 10.0 : 10.0 + ((i % 5) - 2) * 0.12;
    ys[i] = 0.24;
    zs[i] = i < 4 ? 20.0 : 20.0 + (Math.floor(i / 5) - 2) * 0.12;
    rs[i] = i % 3 === 0 ? 0.37 : 0.30;
    invM[i] = 1.0;
  }
  // 4 pedestrians on an overhead JPO deck (6.2 m above) right over (10, 20)
  for (let i = 20; i < 24; i++) {
    ids[i] = 200 + i;
    xs[i] = 10.0 + (i - 20) * 1.2;
    ys[i] = 6.44;
    zs[i] = 20.0;
    rs[i] = 0.30;
    invM[i] = 1.0;
  }

  // Run enough iterations for a 20-agent stacked stress clump to unpack cleanly
  const resolved = grid.solvePbd(ids, xs, ys, zs, rs, invM, n, 18, 1.65);
  assert.ok(resolved > 0, 'must resolve overlaps in packed crowd');
  for (let i = 0; i < n; i++) {
    assert.ok(Number.isFinite(xs[i]) && Number.isFinite(zs[i]), `agent ${i} must stay finite`);
  }
  // Overhead JPO walkers must not be perturbed by ground crowd
  for (let i = 20; i < 24; i++) {
    assert.equal(xs[i], Math.fround(10.0 + (i - 20) * 1.2), 'overhead deck walker must ignore ground slab');
    assert.equal(zs[i], 20.0);
  }
  let remaining = 0;
  for (let i = 0; i < 20; i++) {
    for (let j = i + 1; j < 20; j++) {
      const d = Math.hypot(xs[i] - xs[j], zs[i] - zs[j]);
      if (d < rs[i] + rs[j] - 0.02) remaining++;
    }
  }
  assert.equal(remaining, 0, `expected 0 residual overlaps after PBD, got ${remaining}`);

  // Determinism check: identical inputs produce identical bit-exact coordinates
  const xs2 = new Float32Array(n), zs2 = new Float32Array(n);
  for (let i = 0; i < 20; i++) {
    xs2[i] = i < 4 ? 10.0 : 10.0 + ((i % 5) - 2) * 0.12;
    zs2[i] = i < 4 ? 20.0 : 20.0 + (Math.floor(i / 5) - 2) * 0.12;
  }
  for (let i = 20; i < 24; i++) { xs2[i] = 10.0 + (i - 20) * 1.2; zs2[i] = 20.0; }
  grid.solvePbd(ids, xs2, ys, zs2, rs, invM, n, 18, 1.65);
  assert.deepEqual(Array.from(xs2), Array.from(xs));
  assert.deepEqual(Array.from(zs2), Array.from(zs));
});

test('2. Exact diagonal building polygon collision preserves exterior corner notch vs AABB', () => {
  const nav = createLocalCrowdNavigator({ maxAgents: 16, useWorker: false });
  // 45-degree diamond centered at (0, 0) with radius 10 m
  const verts = new Float32Array([0, -10, 10, 0, 0, 10, -10, 0]);
  const offs = new Int32Array([0, 4]);
  const added = nav.replaceDynamicBuildings({ polyVerts: verts, polyOffsets: offs, polyCount: 1, yMin: -2, yMax: 24 });
  assert.equal(added, 1);

  const out = { hit: false, x: 0, z: 0, hitKind: 0 };
  // Point (7.5, 7.5) is INSIDE the [-10,10]^2 AABB, but OUTSIDE the diamond (7.5+7.5=15 > 10)!
  nav.resolveStaticPoint(7.5, 0.24, 7.5, 0.30, out, false);
  assert.equal(out.hit, false, 'exact polygon must keep exterior diagonal sidewalk corner free');

  // Point (2, 2) is strictly inside diamond -> must eject outside
  nav.resolveStaticPoint(2.0, 0.24, 2.0, 0.30, out, false);
  assert.equal(out.hit, true, 'interior point must be ejected');
  assert.ok(Math.abs(out.x) + Math.abs(out.z) >= 10.0, 'ejected point must lie outside diamond');
  nav.dispose();
});

test('3. Sculpted contextual human prop geometries omit uv, stay finite, and cover all causal prop types', () => {
  const props = createHumanPropGeometries();
  const expected = ['bagGeo', 'trayGeo', 'gearGeo', 'shoppingGeo', 'toteGeo', 'briefcaseGeo', 'suitcaseGeo', 'coffeeGeo', 'phoneGeo', 'thermalGeo', 'parcelGeo'];
  for (const key of expected) {
    const g = props[key];
    assert.ok(g, `missing prop geometry ${key}`);
    assert.ok(g.index && g.index.count >= 24, `${key} must be indexed sculpted geometry`);
    assert.ok(g.attributes.position && g.attributes.normal && g.attributes.color, `${key} needs pos/nrm/col`);
    assert.equal(g.attributes.uv, undefined, `${key} must omit uv attribute`);
    const pa = g.attributes.position.array;
    for (let i = 0; i < pa.length; i++) assert.ok(Number.isFinite(pa[i]), `${key} vertex ${i} finite`);
    g.dispose();
  }

  // Zero-GC hand bone sampling responds to walk phase & upper overlay
  const bat = bakeHumanAnimationTexture();
  const pA = new Float32Array(3), pB = new Float32Array(3), pPhone = new Float32Array(3);
  sampleBatHandWorldInto(bat.halfData, 1, 0.0, 5, 0.24, 8, 0, 1.05, true, pA, 1.0, 1.0, 0, 0);
  sampleBatHandWorldInto(bat.halfData, 1, 0.5, 5, 0.24, 8, 0, 1.05, true, pB, 1.0, 1.0, 0, 0);
  sampleBatHandWorldInto(bat.halfData, 1, 0.0, 5, 0.24, 8, 0, 1.05, true, pPhone, 1.0, 1.0, UPPER_PHONE, 1.0);
  assert.ok(Math.hypot(pA[0] - pB[0], pA[1] - pB[1], pA[2] - pB[2]) > 0.05, 'hand bone must swing across stride phase');
  assert.ok(pPhone[1] > pA[1] + 0.05, 'UPPER_PHONE overlay must lift hand bone toward eye/chest');
  bat.texture.dispose();
});

test('4. Hermite turn connector, U-turn bulb, Stanley steer, and TrafficInterpPool steer interpolation are wired & continuous', () => {
  const out0 = new Float32Array(4), out1 = new Float32Array(4), outM = new Float32Array(4);
  evalHermiteTurnInto(0, 0, 1, 0, 10, 10, 0, 1, 8, 0, out0);
  evalHermiteTurnInto(0, 0, 1, 0, 10, 10, 0, 1, 8, 1, out1);
  assert.ok(Math.hypot(out0[0], out0[1]) < 1e-4 && Math.hypot(out1[0] - 10, out1[1] - 10) < 1e-4);

  evalUTurnBulbInto(0, 0, 1, 0, 0, -4, -1, 0, 5, 0.5, outM);
  assert.ok(outM[0] > 3.0, 'U-turn bulb must swing forward of median nose instead of folding in place');

  const steerL = solveStanleySteer(0, 0, 0, 8, 2, -1, 1, 0, 0.52, 1.55);
  assert.ok(steerL > 0.05, 'target to the left (-Z) must command positive left steer angle');

  const pool = new TrafficInterpPool(8);
  pool.pSteer[0] = -0.3; pool.cSteer[0] = 0.3;
  const s = { x: 0, y: 0, z: 0, yaw: 0, pit: 0, rol: 0, brk: 0, wheel: 0, steer: 0 };
  pool.sampleFrontInto(0, 0.5, s);
  assert.ok(Math.abs(s.steer) < 1e-5, 'TrafficInterpPool must interpolate front wheel steer');
});

test('5. Source contracts lock exact polygon export, signed elevation, strict portal hydration, and vec2 aWheel + aWheelPivot shader', () => {
  const sf = read('src/world/streetscape/street-furniture.js');
  assert.match(sf, /queryBuildingPolygons\s*\(/, 'obstacleIndex must export queryBuildingPolygons');
  assert.match(sf, /hasPolygons:\s*\(\)\s*=>/, 'obstacleIndex must export hasPolygons');

  const pres = read('src/sim/pedestrian/rendering/presenter.js') + '\n' + read('src/sim/pedestrian/rendering/prop-sockets.js');
  const hSim = read('src/sim/pedestrian/locomotion/motion-commit.js');
  const navW = read('src/sim/nav-world-tiles.js');
  assert.match(pres, /sampleBatSocketWorldInto\(/, 'held props must bind to BAT bone socket');
  assert.match(hSim, /function commitStep\(/, 'single motion commit authority must validate every pedestrian step');
  assert.match(navW, /SURF_FORBIDDEN_BUSWAY/, 'NavField must hard-exclude busway lanes');

  const tr = read('src/sim/traffic.js');
  assert.match(tr, /attribute vec2 aWheel;\s*attribute vec4 aWheelPivot;/, 'vehMat must bind vec2 aWheel + vec4 aWheelPivot');
  assert.match(tr, /new THREE\.InstancedBufferAttribute\(new Float32Array\(max \* 2\),\s*2\)/, 'VMESH aWheel must be vec2');
  assert.match(tr, /new THREE\.InstancedBufferAttribute\(new Float32Array\(pCap \* 2\),\s*2\)/, 'PARK_MESH aWheel must be vec2');
  assert.match(tr, /solveStanleySteer\(/, 'traffic.js must call solveStanleySteer');
  assert.match(tr, /evalHermiteTurnInto/, 'traffic.js must wire evalHermiteTurnInto');
  assert.match(tr, /evalUTurnBulbInto/, 'traffic.js must wire evalUTurnBulbInto');
  assert.match(tr, /_deadEndTurnarounds/, 'traffic.js must execute visible dead-end U-turn turnarounds');
  assert.doesNotMatch(tr, /aWheel\.array\[(?:k|kr|idx)\]\s*=/, 'zero stale scalar aWheel writes allowed');
});

test('6. AST lexical-scope undeclared-identifier gate catches missing imports and block-scope escapes across core sim modules', () => {
  const BUILTINS = new Set([
    'Object', 'Array', 'Math', 'Number', 'String', 'Boolean', 'Set', 'Map', 'WeakMap', 'WeakSet', 'BigInt', 'Symbol', 'RegExp', 'Date', 'JSON', 'Intl', 'Proxy', 'Reflect',
    'Float32Array', 'Float64Array', 'Int32Array', 'Int16Array', 'Int8Array', 'Uint32Array', 'Uint16Array', 'Uint8Array', 'Uint8ClampedArray', 'BigInt64Array', 'BigUint64Array',
    'ArrayBuffer', 'SharedArrayBuffer', 'DataView', 'Atomics', 'Promise', 'Error', 'TypeError', 'RangeError', 'ReferenceError', 'SyntaxError', 'URIError', 'EvalError', 'AggregateError',
    'Infinity', 'NaN', 'undefined', 'console', 'window', 'document', 'performance', 'location', 'navigator', 'screen', 'history', 'localStorage', 'sessionStorage', 'indexedDB',
    'setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'requestAnimationFrame', 'cancelAnimationFrame', 'queueMicrotask',
    'isFinite', 'isNaN', 'parseInt', 'parseFloat', 'encodeURIComponent', 'decodeURIComponent', 'encodeURI', 'decodeURI', 'atob', 'btoa',
    'URL', 'URLSearchParams', 'Worker', 'Blob', 'File', 'Response', 'Request', 'Headers', 'fetch', 'caches', 'structuredClone', 'crypto', 'TextEncoder', 'TextDecoder',
    'globalThis', 'self', 'innerWidth', 'innerHeight', 'devicePixelRatio', 'matchMedia', 'getComputedStyle', 'addEventListener', 'removeEventListener', 'dispatchEvent',
    'Image', 'ImageBitmap', 'createImageBitmap', 'OffscreenCanvas', 'Path2D', 'Event', 'CustomEvent', 'AbortController', 'AbortSignal', 'MessageChannel',
    'ResizeObserver', 'IntersectionObserver', 'MutationObserver', 'HTMLElement', 'HTMLCanvasElement', 'CSS', 'DOMMatrix', 'DOMRect',
    'ReadableStream', 'DecompressionStream', 'CompressionStream', 'FinalizationRegistry', 'WeakRef', 'process',
  ]);
  const lineAt = (src, pos) => {
    let line = 1;
    for (let i = 0; i < pos; i++) if (src.charCodeAt(i) === 10) line++;
    return line;
  };
  const findUndeclared = (src) => {
    const ast = parseAst(src);
    const makeScope = (parent, isVar, fnDepth = parent ? parent.fnDepth : 0) => ({ parent, isVar, fnDepth, bindings: new Set(), tdz: new Map() });
    const findBinding = (name, sc) => {
      if (BUILTINS.has(name)) return 'BUILTIN';
      for (let s = sc; s; s = s.parent) if (s.bindings.has(name)) return s;
      return null;
    };
    const bindPat = (p, set, tdzMap = null, tdzEnd = 0) => {
      if (!p) return;
      if (p.type === 'Identifier') {
        set.add(p.name);
        if (tdzMap) tdzMap.set(p.name, tdzEnd);
      } else if (p.type === 'ArrayPattern') p.elements.forEach((el) => bindPat(el, set, tdzMap, tdzEnd));
      else if (p.type === 'ObjectPattern') p.properties.forEach((pr) => bindPat(pr.type === 'RestElement' ? pr.argument : pr.value, set, tdzMap, tdzEnd));
      else if (p.type === 'AssignmentPattern') bindPat(p.left, set, tdzMap, tdzEnd);
      else if (p.type === 'RestElement') bindPat(p.argument, set, tdzMap, tdzEnd);
    };
    const hoistVars = (n, varSet) => {
      if (!n || typeof n !== 'object') return;
      if (n.type === 'FunctionDeclaration' || n.type === 'FunctionExpression' || n.type === 'ArrowFunctionExpression' || n.type === 'StaticBlock') return;
      if (n.type === 'VariableDeclaration' && n.kind === 'var') {
        for (const d of n.declarations) bindPat(d.id, varSet);
      }
      for (const k of Object.keys(n)) {
        const v = n[k];
        if (Array.isArray(v)) v.forEach((c) => hoistVars(c, varSet));
        else if (v && typeof v.type === 'string') hoistVars(v, varSet);
      }
    };
    const hoistLexStmts = (stmts, lexSet, tdzMap = null) => {
      for (let st of stmts) {
        if (!st) continue;
        while (st.type === 'LabeledStatement') st = st.body;
        if (st.type === 'ExportNamedDeclaration' && st.declaration) st = st.declaration;
        if (st.type === 'ExportDefaultDeclaration' && st.declaration) {
          if ((st.declaration.type === 'FunctionDeclaration' || st.declaration.type === 'ClassDeclaration') && st.declaration.id) {
            lexSet.add(st.declaration.id.name);
          }
          continue;
        }
        if (st.type === 'ImportDeclaration') {
          for (const sp of st.specifiers) lexSet.add(sp.local.name);
        } else if (st.type === 'VariableDeclaration' && st.kind !== 'var') {
          for (const d of st.declarations) bindPat(d.id, lexSet, tdzMap, d.end);
        } else if ((st.type === 'FunctionDeclaration' || st.type === 'ClassDeclaration') && st.id) {
          lexSet.add(st.id.name);
        }
      }
    };
    const undef = [];
    const seen = new Set();
    const visitPatRefs = (p, sc) => {
      if (!p) return;
      if (p.type === 'Identifier') return;
      if (p.type === 'RestElement') visitPatRefs(p.argument, sc);
      else if (p.type === 'AssignmentPattern') { visitPatRefs(p.left, sc); visit(p.right, sc); }
      else if (p.type === 'ArrayPattern') p.elements.forEach((el) => visitPatRefs(el, sc));
      else if (p.type === 'ObjectPattern') {
        for (const pr of p.properties) {
          if (pr.type === 'RestElement') visitPatRefs(pr.argument, sc);
          else { if (pr.computed) visit(pr.key, sc); visitPatRefs(pr.value, sc); }
        }
      }
    };
    const visitFn = (n, outer) => {
      const fnSc = makeScope(outer, false, outer.fnDepth + 1);
      if (n.type === 'FunctionExpression' && n.id) fnSc.bindings.add(n.id.name);
      if (n.type !== 'ArrowFunctionExpression') fnSc.bindings.add('arguments');
      for (const p of n.params) bindPat(p, fnSc.bindings);
      for (const p of n.params) visitPatRefs(p, fnSc);
      if (n.body.type === 'BlockStatement') {
        const bodySc = makeScope(fnSc, true, fnSc.fnDepth);
        hoistVars(n.body, bodySc.bindings);
        hoistLexStmts(n.body.body, bodySc.bindings, bodySc.tdz);
        for (const st of n.body.body) visit(st, bodySc);
      } else {
        visit(n.body, fnSc);
      }
    };
    const visit = (n, sc) => {
      if (!n || typeof n !== 'object') return;
      switch (n.type) {
        case 'Program': {
          hoistVars(n, sc.bindings);
          hoistLexStmts(n.body, sc.bindings, sc.tdz);
          for (const st of n.body) visit(st, sc);
          return;
        }
        case 'BlockStatement': {
          const bSc = makeScope(sc, false);
          hoistLexStmts(n.body, bSc.bindings, bSc.tdz);
          for (const st of n.body) visit(st, bSc);
          return;
        }
        case 'StaticBlock': {
          const sSc = makeScope(sc, true, sc.fnDepth + 1);
          hoistVars(n, sSc.bindings);
          hoistLexStmts(n.body, sSc.bindings, sSc.tdz);
          for (const st of n.body) visit(st, sSc);
          return;
        }
        case 'ForStatement': {
          const lSc = makeScope(sc, false);
          if (n.init?.type === 'VariableDeclaration' && n.init.kind !== 'var') {
            for (const d of n.init.declarations) bindPat(d.id, lSc.bindings);
          }
          visit(n.init, lSc); visit(n.test, lSc); visit(n.update, lSc); visit(n.body, lSc);
          return;
        }
        case 'ForInStatement':
        case 'ForOfStatement': {
          const lSc = makeScope(sc, false);
          if (n.left?.type === 'VariableDeclaration' && n.left.kind !== 'var') {
            for (const d of n.left.declarations) bindPat(d.id, lSc.bindings);
          }
          visit(n.left, lSc); visit(n.right, lSc); visit(n.body, lSc);
          return;
        }
        case 'SwitchStatement': {
          visit(n.discriminant, sc);
          const swSc = makeScope(sc, false);
          for (const c of n.cases) hoistLexStmts(c.consequent, swSc.bindings);
          for (const c of n.cases) {
            visit(c.test, swSc);
            for (const st of c.consequent) visit(st, swSc);
          }
          return;
        }
        case 'CatchClause': {
          const cSc = makeScope(sc, false);
          if (n.param) { bindPat(n.param, cSc.bindings); visitPatRefs(n.param, cSc); }
          visit(n.body, cSc);
          return;
        }
        case 'FunctionDeclaration':
        case 'FunctionExpression':
        case 'ArrowFunctionExpression':
          visitFn(n, sc);
          return;
        case 'ClassDeclaration':
        case 'ClassExpression': {
          const clSc = makeScope(sc, false);
          if (n.id) clSc.bindings.add(n.id.name);
          visit(n.superClass, clSc);
          visit(n.body, clSc);
          return;
        }
        case 'VariableDeclarator':
          visitPatRefs(n.id, sc);
          visit(n.init, sc);
          return;
        case 'MemberExpression':
          visit(n.object, sc);
          if (n.computed) visit(n.property, sc);
          return;
        case 'Property':
        case 'MethodDefinition':
        case 'PropertyDefinition':
          if (n.computed) visit(n.key, sc);
          visit(n.value, sc);
          return;
        case 'LabeledStatement':
          visit(n.body, sc);
          return;
        case 'BreakStatement':
        case 'ContinueStatement':
        case 'ImportDeclaration':
        case 'ExportAllDeclaration':
        case 'MetaProperty':
          return;
        case 'ExportNamedDeclaration':
          if (n.declaration) visit(n.declaration, sc);
          else if (!n.source) for (const sp of n.specifiers) visit(sp.local, sc);
          return;
        case 'Identifier': {
          const b = findBinding(n.name, sc);
          if (!b) {
            const tag = `${n.name}:${lineAt(src, n.start)}`;
            if (!seen.has(tag)) { seen.add(tag); undef.push(tag); }
          } else if (b !== 'BUILTIN' && b.fnDepth === sc.fnDepth && b.tdz.has(n.name) && n.start < b.tdz.get(n.name)) {
            const tag = `TDZ:${n.name}:${lineAt(src, n.start)}`;
            if (!seen.has(tag)) { seen.add(tag); undef.push(tag); }
          }
          return;
        }
        default:
          for (const k of Object.keys(n)) {
            const v = n[k];
            if (Array.isArray(v)) v.forEach((c) => visit(c, sc));
            else if (v && typeof v.type === 'string') visit(v, sc);
          }
      }
    };
    visit(ast, makeScope(null, true));
    return undef;
  };

  /* Self-test negative (escapes caught) & positive (valid JS scoping accepted) cases */
  assert.deepEqual(findUndeclared('{ const x = 1; } x;'), ['x:1']);
  assert.deepEqual(findUndeclared('{ let y = 1; } y;'), ['y:1']);
  assert.deepEqual(findUndeclared('for (let i = 0; i < 1; i++) {} i;'), ['i:1']);
  assert.deepEqual(findUndeclared('for (const k of [1]) {} k;'), ['k:1']);
  assert.deepEqual(findUndeclared('try {} catch (e) {} e;'), ['e:1']);
  assert.deepEqual(findUndeclared('switch (0) { case 0: const s = 1; break; } s;'), ['s:1']);
  assert.deepEqual(findUndeclared('const f = function inner() { return inner; }; inner;'), ['inner:1']);
  assert.deepEqual(findUndeclared('function f(a = b) { var b = 1; return a; }'), ['b:1']);
  assert.deepEqual(findUndeclared('const { a: alias } = { a: 2 }; a;'), ['a:1']);
  assert.deepEqual(findUndeclared('export { missing };'), ['missing:1']);
  assert.deepEqual(findUndeclared('function f() { const a = simT; const simT = 1; return a; }'), ['TDZ:simT:1']);
  assert.deepEqual(findUndeclared('const x = x + 1;'), ['TDZ:x:1']);
  assert.deepEqual(findUndeclared('for (var v = 0; v < 1; v++) {} { var h = 1; } v + h;'), []);
  assert.deepEqual(findUndeclared('const { a: alias = 1 } = { a: 2 }; alias;'), []);
  assert.deepEqual(findUndeclared('const f = () => g(); const g = () => 1; f();'), []);
  assert.deepEqual(findUndeclared("export { ok } from './other.js';"), []);

  const files = [
    'src/world/arch/world-sim-registry.js',
    'src/sim/world-spatial-index.js',
    'src/sim/rail/rail-engine.js',
    'src/sim/traffic/contracts/invariants.js',
    'src/sim/traffic/diagnostics/gambir-traffic-audit.js',
    'src/sim/agent-behavior-core.js',
    'src/sim/nav-world-tiles.js',
    'src/sim/human-sim.js',
    'src/sim/human-presenter.js',
    'src/sim/pedestrian/index.js',
    'src/sim/pedestrian/contracts/states.js',
    'src/sim/pedestrian/contracts/invariants.js',
    'src/sim/pedestrian/spatial/regional-graph.js',
    'src/sim/pedestrian/spatial/nav-field-tiles.js',
    'src/sim/pedestrian/spatial/spatial-hash.js',
    'src/sim/pedestrian/navigation/route-memory.js',
    'src/sim/pedestrian/navigation/path-planner.js',
    'src/sim/pedestrian/cognition/semantic-catalog.js',
    'src/sim/pedestrian/cognition/intent-planner.js',
    'src/sim/pedestrian/locomotion/steering-avoidance.js',
    'src/sim/pedestrian/locomotion/motion-commit.js',
    'src/sim/pedestrian/lifecycle/jakarta-wardrobe.js',
    'src/sim/pedestrian/lifecycle/population-manager.js',
    'src/sim/pedestrian/activities/activity-runner.js',
    'src/sim/pedestrian/mobility/transit-handoff.js',
    'src/sim/pedestrian/rendering/prop-sockets.js',
    'src/sim/pedestrian/rendering/presenter.js',
    'src/sim/pedestrian/rendering/nav-debug-overlay.js',
    'src/sim/pedestrian/diagnostics/runtime-audit.js',
    'src/sim/pedestrian/diagnostics/audit-hud.js',
    'src/sim/ambient-city-life.js',
    'src/sim/trains-peds-life.js',
    'src/sim/traffic.js',
    'src/sim/traffic/parking/surface-parking-manager.js',
    'src/sim/traffic/lifecycle/appearance-catalog.js',
    'src/sim/traffic/diagnostics/traffic-audit-hud.js',
    'src/sim/junction-control.js',
    'src/sim/station-commuter-sim.js',
    'src/sim/transjakarta-npc-events.js',
    'src/sim/human-rig-bat.js',
    'src/sim/unified-agent-kernel.js',
    'src/sim/local-crowd-nav.js',
    'src/sim/citizen-ledger.js',
    'src/sim/vehicle-ledger.js',
    'src/sim/vehicle-portals.js',
    'src/sim/citywide-world-intelligence.js',
    'src/sim/world-context.js',
    'src/sim/world-state-store.js',
    'src/sim/population-field.js',
    'src/sim/building-occupancy-gpu.js',
    'src/sim/traffic-events.js',
    'src/sim/parked-cars.js',
    'src/sim/vehicle-spatial-physics.js',
    'src/loop/frame-loop.js',
    'src/world/streetscape/street-furniture.js',
  ];
  for (const f of files) {
    const undef = findUndeclared(read(f));
    assert.deepEqual(undef, [], `${f} has undeclared/out-of-scope identifiers: ${undef.join(', ')}`);
  }
});

test('7. stepVehicleKinematics tracks wheelbase yaw cleanly without standstill spinning or yaw-lag crab-drift', () => {
  const stopped = { yaw: 0.4, yawRate: 0, steer: 0.2, pit: 0, pv: 0, rol: 0, rv: 0, wheelPh: 0 };
  stepVehicleKinematics(stopped, 1.5, 0.05, 0, 0.1, VEH_KINEMATICS.car, false, 0);
  assert.equal(stopped.yaw, 0.4, 'stationary vehicle must never spin in place');
  assert.equal(stopped.yawRate, 0);

  const slow = { yaw: 0, yawRate: 0, steer: 0.5, pit: 0, pv: 0, rol: 0, rv: 0, wheelPh: 0 };
  stepVehicleKinematics(slow, Math.PI * 0.5, 2.5, 0, 0.1, VEH_KINEMATICS.car, false, 0);
  assert.ok(Math.abs(slow.steer) > 0.35, 'low-speed maneuver must keep tight front-wheel lock');

  const corner = { yaw: 0, yawRate: 0, steer: 0.3, pit: 0, pv: 0, rol: 0, rv: 0, wheelPh: 0 };
  stepVehicleKinematics(corner, 0.35, 6.0, 0, 0.1, VEH_KINEMATICS.car, false, 0);
  assert.ok(corner.yaw > 0.08 && corner.yaw <= 0.35 + 1e-6, `moving vehicle yaw ${corner.yaw} must track curve without overshoot or freeze`);
});

test('8. Indonesian LHT lane discipline, antisymmetric tie-break, purged synthetic pauseT, and anti-moonwalk/anti-blob contracts hold', () => {
  const masks = parseOsmTurnLanes('', 3);
  const arm = { lanes: 3, laneTurnMasks: masks };
  assert.equal(isLaneAllowedForTurn(arm, 0, TURN_LEFT), true);
  assert.equal(isLaneAllowedForTurn(arm, 2, TURN_LEFT), false, 'rightmost fast lane cannot turn left in LHT');
  assert.equal(isLaneAllowedForTurn(arm, 2, TURN_RIGHT), true);
  assert.equal(isLaneAllowedForTurn(arm, 2, TURN_UTURN), true);
  assert.equal(isLaneAllowedForTurn(arm, 0, TURN_RIGHT), false, 'leftmost curb lane cannot turn right across traffic in LHT');

  // Strict antisymmetry: never both true or both false for distinct vehicles
  const aWins = doesVehicleWinCloseTie(10, 2, VSP_FLAG_IN_BOX, 1, 0, 20, 2, VSP_FLAG_GREEN_PROT, 0, 1, 0.5, 0.5);
  const bWins = doesVehicleWinCloseTie(20, 2, VSP_FLAG_GREEN_PROT, 0, 1, 10, 2, VSP_FLAG_IN_BOX, 1, 0, -0.5, -0.5);
  assert.equal(aWins, true, 'vehicle already inside junction box must clear first');
  assert.equal(bWins, false, 'tie-break must be strictly antisymmetric');

  const tr = read('src/sim/traffic.js');
  assert.match(tr, /export function sampleLaneProportionalInto\(/, 'must use proportional lane sampling');
  assert.doesNotMatch(tr, /me\.pauseT\s*=\s*rr\(/, 'synthetic random pauseT fake stops must remain purged');
  assert.match(tr, /_isRoundaboutRing\s*=\s*true/, 'must detect OSM CW roundabouts');
  assert.match(tr, /ta\.arcLen\s*=/, 'turn arcs must compute arc-length scaling');
  assert.match(tr, /mf\.curLat\s*=\s*-\(me\.lat\s*\|\|\s*0\)/, 'moto LHT sublane filter must invert +left/-right sign cleanly');

  const hSim = read('src/sim/pedestrian/index.js');
  assert.match(hSim, /livelockSpins/, 'clean human sim must track livelock spins honestly');
  assert.match(hSim, /buswayIntrusions/, 'clean human sim must audit zero busway intrusions');
  assert.match(hSim, /outsideCertifiedRegion/, 'clean human sim must enforce Gambir certified region gate');
});

test('9. Pedestrian navigation avoids parked/moving vehicle OBBs and follows wide parked-car rows without clipping', () => {
  const nav = createLocalCrowdNavigator({ maxAgents: 16, useWorker: false });
  // 4 cars parked side-by-side along X from x = -4.5..+4.5 (oriented along +Z, yaw = -PI/2 -> hx=0, hz=1)
  const buf = new Float32Array(4 * VEH_STRIDE);
  for (let i = 0; i < 4; i++) {
    const o = i * VEH_STRIDE;
    buf[o] = 500000 + i;
    buf[o + 1] = -4.5 + i * 3.0;
    buf[o + 2] = 0.24;
    buf[o + 3] = 0.0;
    buf[o + 4] = 0; buf[o + 5] = 0;
    buf[o + 6] = 0; buf[o + 7] = 1;
    buf[o + 8] = 2.4; buf[o + 9] = 1.05;
  }
  nav.setVehicles(buf, 4);

  // Inside car center -> negative clearance; outside row -> positive
  assert.ok(nav.measureVehicleClearance(-1.5, 0.24, 0.0, 0.34) < -1.0, 'inside parked car must report negative clearance');
  assert.ok(nav.measureVehicleClearance(0.0, 0.24, -6.0, 0.34) > 2.5, 'far outside row must report clear');
  // Overhead JPO pedestrian ignores ground car
  assert.ok(nav.measureVehicleClearance(-1.5, 6.4, 0.0, 0.34) > 10, 'elevated pedestrian must ignore ground vehicle');

  // Approaching perpendicular to car row (+Z) from (0, -3.5) -> must detect OBS_VEHICLE and steer tangentially along ±X!
  const steer = { dirX: 0, dirZ: 1, blocked: false, clearSide: 0, hitKind: 0 };
  nav.steerAroundStaticInto(steer, -1.5, 0.24, -3.6, 0, 1, 2.8, 0.34, NaN, NaN, 0.78, 1);
  assert.equal(steer.blocked, true, 'must flag parked car blocking forward path');
  assert.equal(steer.hitKind, OBS_VEHICLE, 'must report OBS_VEHICLE hitKind');
  assert.ok(Math.abs(steer.dirX) > 0.65, `must steer tangentially around parked row, got (${steer.dirX.toFixed(2)}, ${steer.dirZ.toFixed(2)})`);

  // Hard 3-pass ejection pushes embedded pedestrian cleanly outside OBB
  const ej = { hit: false, x: 0, z: 0, vehSpeed: 0, pushX: 0, pushZ: 0 };
  nav.resolveVehicleObbPoint(-1.5, 0.24, 0.0, 0.36, ej);
  assert.equal(ej.hit, true);
  assert.ok(nav.measureVehicleClearance(ej.x, 0.24, ej.z, 0.30) >= -0.02, 'ejected point must exit vehicle OBB');
  nav.dispose();
});

test('10. Live surface parking, busway preference, golden-hour lamp pool attenuation, zero idle pause, and animated zero-fake-glow interiors', () => {
  // Zero idle sidewalk pause across all roll01 values in daytime/evening
  const wDay = evaluateWorldContext({ hour: 10.5, dayMode: 0 });
  const wEve = evaluateWorldContext({ hour: 19.5, dayMode: 0 });
  for (let i = 0; i < 40; i++) {
    const r = i / 40;
    assert.notEqual(chooseContextualPedAction({ archetype: 0, wCtx: wDay, nearPortalKind: 'cafe', hasSeat: true, canHail: true, roll01: r }), 'pause');
    assert.notEqual(chooseContextualPedAction({ archetype: 0, wCtx: wEve, nearPortalKind: null, hasSeat: false, canHail: false, roll01: r }), 'pause');
  }
  // Busway preference >= 10x over parallel general lane
  const wBusway = scoreOdNextEdge({ curEndX: 0, curEndZ: 0, curTx: 1, curTz: 0, candStartX: 0, candStartZ: 0, candTx: 1, candTz: 0, candEndX: 50, candEndZ: 0, destX: 500, destZ: 0, isBus: true, candIsBus: true, vehType: 'bus' });
  const wGen = scoreOdNextEdge({ curEndX: 0, curEndZ: 0, curTx: 1, curTz: 0, candStartX: 0, candStartZ: 0, candTx: 1, candTz: 0, candEndX: 50, candEndZ: 0, destX: 500, destZ: 0, isBus: true, candIsBus: false, vehType: 'bus' });
  assert.ok(wBusway >= wGen * 10, `busway weight ${wBusway} must be >= 10x general lane ${wGen}`);

  const tr = read('src/sim/traffic.js');
  assert.match(tr, /p\._wreck \|\| p\._vacated/, 'PARK_MESH must hide vacated live parking bays');
  assert.match(tr, /findNearestOccupiedBay:/, 'tripBridge must expose findNearestOccupiedBay');
  assert.match(tr, /launchVehicleFromBay:/, 'tripBridge must expose launchVehicleFromBay');
  assert.match(tr, /drainBayArrivals:/, 'tripBridge must expose drainBayArrivals');
  assert.match(tr, /surfaceParking:/, '__tollTrafficAudit must report surfaceParking telemetry');
  assert.match(tr, /BUS_E\.length && R\(\) < 0\.94/, 'TransJakarta buses must strongly spawn on dedicated BUS_E');
  assert.match(tr, /e\.hotM >= 2\.2 && !e\.isToll/, 'BUS_MIX_E must exclude tollways');
  assert.match(tr, /float _poolDark = max\(max\(smoothstep\(0\.16, 0\.72, uNight\), inTun\), _bStormOn\);/, 'golden-hour headlight ground pool must attenuate until twilight/storm/tunnel');
  assert.match(tr, /float _tPoolDark = max\(max\(smoothstep\(0\.16, 0\.72, uNight\), inTun\), _bStormOn\);/, 'golden-hour taillight ground pool must attenuate until twilight/storm/tunnel');
  assert.match(tr, /portalVeh: PORTAL_VEH/, 'trafficHazards must expose PORTAL_VEH for pedestrian OBB nav');

  const hSim = read('src/sim/pedestrian/locomotion/motion-commit.js')
    + '\n' + read('src/sim/pedestrian/mobility/transit-handoff.js');
  assert.match(hSim, /ST_IN_VEHICLE/, 'clean human sim must conserve state while in vehicle / transit');
  assert.match(hSim, /queryVehicleBlock/, 'clean human sim must reject stepping into live vehicle OBBs');
  assert.match(hSim, /parkingTransfers/, 'clean human sim must track parking bay transfers');

  // evalInteriorV2Occ: strict zero-fake-glow gating + zero reversed numeric smoothstep(a >= b)
  const ren = read('src/engine/renderer.js');
  const start = ren.indexOf('vec3 evalInteriorV2Occ(');
  const end = ren.indexOf('vec3 evalInteriorV2(', start);
  const fnBody = ren.slice(start, end);
  assert.match(fnBody, /float _hasOcc = smoothstep\(0\.005, 0\.04,/, 'evalInteriorV2Occ must gate lights/silhouettes by live occupancy');
  assert.match(fnBody, /hasSil2/, 'evalInteriorV2Occ must animate secondary occupants in busy rooms');
  assert.match(fnBody, /monFl/, 'evalInteriorV2Occ must animate office monitor flicker');
  for (const m of fnBody.matchAll(/smoothstep\(\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*,/g)) {
    const a = parseFloat(m[1]), b = parseFloat(m[2]);
    assert.ok(a < b, `reversed smoothstep(${a}, ${b}) in evalInteriorV2Occ`);
  }
});
