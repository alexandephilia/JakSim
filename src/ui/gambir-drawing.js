const smooth = (a, b, p) => {
  const x = Math.max(0, Math.min(1, (p - a) / (b - a)));
  return x * x * (3 - 2 * x);
};

export function openingView(scene, progress, reduced) {
  const push = reduced ? 1 : smooth(.38, .91, progress);
  const angle = scene.pitch + .22 * (1 - push);
  return { height: scene.height * (1 + .84 * (1 - push)), sin: Math.sin(angle), cos: Math.cos(angle) };
}

function trace(path, ring) {
  path.moveTo(ring[0], ring[1]);
  for (let i = 2; i < ring.length; i += 2) path.lineTo(ring[i], ring[i + 1]);
}

// Width of each horizontal section in metres. The cup, obelisk, deck and flame
// rise in sequence above the mapped outline of the monument's podium.
const sections = [[7, 44], [12, 44], [17, 32], [21, 45], [22, 45], [22, 12],
  [112, 8], [115, 17], [118, 17], [118, 6], [121, 6], [124, 5], [128, 3], [132, 0]];

function monument(g, sy, cy, rise, light) {
  g.lineWidth = .75;
  for (let i = 1; i < sections.length; i++) {
    const [base, a] = sections[i - 1], [top, b] = sections[i];
    if (rise <= base) break;
    const y = -base * cy, v = -Math.min(top, rise) * cy;
    const r = a / Math.SQRT2, s = (a + (b - a) * Math.min(1, (rise - base) / (top - base || 1))) / Math.SQRT2;
    const gold = i >= 10;
    g.strokeStyle = gold ? '#ffdf75' : '#d5ff77';
    for (const side of [-1, 1]) {
      g.beginPath();
      g.moveTo(side * r, y); g.lineTo(0, y + r * sy);
      g.lineTo(0, v + s * sy); g.lineTo(side * s, v);
      g.closePath();
      g.fillStyle = gold ? '#ffca4d' : side < 0 ? '#c0d49d' : '#61745c';
      g.globalAlpha = .25 + light * .75; g.fill();
      g.globalAlpha = 1 - light * .34; g.stroke();
    }
    if (rise <= top || i === 4 || i === 8) {
      g.beginPath();
      g.moveTo(-s, v); g.lineTo(0, v - s * sy); g.lineTo(s, v); g.lineTo(0, v + s * sy);
      g.closePath(); g.fillStyle = gold ? '#fff2ae' : '#ecf9c9'; g.fill(); g.stroke();
    }
  }
  g.globalAlpha = 1;
}

export function createGambirDrawing({ canvas, scene, reduced, lite, paused, size, progress }, painted) {
  const g = canvas.getContext('2d', { alpha: false });
  const layers = scene.paths.map((lines, i) => {
    const path = new Path2D();
    for (const points of lines) {
      trace(path, points);
      if (i < 2) path.closePath();
    }
    return path;
  });
  const grid = new Path2D();
  for (let i = -2000; i <= 2000; i += 100) {
    grid.moveTo(-2000, i - 2000); grid.lineTo(2000, i + 2000);
    grid.moveTo(-2000, i + 2000); grid.lineTo(2000, i - 2000);
  }
  let p = reduced ? progress : 0, timer, first = true;
  let w, h, ratio;
  function resize() {
    [w, h, ratio] = size;
    canvas.width = Math.round(w * ratio);
    canvas.height = Math.round(h * ratio);
    g.lineJoin = 'round';
    g.lineCap = 'round';
  }
  resize();

  function paint() {
    const view = openingView(scene, p, reduced);
    const k = h / view.height, sy = view.sin, cy = view.cos;
    const light = smooth(.46, .90, p);
    g.setTransform(ratio, 0, 0, ratio, 0, 0);
    g.fillStyle = '#0c120f'; g.fillRect(0, 0, w, h);
    g.translate(w / 2, h / 2); g.scale(k, k);
    g.save(); g.scale(1, sy);
    g.lineWidth = .65 / k; g.strokeStyle = '#b2dba018'; g.stroke(grid);
    const radius = 140 + smooth(0, .33, p) * 1490;
    g.beginPath(); g.arc(0, 0, radius, 0, 2 * Math.PI); g.clip();
    const lime = g.createRadialGradient(0, 0, 0, 0, 0, radius);
    lime.addColorStop(0, '#cbff70'); lime.addColorStop(.83, '#acd968'); lime.addColorStop(1, '#eeffc4');
    const stroke = ['#648d55', '#609b91', lime, lime, lime, '#f2fda8'];
    const alpha = [.26, .56, .66, .78, 1, .87];
    const width = [.72, .93, .92, 1.2, 2, 1.38];
    for (let i = 0; i < layers.length; i++) {
      g.strokeStyle = stroke[i]; g.lineWidth = width[i] / k;
      g.globalAlpha = alpha[i] * (i < 2 ? .5 + light : 1 - light * .24);
      g.fillStyle = i ? '#306e73' : '#457343';
      if (i < 2) g.fill(layers[i]);
      g.stroke(layers[i]);
    }
    g.globalAlpha = 1;
    if (!reduced && p < .33) {
      g.lineWidth = .9 / k; g.strokeStyle = '#ccff7766'; g.stroke();
    }
    g.restore();
    g.scale(1, sy);
    const growth = smooth(.10, .68, p);
    for (const b of scene.blocks) {
      const { ring, d, sign } = b;
      const t = b.monas ? smooth(.10, .23, p) : smooth(d / 1650, d / 1650 + .34, growth);
      if (!t) continue;
      const dy = b.h * t * cy / sy;
      g.strokeStyle = b.station || b.monas ? '#dfff8a' : '#b7ed78';
      g.lineWidth = (b.station ? 1.1 : .68) / k;
      if (light > 0) {
        g.save(); g.translate(dy * .55, dy * .38);
        g.beginPath(); trace(g, ring); g.globalAlpha = light * .62; g.fillStyle = '#020601'; g.fill(); g.restore();
      }
      for (let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2) {
        const x = ring[j], y = ring[j + 1], u = ring[i], v = ring[i + 1];
        if ((u - x) * sign >= 0) continue;
        g.beginPath(); g.moveTo(x, y); g.lineTo(u, v); g.lineTo(u, v - dy); g.lineTo(x, y - dy); g.closePath();
        g.globalAlpha = t * (.38 + light * .62);
        g.fillStyle = (v - y) * sign < 0 ? '#62795c' : '#324536'; g.fill();
        g.globalAlpha = t * (.9 - light * .46); g.stroke();
        if (!lite && light && (b.station || b.h > 18) && Math.abs(x - u) * k > 8) {
          const floors = Math.min(10, Math.floor(b.h / 4));
          g.beginPath();
          for (let floor = 1; floor < floors; floor++) {
            const up = dy * floor / floors;
            g.moveTo(x, y - up); g.lineTo(u, v - up);
          }
          g.globalAlpha = light * t * .38; g.stroke();
        }
      }
      g.save(); g.translate(0, -dy);
      g.beginPath(); trace(g, ring); g.closePath();
      g.globalAlpha = t * (.23 + light * .77);
      g.fillStyle = b.station ? '#d19a6d' : b.h > 22 ? '#ced7ad' : '#97ad82'; g.fill();
      g.globalAlpha = t * (.99 - light * .46); g.stroke(); g.restore();
      g.globalAlpha = 1;
      if (b.monas) {
        g.save(); g.translate(...scene.pivot); g.scale(1, 1 / sy);
        monument(g, sy, cy, 7 + 125 * smooth(.2, .65, p), light);
        g.restore();
      }
    }
    if (first) { first = false; painted(); }
  }

  // Ease only towards reported work. Sleep at every plateau, including shader compilation.
  const interval = lite ? 66 : 40;
  function tick() {
    timer = null;
    if (paused) return;
    p = reduced || progress - p < .001 ? progress : Math.min(progress, p + interval / 2400, p + (progress - p) * .18);
    paint();
    if (p !== progress) timer = setTimeout(tick, interval);
  }
  if (!paused) tick();
  return msg => {
    if (msg.t === 'pause' || msg.t === 'stop') {
      paused = true; clearTimeout(timer); timer = null; return;
    }
    if (msg.t === 'resume') paused = false;
    if (msg.size && msg.size.some((value, i) => value !== size[i])) {
      size = msg.size; resize();
      // Resetting a canvas clears its backing store. Repaint in the same task.
      if (!paused) paint();
    }
    if (msg.progress != null) progress = msg.progress;
    if (msg.t === 'finish') {
      clearTimeout(timer); timer = null; p = progress = 1;
      if (!paused) paint();
      return;
    }
    if (!paused && !timer) timer = setTimeout(tick, interval);
  };
}
