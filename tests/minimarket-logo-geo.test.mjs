import test from 'node:test';
import assert from 'node:assert/strict';
import { MINIMARKET_LOGO_IDS, minimarketLogoGeo } from '../src/world/arch/minimarket-logo-geo.js';
import { CellGeometryBuilder } from '../src/world/buildings/place-streamer.js';
import { MAT_ROLE, roleToByte } from '../src/world/arch/material-roles.js';
import { JKT_BRANDS } from '../src/world/buildings/jakarta-retail-kits.js';

test('every minimarket atlas id becomes a finite 3D logo inside its sign slot, sculpted towards the face normal', () => {
  for (const id of Object.keys(MINIMARKET_LOGO_IDS).map(Number)) {
    for (const ang of [0, 1.1, -2.6]) {
      const sw = 2.4, sh = 1.2, x = 100, y = 4, z = -50, g = minimarketLogoGeo(id, x, y, z, ang, sw, sh);
      assert.ok(g, `id ${id} built nothing`);
      const p = g.attributes.position.array, c = g.attributes.color.array, n = [Math.sin(ang), Math.cos(ang)];
      assert.equal(c.length, p.length);
      let front = -Infinity, back = Infinity, colours = new Set();
      for (let i = 0; i < p.length; i += 3) {
        assert.ok(Number.isFinite(p[i]) && Number.isFinite(p[i + 1]) && Number.isFinite(p[i + 2]), `NaN in ${id}`);
        const dx = p[i] - x, dz = p[i + 2] - z, along = dx * n[0] + dz * n[1], across = Math.abs(dx * n[1] - dz * n[0]);
        assert.ok(across <= sw / 2 + 1e-3 && Math.abs(p[i + 1] - y) <= sh / 2 + 1e-3, `id ${id} spills past its ${sw} x ${sh} slot`);
        front = Math.max(front, along); back = Math.min(back, along);
        colours.add(c.slice(i, i + 3).map(v => v.toFixed(2)).join());
      }
      assert.ok(front > 0.1 && front < 0.4, `id ${id} letters ${front.toFixed(3)} m proud`);
      assert.ok(back >= -1e-4, `id ${id} plate sinks ${(-back).toFixed(3)} m behind the lightbox face into the facade`);
      assert.ok(colours.size >= 4, `id ${id} has only ${colours.size} paint colours`);
    }
  }
  assert.equal(minimarketLogoGeo(8, 0, 0, 0, 0, 2, 1), null, 'McDonald\'s must keep its atlas sign');
});

test('the logo ids are exactly the minimarket brands, and the cell builder sculpts them instead of stamping a quad', () => {
  const mini = JKT_BRANDS.filter(b => b && /indomaret|alfamart/.test(b.kit)).map(b => b.id).sort((a, b) => a - b);
  for (const id of mini) assert.ok(MINIMARKET_LOGO_IDS[id], `brand ${id} still renders as a sticker`);
  const cb = new CellGeometryBuilder({ byName: {}, list: [] });
  cb.addBrandSign(0, 4, 0, 0.3, 2.2, 1.1, 2);
  cb.addBrandSign(5, 4, 0, 0.3, 2.2, 1.1, 8);
  assert.equal(cb.brandLen / 7, 1, 'only the non-minimarket sign stays a textured quad');
  const prop = cb.geoQueues[4];
  assert.equal(prop.length, 1);
  assert.equal(prop[0].roleB, roleToByte(MAT_ROLE.ARCH_GLASS), 'sculpted logos must carry the lit-sign role');
});
