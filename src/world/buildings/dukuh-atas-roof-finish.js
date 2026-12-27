// Local provenance from the Dec 8, 2026 OSM snapshot. Each of these exact
// residential ways is tagged building:roof=tile; no tile colour was recorded.
// Source and limitations: docs/research/dukuh-atas-residential-roofs.md.
export const DUKUH_ATAS_TILE_WAYS = Object.freeze([
  'w123620092', 'w123620127', 'w123620197', 'w123620248',
  'w123620254', 'w123620262', 'w123620270',
]);
const tileWays = new Set(DUKUH_ATAS_TILE_WAYS);

export function resolveDukuhAtasTileStyle(record, fallback) {
  if (!tileWays.has(record?.id) || !Number.isFinite(fallback) || record.rf === 2 ||
      record.lm || record.bespoke || record._parcelIsBespoke || record._bespokeParentOwned)
    return fallback;
  // Pitched 6.00 is the seed-varying clay tile recipe; 6.10/18/26 are dark,
  // neutral grey and glazed tile respectively. The flat deck has another
  // surface flag. A mixed kampung recipe does not guarantee tile.
  if (fallback >= 6.0 && fallback <= 6.29) return fallback;
  // Do not claim a source colour: use existing neutral matte tile rather
  // than metal/tarp, retaining broad dark value of the graphite fallback.
  return fallback > 6.48 && fallback <= 6.56 ? 6.10 : 6.18;
}
