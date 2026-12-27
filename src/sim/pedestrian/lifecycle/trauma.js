import { WAIT_NONE, HEALTH_CASUALTY, HEALTH_INCAPACITATED, HEALTH_INJURED } from '../../citizen-ledger.js';
import { ST_WALK_SURFACE, ST_WAIT_GATE, ST_BOARDING_TRANSIT } from '../contracts/states.js';

// Release reservations without using the normal seat exit, which would
// teleport a launched citizen back to the bench approach.
export function commitCitizenTrauma(h, mode, eventId, ledger, activities, queue, mobility, events) {
  const casualty = h.healthState === HEALTH_CASUALTY;
  if (casualty || h.healthState===HEALTH_INCAPACITATED || mode === 'ballistic' || mode === 'void_pull' || mode === 'disintegrating') {
    if (h._eventTask) events.releasePed(h);
    if (h.seatRef) activities.releaseSeat(h);
    if (h.st === ST_WAIT_GATE) queue.releasePed(h);
    if (mode === 'absorbed') mobility.releaseRider(h);
    else if (h.st === ST_BOARDING_TRANSIT) mobility.abortBoarding(h);
    h.st = ST_WALK_SURFACE; h.waitReasonCode = WAIT_NONE; h.waitReasonLabel = '';
    h.wpLen = h.wpIdx = 0; h.needsReplan = !casualty;
    h.sit = 0;
  }
  const id = h.citizenId;
  if (!ledger || !(id >= 0) || (!casualty && h.healthState !== HEALTH_INJURED && h.healthState !== HEALTH_INCAPACITATED)) return;
  if (h.healthState > (ledger.healthState?.[id] ?? 0)) ledger.setCitizenHealth?.(id, h.healthState, eventId);
  if (mode === 'disintegrated' && ledger.vaporized) ledger.vaporized[id] = 1;
}
