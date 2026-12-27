// A median link may also carry a cross street. Only approaches that
// actually lead back to their opposite carriageway inherit the U-turn.
export function entersUTurn(from,to){
  return !!to && (from?.uTurn===to || !!to._isUTurnLink &&
    (!to._uTurnApproaches || to._uTurnApproaches.has(from)));
}
