import {storeyFrame,failedBond,splitGlazing} from './storey-frame.js';
import {createCitizenArticulations} from './citizen-articulation.js';
import {primaryMeteor, arrival, impactEnergy, peakPressure} from './energy.js';
import {pieceProperties, releaseVelocity} from './physical-piece.js';
import { createFragmentVehicleContact } from './fragment-vehicle.js';
import { createCitizenContacts } from './citizen-contact.js';
import { surgeRadius, surgeTime, innerSurge } from './sweep.js';
import {
  Color, DynamicDrawUsage, InstancedMesh, Matrix4, MeshDepthMaterial, MeshStandardMaterial, Quaternion,
  RGBADepthPacking, Vector3,
} from 'three';
import { ConvexGeometry } from 'three/addons/geometries/ConvexGeometry.js';
import { advanceLastWave } from './meteor-dust.js';
import { craterUniforms, VOID_SINK_VERT_GLSL, VOID_SINK_FRAG_GLSL } from './crater-shader.js';
import { evalAnomalySDF } from './alien-vortex.js';
import { ALIEN_TUNING, evalGravityKinematics } from './alien-tuning.js';
import { bindCapture } from './rift-capture.js';
import { syncCaster, releaseCaster, shadowReceiver } from './destruction-shadow.js';
import { sweptHitAnomaly } from './ffd-mesh.js';
import { rng } from './random.js';

const UP = new Vector3(0, 1, 0);
const turnAxisX = new Vector3(1, 0, 0), turnAxisZ = new Vector3(0, 0, 1);
const GRAVITY = 9.81;
const DYNAMIC = 0x10007, SUPPORT = 0x20005;
const TILE = 32, CELLS = 8;
let engine;

async function loadPhysics() {
  try {
    const { default: R } = await import('@dimforge/rapier3d-compat');
    await R.init();
    return R;
  } catch (error) {
    engine = null;
    throw error;
  }
}

// Cut each corner independently, preserving the original face planes and dimensions.
function fracture(seed, bite) {
  const points = [], random = rng(seed);
  for (let corner = 0; corner < 8; corner++) {
    const v = new Vector3(corner & 1 ? .5 : -.5, corner & 2 ? .5 : -.5, corner & 4 ? .5 : -.5);
    for (let axis = 0; axis < 3; axis++) {
      points.push(v.clone().setComponent(axis, v.getComponent(axis) * (1 - bite * (.12 + .8 * random()))));
    }
  }
  return new ConvexGeometry(points);
}

function createBatches(ctx, scope, capacity) {
  const color = new Color(), matrix = new Matrix4(), pos = new Vector3(), rot = new Quaternion();
  const batches = [];
  const voidU = craterUniforms(ctx);
  function bindVoidSink(mat, key) {
    mat.customProgramCacheKey = () => key;
    mat.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, voidU);
      sh.vertexShader = VOID_SINK_VERT_GLSL + 'varying vec3 vDebrisW;\n' + sh.vertexShader.replace('#include <project_vertex>', `
        #include <project_vertex>
        vec4 _dw = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          vec4 _dc = modelMatrix * vec4(instanceMatrix[3].xyz, 1.0);
          float _dr = max(0.8, (length(instanceMatrix[0].xyz) + length(instanceMatrix[1].xyz)) * 0.45);
          _dw = instanceMatrix * _dw;
        #else
          vec4 _dc = modelMatrix * vec4(0.0, 0.0, 0.0, 1.0);
          float _dr = 1.5;
        #endif
        _dw = modelMatrix * _dw;
        if (uVoidCount > 0 && uVoidCfg.x > 0.5 && uVoidCfg.w > 0.001) {
          _dw.xyz = voidTidalDeform(_dw.xyz, _dc.xyz, _dr, 1.0);
          mvPosition = viewMatrix * _dw;
          gl_Position = projectionMatrix * mvPosition;
        }
        vDebrisW = _dw.xyz;
      `);
      sh.vertexShader = shadowReceiver(sh.vertexShader,'vDebrisW');
      sh.fragmentShader = VOID_SINK_FRAG_GLSL + 'varying vec3 vDebrisW;\n' + sh.fragmentShader.replace(/void\s+main\s*\(\s*\)\s*\{/, `$&
        if (inVoidDome(vDebrisW) || outOfSlab(vDebrisW)) discard;
      `);
    };
  }
  // Moving pieces inside the bowl must not inherit the static city's crater cut,
  // but DO stretch and clip cleanly as they intersect an active Alien void dome.
  const depth = scope.trackMaterial(new MeshDepthMaterial({ depthPacking: RGBADepthPacking }));
  bindVoidSink(depth, 'disaster-debris-depth');
  function batch(seed, bite, roughness, metalness) {
    const mat = scope.trackMaterial(new MeshStandardMaterial({ roughness, metalness }));
    bindVoidSink(mat, `disaster-debris-${seed}`);
    const mesh = new InstancedMesh(scope.trackGeometry(fracture(seed, bite)), mat, capacity);
    mesh.name = `disaster-debris-${seed}`;
    mesh.customDepthMaterial = depth;
    mesh.userData.dyn = true;
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.count = 0;
    mesh.visible = mesh.frustumCulled = false;
    mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    mesh.setColorAt(0, color);
    ctx.scene.add(mesh);
    scope.trackCleanup(() => {
      releaseCaster(ctx,mesh);
      mesh.removeFromParent();
      mesh.dispose();
    });
    const b = { mesh, moving:0, free:[], first: capacity, tinted: false, range: { start: 0, count: 0 } };
    batches.push(b);
    return b;
  }
  const rubble = [batch(41, .65, .92, 0), batch(73, 1, .96, 0)];
  const steel = batch(54, .35, .52, .64), glass = batch(83, .85, .24, .08);

  function attach(p) {
    const b = /metal|steel/i.test(p.material) ? steel : /glass/i.test(p.material) ? glass : rubble[p.seed & 1];
    p.batch = b;
    p.index = b.free.length ? b.free.pop() : b.mesh.count++;
    if (++b.moving===1) syncCaster(ctx,b.mesh,true);
    b.mesh.setColorAt(p.index, color.setHex(p.color));
    b.tinted = true;
    write(p, 1);
  }
  function write(p, alpha) {
    pos.lerpVectors(p.prev, p.pos, alpha);
    rot.slerpQuaternions(p.prevRot, p.rot, alpha);
    if (p.pose) return p.pose(pos, rot);
    p.batch.mesh.setMatrixAt(p.index, matrix.compose(pos, rot, p.scale));
    p.batch.first = Math.min(p.batch.first, p.index);
  }
  function moveY(slot, y) {
    if (ctx.SH) ctx.SH.localCutDirty=ctx.SH.damageDirty=true;
    if (slot.pose) return slot.pose.moveY(y);
    slot.batch.mesh.getMatrixAt(slot.index, matrix);
    matrix.elements[13] = y;
    slot.batch.mesh.setMatrixAt(slot.index, matrix);
    slot.batch.first = Math.min(slot.batch.first, slot.index);
  }
  function flush() {
    for (const b of batches) {
      if (b.first === capacity) continue;
      b.mesh.visible = b.mesh.count>b.free.length;
      if (!b.mesh.visible) releaseCaster(ctx,b.mesh);
      else if (!b.moving) syncCaster(ctx,b.mesh,false);
      // Reuse one upload range. If no frame was submitted, retain the preceding dirty span.
      const attr = b.mesh.instanceMatrix;
      b.range.start = attr.updateRanges.length ? Math.min(b.range.start, b.first * 16) : b.first * 16;
      b.range.count = b.mesh.count * 16 - b.range.start;
      if (!attr.updateRanges.length) attr.updateRanges.push(b.range);
      attr.needsUpdate = true;
      if (b.tinted) b.mesh.instanceColor.needsUpdate = true;
      b.first = capacity;
      b.tinted = false;
    }
  }
  function hide(p) {
    if (p.pose) { p.pose.hide?.(); return; }
    if (!p.settled) p.batch.moving--;
    p.batch.free.push(p.index);
    if (ctx.SH && !p.batch.moving) ctx.SH.localCutDirty=ctx.SH.damageDirty=true;
    matrix.makeScale(0, 0, 0);
    p.batch.mesh.setMatrixAt(p.index, matrix);
    p.batch.first = Math.min(p.batch.first, p.index);
  }
  function clear() {
    for (const b of batches) {
      b.mesh.count = 0;
      b.free.length=b.moving=0;
      releaseCaster(ctx,b.mesh);
      b.mesh.instanceMatrix.clearUpdateRanges();
      b.first = capacity;
      b.mesh.visible = b.tinted = false;
    }
  }
  return { attach, write, moveY, hide, flush, clear };
}

// Only keep tiles under live rigid bodies. Rapier heightfields are column-major (z varies first).
function terrainTiles(ctx, R, world, floorAt) {
  const tiles = new Map(), heights = new Float32Array((CELLS + 1) ** 2);
  function cover(p) {
    const pad = p.radius + 3;
    const { x, z } = p.pos;
    for (let i = Math.floor((x - pad) / TILE); i <= Math.floor((x + pad) / TILE); i++) {
      for (let j = Math.floor((z - pad) / TILE); j <= Math.floor((z + pad) / TILE); j++) {
        const key = i * 65536 + j;
        let tile = tiles.get(key);
        if (!tile) {
          let k = 0;
          for (let a = 0; a <= CELLS; a++) {
            for (let b = 0; b <= CELLS; b++) {
              heights[k++] = floorAt((i + a / CELLS) * TILE, (j + b / CELLS) * TILE);
            }
          }
          const desc = R.ColliderDesc.heightfield(CELLS, CELLS, heights, { x: TILE, y: 1, z: TILE },
            R.HeightFieldFlags.FIX_INTERNAL_EDGES)
            .setTranslation((i + .5) * TILE, 0, (j + .5) * TILE)
            .setFriction(.86).setCollisionGroups(SUPPORT);
          tile = { collider: world.createCollider(desc), live: true };
          tiles.set(key, tile);
        }
        tile.live = true;
      }
    }
  }
  function prune(all = false) {
    for (const [key, tile] of tiles) {
      if (all || !tile.live) {
        world.removeCollider(tile.collider, true);
        tiles.delete(key);
      }
      tile.live = false;
    }
  }
  return { cover, prune, tiles };
}

function nearImpact(impacts, x, z) {
  if (!impacts.length) return true;
  for (let i = impacts.length - 1; i >= 0; i--) {
    const e = impacts[i];
    if ((e.x - x) ** 2 + (e.z - z) ** 2 <= Math.min(e.reach, 160) ** 2) return true;
  }
  return false;
}
function nearGravityWell(wells, x, z) {
  if (!wells?.length) return false;
  for (let i = 0; i < wells.length; i++) {
    const w = wells[i];
    if (!w.active) continue;
    const r = w.pullRadius || 180;
    if ((w.x - x) ** 2 + (w.z - z) ** 2 <= r * r) return true;
  }
  return false;
}

// Vertical projection of the three rotated half axes, including during the last half-turn.
function halfHeight({ rot: { x, y, z, w }, scale }) {
  return Math.abs(x * y + w * z) * scale.x + Math.abs(.5 - x * x - z * z) * scale.y
    + Math.abs(y * z - w * x) * scale.z;
}

function ballistic(p, dt, ground, turn) {
  const { pos, speed, spin, rot } = p;
  pos.addScaledVector(speed, dt);
  pos.y -= .5 * GRAVITY * dt * dt;
  speed.y -= GRAVITY * dt;
  if (!p.sliding) {
    rot.premultiply(turn.setFromAxisAngle(spin, p.omega * dt));
  }
  const floor = ground(pos.x, pos.z);
  if (pos.y > floor + p.radius) return false;
  const support = floor + halfHeight(p);
  if (pos.y > support) return false;
  pos.y = support;
  speed.y = -Math.min(0, speed.y) * p.restitution;
  const v = Math.hypot(speed.x, speed.z);
  const drag = v ? Math.max(0, 1 - p.friction * GRAVITY * dt / v) : 0;
  speed.x *= drag;
  speed.z *= drag;
  if (speed.y > .55) return false;
  p.sliding = true;
  speed.y = 0;
  rot.rotateTowards(p.rest, dt * 10);
  pos.y = floor + halfHeight(p);
  return drag === 0 && rot.angleTo(p.rest) < .001;
}

export async function createDebris(ctx, sim, opts = {}) {
  const lazyPhysics = !!opts.lazyPhysics;
  let R = lazyPhysics ? null : await (engine ??= loadPhysics());
  const scope = ctx.resources.createScope('disaster-debris');
  const lite = ctx.CFG?.mobileLite;
  const rigidLimit = lite ? 32 : 96, activeLimit = lite ? 192 : 640, capacity = lite ? 1024 : 3072;
  const poseReserve = lite ? 40 : 128, rigidPoseReserve = lite ? 6 : 16;
  const sweeps = [];
  const releases = [];
  let returnUntil = -Infinity;
  const contacts = createCitizenContacts();
  const vehicleContact = createFragmentVehicleContact(ctx,sim);
  function sweepContacts(p,dt){
    contacts.sweep(p,dt);
    vehicleContact(p,dt);
  }
  const active = [], supports = [], slots = [], joints = [], settled = sim.ledger.debris;
  const draw = createBatches(ctx, scope, capacity);
  const turn = new Quaternion(), bounds = new Matrix4();
  let world = null, terrain = null, rigid = 0, dropped = 0, slept = 0, demoted = 0, retired = 0;
  let physicsLoading = null, citizens = null;
  function driveCitizen(h,slot,spec){
    if(!citizens){ensurePhysics();return;}
    citizens.drive(h,slot,spec);
  }

  function createWorld() {
    if (!R || scope.disposed) return;
    world = new R.World({ x: 0, y: -GRAVITY, z: 0 });
    terrain = terrainTiles(ctx, R, world,slabGroundY);
    citizens=createCitizenArticulations(R,world,lite?2:6);
  }
  function ensurePhysics() {
    if (R && world) return Promise.resolve(R);
    if (!physicsLoading) {
      physicsLoading = (engine ??= loadPhysics()).then((mod) => {
        if (scope.disposed) return null;
        R = mod;
        if (!world) createWorld();
        return R;
      }).catch((err) => {
        physicsLoading = null;
        console.warn('[JakSim debris] Rapier lazy load failed:', err?.message || err);
        return null;
      });
    }
    return physicsLoading;
  }
  const inSlab = (x, z) => (sim.inside ? sim.inside(x, z) : true);
  // Only aggregate joins the terrain. Loose pieces have their own colliders.
  const slabGroundY = (x,z) => inSlab(x,z)?
    Math.max(ctx.getGroundY(x,z),sim.structures?.rubbleHeight?.(x,z)??-Infinity):-120;
  let groundRevision=0;
  if (R) createWorld();

  function spawn(src) {
    if (scope.disposed) return false;
    if(src.capturedBy!=null && sim.clearedRifts?.some(d=>d.id===src.capturedBy)){
      src.pose?.hide?.();
      consumed++;
      return false;
    }
    const { x, y, z, sx, sy, sz, vx, vy, vz, color, material, seed, angle = 0, entityId, visualUntil } = src;
    if (!inSlab(x, z)) { dropped++; return false; }
    // A full solver retires its least visible piece (a sliding or small loose
    // fragment) to the ground before it refuses a larger one: a thrown kiosk
    // or roof sheet outranks the fortieth pebble of the same shower.
    // Dedicated additive slice for streamed props & promoted vehicles so saturated rubble showers cannot starve them.
    const slotCap = src.pose ? (activeLimit + poseReserve) : activeLimit;
    if (visualUntil == null && active.length >= slotCap && Number.isFinite(sx + sy + sz)) retire(Math.hypot(sx, sy, sz) * .5, !!src.pose);
    if (active.length >= slotCap || active.length + settled.length >= capacity ||
        ![x, y, z, sx, sy, sz, vx, vy, vz, color, seed, angle].every(Number.isFinite) ||
        Math.min(sx, sy, sz) <= 0 || Math.max(sx, sy, sz) > 100 ||
        Math.max(Math.abs(x), Math.abs(y), Math.abs(z)) > 1e5 ||
        Math.max(Math.abs(vx), Math.abs(vy), Math.abs(vz)) > 500) {
      dropped++;
      return false;
    }
    const random = rng(seed);
    const pos = new Vector3(x, Math.max(y, ctx.getGroundY(x, z) + sy * .5), z);
    const rot = new Quaternion().setFromAxisAngle(UP, angle);
    if (src.rotation) rot.copy(src.rotation);
    const thickness = Math.min(sx, sy, sz), rest = rot.clone();
    if (sy > thickness) {
      // Glazing is emitted upright; after sliding its thin axis faces up.
      rest.multiply(sx < sz ? turn.setFromAxisAngle(turnAxisZ, Math.PI / 2)
        : turn.setFromAxisAngle(turnAxisX, Math.PI / 2));
    }
    const spin = new Vector3(random() - .5, random() - .5, random() - .5).normalize();
    const angular=src.angularVelocity;
    if(angular)spin.copy(angular).normalize();
    const metal = /metal|steel/i.test(material);
    const p = {
      ...pieceProperties(src),
      pos, prev: pos.clone(), rot, prevRot: rot.clone(), rest,
      speed: new Vector3(vx, vy, vz), spin, omega: angular?Math.hypot(angular.x,angular.y,angular.z):.8 + random() * 3,
      scale: new Vector3(sx, sy, sz), radius: Math.hypot(sx, sy, sz) * .5,
      color, material, seed, entityId, capturedBy:src.capturedBy, visualUntil, sheet: src.sheet, hostFid: src.hostFid, chainDepth: src.chainDepth ?? 0, born: sim.time, sliding: false,
      friction: metal ? .48 : .8, restitution: metal ? .23 : .12, body: null,
    };
    if(src.role){p.role=src.role;p.level=src.level;}
    if(sim.gravityWells?.length) bindCapture(p,sim.gravityWells,x,z);
    // Dedicated additive rigid headroom for streamed props & near-rift vehicles (keeps rigidLimit exact for rubble tests).
    const gravel = material === 'rock' || material === 'asphalt';
    const isHero = !!(src.pose || src.preferRigid);
    const inWell = nearGravityWell(sim.gravityWells, x, z);
    const solid = sx*sy*sz >= .22 && thickness >= .12 && (nearImpact(sim.ledger.impacts,x,z) || inWell);
    const effRigidCap = isHero ? (rigidLimit + rigidPoseReserve) : (rigidLimit - (gravel ? 5 : 0));
    if (visualUntil == null && R && world && rigid < effRigidCap && p.radius < 12 && (solid || isHero || src.panel)) {
      const desc = R.RigidBodyDesc.dynamic().setTranslation(x, pos.y, z).setRotation(rot)
        .setLinvel(vx, vy, vz).setAngvel(spin.clone().multiplyScalar(p.omega))
        .setLinearDamping(.09).setAngularDamping(.38).setCanSleep(true).setCcdEnabled(true);
      p.body = world.createRigidBody(desc);
      const shape = src.hull ? R.ColliderDesc.convexHull(src.hull) : null;
      world.createCollider((shape ?? R.ColliderDesc.cuboid(sx * .5, sy * .5, sz * .5))
        .setMass(p.massKg)
        .setFriction(p.friction).setRestitution(p.restitution)
        .setCollisionGroups(DYNAMIC), p.body);
      rigid++;
    }
    if (src.pose) p.pose = src.pose;
    else draw.attach(p);
    active.push(p);
    return true;
  }

  // Reserve all parts before handing the intact render owner to the solver.
  // No extra world, clock or per-building draw call. Decline atomically when
  // the whole span cannot fit, retaining the ordinary polygon fracture path.
  function releaseFrame(record,hit,event,top,allowance){
    if(!world || !R || scope.disposed || record.state!==4 || record.frame ||
       sim.clearedAt?.(hit.x,hit.z))return false;
    const room=Math.min(allowance,rigidLimit-rigid,activeLimit-active.length,capacity-active.length-settled.length);
    if(!(room>=7))return false;
    const frame=storeyFrame(record,hit,event,top,room);
    if(!frame)return false;
    for(const p of frame.parts){
      if(!inSlab(p.x,p.z) || ![p.x,p.y,p.z,p.vx,p.vy,p.vz,p.angle,p.massKg,p.sx,p.sy,p.sz].every(Number.isFinite) ||
         Math.max(Math.abs(p.x),Math.abs(p.y),Math.abs(p.z))>1e5 || Math.hypot(p.sx,p.sy,p.sz)>=24 ||
         Math.max(Math.abs(p.vx),Math.abs(p.vy),Math.abs(p.vz))>500)return false;
    }
    const start=active.length;
    const state={entityId:record.id,floors:frame.floors,parts:frame.parts.length,bonds:frame.bonds.length,broken:0,
      massKg:frame.mass,impacts:0,firstFailure:null};
    for(const part of frame.parts){
      part.preferRigid=true;
      spawn(part);
      active[active.length-1].frame=state;
    }
    for(const bond of frame.bonds){
      const a=active[start+bond.a],b=active[start+bond.b];
      const local=p=>new Vector3().copy(bond.anchor).sub(p.pos).applyQuaternion(p.rot.clone().invert());
      const joint=world.createImpulseJoint(R.JointData.spherical(local(a),local(b)),a.body,b.body,true);
      joint.setContactsEnabled(false);
      joints.push({joint,a,b,bond,drive:frame.drive,fatigue:0});
    }
    record.frame=state;
    return true;
  }

  function shatter(p,index){
    const velocity=p.body.linvel();
    const delta=p.speed.distanceTo(velocity);
    p.speed.copy(velocity);
    if(delta<2.4 || p.capturedBy!=null)return false;
    const pieces=splitGlazing(p,velocity,p.body.angvel(),delta);
    const extra=pieces.length-1;
    if(extra>Math.min(rigidLimit-rigid,activeLimit-active.length,capacity-settled.length-active.length) ||
      pieces.some(q=>!inSlab(q.x,q.z) || !(Math.hypot(q.vx,q.vy,q.vz)<500)))return false;
    const frame=p.frame;
    frame.shattered=(frame.shattered||0)+1;
    frame.shards=(frame.shards||0)+pieces.length;
    world.removeRigidBody(p.body);rigid--;
    draw.hide(p);
    active[index]=active[active.length-1];active.pop();
    for(const piece of pieces)spawn(piece);
    return true;
  }

  // A dismantled screen bends at its seams before the panels tear free.
  // Both anchors refer to the same world point even for rotated frames.
  function panels(pieces) {
    let previous;
    for (const piece of pieces) {
      if (!spawn({ ...piece, panel:true })) break;
      const p = active.at(-1);
      if (R && world && previous?.body && p.body) {
        const mid = p.pos.clone().lerp(previous.pos,.5);
        const local = part => mid.clone().sub(part.pos).applyQuaternion(part.rot.clone().invert());
        const joint = world.createImpulseJoint(R.JointData.spherical(local(previous),local(p)),
          previous.body,p.body,true);
        joint.setContactsEnabled(false);
        joints.push({ joint, a:previous, b:p, until:sim.time+.28+(p.seed%41)*.013 });
      }
      previous = p;
    }
  }

  function retire(radius, posed) {
    let best = -1, score = Infinity;
    for (let i = 0; i < active.length; i++) {
      const p = active[i];
      if (p.body || p.pose) continue;
      const s = p.radius * (p.sliding ? .35 : 1) + p.speed.length() * .02;
      if (s < score) { score = s; best = i; }
    }
    if (best < 0 || (!posed && score >= radius)) return;
    const p = active[best];
    if (!inSlab(p.pos.x, p.pos.z)) {
      draw.hide(p);
    } else {
      p.pos.y = ctx.getGroundY(p.pos.x, p.pos.z) + Math.min(p.scale.x, p.scale.y, p.scale.z) * .5;
      p.rot.copy(p.rest);
      settle(p);
    }
    active[best] = active[active.length - 1];
    active.pop();
    retired++;
  }
  function settle(p) {
    if (p.visualUntil != null) { draw.hide(p); return; }
    const { x, y, z } = p.pos;
    if (!inSlab(x, z)) {
      if (p.body && world) {
        world.removeRigidBody(p.body);
        p.body = null;
        rigid--;
      }
      draw.hide(p);
      return;
    }
    const m = bounds.compose(p.pos, p.rot, p.scale).elements;
    // Obstruction tests use world-space extents, not the local dimensions of a tumbling slab.
    const sx = Math.abs(m[0]) + Math.abs(m[4]) + Math.abs(m[8]);
    const sy = Math.abs(m[1]) + Math.abs(m[5]) + Math.abs(m[9]);
    const sz = Math.abs(m[2]) + Math.abs(m[6]) + Math.abs(m[10]);
    settled.push({ x, y, z, sx, sy, sz, seed: p.seed, entityId: p.entityId, material: p.material,
      massKg:p.massKg, inertia:p.inertia, role:p.role,level:p.level,
      color: p.color, capturedBy:p.capturedBy, time: sim.time, cosmetic: !!p.sheet });
    const slot = { piece:p, pose: p.pose, batch: p.batch, index: p.index, settled:true, ground: ctx.getGroundY(x, z), body: p.body };
    if(p.batch) p.batch.moving--;
    slot.at=slots.length;
    slots.push(slot);
    draw.write(p, 1);
    p.pose?.onSettle?.();
    if (!p.body || !R || !world) return;
    rigid--;
    p.body.setBodyType(R.RigidBodyType.Fixed, false);
    p.body.collider(0).setCollisionGroups(SUPPORT);
    supports.push(slot);
    if (supports.length > rigidLimit * 3) {
      const old = supports.shift();
      if (old?.body && world) {
        try { world.removeRigidBody(old.body); } catch {}
        old.body = null;
      }
    }
  }

  function loadResting(e, sampleQuake) {
    if (!settled.length || (!sampleQuake && !(e.crush || e.implode || e.nuclear || primaryMeteor(e)))) return;
    const start=releases.length;
    for(let i=0;i<settled.length;i++){
      const s=settled[i],slot=slots[i],p=slot.piece;
      // Vehicles keep their own wake and passenger logic.
      if(s.capturedBy!=null || (p.pose && !p.pose.onWake)) continue;
      const x=s.x-(e.captureX??e.x),z=s.z-(e.captureZ??e.z),d=Math.hypot(x,z);
      if(!sampleQuake && d>(e.outer??e.reach)) continue;
      let dx=d?x/d:1,dz=d?z/d:0,vy,speed,due=sim.time;
      if(sampleQuake){
        const m=sampleQuake(s.x,s.z);
        if(!(m?.pga>p.friction*.65)) continue;
        const sign=(s.seed&1)?1:-1;
        [dx,dz]=[-sign*dz,sign*dx];
        speed=Math.min(12,(m.pga-p.friction*.65)*9.81);
        vy=speed*.32;
        due=m.tS;
      }else if(e.implode){
        if(e.emergenceOnly || !(e.captureR>0) || d>e.captureR) continue;
        dx=-dx; dz=-dz;
        speed=5; vy=3;
      }else if(e.crush){
        if(d>e.radius+p.radius || Math.abs(e.y-s.y)>e.radius+p.radius) continue;
        speed=4+Math.min(9,Math.hypot(e.vx||0,e.vz||0));
        vy=2;
      }else{
        speed=releaseVelocity(p,dx,dz,peakPressure(e,s.x,s.z));
        vy=speed*(e.nuclear ? .22 : .46);
        due=(e.time??sim.time)+arrival(e,d);
      }
      if(speed>.6 && Number.isFinite(due+speed+vy)) releases.push({slot,due,vx:dx*speed,vy,vz:dz*speed});
    }
    if(releases.length!==start) releases.sort((a,b)=>b.due-a.due);
  }

  function wakeResting(){
    let changed=false;
    while(releases.length && releases.at(-1).due<=sim.time){
      const {slot,vx,vy,vz}=releases.pop();
      const i=slot.at;
      if(slots[i]!==slot || active.length>=activeLimit) continue;
      const p=slot.piece,s=settled[i];
      p.pos.set(s.x,s.y,s.z);
      p.prev.copy(p.pos);
      p.prevRot.copy(p.rot);
      p.speed.set(vx,vy,vz);
      p.born=sim.time;
      p.sliding=false;
      p.contacts=0;
      p.capturedBy=s.capturedBy;
      p.omega=Math.min(14,Math.hypot(vx,vz)*.35/Math.max(.2,p.radius));
      p.spin.set(vz,0,-vx).normalize();
      p.body=slot.body;
      if(p.body){
        const j=supports.indexOf(slot);
        if(j>=0) supports.splice(j,1);
        if(rigid<rigidLimit){
          p.body.setBodyType(R.RigidBodyType.Dynamic,true);
          p.body.collider(0).setCollisionGroups(DYNAMIC);
          p.body.setLinvel(p.speed,true);
          p.body.setAngvel(turnAxis.copy(p.spin).multiplyScalar(p.omega),true);
          rigid++;
        }else{
          world.removeRigidBody(p.body);
          p.body=null;
        }
      }
      if(p.batch && ++p.batch.moving===1) syncCaster(ctx,p.batch.mesh,true);
      p.pose?.onWake?.();
      active.push(p);
      removeResting(i);
      changed=true;
    }
    if(changed) sim.rebuildObstacles?.();
  }
  function removeResting(i){
    const last=slots.length-1;
    if(i!==last){
      slots[i]=slots[last]; slots[i].at=i;
      settled[i]=settled[last];
    }
    slots.pop();
    settled.pop();
  }
  function impact(e) {
    if (scope.disposed) return;
    loadResting(e);
    if (!R) ensurePhysics();
    if (primaryMeteor(e)) {
      returnUntil = Math.max(returnUntil, e.time + arrival(e,e.reach) + 3*(e.energy ?? impactEnergy(e)).duration);
    }
    if (e.nuclear && !e.secondary) sweeps.push({ e, outer: new WeakSet(), inner: new WeakSet() });
    terrain?.prune(true);
    // Excavate loose blocks even on empty parcels. They share the existing
    // rigid-body budget, terrain contacts, settled-obstacle index and reset.
    if (!e.secondary && !e.water && e.crater > 0) {
      const random = rng(e.seed ^ 0xa17c);
      const isMeteor = !e.nuclear;
      // Kinetic meteors throw a bolder 45-deg ballistic ejecta curtain of fractured
      // asphalt/concrete/rock heavily biased downrange along the impact vector.
      const count = isMeteor
        ? Math.min(lite ? 36 : 72, Math.ceil(22 + e.crater * (lite ? .28 : .52)))
        : Math.min(48, Math.ceil(16 + e.crater * .32));
      const launch = Math.sqrt(9.81 * e.crater * (e.energy?.ejecta ?? .65));
      const hv = Math.hypot(e.vx || 0, e.vz || 0), v3 = Math.hypot(e.vx || 0, e.vy || 0, e.vz || 0);
      const skew = isMeteor && v3 > 0 ? Math.min(1, hv / v3) : 0;
      const heading = Math.atan2(e.vz || 0, e.vx || 0);
      for (let i = 0; i < count; i++) {
        const a = i * 2.39996 + random() * .38;
        const isImplode = !!e.implode;
        const dx = Math.cos(a), dz = Math.sin(a);
        const dist = e.crater * (isImplode ? (.65 + random() * 1.15) : (.56 + random() * .38));
        const x = e.x + dx * dist, z = e.z + dz * dist;
        if (!inSlab(x, z) || sim.terrain?.waterAt?.(x, z)) continue;
        // Small fast gravel fans past the slower, heavier rim blocks.
        const grade = random() ** 3;
        const span = .09 + grade * .36 * Math.sqrt(e.crater);
        const align = Math.cos(a - heading);
        const bias = isMeteor && !isImplode
          ? Math.max(.46, 1 + .85 * skew * align + .16 * skew * (1 - 2 * align * align))
          : 1;
        const speed = launch * (isMeteor ? (1.72 - .88 * grade) : (1.5 - .85 * grade)) * (.72 + .6 * random()) * bias;
        const vy = isImplode
          ? speed * (.45 + .55 * random())
          : isMeteor
          ? speed * (.82 + .36 * random())
          : launch * (.65 + random() * .95);
        const sw = (e.spinSign ?? 1) * (ALIEN_TUNING.activeSwirl || 0);
        const radK = isImplode ? (1.0 / Math.hypot(1.0, sw)) : 1.0;
        const lvX = isImplode ? (-dx - dz * sw) * radK * speed : dx * speed;
        const lvZ = isImplode ? (-dz + dx * sw) * radK * speed : dz * speed;
        const asphalt = ctx.roadIntel?.isOnGroundCarriageway(x, z, .5);
        if (!spawn({ x, y: ctx.getGroundY(x,z) + span, z, sx: span, sy: span * (asphalt ? .16 : .43),
          sz: span * (.48 + random() * .45), angle: a, vx: lvX, vz: lvZ,
          vy, material: asphalt ? 'asphalt' : 'rock',
          color: asphalt ? 0x414041 : i % 2 ? 0x795241 : 0x534037, seed: random() * 4294967296 >>> 0 })) break;
      }
    }
    for (let i = 0; i < settled.length; i++) {
      const obstacle = settled[i], slot = slots[i];
      const { x, z } = obstacle;
      if(e.implode){
        const owner=bindCapture(obstacle,sim.gravityWells,x,z);
        if(owner!=null && slot.pose?.physicalOwner) slot.pose.physicalOwner.capturedBy=owner;
      }
      if ((x - e.x) ** 2 + (z - e.z) ** 2 > e.reach ** 2) continue;
      const ground = ctx.getGroundY(x, z);
      if (ground === slot.ground) continue;
      obstacle.y += ground - slot.ground;
      slot.ground = ground;
      draw.moveY(slot, obstacle.y);
      slot.body?.setTranslation(obstacle, true);
    }
  }

  function deflect(p) {
    if (!sim.sweep || !ctx.analyticalPicker?.buildingsInBox || p.radius < .54 ||
        p.sliding || p.contacts >= 2 || p.pos.distanceToSquared(p.prev) < .0004) return;
    const hit = sim.sweep(p.prev, p.pos, Math.min(.9,p.radius*.35), p);
    if (!hit) return;
    if (p.body) p.body.linvel(p.speed);
    const v = p.speed, { nx, ny, nz } = hit;
    const speed = -(nx*v.x+ny*v.y+nz*v.z);
    if (!(speed > 0)) return;
    p.contacts = (p.contacts || 0)+1;
    const power = Math.min(.86, Math.sqrt(p.massKg/2400)*speed*.025);
    if (!p.sheet && p.contacts === 1 && power > .12) sim.fragmentContact?.(p, hit, power);
    p.pos.set(hit.x+.025*nx,hit.y+.025*ny,hit.z+.025*nz);
    v.multiplyScalar(.64);
    const impulse = speed*(.64+p.restitution);
    v.x += nx*impulse; v.y += ny*impulse; v.z += nz*impulse;
    p.omega = Math.min(8,p.omega+speed*.16);
    if (p.body) {
      p.body.setTranslation(p.pos,true);
      p.body.setLinvel(v,true);
      p.body.setAngvel(turnAxis.copy(p.spin).multiplyScalar(p.omega),true);
    }
  }

  // Sleeping is a solver hint, not proof of support. A just-removed tile
  // or a moving neighbour can leave an unsupported piece in midair.
  const turnAxis = new Vector3();
  function supported(p) {
    const { x, y, z } = p.pos;
    const bottom = y-halfHeight(p);
    if (bottom <= slabGroundY(x,z)+.15) return true;
    return settled.some(b => Math.abs(b.x-x) <= b.sx*.5+p.radius &&
      Math.abs(b.z-z) <= b.sz*.5+p.radius && Math.abs(b.y+b.sy*.5-bottom) < .25);
  }

  // Only a crossing accelerates a piece. Keep each pulse independent,
  // including when a fast fragment overtakes a front and comes back.
  function kick(w, inner, dt) {
    const e = w.e, age = sim.time-e.time;
    const radius = inner ? innerSurge : surgeRadius;
    const a = radius(e,age-dt), b = radius(e,age);
    if (b <= a) return;
    const seen = inner ? w.inner : w.outer;
    for (const p of active) {
      if (p.visualUntil != null || seen.has(p)) continue;
      const x = p.pos.x-e.x, z = p.pos.z-e.z, d = Math.hypot(x,z);
      if (d > b || (a > 0 && Math.hypot(p.prev.x-e.x,p.prev.z-e.z) < a)) continue;
      seen.add(p);
      const h = p.pos.y-ctx.getGroundY(p.pos.x,p.pos.z);
      if (h > 35) continue;
      const push = (inner ? 10 : 16)*(1-d/e.reach)*(1-Math.max(0,h)/35)/Math.max(.85,p.radius);
      if (p.body) p.body.linvel(p.speed);
      p.speed.x += push*x/(d || 1);
      p.speed.z += push*z/(d || 1);
      p.speed.y += push*.47;
      p.sliding = false;
      p.body?.setLinvel(p.speed,true);
    }
  }

  // Only light roof dressing rolls with the last wave. Follow the same
  // visual clock as the dust, with no extra impact or secondary damage.
  function liftSheet(p, dt) {
    const roll = p.sheet, w = roll.wave;
    if (w.done || p.sliding || p.body) return;
    if (roll.time !== sim.time) {
      roll.time = sim.time;
      advanceLastWave(w, sim.time);
    }
    if (!(w.gain > 0)) return;
    const dx = p.pos.x - roll.event.x, dz = p.pos.z - roll.event.z;
    const d = Math.hypot(dx, dz);
    const k = w.gain * Math.max(0, 1 - Math.abs(d - w.radius) / (.53 * w.width));
    if (k <= 0) return;
    const push = k * dt * 24 / Math.max(1, d);
    p.speed.x += dx * push;
    p.speed.z += dz * push;
    p.speed.y += k * dt * 13;
    p.omega = Math.min(7, p.omega + k * dt * 9);
  }

  // Live gravitational singularity force-field + coupled fluid drag entrainment:
  // pulls Rapier rigid bodies and ballistic debris inward along spirals and absorbs
  // cleanly once centroids cross the exact dynamic SDF horizon (matching GPU clip).
  let consumed = 0;
  const _fluidVel = { vx: 0, vy: 0, vz: 0, active: false };
  const _kin = {};
  function applyGravityWells(dt) {
    if (ALIEN_TUNING.dbgAttraction < 0.5) return;
    const wells = sim.gravityWells;
    if (!wells?.length || !active.length) return;
    const clipOn = ALIEN_TUNING.dbgClip > 0.5;
    for (let i = active.length - 1; i >= 0; i--) {
      const p = active[i];
      if(clipOn) bindCapture(p,wells,p.pos.x,p.pos.z);
      if (p.visualUntil != null) continue;
      let swallow = false;
      let swallowWell = null;
      let pulled = false;
      for (let wi = 0; wi < wells.length; wi++) {
        const w = wells[wi];
        if(p.capturedBy!=null && p.capturedBy!==w.riftId && w.id!==`rift:${p.capturedBy}`) continue;
        if (!w.active || !(w.strength > 0.01)) continue;
        const dH = Math.hypot(w.x - p.pos.x, w.z - p.pos.z);
        if (dH > w.pullRadius) continue;
        if (p.body && !pulled) {
          if (p.body.isSleeping()) p.body.wakeUp();
          p.body.linvel(p.speed);
        }
        const kin = evalGravityKinematics(p.pos.x, p.pos.y, p.pos.z, p.speed.x, p.speed.y, p.speed.z, w, 1.15, dt, _kin);
        // Swept dynamic SDF horizon intersection (no tunneling at terminal speeds, no forced straggler wipe)
        if (clipOn && sweptHitAnomaly(evalAnomalySDF, p.prev.x, p.prev.y, p.prev.z, p.pos.x, p.pos.y, p.pos.z, w, 0.02)) {
          swallow = true;
          swallowWell = w;
          break;
        }
        pulled = true;
        p.speed.x += kin.ax * dt;
        p.speed.y += kin.ay * dt;
        p.speed.z += kin.az * dt;
        // Fluid-to-solid inward entrainment drag for lightweight fragments (only while active)
        if (!kin.collapsing && ALIEN_TUNING.dbgFluid > 0.5 && sim.multiphysics?.evalFluidEntrainment) {
          const fl = sim.multiphysics.evalFluidEntrainment(p.pos.x, p.pos.y, p.pos.z, _fluidVel);
          if (fl.active) {
            const dragK = Math.min(2.6, 0.85 / Math.max(0.35, p.radius));
            p.speed.x += (fl.vx - p.speed.x) * dragK * dt;
            p.speed.y += (fl.vy - p.speed.y) * dragK * 0.55 * dt;
            p.speed.z += (fl.vz - p.speed.z) * dragK * dt;
          }
        }
        const spd = p.speed.length();
        if (spd > kin.maxSpeed) p.speed.multiplyScalar(kin.maxSpeed / spd);
        if (clipOn && (dH < (w.Rx || 10) * (kin.collapsing ? 3.2 : 2.5) + spd * dt + (kin.collapsing ? 24 : 0)) &&
            ((kin.collapsing && dH < Math.max((w.Rx || 4) * 1.15, 7.0)) ||
             sweptHitAnomaly(evalAnomalySDF, p.pos.x, p.pos.y, p.pos.z, p.pos.x + p.speed.x * dt, p.pos.y + p.speed.y * dt, p.pos.z + p.speed.z * dt, w, 0.02))) {
          swallow = true;
          swallowWell = w;
          break;
        }
        p.sliding = false;
        p.omega = Math.min(10, p.omega + 3.2 * w.strength * dt);
      }
      if (swallow) {
        swallowWell?.notifyGulp?.(Math.min(0.25, 0.04 + p.radius * 0.03));
        if (p.body && world) {
          world.removeRigidBody(p.body);
          p.body = null;
          rigid--;
        }
        if (p.pose?.hide) p.pose.hide(); else draw.hide(p);
        active[i] = active[active.length - 1];
        active.pop();
        consumed++;
        continue;
      }
      if (pulled && p.body) {
        p.body.setLinvel(p.speed, true);
        p.body.setAngvel(turnAxis.copy(p.spin).multiplyScalar(p.omega), true);
      }
    }
  }

  const gust = {};
  function returnFlow(dt) {
    for (const p of active) {
      if (p.visualUntil != null || p.body?.isSleeping()) continue;
      const {x,y,z} = p.pos;
      sim.field(x,z,gust,y);
      const e=gust.windSource;
      if (!e || gust.implode || gust.wx*(x-e.x)+gust.wz*(z-e.z)>=0) continue;
      const drag=Math.min(24,12/Math.max(.1,p.radius))*dt;
      if (p.body) p.body.linvel(p.speed);
      p.speed.x += gust.wx*drag;
      p.speed.z += gust.wz*drag;
      p.body?.setLinvel(p.speed,true);
    }
  }
  function step(dt) {
    if(releases.length && dt>0) wakeResting();
    for (let i=sweeps.length-1; i>=0; i--) {
      const w = sweeps[i];
      kick(w,false,dt);
      kick(w,true,dt);
      if (sim.time-w.e.time >= surgeTime(w.e)+1.25) sweeps.splice(i,1);
    }
    const mpStats = sim.multiphysics?.stats?.();
    const hasExternalBodies = citizens?.count>0 || (mpStats?.heroSlabs || 0) > 0 || (mpStats?.legProxyUnits || 0) > 0 || !!sim.lattice?.hasDynamicBodies?.();
    if ((!active.length && !hasExternalBodies) || !(dt > 0)) return;
    if (active.length && sim.field && sim.time < returnUntil) returnFlow(dt);
    if (active.length) applyGravityWells(dt);
    if (!active.length && !hasExternalBodies) return;
    // Evaluate every bond against the same load snapshot before redistributing.
    for(const link of joints)if(link.bond)link.failed=failedBond(link,dt);
    for (let i=joints.length-1; i>=0; i--) {
      const {joint,a,b,until} = joints[i];
      const link=joints[i];
      if(link.bond){
        if(!link.failed)continue;
        const {share,seam,level}=link.bond;
        if(!seam && !link.bond.foot){share.remaining--;share.failed++;}
        if(!a.frame.broken && sim.multiphysics?.ENTITY_STAGE)
          sim.multiphysics.transition(a.frame.entityId,sim.multiphysics.ENTITY_STAGE.DETACHED);
        a.frame.broken++;
        a.frame.firstFailure??={level,time:sim.time};
      }else if (sim.time < until && !a.contacts && !b.contacts) continue;
      if (joint.isValid()) world.removeImpulseJoint(joint,true);
      joints.splice(i,1);
    }
    if ((rigid || hasExternalBodies) && world && terrain) {
      const revision=sim.structures?.rubbleRevision?.()??0;
      if(revision!==groundRevision){terrain.prune(true);groundRevision=revision;}
      for (const p of active) if (p.body) terrain.cover(p);
      citizens?.prepare(terrain,dt);
      terrain.prune();
      world.timestep = dt;
      world.step();
    }
    if (!active.length) return;
    contacts.begin(ctx.state?.PEDS || ctx.PEDS);
    for (let i = active.length - 1; i >= 0; i--) {
      const p = active[i];
      p.prev.copy(p.pos);
      p.prevRot.copy(p.rot);
      if (p.visualUntil != null) {
        if (sim.time < p.visualUntil && inSlab(p.pos.x, p.pos.z) && !ballistic(p, dt, slabGroundY, turn)) continue;
        draw.hide(p);
        active[i] = active[active.length - 1];
        active.pop();
        continue;
      }
      if (p.sheet) liftSheet(p, dt);
      if (p.body) {
        p.body.translation(p.pos);
        p.body.rotation(p.rot);
        if(p.frame && !p.struckFloor){
          const down=(p.prev.y-p.pos.y)/dt;
          if(p.down>2.5 && down<p.down*.45){
            p.struckFloor=true;
            p.frame.impacts++;
            const power=Math.min(1,Math.sqrt(p.massKg/2000)*(p.down-down)*.06);
            if(power>.15){
              sim.effects?.billow?.(p.pos.x,p.pos.y-p.scale.y*.5,p.pos.z,Math.min(6,p.radius),p.spin.x,p.spin.z,power);
              sim.acoustics?.collision?.({...p.pos,material:p.material,id:p.seed,sx:p.scale.x,sz:p.scale.z,time:sim.time,power});
            }
          }
          p.down=down;
        }
        deflect(p);
        sweepContacts(p,dt);
        if(p.frame && p.role==='glass' && shatter(p,i))continue;
        if (!p.body.isSleeping() || !supported(p)) {
          if (p.body.isSleeping()) p.body.wakeUp();
          if (!inSlab(p.pos.x, p.pos.z)) {
            world.removeRigidBody(p.body);
            p.body = null;
            rigid--;
            draw.hide(p);
            active[i] = active[active.length - 1];
            active.pop();
            continue;
          } else {
            const floor = ctx.getGroundY(p.pos.x, p.pos.z);
            if (p.pos.y < floor - p.radius) {
              p.pos.y = floor + p.radius;
              p.body.setTranslation(p.pos, true);
            }
          }
          // A long slide or unstable stack must not monopolise a solver slot.
          if (sim.time - p.born > 15) {
            p.body.linvel(p.speed);
            world.removeRigidBody(p.body);
            p.body = null;
            rigid--;
            demoted++;
          }
          continue;
        }
        slept++;
      } else if (!ballistic(p, dt, slabGroundY, turn)) {
        if (!inSlab(p.pos.x, p.pos.z)) {
          draw.hide(p);
          active[i] = active[active.length - 1];
          active.pop();
          continue;
        }
        deflect(p);
        sweepContacts(p,dt);
        continue;
      }
      if (!p.body) sweepContacts(p,dt);
      settle(p);
      active[i] = active[active.length - 1];
      active.pop();
    }
    if (!rigid && terrain?.tiles.size) terrain.prune(true);
  }

  // Bind once to a specific deck. The same piece moves between active
  // and sleeping pools and can wake on the next impact.
  function followFire(f){
    let selected,best=Infinity;
    function consider(p){
      if(p.entityId!==f.entityId || p.role!=='deck' || p.capturedBy!=null)return;
      if(f.deckSeed!=null && p.seed!==f.deckSeed)return;
      const d=(p.pos.x-f.x)**2+(p.pos.z-f.z)**2+(p.pos.y-f.y)**2;
      if(d<best){best=d;selected=p;}
    }
    for(const p of active)consider(p);
    for(const s of slots)consider(s.piece);
    if(!selected)return false;
    f.deckSeed=selected.seed;
    const {pos,rot,scale}=selected;
    // Ray from the centre along world up, intersected with the rotated box.
    const dy=.5/Math.max(Math.abs(2*(rot.x*rot.y+rot.w*rot.z))/scale.x,
      Math.abs(1-2*(rot.x*rot.x+rot.z*rot.z))/scale.y,
      Math.abs(2*(rot.y*rot.z-rot.w*rot.x))/scale.z);
    f.x=pos.x;f.y=pos.y+dy;f.z=pos.z;
    return true;
  }
  function render(alpha) {
    for (const p of active) draw.write(p, alpha);
    draw.flush();
  }
  function clear() {
    returnUntil = -Infinity;
    releases.length = sweeps.length = active.length = supports.length = slots.length = joints.length = settled.length = 0;
    rigid = dropped = slept = demoted = retired = consumed = 0;
    draw.clear();
    citizens?.clear(); citizens=null;
    if (world) { world.free(); world = null; }
    terrain?.tiles.clear();
    terrain = null;
  }
  scope.trackCleanup(clear);
  function reset() {
    if (scope.disposed) return;
    clear();
    if (R) createWorld();
  }
  function stats() {
    return {
      active: active.length, joints: joints.length, rigid, analytic: active.length - rigid, settled: settled.length,
      slept, dropped, demoted, retired, consumed, supports: supports.length, tiles: terrain?.tiles.size || 0, rigidLimit, activeLimit, poseReserve, capacity,
      articulatedCitizens:citizens?.count||0, physicsReady: !!(R && world),
    };
  }
  function onRiftPinchOff(info) {
    if (!info || !(info.clearR > 0)) return;
    const { x: cx, z: cz, clearR: r } = info;
    const r2 = r * r, airR2 = (r * 1.6) * (r * 1.6);
    let hid = false, released = 0;
    const releaseR = info.pressureRelease ? r + Math.min(.6*r,(info.Rx || 44)*.75) : 0;
    for (let i = active.length - 1; i >= 0; i--) {
      const p = active[i];
      if(p.visualUntil!=null && p.capturedBy==null) continue;
      const d2 = (p.pos.x - cx) ** 2 + (p.pos.z - cz) ** 2;
      const airborne = p.pos.y > (ctx.getGroundY?.(p.pos.x, p.pos.z) ?? 0) + 2.0;
      const bound = p.capturedBy != null;
      if (bound && p.capturedBy !== info.id) continue;
      const rebound = !bound && releaseR>0 && d2>r2 && d2<=releaseR*releaseR;
      if (!bound && d2>r2 && !rebound && !(airborne && d2<=airR2)) continue;
      // Loose pieces already outside the swallowed core can ride the low
      // pressure front. No pool allocation, rigid-body recreation or wake on
      // a different Rift's turf. Fully swallowed pieces stay gone.
      if (rebound && released<48 && !p.pose && p.radius<3.5) {
        const ground = ctx.getGroundY?.(p.pos.x,p.pos.z) ?? 0;
        if (p.pos.y >= ground-.1 && p.pos.y <= ground+12) {
          let ownedElsewhere = false;
          for (const well of sim.gravityWells || []) {
            if (!well.active) continue;
            const dx = p.pos.x-well.x, dz = p.pos.z-well.z;
            if (dx*dx+dz*dz<d2) { ownedElsewhere = true; break; }
          }
          if (ownedElsewhere) continue;
          const d = Math.sqrt(d2), dx = (p.pos.x-cx)/d, dz = (p.pos.z-cz)/d;
          const roll = 34 + 17*(releaseR-d)/(releaseR-r);
          const slide = Math.max(-7,Math.min(7,p.speed.x*dz-p.speed.z*dx));
          p.speed.set(dx*roll+dz*slide,3+Math.min(4,p.radius*1.6),dz*roll-dx*slide);
          p.sliding = false;
          if (p.body) p.body.setLinvel(p.speed,true);
          released++;
          continue;
        }
      }
      if (rebound) continue;
      if (p.body && world) {
        world.removeRigidBody(p.body);
        p.body = null;
        rigid--;
      }
      if (p.pose?.hide) p.pose.hide(); else draw.hide(p);
      active[i] = active[active.length - 1];
      active.pop();
      consumed++;
      hid = true;
    }
    for (let i = settled.length - 1; i >= 0; i--) {
      const s = settled[i], sl = slots[i];
      if (!s || (s.capturedBy != null ? s.capturedBy !== info.id :
        (s.x - cx) ** 2 + (s.z - cz) ** 2 > r2)) continue;
      if (sl?.body && world) {
        try { world.removeRigidBody(sl.body); } catch {}
        sl.body = null;
      }
      if (sl?.pose?.hide) sl.pose.hide(); else if (sl?.batch) draw.hide(sl);
      removeResting(i);
      consumed++;
      hid = true;
    }
    for (let i = supports.length - 1; i >= 0; i--) {
      if (!supports[i]?.body) supports.splice(i, 1);
    }
    for(let i=joints.length-1;i>=0;i--){
      if(!joints[i].joint.isValid()) joints.splice(i,1);
    }
    if (hid) draw.flush();
  }

  return { spawn, panels, releaseFrame, followFire, driveCitizen, step, render, impact, shake:loadResting, onRiftPinchOff, reset, ensurePhysics, getPhysicsWorld: () => ({ R, world }), dispose: scope.dispose, stats };
}
