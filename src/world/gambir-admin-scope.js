import wards from './data/gambir-admin-wards.json' with { type: 'json' };

// Official DPMPTSP Batas Administrasi Kelurahan DKI Jakarta, ArcGIS layer 85,
// retrieved 2026-12-21; six unsimplified polygons queried with
// UPPER(wadmkc)='GAMBIR', outSR=4326:
// https://gis-dpmptsp.jakarta.go.id/arcgis/rest/services/Hosted/Batas_Administrasi_Kelurahan_DKI_Jakarta/FeatureServer/85
// Both JakSim source atlases use this same META.o metre projection (+Z south).
// This is an administrative gate, never a parcel, land-use, access or spawn permit.
export const GAMBIR_ATLAS_ORIGIN = Object.freeze([106.82752125,-6.1836195,110672.31793973382,110574]);

const BAND = 128;
const EPS = 1e-7; // metres; numeric boundary tolerance only
const freshBox = () => [Infinity,Infinity,-Infinity,-Infinity];
function grow(b,x,z) {
  b[0]=Math.min(b[0],x); b[1]=Math.min(b[1],z);
  b[2]=Math.max(b[2],x); b[3]=Math.max(b[3],z);
}
function inBox(x,z,b) {
  return x>=b[0]-EPS && x<=b[2]+EPS && z>=b[1]-EPS && z<=b[3]+EPS;
}

// Index once by z stripes. Only edges capable of crossing the query's ray are
// inspected. Holes share parity with the outer ring; multipolygon parts are ORed.
export function createGambirWardLookup(features) {
  const polygons=[], extent=freshBox();
  const [lon0,lat0,kx,kz]=GAMBIR_ATLAS_ORIGIN;
  // A point on a shared ward edge belongs to the lowest official fid.
  for (const feature of [...features].sort((a,b)=>a.properties.fid-b.properties.fid)) {
    const {geometry,properties}=feature;
    const parts=geometry.type==='MultiPolygon'?geometry.coordinates:[geometry.coordinates];
    if (geometry.type!=='Polygon' && geometry.type!=='MultiPolygon') throw new TypeError('Expected administrative polygons');
    for (const rings of parts) {
      const box=freshBox(), bands=new Map();
      for (const ring of rings) {
        let ax=(ring[ring.length-1][0]-lon0)*kx, az=(lat0-ring[ring.length-1][1])*kz;
        for (const [lon,lat] of ring) {
          const bx=(lon-lon0)*kx, bz=(lat0-lat)*kz;
          grow(box,bx,bz); grow(extent,bx,bz);
          if (ax!==bx || az!==bz) {
            const dx=bx-ax,dz=bz-az, edge=[ax,az,bx,bz,dx,dz,Math.hypot(dx,dz)];
            const first=Math.floor((Math.min(az,bz)-EPS)/BAND), last=Math.floor((Math.max(az,bz)+EPS)/BAND);
            for (let k=first;k<=last;k++) {
              if (!bands.has(k)) bands.set(k,[]);
              bands.get(k).push(edge);
            }
          }
          ax=bx; az=bz;
        }
      }
      polygons.push({name:properties.wadmkd,box,bands});
    }
  }
  return function resolveWard(x,z) {
    if (!Number.isFinite(x) || !Number.isFinite(z) || !inBox(x,z,extent)) return null;
    const band=Math.floor(z/BAND);
    for (const polygon of polygons) {
      if (!inBox(x,z,polygon.box)) continue;
      const edges=polygon.bands.get(band);
      if (!edges) continue;
      let inside=false;
      for (const [ax,az,bx,bz,dx,dz,length] of edges) {
        const cross=(x-ax)*dz-(z-az)*dx;
        if (Math.abs(cross)<=EPS*length && x>=Math.min(ax,bx)-EPS && x<=Math.max(ax,bx)+EPS &&
          z>=Math.min(az,bz)-EPS && z<=Math.max(az,bz)+EPS) return polygon.name;
        if ((az>z)!==(bz>z) && (dz>0 ? cross<0 : cross>0)) inside=!inside;
      }
      if (inside) return polygon.name;
    }
    return null;
  };
}

export const getGambirWard = createGambirWardLookup(wards.features);
export function inGambirAdmin(x,z) { return getGambirWard(x,z)!==null; }
