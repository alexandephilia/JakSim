const accessKeys = ['access','vehicle','motor_vehicle','motorcar','motorcycle','foot','bicycle','taxi','hgv','psv','bus','emergency'];
const isWay = id => /^w\d+$/.test(id || '');
const isTurn = r => r && /^r\d+$/.test(r.id || '') && isWay(r.from) && isWay(r.to) &&
  /^(only|no)_(left_turn|right_turn|straight_on|u_turn|entry|exit)$/.test(r.kind || '');

// Use exact OSM way identity only. Preserve source geometry, intentional rendered
// widths and classified assets; these tags are evidence, not a replacement road.
export function bindRoadSourceEvidence(roads, records) {
  const evidence = new Map(records.filter(r => r.kind === 'road' && isWay(r.id)).map(r => [r.id,r]));
  for (const r of roads) {
    if (r.k !== 'r' || !isWay(r.id)) continue;
    const raw = evidence.get(r.id);
    if (!raw) continue;
    const a = raw.attrs || {}, tags = raw.tags || {};
    for (const k of accessKeys) if (typeof tags[k] === 'string' && tags[k]) r[k] = tags[k];
    if (tags.service==='driveway' || tags.service==='parking_aisle') r.service=tags.service;
    const accessConditional = Object.fromEntries(accessKeys.filter(k => tags[k+':conditional']).map(k => [k,tags[k+':conditional']]));
    if (Object.keys(accessConditional).length) r.accessConditional=accessConditional;
    if (tags.covered === 'yes') r.covered = 'yes';
    if (Number.isInteger(a.layer) && a.layer) r.ly ??= a.layer;
    if (a.bridge) r.br ??= 1;
    if (a.passage || tags.tunnel === 'building_passage') {
      r.psg = 1;
      delete r.tn;
    } else if (a.tunnel) r.tn ??= 1;
  }
  return roads;
}

function uniqueNodeVia(a, b) {
  const ap = a?.geom?.points, bp = b?.geom?.points;
  if (!Array.isArray(ap) || !Array.isArray(bp) || a === b) return null;
  const points = new Set(), shared = new Map();
  for (let i=0; i+1<ap.length; i+=2) points.add(ap[i]+','+ap[i+1]);
  for (let i=0; i+1<bp.length; i+=2) {
    const k = bp[i]+','+bp[i+1];
    if (points.has(k)) shared.set(k,[bp[i]/1000,bp[i+1]/1000]);
  }
  return shared.size === 1 ? shared.values().next().value : null;
}

// Core and canonical publish the same reviewed restrictions for ways they share.
// Each atlas keeps only its own member ways. Don't manufacture a junction or
// truncate a via-way relation into a direct turn.
export function bindRoadTurnEvidence(rows, records, source = {rows:[]}) {
  const live = new Set(rows.filter(r => r.k === 'r').map(r => r.id));
  const geometry = new Map(records.filter(r => r.kind === 'road').map(r => [r.id,r]));
  const existing = rows.find(r => r.k === 'turnRest');
  const all = new Map();
  for (const r of existing?.d || []) if (isTurn(r)) all.set(r.id,r);
  for (const r of records) if (r.kind === 'turnRestrictions') {
    for (const item of r.items || []) if (isTurn(item) && live.has(item.from) && live.has(item.to)) all.set(item.id,item);
  }
  // The compact fusion array predates road-mode exceptions and sometimes
  // flattens multiple via members. The versioned snapshot restores that truth.
  const evidence=new Map((source.rows||[]).map(r=>[r.id,r]));
  const next = [];
  for (const [id,row] of evidence) {
    if (!row.from.some(r=>live.has(r)) || !row.to.some(r=>live.has(r))) continue;
    const kind=row.r.restriction || row.r['restriction:motor_vehicle'];
    all.set(id,{id,from:row.from[0],via:row.via[0],to:row.to[0],kind,evidence:row});
  }
  for (const t of all.values()) {
    if (!live.has(t.from) || !live.has(t.to) || !t.via) continue;
    if (t.via.startsWith('w') && !live.has(t.via)) continue;
    const e=t.evidence || evidence.get(t.id);
    const viaXZ = e?.viaXZ || (/^n\d+$/.test(t.via) ? uniqueNodeVia(geometry.get(t.from),geometry.get(t.to)) : null);
    const unsupported=e && (e.from.length!==1 || e.to.length!==1 || e.via.length!==1 ||
      !t.via.startsWith('n') || Object.keys(e.r).some(k=>k!=='restriction'&&k!=='restriction:motor_vehicle'));
    const supported=isTurn(t) && !unsupported && (!e || Boolean(e.r.restriction || e.r['restriction:motor_vehicle']));
    next.push({id:t.id,from:t.from,via:t.via,to:t.to,kind:t.kind??null,...(viaXZ ? {viaXZ} : {}),
      ...(e?.except?.length ? {except:e.except} : {}),
      ...(e && !e.r.restriction && e.r['restriction:motor_vehicle'] ? {mode:'motor_vehicle'} : {}),
      ...(!supported ? {unresolved:true,...(e ? {sourceRules:e.r,viaMembers:e.via} : {})} : {})});
  }
  next.sort((a,b) => a.id.localeCompare(b.id,'en'));
  if (existing) existing.d=next;
  else if (next.length) rows.push({k:'turnRest',d:next});
  return next;
}
