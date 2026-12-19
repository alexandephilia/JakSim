/**
 * Compatibility facade forwarding to the modular `src/sim/pedestrian/` engine.
 * Keeps all legacy imports working with zero duplicated simulation logic.
 */
export {
  createPedestrianSystem as createHumanSim,
  createPedestrianSystem,
  ST_INDOOR,
  ST_WALK_SURFACE,
  ST_CROSS_ROAD,
  ST_CLIMB_LINK,
  ST_WAIT_GATE,
  ST_SEATED,
  ST_BOARDING_TRANSIT,
  ST_IN_VEHICLE,
} from './pedestrian/index.js';
