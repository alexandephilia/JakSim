import {CIVIC_KIND,INFERRED_TYP,isResidentialShellTag} from '../../world/buildings/civic-taxonomy.js';

// An observed footprint survives even when it cannot support an indoor trip.
export function parcelExclusion(r,p){
  const t=r?.t;
  if(t==='parking'||t==='garage'||t==='garages')return 'parking';
  if(t==='roof'||r?.rf===2||p?.inferredTyp===INFERRED_TYP.KANOPI)return 'canopy';
  if(t==='construction'||t==='ruins'||t==='storage_tank'||t==='power_substation'||
    t==='pumping_station'||t==='substation')return 'utility-or-incomplete';
  if(p?.inferredTyp===INFERRED_TYP.HELD)return 'held';
  if(p?.inferredTyp===INFERRED_TYP.ANCILLARY)return 'ancillary';
  return null;
}

export function drivewayUse(r,p){
  const excluded=parcelExclusion(r,p);
  if(excluded)return excluded==='parking'?'parking':null;
  const t=r.t;
  if(t==='train_station'||t==='transportation')return 'terminal';
  if(isResidentialShellTag(t))return 'house';
  if(t==='hospital'||t==='clinic')return 'health';
  if(t==='industrial'||t==='warehouse'||t==='factory'||t==='hangar')return 'logistics';
  if(!t||t==='yes'||t==='building'){
    if(p?.civicKind===CIVIC_KIND.RUMAH_SAKIT||p?.civicKind===CIVIC_KIND.PUSKESMAS)return 'health';
    if(p?.inferredTyp===INFERRED_TYP.INDUSTRI)return 'logistics';
  }
  return 'building';
}
