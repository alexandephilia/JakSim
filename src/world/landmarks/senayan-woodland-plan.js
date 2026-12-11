/* The walled lot between Summitmas and Senopati Suites, Jl. Jenderal Sudirman.
   VERIFIED (Google satellite 2026; Street View Aug 2019 and May 2025): dense unbuilt woodland, white masonry wall with grey corrugated panels on the Sudirman side,
   dark louvred MRT shaft house and a low pale MRT building on that side. There is no public park here.
   INFERRED: species, every trunk position, wall height, and the sizes of the two MRT buildings. */
export const WOODLAND = [
  [-2692, 4749], [-2728, 4776], [-2780, 4815], [-2824, 4848], [-2848, 4867],
  [-2852, 4892], [-2838, 4913], [-2814, 4942], [-2768, 4946], [-2715, 4948],
  [-2666, 4942], [-2642, 4915], [-2642, 4874], [-2646, 4836], [-2660, 4800], [-2685, 4766],
];
export const WALL = [[-2691, 4751], [-2839, 4863]];
export const SHAFTS = [{ c: [-2813.5, 4849.5], l: 10, w: 8, h: 11, dark: true }, { c: [-2770.5, 4818], l: 17, w: 7.5, h: 4.2, dark: false }];
/* Open thickets seen from above: creepers and grass instead of canopy */
export const THICKETS = [[-2768, 4858, 15], [-2700, 4836, 11], [-2720, 4900, 9]];
const hash = (a, b) => { const s = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return s - Math.floor(s); };
export const inRing = (W, x, z) => { let c = false; for (let i = 0, j = W.length - 1; i < W.length; j = i++) { const [a, b] = W[i], [d, e] = W[j]; if ((b > z) !== (e > z) && x < (d - a) * (z - b) / (e - b) + a) c = !c; } return c; };
export const edgeDist = (W, x, z) => Math.min(...W.map(([a, b], i) => { const [c, d] = W[(i + 1) % W.length], L = (c - a) ** 2 + (d - b) ** 2, t = Math.max(0, Math.min(1, ((x - a) * (c - a) + (z - b) * (d - b)) / L)); return Math.hypot(x - a - t * (c - a), z - b - t * (d - b)); }));

export function planWoodland() {
  const trees = [], canopy = ['angsana', 'mahoni', 'ketapang', 'angsana', 'bungur', 'trembesi', 'mahoni', 'ketapang', 'angsana', 'bambu'], under = ['semak_tropis', 'pisang', 'semak_tropis', 'bambu'];
  for (let x = -2852; x < -2640; x += 5.6) for (let z = 4748; z < 4950; z += 5.6) {
    const px = x + (hash(x, z) - 0.5) * 4, pz = z + (hash(z, x) - 0.5) * 4, h = hash(px, pz);
    if (!inRing(WOODLAND, px, pz)) continue;
    const e = edgeDist(WOODLAND, px, pz); if (e < 1.8 || SHAFTS.some(s => Math.hypot(px - s.c[0], pz - s.c[1]) < s.l / 2 + 5)) continue;
    const open = THICKETS.some(([a, b, r]) => Math.hypot(px - a, pz - b) < r), low = open || h < 0.2;
    trees.push([+px.toFixed(2), +pz.toFixed(2), low ? under[Math.floor(hash(pz, px) * 4)] : canopy[Math.floor(hash(pz, px) * 10)], +(low ? 0.9 + h * 2 : 0.78 + h * 0.34).toFixed(2), 0.9, 2]);
  }
  return trees;
}
