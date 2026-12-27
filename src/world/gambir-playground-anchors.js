// OpenStreetMap Java snapshot 2026-12-08, tagged playground nodes in the complete-ways Gambir extract.
// These are facility anchors, not a survey of individual swing/slide designs. Membership is tested against the live parcel.
import {GAMBIR_ATLAS_ORIGIN} from './gambir-admin-scope.js';
const [lon0,lat0,kx,kz]=GAMBIR_ATLAS_ORIGIN;
export const PLAYGROUND_NODES=[
  ['n6185895585',106.8119522,-6.1789873],['n6187462996',106.8181623,-6.1623771],
  ['n6202778188',106.8102594,-6.1779616],['n6202778586',106.8085776,-6.1765317],
  ['n6221279186',106.8086240,-6.1754272],['n6222831285',106.8148022,-6.1769137],
  ['n10915460971',106.8257879,-6.1784762],['n13726446237',106.8320444,-6.1707410],
].map(([id,lon,lat])=>({id,x:(lon-lon0)*kx,z:(lat0-lat)*kz}));
const owners=new Map([['w28932377','n6185895585'],['w496643324','n6222831285']]);
export function curatedGambirPlayground(way){
  const p=PLAYGROUND_NODES.find(n=>n.id===owners.get(way));
  return p?[p.x,p.z]:null;
}
