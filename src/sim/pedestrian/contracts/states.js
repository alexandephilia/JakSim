/**
 * Authoritative Pedestrian Contracts: States, Surface Taxonomy, Prop Sockets,
 * Autonomous Intent Schema & Physical Occupancy Constants.
 *
 * Pure ES Module (zero Three.js, zero side effects). Every subsystem under
 * `src/sim/pedestrian/` imports its shared vocabulary from here.
 */
import {
  SOCKET_HAND_R,
  SOCKET_HAND_L,
  SOCKET_CHEST_SLING,
  SOCKET_SHOULDER_R,
  SOCKET_BACK,
  SOCKET_TWO_HAND_FRONT,
} from '../../human-rig-bat.js';

/* ---- 1) Authoritative 8-State Machine ---- */
export const ST_INDOOR           = 'indoor';
export const ST_WALK_SURFACE     = 'walk_surface';
export const ST_CROSS_ROAD       = 'cross_road';
export const ST_CLIMB_LINK       = 'climb_link';
export const ST_WAIT_GATE        = 'wait_gate';
export const ST_SEATED           = 'seated';
export const ST_BOARDING_TRANSIT = 'boarding_transit';
export const ST_IN_VEHICLE       = 'in_vehicle';

export const VALID_STATES = Object.freeze(new Set([
  ST_INDOOR,
  ST_WALK_SURFACE,
  ST_CROSS_ROAD,
  ST_CLIMB_LINK,
  ST_WAIT_GATE,
  ST_SEATED,
  ST_BOARDING_TRANSIT,
  ST_IN_VEHICLE,
]));

/* ---- 2) Global 128 m Tile NavField Constants & Surface Taxonomy ---- */
export const TILE_SIZE_M   = 128;
export const TILE_CELL_M   = 0.5;
export const TILE_DIM      = TILE_SIZE_M / TILE_CELL_M; // 256
export const TILE_CELLS    = TILE_DIM * TILE_DIM;       // 65536
export const INV_TILE_SIZE = 1 / TILE_SIZE_M;
export const INV_CELL_M    = 1 / TILE_CELL_M;

export const SURF_VOID             = 0;
export const SURF_SOLID            = 1;
export const SURF_FORBIDDEN_BUSWAY = 2;
export const SURF_CARRIAGEWAY      = 3;
export const SURF_SIDEWALK         = 4;
export const SURF_PLAZA            = 5;
export const SURF_PARK             = 6;
export const SURF_GANG_ALLEY       = 7;
export const SURF_CROSSWALK        = 8;
export const SURF_PARKING_WALKWAY  = 9;
export const SURF_STAIR_FLIGHT     = 10;
export const SURF_JPO_DECK         = 11;
export const SURF_HALTE_DECK       = 12;
export const SURF_STATION_PLATFORM = 13;

export const SURF_NAMES = Object.freeze([
  'void', 'solid', 'forbidden_busway', 'carriageway',
  'sidewalk', 'plaza', 'park', 'gang_alley', 'crosswalk',
  'parking_walkway', 'stair_flight', 'jpo_deck', 'halte_deck', 'station_platform',
]);

export function isSurfWalkable(s) { return s >= SURF_SIDEWALK; }
export function isSurfHardBlocked(s) { return s <= SURF_CARRIAGEWAY; }

/* ---- 3) Physical Occupancy & Spatial Continuity Constants ---- */
export const HUMAN_BODY_RADIUS_M    = 0.28;
export const MIN_HUMAN_SEP_M        = 0.56; // 2 * body radius -> strict non-penetration target
export const PENETRATION_THRESH_M   = 0.44; // Hard violation threshold for runtime assertions
export const MAX_STEP_SPEED_MPS     = 4.8;
export const TELEPORT_EPS_M         = 0.55;

/* ---- 4) Autonomous Intent Schema (Zero Decorative Wandering) ---- */
export const INTENT_WORK_COMMUTE   = 'work_commute';
export const INTENT_RETURN_HOME    = 'return_home';
export const INTENT_TRANSIT_TJ     = 'transit_transjakarta';
export const INTENT_TRANSIT_RAIL   = 'transit_rail';
export const INTENT_CROSS_REGION   = 'cross_region_commute';
export const INTENT_DINING_SHOP    = 'dining_and_shopping';
export const INTENT_PARK_REST      = 'park_rest_and_recreation';
export const INTENT_CIVIC_ERRAND   = 'civic_and_worship';
export const INTENT_PARKING_ACCESS = 'vehicle_parking_access';
export const INTENT_EVACUATE       = 'disaster_evacuation';
export const INTENT_RAIN_SHELTER   = 'rain_shelter';

export const VALID_INTENTS = Object.freeze(new Set([
  INTENT_WORK_COMMUTE,
  INTENT_RETURN_HOME,
  INTENT_TRANSIT_TJ,
  INTENT_TRANSIT_RAIL,
  INTENT_CROSS_REGION,
  INTENT_DINING_SHOP,
  INTENT_PARK_REST,
  INTENT_CIVIC_ERRAND,
  INTENT_PARKING_ACCESS,
  INTENT_EVACUATE,
  INTENT_RAIN_SHELTER,
]));

/* ---- 5) Prop Taxonomy & Mandatory Bone Socket Binding (Zero Floating Props!) ---- */
export const PROP_NONE         = 0;
export const PROP_HANDBAG      = 1;
export const PROP_TRAY         = 2;
export const PROP_GUITAR       = 3;
export const PROP_SHOPPING     = 4;
export const PROP_TOTE         = 5;
export const PROP_BRIEFCASE    = 6;
export const PROP_SUITCASE     = 7;
export const PROP_COFFEE       = 8;
export const PROP_PHONE        = 9;
export const PROP_THERMAL      = 10;
export const PROP_PARCEL       = 11;
export const PROP_SLING        = 12; // Crossbody / tas selempang on SOCKET_CHEST_SLING
export const PROP_SHOULDER_BAG = 13; // Over-shoulder work tote / messenger on SOCKET_SHOULDER_R

export const PROP_SOCKET_MAP = Object.freeze({
  [PROP_NONE]:         -1,
  [PROP_HANDBAG]:      SOCKET_HAND_R,
  [PROP_TRAY]:         SOCKET_TWO_HAND_FRONT,
  [PROP_GUITAR]:       SOCKET_CHEST_SLING,
  [PROP_SHOPPING]:     SOCKET_HAND_R,
  [PROP_TOTE]:         SOCKET_HAND_L, // Left hand tote -> frees right hand for coffee/phone/umbrella!
  [PROP_BRIEFCASE]:    SOCKET_HAND_R,
  [PROP_SUITCASE]:     SOCKET_HAND_R,
  [PROP_COFFEE]:       SOCKET_HAND_R,
  [PROP_PHONE]:        SOCKET_HAND_R,
  [PROP_THERMAL]:      SOCKET_HAND_R,
  [PROP_PARCEL]:       SOCKET_TWO_HAND_FRONT,
  [PROP_SLING]:        SOCKET_CHEST_SLING,
  [PROP_SHOULDER_BAG]: SOCKET_SHOULDER_R,
});

export { SOCKET_HAND_R, SOCKET_HAND_L, SOCKET_CHEST_SLING, SOCKET_SHOULDER_R, SOCKET_BACK, SOCKET_TWO_HAND_FRONT };
