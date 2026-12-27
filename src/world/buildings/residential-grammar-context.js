// Eligibility is deliberately stricter than the building classifier. A confirmed
// footprint may receive a street-facing assembly; its footprint/roof is never replaced.
import { FIDELITY_TIER } from './evidence-codes.js';
import { COMPOUND_ROLE } from './civic-taxonomy.js';

// Canonical clipping may suffix an OSM host with its original outer/piece index.
const OSM_BUILDING_SOURCE = /^(?:w|r)[1-9][0-9]*(?:_o[1-9][0-9]*)?(?:_u[1-9][0-9]*)?$/;
const OVERTURE_BUILDING_SOURCE = /^ov_[0-9a-f]+$/;
function hasMeasuredBuildingSource(r) {
  if (r._reconstructedParcel === true && r._rowAligned === true) return true;
  return !r._simZoneLot && r.provenance !== 'simulated' && (
    OSM_BUILDING_SOURCE.test(r.id || '') || (
      OVERTURE_BUILDING_SOURCE.test(r.id || '') && r.prov?.source === 'overture' && !!r.ovId
    )
  );
}

// Tighter variants require the same compiled edge at higher confidence, not a
// fallback that chose the longest or nearest edge after trimming the footprint.
// The original C Rusun kit already supports an 8 m span; enable that narrow
// range only for a measured edge and road-check its existing projection.
export function canUseShortApartmentFront(f) {
  if (f.l < 8 || f.l > 9 || typeof f.isSpanRoadClear !== 'function') return false;
  const depth = apartmentProjection(f,false);
  if (depth < .65) return false;
  const [x,z] = f.P(f.l*.5,depth*.5);
  return f.isSpanRoadClear(x,z,f.l*.5-.26,depth*.5,.20);
}

export function hasMeasuredResidentialFrontage(r, f) {
  return !r._roadTrimmed && r._parcelFrontEdge === f.edgeIdx && f.frontConfidence >= 0.60;
}

function isMeasuredStreetGrammarHost(B, f, name, civic, ctx) {
  const r = B?.r;
  if (!r || !f?.trustedStreetFront ||
      !hasMeasuredBuildingSource(r) || (Number.isInteger(r._parcelFrontEdge) && r._parcelFrontEdge !== f.edgeIdx) ||
      !Number.isFinite(f.frontClearM) || f.frontClearM <= 0 || f.l < 4 || !Number.isInteger(f.edgeIdx) ||
      B.siteFrontage || B.mh > 0.05 || r.k === 'p' || r.pid || r.hp || r.lm || r.mon || r.isq ||
      r.bespoke || r._parcelIsBespoke || r._bespokeParentOwned || r.siteRole || r.siteClip ||
      r._verifiedCivic || r.n || r.retail || r.brandHint || r._parcelPlaceName || name || civic ||
      f.placeName || f.civicKind || f.isCuratedIdentity || f.isBespokeOwned ||
      f.compoundRole === COMPOUND_ROLE.SECONDARY_WING || ctx?.siteBySource?.has(r.id) ||
      (f.edgeIdx < 16 && (f.partyWallMask & (1 << f.edgeIdx)))) return false;
  // A/B owners were filtered above; weak or missing context gets no speculative assembly.
  // Road-aligned reconstructed parcels inherit Tier C residential/ruko frontage assembly.
  return f.fidelityTier === FIDELITY_TIER.C || (r._reconstructedParcel === true && r._rowAligned === true);
}

export function isResidentialGrammarHost(B, f, typ, name, civic, ctx) {
  return (typ === 'rumah' || typ === 'apartemen') && isMeasuredStreetGrammarHost(B, f, name, civic, ctx);
}

export function isRukoFacadePilotHost(B, f, name, civic, ctx) {
  return !!B?.r && !!f && hasMeasuredResidentialFrontage(B.r, f) && isMeasuredStreetGrammarHost(B, f, name, civic, ctx);
}

function convex(ring) {
  let sign = 0;
  for (let k=0;k<ring.length;k++) {
    const a=ring[k], b=ring[(k+1)%ring.length], c=ring[(k+2)%ring.length];
    const cross=(b[0]-a[0])*(c[1]-b[1])-(b[1]-a[1])*(c[0]-b[0]);
    if (Math.abs(cross)<0.015) continue;
    if (sign && Math.sign(cross)!==sign) return false;
    sign=Math.sign(cross);
  }
  return !!sign;
}

function matchingEdge(ring,f) {
  let best=-1, bestDistance=Infinity;
  for (let k=0;k<ring.length;k++) {
    const a=ring[k], b=ring[(k+1)%ring.length], dx=b[0]-a[0], dz=b[1]-a[1], l=Math.hypot(dx,dz);
    if(l<8 || (dx*f.t[0]+dz*f.t[1])/l<0.985) continue;
    const project=(p,axis)=>(p[0]-f.a[0])*axis[0]+(p[1]-f.a[1])*axis[1];
    const d0=-project(a,f.n), d1=-project(b,f.n);
    if (Math.min(d0,d1)<-0.12 || Math.max(d0,d1)>12 ||
        project(a,f.t)<-0.15 || project(b,f.t)>f.l+0.15) continue;
    const dist=(d0+d1)*0.5;
    if(dist<bestDistance){best=k;bestDistance=dist;}
  }
  return best;
}

export function apartmentStreetFaces(B,ring,f) {
  const sec=f.isCorner && f.sec && !(f.sec.edgeIdx<16 && (f.partyWallMask & (1<<f.sec.edgeIdx))) ? f.sec : null;
  if(ring===B.ring) return [f.edgeIdx,sec?.edgeIdx ?? -1];
  // Do not project a facade through an L-shaped wing or across a courtyard.
  if(B.holes?.length || !convex(B.ring) || !convex(ring)) return [-1,-1];
  return [matchingEdge(ring,f),sec ? matchingEdge(ring,sec) : -1];
}

export function apartmentProjection(f,secondary) {
  const limit=secondary ? f.sec?.clearM : Math.min(f.frontClearM,f.frontClearL,f.frontClearR);
  return Number.isFinite(limit) ? Math.max(0,Math.min(1.95,limit-0.45)) : 0;
}

// At a true corner the two native frame edges must share a vertex. An
// offset/T-junction may have two road-facing edges but no architectural corner.
export function sharedCornerEnd(f, secondary=false) {
  if (!f?.sec || !f.isCorner) return null;
  const face=secondary?f.sec:f, other=secondary?f:f.sec;
  for(const end of ['a','b']) for(const p of [other.a,other.b]){
    if(Math.hypot(face[end][0]-p[0],face[end][1]-p[1])<=0.19) return end==='a'?'start':'end';
  }
  return null;
}
