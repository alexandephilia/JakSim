import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {intersection} from 'polyclip-ts';
import {filletGroundRoad} from '../src/world/roads.js';
import {MONAS_PARK_CLEANUP_IDS} from '../src/world/landmarks/monas-park-bi.js';
import {prepareCompoundAccess,groundShells} from '../src/world/arch/compound-access.js';

const audited = {
  w674361322: ["w28703035"],
  w894431942: ["w1160455073"],
  w1158713758: ["w1159084257"],
  w1158713759: ["w1159084257"],
  w1158713760: ["w1159084257"],
  w1158713761: ["w1159084257"],
  w1158713762: ["w1159084257"],
  w1158713763: ["w1159084257"],
  w1158713764: ["w1159084257"],
  w1159010952: ["w1159084257"],
  w1159010953: ["w1159084257"],
  w1159010954: ["w1159084257"],
  w1159010955: ["w1159084257"],
  w1159912614: ["w1159084257"],
  w1160482468: ["w1160482503"],
  w1160482504: ["w1160482503"],
  w1160703355: ["w1159084257"],
  w1160703356: ["w1159084257"],
  w1160703357: ["w1159084257"],
  w1160703358: ["w1159084257"],
  w1160703361: ["w1159084257"],
  w1160703362: ["w1159084257"],
  w557219809: ["w122152068","w122152151"],
  w557219811: ["w494607321"],
  w721524213: ["r9627236"],
  w974988752: ["w494607321"],
  w1054611152: ["r7319360"],
  w556948830: ["w493608131"],
  w717379801: ["w493608124"],
  w473476133: ["r9627236"],
  w721524211: ["r9627236"],
  w1369969905: ["w155242921"],
  w1582428323: ["r9627236"],
  w403721047: ["w153303501"],
  w754512469: ["w679209750"],
  w555901307: ["w1314070488"],
  w706910856: ["r7313454"],
  w754516398: ["w403720933"],
  w915456297: ["w754516403"],
  w1034097413: ["w754516399"],
  w1282838804: ["w1372619986"],
  w403721045: ["r7313454"],
  w1371873077: ["w403720943"],
  w1487298446: ["w403720943"],
  w1487298447: ["w403720943"],
};
const idSet = new Set(Object.values(audited).flat());
const strip=([x,z],[X,Z],w)=>{
  const k=w/(2*Math.hypot(X-x,Z-z)), a=k*(z-Z), b=k*(X-x);
  return [[[x+a,z+b],[X+a,Z+b],[X-a,Z-b],[x-a,z-b]]];
};
function hits(points, width, shells) {
  return points.slice(1).filter((p,i)=>shells.some(s=>intersection(s,strip(points[i],p,width)).length)).length;
}

for(const path of ['data/jakpus','compiled/world','compiled/world-canonical']) {
  test(path+' compound drives, covered walks, immutable junctions and both fillet densities',()=>{
    const raw=JSON.parse(gunzipSync(readFileSync('public/'+path+'.json.gz')));
    const q=raw[0].q;
    const decode=p=>Array.from({length:p.length/2},(_,i)=>[p[2*i]*q,p[2*i+1]*q]);
    const b=new Map(raw.filter(r=>r.k==='b'&&idSet.has(r.id)).map(r=>[r.id,r.r.map(decode)]));
    const roads=raw.filter(r=>r.k==='r'&&r.p);
    const originals=new Map(roads.map(r=>[r.id,r.p]));
    assert.ok(prepareCompoundAccess(roads,q)>0);
    assert.equal(prepareCompoundAccess(roads,q),0);
    const joint=new Map();
    let initial=0, remaining=0, checked=0;
    for(const road of roads) {
      const prior=originals.get(road.id);
      if (prior.length===road.p.length) for(let i=0;i<prior.length;i+=2) {
        const key=prior[i]+','+prior[i+1], current=road.p[i]+','+road.p[i+1];
        if (joint.has(key)) assert.equal(joint.get(key),current,road.id+' broke a junction at '+key);
        else joint.set(key,current);
      }
      if (!audited[road.id]) continue;
      checked++;
      for(const id of audited[road.id]) {
        const rings=b.get(id);
        if(!rings && path!=='data/jakpus') continue;
        initial+=hits(decode(prior),road.w,[rings]);
        // The Monas steps and plaza, the DPR arrival plinth and the open
        // shelter are walking surfaces, not solid ground-floor interiors.
        if(MONAS_PARK_CLEANUP_IDS.has(id) || ['w1159084257','w1372619986','w1314070488'].includes(id)) continue;
        const shells=groundShells(id,rings);
        assert.ok(shells.length);
        for(const mobile of [false,true]) {
          let points=decode(road.p);
          if(road.c==='service' && points.length>=3) points=filletGroundRoad(road,points,mobile);
          const overlap=hits(points,road.w,shells);
          if(overlap) console.log('overlap',road.id,id,mobile,overlap);
          remaining+=overlap;
        }
      }
    }
    if(path==='data/jakpus') {
      assert.equal(checked,Object.keys(audited).length);
      assert.equal(initial,59);
    }
    assert.equal(remaining,0);
  });
}
