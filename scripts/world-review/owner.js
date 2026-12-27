// One graph vertex may have several independent pavement patches.
export function ownerKey(surface) {
  if (surface.node == null) return 'e' + surface.edge;
  return 'n' + surface.node + '/' + surface.kind + '/' + (surface.ground ? 'ground' : 'structure');
}
