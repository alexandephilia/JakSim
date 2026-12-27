import test from 'node:test';
import assert from 'node:assert/strict';
import {BLOCK_ASSETS,validateBlockParcel,connectBlock,sharedShopWall} from '../src/world/zoning/urban-block.js';
import {TYPOLOGIES} from '../src/world/zoning/jakarta-grammar.js';
import {buildLotAssetCatalog,buildYardEnclosure,buildYardKit} from '../src/world/assets/house-ruko-catalog.js';
import {planYard,gardenBorder,gardenLandings} from '../src/world/assets/yard-furnishings.js';
import {createTerrainEngine} from '../src/world/terrain-engine.js';
import {appendGardenSurface} from '../src/world/garden-profile.js';

test('a rotated ruko boundary has one owner and ends at the shorter rear extension',()=>{
  for(const yaw of [0,.73,-2.11]){
    const c=Math.cos(yaw),s=Math.sin(yaw);
    const pair=['row_gallery','row_kedai'].map((assetId,i)=>({
      id:`shop:${i}`,assetId,roadId:'street',lotW:BLOCK_ASSETS[assetId].w,lotD:14.5,
      yaw,cx:i*5.5*c,cz:-i*5.5*s,
    }));
    connectBlock(pair,'row');
    const [left,right]=pair,base=sharedShopWall(left,right);
    assert.equal(sharedShopWall(right,left),null);
    assert.equal(base.storeys,2);
    left.rearDepth=6;left.cx-=3*s;left.cz-=3*c;
    assert.ok(Math.abs(sharedShopWall(left,right).depth-base.depth)<1e-6);
    right.rearDepth=3;right.cx-=1.5*s;right.cz-=1.5*c;
    const next=sharedShopWall(left,right);
    assert.ok(Math.abs(next.depth-base.depth-3)<1e-6);
    assert.ok(Math.abs(next.cx*c-next.cz*s-3)<1e-6);
  }
});

test('Jakarta row plans support six uses, diverse frontage and connected assemblies',()=>{
  const catalog=buildLotAssetCatalog(),types=new Set(),setbacks=new Set(),cars=new Set();
  for(const [id,spec] of Object.entries(BLOCK_ASSETS)){
    const p=spec.plan,seen=new Set(['parcel']);
    types.add(p.type);
    if(spec.zone.startsWith('R-')){
      setbacks.add(p.frontage-p.levels[0].face);
      cars.add(p.parking.filter(b=>b.kind==='car').length);
    }
    for(const part of p.parts){
      assert.ok(seen.has(part.support) && !seen.has(part.id));
      seen.add(part.id);
    }
    assert.ok(catalog.get(id).wallGeo.attributes.aMatRole.array.includes(2));
    for(const field of ['facade','frontType','type']){
      const bad=structuredClone(spec);
      bad.plan[field]='unknown';
      assert.throws(()=>validateBlockParcel(bad),/typology/);
    }
  }
  assert.deepEqual(types,new Set(Object.keys(TYPOLOGIES)));
  assert.deepEqual(cars,new Set([0,1,2]));
  assert.ok(setbacks.size>=7);
  const tower=BLOCK_ASSETS.row_podium.plan;
  assert.ok(tower.levels[2].inset>0 && tower.levels[2].face<tower.levels[1].face);
  const bad=structuredClone(BLOCK_ASSETS.row_serambi);
  bad.plan.roof='flat';
  assert.throws(()=>validateBlockParcel(bad),/typology/);
});

test('garden wings sit on level pads, clear planted borders, and match rendered terrain',()=>{
  for(const width of [7.2,8.64,9.2,14])for(const depth of [13,19])for(const yaw of [.83,-2.18])
    for(const endSide of [-1,1])for(const wing of ['pendopo','dapur']){
      const c=Math.cos(yaw),s=Math.sin(yaw);
      const at=(x,z)=>[42+x*c+z*s,9-x*s+z*c];
      const b={cx:42,cz:9,id:'lot:g',owner:'lot',kind:'terrace',kit:'pond',endSide,wing,width,depth,yaw,
        ring:[at(-width/2,-depth/2),at(width/2,-depth/2),at(width/2,depth/2),at(-width/2,depth/2)]};
      b.modules=planYard(b,.39,endSide===1?.39:.1);
      b.border=gardenBorder(b,.9);
      const terrain=createTerrainEngine();
      assert.ok(terrain.registerGarden(b));
      assert.equal(b.modules.at(-1).kind,wing);
      const spans=gardenLandings(b);
      assert.equal(spans.length,2);
      for(const m of spans){
        const target=b.modules.find(item=>item.z*m.z>0);
        assert.ok(Math.abs(m.x)+m.width/2<width/2-.25);
        assert.ok(Math.abs(target.offset-m.x)<m.width/2);
        assert.ok(Math.abs(m.z-target.z)>target.halfZ+.34);
        assert.equal(terrain.getBaseY(m.cx,m.cz),0);
      }
      for(const m of b.modules){
        const u=m.x??m.offset;
        if(m.x!=null)assert.ok(m.x*b.border<0);
        for(const dx of [-m.halfX,0,m.halfX])for(const dz of [-m.halfZ,0,m.halfZ]){
          assert.ok(Math.abs(u+dx)<width/2 && Math.abs(m.z+dz)<depth/2);
          assert.equal(terrain.getBaseY(...at(u+dx,m.z+dz)),0);
        }
      }
      const pos=[],indices=[];
      appendGardenSurface(b,pos,indices);
      for(let i=0;i<pos.length;i+=3)assert.ok(Math.abs(terrain.getBaseY(pos[i],pos[i+2])-pos[i+1])<1e-6);
    }
  for(const side of [-1,1])for(const depth of [13,19]){
    const g=buildYardEnclosure(depth,side).wallGeo;
    assert.ok(g.attributes.position.count/3<420 && g.attributes.aMatRole.array.includes(2));
    assert.ok(g.boundingBox.min.x>-5 && g.boundingBox.max.x<5);
  }
  for(const kind of ['pendopo','dapur']){
    const kit=buildYardKit(kind);
    assert.ok(kit.wallGeo.attributes.aMatRole.array.includes(2));
    const {min,max}=(kit.tileRoofGeo??kit.slateRoofGeo).boundingBox;
    assert.ok(min.x>=-2 && max.x<=2 && min.z>=-1.5 && max.z<=1.5);
  }
});
