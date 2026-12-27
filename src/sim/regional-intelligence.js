// Static city lists are append-only. Capture the boot cursors after both the
// census and navigation have ingested their initial records.
export function createRegionalIntelligence(ctx) {
  const { CITY_INTEL: registry, WORLD_ANCHORS: anchors } = ctx;
  const cursors = new Map();
  function tail(key, list) {
    const start = cursors.get(key) || 0;
    const end = list?.length || 0;
    cursors.set(key, end);
    if (end <= start) return [];
    return list.slice(start);
  }
  const anchorKeys = ['venues', 'interactions', 'halteDecks', 'pklSpots', 'seats', 'bollards', 'walkSurfaces', 'jpoStairs'];
  const worldKeys = ['MODB', 'WORLD_B_EXTRA_BLDG'];
  let treeStart = ctx.TREES?.length || 0;
  for (const key of anchorKeys) cursors.set(key, anchors[key]?.length || 0);
  for (const key of worldKeys) cursors.set(key, ctx[key]?.length || 0);

  return function refreshCityIntelligence(bbox, removed = []) {
    const delta = {};
    for (const key of anchorKeys) delta[key] = tail(key, anchors[key]);
    const buildings = tail('MODB', ctx.MODB);
    const bespokeBuildings = tail('WORLD_B_EXTRA_BLDG', ctx.WORLD_B_EXTRA_BLDG);
    const deckBase = cursors.get('halteDecks') - delta.halteDecks.length;
    const halteDecks = delta.halteDecks.map((d, i) =>
      d && !Number.isInteger(d.deckId) ? { ...d, deckId: deckBase + i } : d);
    const first = registry.items.length;
    registry.ingestWorldVenues(delta.venues);
    registry.ingestInteractions(delta.interactions);
    registry.ingestRegion({
      bbox, buildings, bespokeBuildings, halteDecks, pklSpots: delta.pklSpots,
      parcelStore: ctx.PARCEL_STORE, bespokeIds: ctx.BESPOKE_DET_IDS,
    });
    const addedCount = registry.items.length - first;
    if (addedCount) {
      const ids = Array.from({ length: addedCount }, (_, i) => first + i);
      ctx.populationField.onRegionLoaded();
      ctx.citizenLedger.onRegionLoaded(bbox, ids, { maxSpawn: 0 });
    }
    if (buildings.length || bespokeBuildings.length || removed.length || ctx.TREES?.length > treeStart ||
        anchorKeys.some(key => delta[key].length)) {
      const addedBuildings = buildings.concat(bespokeBuildings);
      const trees = { list: ctx.TREES || [], start: treeStart, culled: ctx.treeWind?.culled, removed };
      ctx.localCrowdNav.syncObstacles({ buildings: addedBuildings, props: delta, trees });
      ctx.navWorld.appendRegion(delta, addedBuildings, trees);
      ctx.navWorld.syncDynamicObstacles?.(true);
      treeStart = trees.list.length;
    }
    return { addedCount };
  };
}
