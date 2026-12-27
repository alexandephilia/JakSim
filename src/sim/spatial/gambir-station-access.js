// One surveyed, connected route: two service approaches and the covered passage
// between them. All three OSM ways permit foot traffic and customer vehicles.
// Do not infer a right of way from a nearby building or the service-road class.
const ways = new Set(['w1161060085', 'w974985618', 'w1161060086']);
export function gambirStationRoadAccess(r, mode, purpose = null) {
  if (!ways.has(r?.id)) return null; // existing policies apply to other ways
  if (mode === 'foot') return r.foot === 'yes';
  if (mode === 'motor_vehicle') return r.motor_vehicle === 'customers' && purpose === 'station_customer';
  return false;
}
