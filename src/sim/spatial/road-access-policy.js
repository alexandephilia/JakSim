const MOTOR = ['motor_vehicle','vehicle','access'];
const CAR = ['motorcar',...MOTOR];
const MOTO = ['motorcycle',...MOTOR];
const TAXI = ['taxi',...CAR];
const BUS = ['bus','psv',...MOTOR];
const HGV = ['hgv',...MOTOR];
const FOOT = ['foot','access'];
const BIKE = ['bicycle','vehicle','access'];
const EMERGENCY = ['emergency',...MOTOR];
const MODES = Object.freeze({car:CAR,taxi:TAXI,moto:MOTO,motorcycle:MOTO,bus:BUS,coach:BUS,mikro:BUS,
  truck:HGV,container:HGV,boxvan:CAR,foot:FOOT,bicycle:BIKE,emergency:EMERGENCY});
const VALUES = new Map([
  ['yes','open'],['permissive','open'],['designated','open'],['official','open'],['discouraged','open'],
  ['no','closed'],['use_sidepath','closed'],
  ['destination','destination'],['customers','customers'],['private','private'],['delivery','delivery'],['permit','permit'],
  ['agricultural','private'],['forestry','private'],['military','private'],
]);

export function roadAccessFor(road, mode) {
  for (const key of MODES[mode] || MOTOR) {
    // A mapped dedicated bus lane's own bus/psv permission overrides the
    // general-public gate. Explicit bus/psv denial still wins.
    if (mode==='bus' && road?.c==='busway' && key==='motor_vehicle') return 'open';
    const v = VALUES.get(road?.[key]);
    if (v) return v;
  }
  return 'open';
}

// Only an actual trip endpoint counts as destination traffic. A coordinate
// merely nearer to a private road is not authorization; never grant through
// traffic to an entire compound from one terminal association.
export function roadAccessAllows(policy, edgeId, purpose) {
  if (policy === 'open') return true;
  if (policy === 'closed' || !purpose) return false;
  if (purpose.targetEdgeId !== edgeId) {
    // A multi-gate parking trip needs separate authorization on every
    // directed leg. Coordinates and unverified waypoints grant nothing.
    return policy === 'private' && purpose.mode === 'parking' &&
      purpose.privateLegs?.has(edgeId) === true;
  }
  if (policy === 'destination') return purpose.mode === 'dropoff' || purpose.mode === 'pickup' ||
    purpose.mode === 'parking' || purpose.mode === 'delivery' || purpose.mode === 'resident';
  return purpose.verifiedRoadAccess === policy;
}

export function cacheVehicleRoadAccess(road) {
  if (!road || !['motor_vehicle','vehicle','access','motorcar','motorcycle','taxi','bus','psv','hgv','emergency'].some(k=>road[k])) return null;
  const policies = {};
  for (const mode of ['car','taxi','moto','bus','coach','mikro','truck','container','boxvan','bajaj','emergency']) {
    policies[mode]=roadAccessFor(road,mode);
  }
  return policies;
}

const TURN_CODES = {straight_on:0,left_turn:1,right_turn:2,u_turn:3};
const NO_RULES = Object.freeze([]);
export function indexRoadTurnRestrictions(restrictions) {
  const index = new Map();
  for (const rule of restrictions || []) {
    if (!rule.from || !rule.kind || !rule.to || rule.unresolved || rule.via?.startsWith('w')) continue;
    const i=rule.kind.indexOf('_');
    if (i<0) continue;
    if (!index.has(rule.from)) index.set(rule.from,[]);
    index.get(rule.from).push({...rule,kind:rule.kind.slice(0,i),turn:TURN_CODES[rule.kind.slice(i+1)]});
  }
  return index;
}

// The via node belongs to this junction, not every other split of the same
// road. Limited tolerance covers compact quantization + authored intersection
// taps; an unmapped turn may not remove unrelated continuations.
export function isMappedRoadTurnRestricted(index, from, to, turn, x, z, mode=null) {
  const rules=index.get(from)||NO_RULES;
  let only=false, onlyAllowed=false;
  for (const r of rules) {
    if (r.except?.length && (!mode || r.except.some(tag=>MODES[mode]?.includes(tag) ||
      (mode==='moto'&&tag==='motorcycle')))) continue;
    const point=r.viaXZ;
    if (point && (Math.abs(x-point[0])>35 || Math.abs(z-point[1])>35 ||
      (x-point[0])**2+(z-point[1])**2>35**2)) continue;
    if (r.kind==='only') {
      if (!point) continue;
      only=true;
      if (r.to===to) onlyAllowed=true;
    } else if (r.to===to && (r.turn===undefined || r.turn===turn)) return true;
  }
  return only && !onlyAllowed;
}

export function filterMappedRoadTurns(edges, index, classifyTurn) {
  for (const e of edges) {
    if (!index.has(e.r.id)) continue;
    const [x,z,tx,tz]=e.pl.at(e.pl.L);
    const blocked=(out,mode)=>{
      const [, ,ox,oz]=out.pl.at(0);
      return isMappedRoadTurnRestricted(index,e.r.id,out.r.id,classifyTurn(tx,tz,ox,oz),x,z,mode);
    };
    e.out=e.out.filter(out=>!blocked(out,null));
    if (e.uTurn && blocked(e.uTurn)) {
      e.uTurn=null;
      e._hasMedianUTurn=false;
    }
    if (index.get(e.r.id).some(r=>r.except?.length)) {
      const modal=new Map();
      for (const out of (e.uTurn ? [...e.out,e.uTurn] : e.out)) {
        const denied=new Set(Object.keys(MODES).filter(mode=>blocked(out,mode)));
        if (denied.size) modal.set(out.i,denied);
      }
      if (modal.size) e._modalTurns=modal;
    }
  }
}

export function roadTransitionAllows(from, to, mode) {
  return !from?._modalTurns?.get(to.i)?.has(mode);
}

// Keep a verified destination permission scoped to one exact directed edge.
// An ordinary waypoint or nearby destination cannot unlock private roads.
export function vehicleRoutePurpose(spec){
  if(!spec)return null;
  const waypoints=Array.isArray(spec.waypoints)?spec.waypoints.slice():null;
  const grants=spec.mode==='parking' && waypoints && Array.isArray(spec.verifiedPrivateEdges)
    ? new Set(spec.verifiedPrivateEdges.filter(id=>Number.isInteger(id) && id>=0 && waypoints.includes(id))) : null;
  return {
    privateLegs:grants,
    destX:spec.destX,destZ:spec.destZ,
    targetEdgeId:spec.targetEdgeId??-1,targetS:spec.targetS??0,
    mode:spec.mode||'dropoff',
    verifiedRoadAccess:spec.verifiedRoadAccess,
    waypoints,wpIdx:0,
    onArrive:typeof spec.onArrive==='function'?spec.onArrive:null,
  };
}
