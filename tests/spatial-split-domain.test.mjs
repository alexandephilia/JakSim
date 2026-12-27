import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { splitGeometryByGrid, createGiantMeshSplitter } from '../src/world/spatial-split.js';
const soup = cells => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(cells.flatMap(([x,z]) => [x,0,z,x+.25,0,z,x,0,z+.25]), 3)); return g; };

test('distinct signed grid coordinates remain distinct beyond a packed 12-bit axis', () => {
  for (const x of [-600000,-10,0,600000]) {
    const cells = [[x,4096], [x+1,0], [x,-4096], [x-1,0]];
    const parts = splitGeometryByGrid(soup(cells),1);
    assert.equal(parts?.length, cells.length); for (const p of parts) assert.equal(p.attributes.position.count, 3);
  }
});

test('partial or empty drawRange cannot become visible triangles when splitting a scene', () => {
  for (const [start,count] of [[3,3],[0,3],[0,0]]) {
    const geometry = soup([[0,0],[4,0]]); geometry.setDrawRange(start,count);
    const scene = new THREE.Scene(), mesh = new THREE.Mesh(geometry); scene.add(mesh);
    assert.equal(createGiantMeshSplitter({ scene, state: {} }, { minVerts: 3, minRadius: 0, cell: 1 }).run(), 0);
    assert.equal(mesh.geometry, geometry);
  }
});

test('regional split visits only attached roots and preserves unpublished layers on pickable children', () => {
  const scene = new THREE.Scene(), region = new THREE.Group();
  const mesh = () => new THREE.Mesh(soup([[0,0],[8,0]]));
  const current = mesh(), later = mesh(), detached = mesh();
  current.layers.mask = 0;
  region.add(current);
  scene.add(later, region);
  const ctx = { scene, state: {}, PICK: [current] };
  const splitter = createGiantMeshSplitter(ctx, { minVerts: 3, minRadius: 0, cell: 1 });
  assert.equal(splitter.run(Infinity, new Set([region, detached])), 1);
  assert.equal(later.children.length, 0);
  assert.equal(detached.children.length, 0);
  assert.equal(current.children.length, 2);
  assert.ok(current.children.every(m => ctx.PICK.includes(m) && m.layers.mask === 0));
  assert.equal(splitter.run(), 1);
  assert.equal(later.children.length, 2);
});

test('interleaved cell membership preserves half-float attribute decoding and vertex order', () => {
  const cells = Array.from({length: 51}, (_, i) => [i % 3, 0]);
  const g = soup(cells), count = g.attributes.position.count;
  const a = new THREE.Float16BufferAttribute(count, 1);
  for (let i=0; i<count; i++) a.setX(i, (i-50)/8);
  g.setAttribute('weight',a);
  const parts = splitGeometryByGrid(g,1);
  for (const part of parts) {
    const x = part.attributes.position.getX(0);
    const expected = cells.flatMap(([cx], i) => cx === x ? [0,1,2].map(j => a.getX(i*3+j)) : []);
    const b = part.attributes.weight;
    assert.deepEqual(Array.from({length:b.count}, (_,i)=>b.getX(i)), expected);
  }
});
