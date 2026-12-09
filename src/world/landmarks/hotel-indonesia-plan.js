/* Hotel Indonesia Kempinski (w120691276) massing, world metres. Pure data, no THREE.

   Evidence, viewed 2026-12-08:
   - OSM footprint w120691276 (the extract), drive loop w229295072 / w203858763.
   - Google satellite at about 0.15 m/px, registered against the image centre and Bundaran HI (r4633700); the white
     "Ramayana Terrace" block lands on the OSM bump at x -582.5..-557, z 1325.5..1332, so the registration holds.
   - Street photos from Bundaran HI (Instagram, Shutterstock May 2023 preview).
   VERIFIED  the 14-storey teal ribbon-glazed slab runs north-south parallel to Thamrin, about 20 m wide, with solid tan
             stone end walls; a lower white wing with punched windows runs east to Thamrin south of it; the KEMPINSKI
             capitals are raised on the stone east end wall of that white wing, above its roof; a segmented vaulted roof
             over the white wing; an oval roof and a pyramid skylight on the podium west of the slab; the drop-off loop
             runs along x = -584 in front of the lobby bump.
   INFERRED  floor counts and heights (slab 14 storeys, wing 10), vault count (5), the stone wall rising about a storey and a
             half above the wing; the podium roof at the East Mall's 35.2 m, because the satellite's mall tenant labels
             (Gramedia, Fujifilm, Bartele Gallery) sit over this block.
   PROPOSED  porte-cochere depth and column spacing, rooftop plant layout. */

export const HI_FOOTPRINT_ID = 'w120691276';

export const HI_SLAB = {
  x0: -618.0, x1: -598.0, z0: 1241.6, z1: 1336.0,
  ground: 5.2, floorH: 3.35, floors: 13, parapet: 1.15, endWall: 0.9,
};
export const hiSlabRoof = () => HI_SLAB.ground + HI_SLAB.floorH * HI_SLAB.floors;

export const HI_WING = {
  x0: -618.0, x1: -531.6, z0: 1336.0, z1: 1349.0,
  ground: 4.6, floorH: 3.3, floors: 9, vaults: 5, vaultRise: 1.7, vaultFrom: -611.0,
  endWall: { x0: -533.4, x1: -531.6, top: 39.0 },
  sign: { text: 'KEMPINSKI', charH: 1.7, depth: 0.18 },
};
export const hiWingRoof = () => HI_WING.ground + HI_WING.floorH * HI_WING.floors;

export const HI_TERRACE = { x0: -582.2, x1: -557.4, z0: 1326.0, z1: 1336.0, h: 8.2 };
export const HI_LOBBY = { x0: -598.0, x1: -588.3, z0: 1269.4, z1: 1302.4, h: 9.6 };
export const HI_PORTE = { x0: -588.3, x1: -579.0, z0: 1276.0, z1: 1296.0, y: 5.4, colX: -579.6, cols: [1277.2, 1286.0, 1294.8] };

/* Podium west of the slab: the OSM ring clipped at the slab's west face. */
export const HI_PODIUM = {
  ring: [[-655, 1242], [-619.5, 1235], [-618.0, 1239.8], [-618.0, 1350.6], [-659, 1352], [-659, 1327], [-654.5, 1326.5], [-655.5, 1261]],
  h: 35.2,
  oval: { cx: -632.5, cz: 1285.0, rx: 8.6, rz: 12.8, rise: 3.2 },
  skylight: { cx: -633.0, cz: 1326.4, w: 13.0, d: 9.4, rise: 3.0 },
};

export const rectRing = ({ x0, x1, z0, z1 }) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];

export function slabFloors() {
  const o = [];
  for (let i = 0; i <= HI_SLAB.floors; i++) o.push(HI_SLAB.ground + i * HI_SLAB.floorH);
  return o;
}
export function wingVaults() {
  const W = HI_WING, span = (W.endWall.x0 - W.vaultFrom) / W.vaults, o = [];
  for (let i = 0; i < W.vaults; i++) o.push({ x0: W.vaultFrom + i * span, x1: W.vaultFrom + (i + 1) * span });
  return o;
}

/* [x0, x1, z0, z1]: crowns stay off the porte-cochere roof and the lobby roof edge. */
export const HI_NO_TREE_RECTS = Object.freeze([
  [-590.5, -576.2, 1271.0, 1301.0],
]);
