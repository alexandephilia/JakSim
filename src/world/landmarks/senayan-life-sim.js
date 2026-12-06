import * as THREE from 'three';

/**
 * LIVING SENAYAN & JL. ASIA AFRIKA PEDESTRIAN / LIFESTYLE NPC SIMULATION
 * Zero-GC dynamic InstancedMesh simulation bringing ~96 lively NPCs to the
 * Senayan luxury corridor:
 *  1) Mall shoppers & office commuters strolling Jl. Asia Afrika sidewalks,
 *     crossing Senayan City <-> Plaza Senayan zebra crosswalks & entering lobbies
 *  2) Uniformed valet & concierge attendants greeting guests under Senayan City,
 *     Plaza Senayan, Cork&Screw & The MAJ drop-off canopies
 *  3) Resort guests & al-fresco diners relaxing/mingling at Cork&Screw poolside
 *     sundeck, Plaza Senayan Arcadia terrace & The MAJ golf veranda
 *  4) Morning & evening joggers along Jl. Asia Afrika / GBK / Golf boulevard edge
 */
export function initSenayanLifeSim(ctx) {
  const { scene, patch, CAM } = ctx;

  /* Seeded PRNG so crowd colors, routes & phase offsets are crisp and deterministic */
  let _s = 884217;
  const rnd = () => { _s = (_s * 1664525 + 1013904223) >>> 0; return _s / 4294967296; };
  const pick = arr => arr[(rnd() * arr.length) | 0];

  const AGENTS = [];

  /* Helper: multi-point walking polyline path (ping-pong or closed loop) */
  const addWalker = (pts, opts = {}) => {
    let totalLen = 0;
    const segs = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const dx = pts[i + 1][0] - pts[i][0], dz = pts[i + 1][1] - pts[i][1];
      const len = Math.hypot(dx, dz) || 0.01;
      segs.push({ x0: pts[i][0], z0: pts[i][1], dx, dz, len, s0: totalLen, s1: totalLen + len });
      totalLen += len;
    }
    AGENTS.push({
      kind: opts.kind || 'walker',
      segs,
      totalLen,
      loop: !!opts.loop,
      dist: rnd() * totalLen,
      dir: rnd() < 0.5 ? 1 : -1,
      speed: opts.speed ?? (1.15 + rnd() * 0.55),
      yBase: opts.yBase ?? 0.24,
      phase: rnd() * Math.PI * 2,
      shirt: opts.shirt ?? pick([0xf3f1ec, 0x24344c, 0x3b4858, 0xc76d50, 0x2e6357, 0xd8b88a, 0x6b2f45, 0x1e222b, 0x5c7c99, 0xe8d5b8]),
      pants: opts.pants ?? pick([0x1f242d, 0x2e3645, 0x4b4640, 0x333b44, 0xc9bea9]),
      skin:  pick([0xdba57e, 0xc9926b, 0xe4b58f, 0xb8815b]),
      bag:   opts.bag ?? (rnd() < 0.58 ? pick([0xd4a448, 0xb8382c, 0x1b4d3e, 0xf2ece0, 0x22252b, 0x7a3e65]) : 0),
      scale: 0.94 + rnd() * 0.14,
      x: pts[0][0], z: pts[0][1], yaw: 0,
    });
  };

  /* Helper: stationed/mingling agent (valet, poolside guest, café diner) */
  const addStationed = (x, z, yaw, opts = {}) => {
    AGENTS.push({
      kind: opts.kind || 'diner',
      segs: null,
      x0: x, z0: z,
      x, z,
      yaw,
      yBase: opts.yBase ?? 0.24,
      radius: opts.radius ?? 0.0,
      phase: rnd() * Math.PI * 2,
      speed: opts.speed ?? (0.35 + rnd() * 0.35),
      shirt: opts.shirt ?? pick([0xf5f2eb, 0x2b3e55, 0xd49c6a, 0x3f705c, 0x9c4842, 0xead8be]),
      pants: opts.pants ?? pick([0x242933, 0xd9cfb8, 0x3c4452, 0x2f2a27]),
      skin:  pick([0xdba57e, 0xc9926b, 0xe4b58f, 0xb8815b]),
      bag:   opts.bag ?? 0,
      scale: 0.95 + rnd() * 0.12,
    });
  };

  /* --------------------------------------------------------------------------
     1) 42 SHOPPERS & OFFICE COMMUTERS: Jl. Asia Afrika sidewalks, Senayan City
        <-> Plaza Senayan zebra crosswalks & mall/office lobby approaches!
     -------------------------------------------------------------------------- */
  const ROUTES = [
    /* West sidewalk (Senayan City -> Cork&Screw -> The MAJ -> Fairmont direction) */
    [[-3257.2, 4925], [-3257.2, 4834], [-3257.2, 4784], [-3257.2, 4668], [-3257.2, 4520]],
    [[-3255.6, 4895], [-3255.6, 4834], [-3255.6, 4745], [-3255.6, 4640]],
    /* East sidewalk (STC -> Sentral Senayan III -> Plaza Senayan -> Sentral Senayan I/II) */
    [[-3219.2, 4915], [-3219.2, 4834], [-3219.2, 4784], [-3219.2, 4668], [-3219.2, 4530]],
    [[-3220.8, 4870], [-3220.8, 4760], [-3220.8, 4640], [-3220.8, 4490]],
    /* Crosswalk 1: Senayan City Main Lobby <-> Jl. Asia Afrika <-> Sentral Senayan III / Plaza Senayan South */
    [[-3278.0, 4834], [-3256.8, 4834], [-3236.8, 4834], [-3219.5, 4834], [-3200.0, 4812]],
    [[-3276.0, 4824], [-3256.8, 4834], [-3219.5, 4834], [-3219.5, 4760], [-3205.0, 4710]],
    /* Crosswalk 2: Senayan City North / Panin Tower <-> Plaza Senayan South */
    [[-3278.0, 4784], [-3256.8, 4784], [-3236.8, 4784], [-3219.5, 4784], [-3202.0, 4745]],
    /* Crosswalk 3: Cork&Screw Country Club <-> Plaza Senayan Grand Portico! */
    [[-3262.0, 4680], [-3256.8, 4668], [-3236.8, 4668], [-3219.5, 4668], [-3204.0, 4648], [-3189.0, 4640]],
    /* Senayan City Main Lobby forecourt shoppers */
    [[-3279.0, 4815], [-3271.5, 4828], [-3271.5, 4844], [-3279.0, 4854]],
    /* Plaza Senayan Grand Portico arrival court shoppers */
    [[-3189.0, 4620], [-3201.0, 4628], [-3201.0, 4652], [-3189.0, 4660]],
    /* Sentral Senayan I & II -> Plaza Senayan North office commuters */
    [[-3156.0, 4444], [-3126.0, 4488], [-3100.0, 4506], [-3145.0, 4506]],
    /* Plaza Senayan <-> Arcadia dining stroll */
    [[-2992.0, 4545], [-2968.0, 4545], [-2948.0, 4545], [-2948.0, 4565]],
  ];
  for (let i = 0; i < 42; i++) {
    const r = ROUTES[i % ROUTES.length];
    const jitter = (rnd() - 0.5) * 1.6;
    const pts = r.map(([px, pz]) => [px + jitter, pz + (rnd() - 0.5) * 1.2]);
    addWalker(pts, { kind: 'walker', speed: 1.05 + rnd() * 0.55, yBase: 0.24 });
  }

  /* --------------------------------------------------------------------------
     2) 10 UNIFORMED VALET & CONCIERGE ATTENDANTS (Senayan City, Plaza Senayan,
        Cork&Screw & The MAJ main drop-off bays)
     -------------------------------------------------------------------------- */
  const VALETS = [
    [-3267.5, 4826.0, Math.PI * 0.5], [-3267.5, 4834.0, Math.PI * 0.5], [-3267.5, 4842.0, Math.PI * 0.5],
    [-3204.2, 4630.0, -Math.PI * 0.5], [-3204.2, 4640.0, -Math.PI * 0.5], [-3204.2, 4650.0, -Math.PI * 0.5],
    [-3259.2, 4676.0, Math.PI * 0.5], [-3259.2, 4685.5, Math.PI * 0.5],
    [-3334.0, 4516.0, Math.PI * 0.5], [-3334.0, 4524.0, Math.PI * 0.5],
  ];
  for (const [vx, vz, vy] of VALETS) {
    addStationed(vx, vz, vy, { kind: 'valet', shirt: 0x182230, pants: 0x12161e, radius: 0.45, speed: 0.55, yBase: 0.24 });
  }

  /* --------------------------------------------------------------------------
     3) 28 RESORT GUESTS & AL-FRESCO CAFÉ DINERS (Cork&Screw Poolside Deck,
        Plaza Senayan Arcadia Dining Terrace & The MAJ Clubhouse Veranda)
     -------------------------------------------------------------------------- */
  /* Cork&Screw poolside sundeck (14 guests — yBase 0.58 on wooden resort deck!) */
  for (let i = 0; i < 14; i++) {
    const gx = -3313.8 + (rnd() - 0.5) * 3.8;
    const gz = 4663.0 + (i / 13) * 35.0;
    addStationed(gx, gz, -Math.PI * 0.5 + (rnd() - 0.5) * 1.4, {
      kind: 'diner', yBase: 0.58, radius: 0.85, speed: 0.35 + rnd() * 0.3,
      shirt: pick([0xf7f3eb, 0xe8d2b4, 0x4c8ca0, 0xd87a62, 0x3b6e58, 0xf0c97a]),
      pants: pick([0xe6decb, 0x2c3645, 0xcabca4, 0x3b4958]),
    });
  }
  /* Plaza Senayan Arcadia European dining terrace (10 guests — yBase 0.40 on wooden terrace!) */
  for (let i = 0; i < 10; i++) {
    const ax = -2947.5 + (rnd() - 0.5) * 5.2;
    const az = 4522.0 + (i / 9) * 50.0;
    addStationed(ax, az, (rnd() - 0.5) * Math.PI * 2, {
      kind: 'diner', yBase: 0.40, radius: 0.75, speed: 0.30 + rnd() * 0.25,
    });
  }
  /* The MAJ Golf Clubhouse West veranda (4 golfers/guests — yBase 0.55!) */
  for (let i = 0; i < 4; i++) {
    addStationed(-3401.2 + (rnd() - 0.5) * 2.2, 4504.0 + i * 11.0, -Math.PI * 0.5, {
      kind: 'diner', yBase: 0.55, radius: 0.65,
      shirt: pick([0xf6f6f2, 0x21593c, 0x1c3d6e, 0xe8e2d0]),
      pants: 0xd8cfba,
    });
  }

  /* --------------------------------------------------------------------------
     4) 16 MORNING & EVENING JOGGERS (Jl. Asia Afrika / GBK / Senayan Golf edge)
     -------------------------------------------------------------------------- */
  const JOG_PATHS = [
    [[-3255.0, 4460], [-3255.0, 4660], [-3255.0, 4830], [-3255.0, 4950]],
    [[-3221.2, 4460], [-3221.2, 4660], [-3221.2, 4830], [-3221.2, 4950]],
  ];
  for (let i = 0; i < 16; i++) {
    const jp = JOG_PATHS[i % JOG_PATHS.length];
    const jx = (rnd() - 0.5) * 1.1;
    addWalker(jp.map(([px, pz]) => [px + jx, pz]), {
      kind: 'jogger',
      speed: 2.55 + rnd() * 0.85,
      yBase: 0.24,
      shirt: pick([0xd9f24a, 0xff5a36, 0x26b6e8, 0xf7f7f4, 0xff9f28, 0x222630]),
      pants: 0x1a1e26,
      bag: 0,
    });
  }

  const N = AGENTS.length;

  /* ---- 5 Compact InstancedMeshes (Zero-GC, Crisp Silhouette at Zoom 1.5..6.0!) ---- */
  const gTorso = new THREE.BoxGeometry(0.42, 0.62, 0.24);
  const gHead  = new THREE.SphereGeometry(0.16, 8, 6);
  const gLeg   = new THREE.BoxGeometry(0.14, 0.64, 0.16);
  const gBag   = new THREE.BoxGeometry(0.12, 0.34, 0.28);

  const mBase = () => patch(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.68, metalness: 0.04 }), 'senNpcMat');
  const imTorso = new THREE.InstancedMesh(gTorso, mBase(), N);
  const imHead  = new THREE.InstancedMesh(gHead,  mBase(), N);
  const imLegL  = new THREE.InstancedMesh(gLeg,   mBase(), N);
  const imLegR  = new THREE.InstancedMesh(gLeg,   mBase(), N);
  const imBag   = new THREE.InstancedMesh(gBag,   mBase(), N);

  const group = new THREE.Group();
  group.name = 'SenayanLifeNPCs';
  for (const im of [imTorso, imHead, imLegL, imLegR, imBag]) {
    im.frustumCulled = false;
    im.castShadow = false;
    im.receiveShadow = true;
    group.add(im);
  }
  scene.add(group);

  /* Assign crisp per-instance clothing, skin & designer shopping bag colors once at init */
  const col = new THREE.Color();
  for (let i = 0; i < N; i++) {
    const a = AGENTS[i];
    imTorso.setColorAt(i, col.setHex(a.shirt));
    imHead.setColorAt(i,  col.setHex(a.skin));
    imLegL.setColorAt(i,  col.setHex(a.pants));
    imLegR.setColorAt(i,  col.setHex(a.pants));
    imBag.setColorAt(i,   col.setHex(a.bag || 0x22252b));
  }
  for (const im of [imTorso, imHead, imLegL, imLegR, imBag]) {
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
  }

  /* Pre-allocated scratch math (ZERO allocations per frame!) */
  const _m = new THREE.Matrix4();
  const _q = new THREE.Quaternion();
  const _p = new THREE.Vector3();
  const _sc = new THREE.Vector3();
  const _e = new THREE.Euler(0, 0, 0, 'YXZ');
  const _zero = new THREE.Matrix4().makeScale(0, 0, 0);

  let ticks = 0;
  let _acc = 0;

  const audit = {
    totalNpcs: N,
    walkers: AGENTS.filter(a => a.kind === 'walker').length,
    valets:  AGENTS.filter(a => a.kind === 'valet').length,
    diners:  AGENTS.filter(a => a.kind === 'diner').length,
    joggers: AGENTS.filter(a => a.kind === 'jogger').length,
    ticks: 0,
    samplePos: [AGENTS[0].x, AGENTS[0].z],
  };
  window.__senayanLifeAudit = audit;

  function stepSenayanLife(dt, hour, t) {
    /* Distance & zoom LOD guard: skip costly matrix updates if camera is far away from Senayan */
    const cx = CAM && CAM.cur ? CAM.cur.x : -3240;
    const cz = CAM && CAM.cur ? CAM.cur.z : 4750;
    const zoom = CAM && CAM.cur ? CAM.cur.zZoom ?? CAM.cur.zoom ?? 2.0 : 2.0;
    const nearSenayan = Math.hypot(cx - (-3240), cz - 4720) < 1650 && zoom > 0.38;
    group.visible = nearSenayan;
    if (!nearSenayan) return;

    /* Throttle slightly (~30 Hz smooth visual motion on low dt, always responsive!) */
    _acc += dt;
    if (_acc < 0.025 && ticks > 2) return;
    const stepDt = Math.min(0.12, _acc || dt);
    _acc = 0;
    ticks++;

    /* Time-of-day crowd rhythm (joggers peak morning/late-afternoon; mall shoppers peak 09..22) */
    const isJogPeak = (hour >= 5.2 && hour <= 10.2) || (hour >= 16.0 && hour <= 20.5);
    const isLateNight = hour >= 23.0 || hour < 5.2;

    for (let i = 0; i < N; i++) {
      const a = AGENTS[i];
      const active = a.kind === 'valet'
        ? true
        : a.kind === 'jogger'
          ? (isJogPeak || (i % 3 === 0 && !isLateNight))
          : !isLateNight || (i % 4 === 0);

      if (!active) {
        imTorso.setMatrixAt(i, _zero);
        imHead.setMatrixAt(i,  _zero);
        imLegL.setMatrixAt(i,  _zero);
        imLegR.setMatrixAt(i,  _zero);
        imBag.setMatrixAt(i,   _zero);
        continue;
      }

      let stride = 0, bob = 0, lean = 0;
      if (a.segs) {
        a.dist += a.dir * a.speed * stepDt;
        if (a.dist >= a.totalLen) { a.dist = a.totalLen; a.dir = -1; }
        else if (a.dist <= 0)     { a.dist = 0;          a.dir = 1;  }
        let seg = a.segs[a.segs.length - 1];
        for (let k = 0; k < a.segs.length; k++) {
          if (a.dist <= a.segs[k].s1) { seg = a.segs[k]; break; }
        }
        const f = (a.dist - seg.s0) / seg.len;
        a.x = seg.x0 + seg.dx * f;
        a.z = seg.z0 + seg.dz * f;
        a.yaw = Math.atan2(seg.dx * a.dir, seg.dz * a.dir);
        const freq = a.kind === 'jogger' ? 11.5 : 6.8;
        const ph = t * freq + a.phase;
        stride = Math.sin(ph) * (a.kind === 'jogger' ? 0.62 : 0.42);
        bob = Math.abs(Math.sin(ph)) * (a.kind === 'jogger' ? 0.10 : 0.045);
        lean = a.kind === 'jogger' ? 0.14 : 0.04;
      } else {
        /* Gentle realistic mingling / poolside stroll / valet presence */
        const ph = t * a.speed + a.phase;
        a.x = a.x0 + Math.cos(ph) * a.radius;
        a.z = a.z0 + Math.sin(ph * 0.82) * a.radius;
        if (a.radius > 0.5) {
          a.yaw = Math.atan2(-Math.sin(ph), Math.cos(ph * 0.82) * 0.82);
          stride = Math.sin(t * 3.8 + a.phase) * 0.18;
          bob = Math.abs(Math.sin(t * 3.8 + a.phase)) * 0.02;
        }
      }

      const sc = a.scale;
      const y0 = a.yBase + bob;
      const sinY = Math.sin(a.yaw), cosY = Math.cos(a.yaw);

      /* Torso */
      _e.set(lean, a.yaw, 0); _q.setFromEuler(_e);
      _p.set(a.x, y0 + 0.94 * sc, a.z); _sc.set(sc, sc, sc);
      _m.compose(_p, _q, _sc);
      imTorso.setMatrixAt(i, _m);

      /* Head */
      _e.set(0, a.yaw, 0); _q.setFromEuler(_e);
      _p.set(a.x + sinY * lean * 0.25, y0 + 1.44 * sc, a.z + cosY * lean * 0.25);
      _m.compose(_p, _q, _sc);
      imHead.setMatrixAt(i, _m);

      /* Left & Right Legs (counter-swinging stride!) */
      const hipOff = 0.12 * sc;
      _e.set(stride, a.yaw, 0); _q.setFromEuler(_e);
      _p.set(a.x + cosY * hipOff, y0 + 0.34 * sc, a.z - sinY * hipOff);
      _m.compose(_p, _q, _sc);
      imLegL.setMatrixAt(i, _m);

      _e.set(-stride, a.yaw, 0); _q.setFromEuler(_e);
      _p.set(a.x - cosY * hipOff, y0 + 0.34 * sc, a.z + sinY * hipOff);
      _m.compose(_p, _q, _sc);
      imLegR.setMatrixAt(i, _m);

      /* Optional designer shopping bag / briefcase held at side */
      if (a.bag) {
        const bagOff = 0.28 * sc;
        _e.set(-stride * 0.55, a.yaw, 0); _q.setFromEuler(_e);
        _p.set(a.x + cosY * bagOff, y0 + 0.66 * sc, a.z - sinY * bagOff);
        _m.compose(_p, _q, _sc);
        imBag.setMatrixAt(i, _m);
      } else {
        imBag.setMatrixAt(i, _zero);
      }
    }

    imTorso.instanceMatrix.needsUpdate = true;
    imHead.instanceMatrix.needsUpdate = true;
    imLegL.instanceMatrix.needsUpdate = true;
    imLegR.instanceMatrix.needsUpdate = true;
    imBag.instanceMatrix.needsUpdate = true;

    audit.ticks = ticks;
    audit.samplePos = [+AGENTS[0].x.toFixed(2), +AGENTS[0].z.toFixed(2)];
  }

  ctx.stepSenayanLife = stepSenayanLife;
  /* Perform an initial pose tick at midday so NPCs are cleanly posed on frame 0 */
  stepSenayanLife(0.033, 10.0, 0.0);
}
