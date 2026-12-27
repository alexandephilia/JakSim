import test from 'node:test';
import assert from 'node:assert/strict';
import {createTerrainEngine,openLandCover} from '../src/world/terrain-engine.js';
import {buildYardKit,buildYardEnclosure,buildLotAssetCatalog} from '../src/world/assets/house-ruko-catalog.js';
import {createAnimalLedger,buildChickenGeometry,ANIMAL_CHICKEN,ANIMAL_ST_SHELTER} from '../src/sim/animal-ecology.js';

function yard(yaw,kind='orchard') {
  const cx=32,cz=-32,c=Math.cos(yaw),s=Math.sin(yaw);
  const point=(u,v)=>[cx+c*u+s*v,cz-s*u+c*v];
  return {cx,cz,yaw,kind,width:10,depth:12,point,ring:[point(-5,-6),point(5,-6),point(5,6),point(-5,6)]};
}

test('residual cover grades inland, yielding to streets, water, CBD and infrastructure',()=>{
  for(const biome of [.14,.34,.48,.56,.82,.96]){
    let prev=0;
    for(let d=0;d<=32;d+=.25){
      const v=openLandCover(d,12,biome);
      assert.equal(openLandCover(d,1,biome),0);
      if(biome>=.63 || d<=3) assert.equal(v,0);
      assert.ok(v>=prev && v<=255);
      prev=v;
    }
    if(biome<.63) assert.equal(prev,255);
  }
  assert.ok(openLandCover(4,10,.34)<225);
  assert.equal(openLandCover(4,10,.56),0);
});

test('each enclosure has four continuous outer faces, inward faces and upward caps inside the parcel',()=>{
  for(const depth of [5,8,13,19]){
    const g=buildYardEnclosure(depth).wallGeo;
    const {position:p,normal:n}=g.attributes;
    assert.ok(g.boundingBox.min.y<0 && g.boundingBox.max.y>1.8);
    assert.ok(g.boundingBox.max.z<depth/2 && g.boundingBox.min.z>-depth/2);
    assert.ok(g.boundingBox.max.x<5 && g.boundingBox.min.x>-5);
    for(let j=0;j<4;j++){
      const i=j*6, next=((j+1)%4)*6;
      assert.equal(p.getX(i+2),p.getX(next));
      assert.equal(p.getZ(i+2),p.getZ(next));
      assert.ok(n.getX(i)*p.getX(i)+n.getZ(i)*p.getZ(i)>0);
      assert.ok(n.getX(i+24)*p.getX(i+24)+n.getZ(i+24)*p.getZ(i+24)<0);
      assert.equal(n.getY(i+72),1);
    }
    assert.ok(p.count/3<=52);
  }
});

test('rotated private gardens exclude strays even when flat; open meadows remain accessible',()=>{
  for(const kind of ['coop','terrace','orchard','meadow']){
    const b=yard(.83,kind),t=createTerrainEngine();
    t.registerGarden(b);
    assert.equal(t.inPrivateGarden(...b.point(4.95,5.95)),kind!=='meadow');
    assert.equal(t.inPrivateGarden(...b.point(-5.1,0),.2),kind!=='meadow');
    assert.equal(t.inPrivateGarden(...b.point(-5.5,0),.2),false);
  }
});

test('raised ground matches the two mesh rings and tapers to the road datum',()=>{
  for(const yaw of [0,.6,1.5,2.76,-1.8]){
    const b=yard(yaw), t=createTerrainEngine();
    assert.equal(t.registerGarden(b),true);
    for(const f of [0,.28,.64,1,1.1]){
      const height=t.getGroundY(...b.point(5*f,2*f));
      assert.ok(Math.abs(height-b.rise*Math.min(1,Math.max(0,(1-f)/.72)))<1e-6);
    }
    assert.equal(t.registerGarden(yard(yaw,'coop')),false);
    assert.equal(createTerrainEngine({mode:'flat'}).registerGarden(b),false);
  }
});

test('two birds forage in separate runs, pause, and return to the raised coop at night or in rain',()=>{
  for(const yaw of [0,.64,1.9,-2.4]){
    const b=yard(yaw,'coop'), a=createAnimalLedger();
    a.seedCitywide(null,null,{lots:[{garden:b}]});
    assert.equal(a.count,2);
    assert.equal(a.species[1],ANIMAL_CHICKEN);
    const initial=a.posX.slice(0,2);
    a.step(0,0,{hour:12});
    assert.deepEqual(a.posX.slice(0,2),initial);
    let moved=false;
    for(let j=0;j<900;j++){
      a.step(.05,j*.05,{hour:11},{camX:2000});
      for(let i=0;i<2;i++){
        const dx=a.posX[i]-b.cx,dz=a.posZ[i]-b.cz;
        const u=dx*Math.cos(yaw)-dz*Math.sin(yaw),v=dx*Math.sin(yaw)+dz*Math.cos(yaw);
        assert.ok(Math.abs(u)<5 && Math.abs(v)<6 && Math.sign(u)===(i?1:-1));
        moved ||= Math.abs(a.posX[i]-initial[i])>.2;
      }
    }
    assert.ok(moved);
    for(const world of [{hour:20},{hour:10,rain:1}]){
      for(let j=0;j<250;j++) a.step(.05,j*.05,world);
      assert.equal(a.state[0],ANIMAL_ST_SHELTER);
      assert.ok(Math.hypot(a.posX[0]-a.homeX[0],a.posZ[0]-a.homeZ[0])<.05);
      assert.ok(Math.abs(a.posY[0]-.16)<.001);
    }
  }
  const geo=buildChickenGeometry();
  assert.equal(geo.attributes.aPart.count,geo.attributes.position.count);
  for(const kind of ['coop','terrace']){
    const {min,max}=buildYardKit(kind).wallGeo.boundingBox;
    assert.ok(min.x>=-2 && max.x<=2 && min.z>=-1.5 && max.z<=1.5);
  }
});

test('strays start at distinct alley entrances, stay unowned and skip blocked entrances',()=>{
  const lots=Array.from({length:40},(_,i)=>({roadClass:1,alley:true,outX:i*10,outZ:0,yaw:0}));
  const a=createAnimalLedger({capacity:128});
  a.seedCitywide(null,{count:300},{lots,inBld:x=>x<20});
  assert.ok(a.catCount>0 && a.dogCount>0);
  assert.equal(a.count,a.alleyCount);
  assert.equal(new Set(a.posX.slice(0,a.count)).size,a.count);
  for(let i=0;i<a.count;i++) assert.ok(a.posX[i]>=20 && a.ownerCid[i]===-1);
});

test('pane UV and frame identities survive rear extensions without extra window layers',()=>{
  const assetId='house_roster_2lt';
  const catalog=buildLotAssetCatalog([{assetId,rearDepth:6}]);
  const base=catalog.get(assetId).glassGeo.attributes, ext=catalog.get(`${assetId}:6`).glassGeo.attributes;
  assert.ok(base.aMatRole.array.some(v=>v<-1.5));
  assert.ok(base.aMatRole.array.includes(-1));
  assert.equal(base.aModFade.count,base.position.count);
  assert.deepEqual(ext.aModFade.array,base.aModFade.array);
  assert.deepEqual(ext.aMatRole.array,base.aMatRole.array);
});
