import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import {bindRoadSourceEvidence,bindRoadTurnEvidence} from '../scripts/world-compiler/road-source-evidence.mjs';
import {
  cacheVehicleRoadAccess, roadAccessAllows, roadAccessFor, indexRoadTurnRestrictions,
  isMappedRoadTurnRestricted, filterMappedRoadTurns, roadTransitionAllows,
} from '../src/sim/spatial/road-access-policy.js';
import {classifyTurnKind, TURN_LEFT, TURN_RIGHT, TURN_STRAIGHT} from '../src/sim/junction-control.js';

const parse=f=>JSON.parse(zlib.gunzipSync(fs.readFileSync(f)));
const fusion=parse('public/data/osm-fusion.json.gz').records;
const turnSource=JSON.parse(fs.readFileSync('public/data/osm-road-turn-evidence.json','utf8'));
function hydratedRows(file) {
  const rows=parse('public/compiled/'+file+'.json.gz');
  bindRoadSourceEvidence(rows,fusion);
  bindRoadTurnEvidence(rows,fusion,turnSource);
  return rows;
}

for (const file of ['world','world-canonical']) {
  test(file+' raw restrictions carry exact road identity, not guesses from width or zone',()=>{
    const rows=hydratedRows(file);
    const get=id=>rows.find(r=>r.k==='r'&&r.id===id);
    assert.equal(roadAccessFor(get('w760190004'),'car'),'closed','Pati Unus motor access');
    assert.equal(roadAccessFor(get('w1023119348'),'car'),'closed','Kembang II car prohibition');
    assert.equal(roadAccessFor(get('w1023119348'),'moto'),'open','Kembang II motorcycle access');
    assert.equal(roadAccessFor(get('w28198165'),'car'),'private','Melawai restricted car access');
    assert.equal(roadAccessFor(get('w28198165'),'foot'),'open','Melawai city foot passage remains usable');
    assert.equal(roadAccessFor(get('w28198165'),'moto'),'open','Melawai explicit motorcycle access');
    const rules=rows.find(r=>r.k==='turnRest').d,tr=rules.find(t=>t.id==='r14081438');
    assert.deepEqual([tr.from,tr.to,tr.kind],['w535867317','w758691604','no_right_turn']);
    assert.equal(tr.unresolved,undefined);
    const geo=tr.viaXZ;
    assert.ok(geo?.every(Number.isFinite),'SCBD exact OSM via node');
    const index=indexRoadTurnRestrictions(rules);
    assert.equal(isMappedRoadTurnRestricted(index,tr.from,tr.to,TURN_RIGHT,...geo),true);
    assert.equal(isMappedRoadTurnRestricted(index,tr.from,'w999999999',TURN_RIGHT,...geo),false);
    assert.equal(isMappedRoadTurnRestricted(index,tr.from,tr.to,TURN_STRAIGHT,...geo),false);
    assert.equal(isMappedRoadTurnRestricted(index,tr.from,tr.to,TURN_RIGHT,geo[0]+100,geo[1]),false);
    const c=rules.find(t=>t.id==='r11081454');
    assert.deepEqual(c.except,['motorcycle']);
    assert.equal(isMappedRoadTurnRestricted(index,c.from,c.to,TURN_RIGHT,...c.viaXZ,'car'),true);
    assert.equal(isMappedRoadTurnRestricted(index,c.from,c.to,TURN_RIGHT,...c.viaXZ,'moto'),false);
    const conditional=rules.find(t=>t.id==='r8787824');
    assert.equal(conditional.unresolved,true);
    assert.match(conditional.sourceRules['restriction:conditional'], /06:00-10:00/);
    assert.equal(index.get(conditional.from)?.some(r=>r.id===conditional.id)??false,false);
  });
}

test('bounded access is never a shortcut or a distance-based permit',()=>{
  const edge=7;
  assert.equal(roadAccessAllows('closed',edge,{mode:'dropoff',targetEdgeId:edge}),false);
  assert.equal(roadAccessAllows('destination',edge,{mode:'dropoff',targetEdgeId:edge-1}),false);
  assert.equal(roadAccessAllows('destination',edge,{mode:'dropoff',targetEdgeId:edge}),true);
  assert.equal(roadAccessAllows('destination',edge,null),false);
  assert.equal(roadAccessAllows('customers',edge,{mode:'dropoff',targetEdgeId:edge}),false);
  assert.equal(roadAccessAllows('private',edge,{mode:'dropoff',targetEdgeId:edge}),false);
  assert.equal(roadAccessAllows('delivery',edge,{mode:'delivery',targetEdgeId:edge,verifiedRoadAccess:'delivery'}),true);
  assert.equal(roadAccessFor({c:'busway',access:'no'},'bus'),'open');
  assert.equal(roadAccessFor({c:'busway',access:'yes',psv:'no'},'bus'),'closed');
  assert.ok(cacheVehicleRoadAccess({motorcycle:'yes',motorcar:'no'}).car==='closed');
});

test('ported source flags ground a covered passage separately from a true tunnel',()=>{
  const rows=[{k:'r',id:'w1',w:4,ln:1,tn:1,p:[0,0,2,0]},{k:'r',id:'w2',w:5,p:[0,0,0,2]},{k:'r',id:'w999',w:5,p:[0,0,0,2]}];
  bindRoadSourceEvidence(rows,[
    {kind:'road',id:'w1',tags:{tunnel:'building_passage',covered:'yes',foot:'yes',service:'driveway'},attrs:{passage:true}},
    {kind:'road',id:'w2',tags:{tunnel:'yes'},attrs:{layer:-1,tunnel:true}},
  ]);
  assert.deepEqual(rows[0],{k:'r',id:'w1',w:4,ln:1,p:[0,0,2,0],foot:'yes',service:'driveway',covered:'yes',psg:1});
  assert.equal(rows[1].tn,1);
  assert.equal(rows[1].ly,-1);
  assert.equal(rows[2].tn,undefined);
});

test('graph filters real directions without globally closing the exit road to an exempt motorbike',()=>{
  const edge=(i,id,at)=>({i,r:{id},pl:{L:10,at:()=>at},out:[]});
  const a=edge(0,'w1',[0,0,0,-1]), right=edge(1,'w2',[0,0,1,0]),left=edge(2,'w3',[0,0,-1,0]);
  a.out=[right,left]; a.uTurn=right;
  const rules=[
    {from:'w1',to:'w2',kind:'no_right_turn',via:'n4',viaXZ:[0,0],except:['motorcycle']},
    {from:'w1',to:'w3',kind:'no_left_turn',via:'n4',viaXZ:[0,0]},
  ];
  assert.equal(classifyTurnKind(0,-1,-1,0),TURN_LEFT);
  filterMappedRoadTurns([a,right,left],indexRoadTurnRestrictions(rules),classifyTurnKind);
  assert.deepEqual(a.out,[right]);
  assert.equal(roadTransitionAllows(a,right,'car'),false);
  assert.equal(roadTransitionAllows(a,right,'moto'),true);
  assert.equal(roadTransitionAllows(null,right,'car'),true);
});
