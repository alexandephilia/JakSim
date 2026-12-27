import test from 'node:test';
import assert from 'node:assert/strict';
import {captureLandmark,headroom} from '../scripts/e2e/landmark-clearance.js';

const pose={x:0,y:.4,z:0,yaw:0},dim={front:2,rear:1,hw:.9};
test('overhead and side contacts use the whole rotated footprint and the road elevation',()=>{
  assert.equal(headroom([[-10,10,-10],[10,10,-10],[0,10,10]],pose,dim),9.6);
  assert.equal(headroom([[-10,0,-10],[10,0,-10],[0,0,10]],pose,dim),Infinity);
  const column=[[1.9,0,-1],[1.9,0,1],[1.9,9,0]];
  assert.equal(headroom(column,pose,dim),0);
  assert.equal(headroom(column,{...pose,yaw:Math.PI/2},dim),Infinity);
  assert.equal(headroom(column,{...pose,yaw:Math.PI},dim),Infinity);
});
test('a failed landmark build restores the original submission method',()=>{
  const put=()=>{},LMK={put};
  assert.throws(()=>captureLandmark({BID:new Map(),LMK},()=>{throw Error('build');}),/build/);
  assert.equal(LMK.put,put);
});
