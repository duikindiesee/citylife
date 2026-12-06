// Browser runtime for the colony: fixed-timestep sim loop + planet renderer + camera presets.
import { COLONY } from "./config";
import { CELL_SIZE } from "./scale";
import {
  MAX_LOCOMOTION_DT,
  advanceSprintCharge,
  advanceWalkRampMps,
  isSprinting,
  rampedGroundSpeedCellsPerSec,
} from "./playerSpeed";
import {
  cameraYawToWireHeading,
  wireHeadingToCameraYaw,
} from "./playerOrientation";
import { ColonySim } from "./sim";
import {
  PlanetRenderer,
  type CameraPreset,
  type ViewMode,
  type AvatarView,
} from "./render/R3FPlanetRenderer";
import { Biome, type Terrain } from "./terrain";
import {
  autoGrow,
  freeLabour,
  housingCapacity,
  wateredFraction,
  provisionedFraction,
  housingTierCounts,
  healthFraction,
  cultureFraction,
  colonyLiveability,
  surveyAvailable,
  tradeExportRate,
  cultureFuelFactor,
  courierAvailable,
  colonyHeadlines,
  inBrownout,
  pollutedFraction,
  commute,
  maintenanceStatus,
  storageStatus,
  incidentStatus,
  levyStatus,
  feverStatus,
  housewaresFraction,
  unrestStatus,
  wageStatus,
  feastStatus,
  callFeast,
  liaisonStatus,
  fulfillRequest,
  spireStatus,
  fundSpireStage,
  pillarStatus,
  fundIronworkStage,
  frontStatus,
  foundersStatus,
  importStatus,
  solaceStatus,
  arrearsStatus,
  rosterStatus,
  departureStatus,
  educationStatus,
  prosperityStatus,
  turbinePower,
  waterStatus,
  toolStatus,
  seedStatus,
  confidenceStatus,
  birthStatus,
  footprintStatus,
  veinStatus,
  calendarStatus,
  seasonStatus,
  ledgerStatus,
  rimfishStatus,
  driedFishStatus,
  duskcapStatus,
  bathhouseStatus,
  libraryStatus,
  wasteStatus,
  securityStatus,
  dietVarietyStatus,
  labourStatus,
  planterStatus,
  stallStatus,
  galleryStatus,
  porterStatus,
  avatarStatus,
  fireStatus,
  reclaimStatus,
  festivalStatus,
  reserveParcelLand,
  mergeAvenue,
  type ImportGood,
} from "./build";
import {
  registerSettler as kookerRegister,
  generateName as randomSettlerName,
  type KookerCard,
} from "./kooker";
import { addSettler, saveColony, restoreColony, clearColony } from "./settlers";
import {
  walletDeposits,
  walletCount,
  balance as ledgerBalance,
  post as ledgerPost,
  CURRENCY,
} from "./ledger";
import { plotPriceKook, kookToZar, starterDeposit } from "./land";
import { hasStoredCar, loadCar, saveCar } from "./car/garageStore";
import { resolveOwnedCar } from "./car/ownedCar";
import { serverVehicleKeyOf } from "./car/carAcquisition";
import {
  stepOwnedDrive,
  inspectFootprint,
  type OwnedDrivePose,
  type OwnedDriveInput,
} from "./car/ownedDriving";
import {
  PAINT_PALETTES,
  defaultCarSpec,
  type PaintChannel,
  type CarStatVector,
  type CarSpec,
} from "./car/carSpec";
import {
  CAR_PARTS,
  validCarParts,
  deriveStats,
  type CarPartKind,
  type CarSocket,
} from "./car/carParts";
import {
  ownsCarPart,
  ownedCarParts,
  ownCarPart,
  unownCarPart,
} from "./car/carStore";
import { CAR_SHOP_ACCOUNT } from "./car/carShop";
import {
  loadCarPartMarket,
  saveCarPartMarket,
  addCarPartListing,
  removeCarPartListing,
  findCarPartListing,
  carPartListingId,
} from "./bot/carPartMarket";
import { MockBackend, type CityLifeBackend, type Decision } from "./backend";
import {
  generateHousehold,
  type Household,
  type HouseholdOverrides,
} from "./newcomers";
import {
  RoadMask,
  useRoadNetwork,
  type RoadTile,
} from "./stores/useRoadNetwork";
import { spawnCitizenSubUser, splitName } from "./bot/citizenSpawn";
import {
  BotService,
  defaultBotAdapter,
  resolveBotAdapter,
  type Bot,
} from "./bots";
import { makeCityPlan, type CityPlan, type Plot } from "./cityPlan";
import { CitizenRoster, type CitizenPublic } from "./bot/citizenRoster";
import { firstPersonView, type FirstPersonView } from "./bot/firstPersonView";
import {
  canonicalSolClock,
  MINUTES_PER_SOL,
  MS_PER_SOL,
  solMinutesSinceEpoch,
  solMinutesFracSinceEpoch,
  solsSinceEpoch,
} from "./sol";
import {
  MultiplayerClient,
  type RemoteRacer,
  type PartyRaceState,
  type PartyRaceCheckpoint,
} from "./multiplayer/multiplayerClient";
import {
  extractAuthoritativeNeighbourhoodKeys,
  validateAuthoritativeStarterManifest,
  type RemoteStarterCatalogueManifest,
} from "./worldLayoutBoot";
import type { AuthClient } from "./authClient";
import { setSolDebugOffsetMs, solNowMs } from "./solRuntimeClock";
import {
  aimBugCaptureDraft,
  attachBugCaptureScreenshot,
  bugCameraPoseFromWorld,
  commitBugCapture,
  openBugCaptureDraft,
  type BugCaptureContext,
} from "./bug/bugCapture";
import type { SpatialLocation } from "./spatial/spatialLocation";
import {
  makeNeighborhood,
  makeNeighborhoodAt,
  findSatelliteAnchors,
  defaultBlueprint,
  retargetParcelAccess,
  streetDoorDir,
  type Neighborhood,
  type Lot,
  GRAND,
  ESTATE,
  BIG,
  COMPACT,
  createDynamicPlot,
} from "./neighborhood";
import {
  validateBlueprint,
  parseBlueprint,
  blueprintToScript,
  FURNITURE_ITEM_CAP,
  type ParsedBlueprint,
} from "./blueprintScript";
import {
  placeItemAt,
  freeItemCell,
  moveItem,
  rotateItem,
  removeItem,
  moveItemStorey,
} from "./builder/blueprintEdit";
import {
  loadBlueprintsLocal,
  saveBlueprintLocal,
  saveBlueprintBackend,
  fetchBlueprintsBackend,
  mergeBlueprints,
} from "./bot/blueprintStore";
import { selfDesign, type SelfDesignResult } from "./builder/selfDesign";
import {
  dreamBrief,
  negotiate,
  briefToBlueprint,
  seededBudget,
  VIW_SEED,
  type NegotiationSession,
} from "./builder/negotiation";
import {
  createProfile,
  addPost,
  type KbProfile,
  type PostKind,
} from "./social/kookerbook";
import {
  loadKookerbookLocal,
  saveProfileLocal,
  saveProfileBackend,
  fetchKookerbookBackend,
  mergeKookerbook,
} from "./bot/kookerbookStore";
import {
  getLedgerSync,
  type LedgerMove,
  type SyncStatus,
} from "./bot/ledgerSync";
import {
  checkNeighbourhoodAccess,
  defaultAccessDeps,
  neighbourhoodKeyForLot,
  type AccessDecision,
  type NeighbourhoodAccessDeps,
} from "./bot/neighbourhoodAccess";
import {
  isHomeOwned,
  layoutRevisionsMatch,
  type HomeTruth,
} from "./home/starterProperty";
import { homeTargetCell } from "./home/driveHome";
import { furniturePriceK, FURNITURE_SHOP_ACCOUNT } from "./furnitureShop";
import type { FurnitureKind } from "./furniture";
import {
  ownedFurnitureId,
  ownedBy,
  recordOwnedLocal,
  saveInventoryBackend,
  nextPurchaseSeq,
  loadInventoryLocal,
  removeOwned,
  saveInventoryLocal,
} from "./bot/furnitureStore";
import {
  loadMarketLocal,
  saveMarketLocal,
  addListing,
  removeListing,
  allListings,
  saveMarketBackend,
  type FurnitureListing,
} from "./bot/furnitureMarket";
import {
  makeCommercialDistrict,
  type CommercialDistrict,
  type GaragePad,
  type ShopKind,
  type ShopParcel,
} from "./commerce/district";
import { makeBusRoute, type BusRoute } from "./transit/busRoute";
import {
  createTransitCorridorPathfinder,
  computeTransitCorridorPavingCells,
  extractPlacementsConstraints,
} from "./transit/transitCorridor";
import {
  findDepotSite,
  depotLayout,
  type DepotSite,
  type DepotLayout,
} from "./transit/busDepot";
import {
  deriveTransitMaterialization,
  createDepotTerrainFacade,
} from "./transit/deriveTransitMaterialization";
import {
  CANONICAL_TRANSIT_SCHEMA_VERSION,
  CANONICAL_TRANSIT_GEOMETRY_CAPABILITY,
  type CanonicalTransitAuthority,
} from "./transit/canonicalTransit";
import {
  makeFleet,
  stepFleet,
  makeFleetGeometry,
  busPose,
  type BusFleet,
  type FleetGeometry,
  type FleetPaths,
  type BusPose,
} from "./transit/busFleet";
import { buildPath, busLoopPath, smoothOpen } from "./transit/path";
import {
  busStopAnchors as computeBusStopAnchors,
  type BusStopAnchor,
} from "./transit/busStopAnchor";
import type { RoadWay } from "./render/roadRibbon";
import { isPointOnRoadSurface } from "./render/roadSurface";
import { conservativeRoadRibbonBlockedCells } from "./placementValidation";
import { findJunctionZones } from "./render/roadJunctions";
import { attachCapPolys } from "./render/junctionCap";
import { nearPoly } from "./render/geom2d";
import {
  barStoolGridPositions,
  junctionZonesToPads,
  surveyVenuePlacements,
  venueRoadBlockedCells,
} from "./render/venuePlacement";
import {
  buildGarageAnchorShellModel,
  isPointInGarageVicinity,
  localFromGridCoordinates,
  isPointInsideGarageObstacle,
  isPointInDrivableSurface,
  isPointInWalkableSurface,
  isCarFootprintClearOfGarageObstacles,
  type GarageAnchorShellModel,
} from "./render/garageAnchorShell";
import { cellOk, leastCostPath, roadCellOk, type Cell } from "./pathfind";
import { roadComponents } from "./roadConnectivity";
import {
  createWorldFrameRegistry,
  createWorldSurvey,
  type SpatialFrame,
  type SpatialPortal,
  type WorldSurveyRegistry,
} from "./worldSurvey";
import {
  resolvePresenceReadout,
  type PresenceReadout,
  type PresenceRecord,
} from "./spatial/presenceReadout";
import { surfacePresenceRecords } from "./spatial/presenceRecords";
import {
  applyWorldLayoutDocument,
  captureWorldLayoutDocument as captureRuntimeWorldLayout,
  importLegacyWorldLayoutDocument,
  terrainEditsFromLandscapeOffsets,
  zonedPlacementFromParcel,
  type HydratedWorldLayout,
  type RuntimeRoadCell,
  type RuntimeZonedPlacement,
} from "./spatial/worldLayoutAdapter";
import {
  createWorldLayoutDocument,
  parseWorldLayoutDocument,
  serializeWorldLayoutDocument,
  worldLayoutRevisionId,
  type WorldLayoutDocument,
  type WorldLayoutNetwork,
  type WorldLayoutNetworkMode,
  type WorldLayoutReservation,
  type WorldLayoutRoad,
  type WorldLayoutTerrainEdit,
  type WorldLayoutWay,
  type WorldLayoutZone,
  type WorldLayoutZoneKind,
  type WorldLayoutDocumentInput,
} from "./spatial/worldLayoutDocument";
// ARCADE.2A — append the governed-plot Gamehouse venue (frames + inverse enter/exit door portals +
// cabinet) to the seed world layout so its portals live in the runtime portal lifecycle, not test-only.
import {
  withGamehousePortal,
  resolveGamehousePortalSite,
  GamehousePortalError,
} from "./spatial/gamehousePortal";
import { GAMEHOUSE_LOCAL_ID } from "./spatial/gamehouseInterior";
import {
  withKookerHqPortal,
  KookerHqPortalError,
  type KookerHqSiteSurvey,
} from "./spatial/kookerHqPortal";
import { KOOKER_HQ_LOCAL_ID } from "./spatial/kookerHqInterior";
import { createPlacementContext } from "./placement/runtimeContext";
import {
  ROAD_PLACEABLES,
  zonedPlotDefinition,
  type PlaceableDefinition,
  type PlacementZone,
  type ZonedPlotSize,
} from "./placement/placeableCatalog";
import {
  surveyPlacement,
  surveyRoadStroke,
  surveyZonedPlot as runZonedPlotSurvey,
  type PlacementCommitResult,
  type PlacementFailure,
  type PlacementSurveyResult,
} from "./placement/surveyPlacement";
import {
  createRadio,
  tuneTo,
  toggleOn as radioToggleOn,
  toggleMuted as radioToggleMuted,
  spinHouseAd,
  type RadioState,
} from "./radio";
import {
  buildShareCard,
  headlineFor,
  shareStats,
  siteLabel,
  DEFAULT_TAGLINE,
  CARD_ID,
  type CardFormat,
} from "./social/shareCard";
import { commercialFrontageExclusion, makeRaceTrack } from "./racing/track";
import {
  newRaceState,
  stepRace,
  type RaceInput,
  type RaceMode,
  type RaceState,
} from "./racing/race";

// Spec 078 — Joe the Crab, the founding resident. Fixed id + birth stamp + house so he is deterministic,
// always present from sol zero, and survives reloads with no new save format. His house is an authored 077
// blueprint (a sea-facing patio cottage — his "city desk" by the water), reserved on the shore-most plot.
const JOE_ID = "citizen_joe";
const JOE_BORN_MS = 0;
const JACK_ID = "citizen_jack";
// Phase-1 S1 — the night-meetup friend: a fixed, public-safe NPC pinned at the hilltop Rally Point so
// that two players are present and the meetup completes. Not a backend identity leak; just a
// deterministic in-world citizen (ultimately stands in for the brother you drive out to meet at night).
const RALLY_FRIEND_ID = "citizen_rally_friend";
// KOOKER, the Builder of the Kookerverse (founder two): owner of the build trade. Players see "KOOKER"
// (the displayName/alias below); the internal id keeps its legacy value "citizen_viw" because the ledger
// accounts (citizen:citizen_viw) and the kooker-web OTA mission (079) reference the builder by THIS id —
// renaming the value would orphan existing ledger entries + the OTA hook. The VIW_* constant names are
// kept as that stable id; the player-facing identity is KOOKER everywhere.
export const VIW_ID = "citizen_viw"; // the Builder's stable id (player-facing name is KOOKER)

// Founder houses are authored ONCE with the front (street/door) on the y:0 edge and mirrored
// vertically for a south street — the defaultBlueprint trick — so the crafted home always faces
// the spine whichever side of the street the founder's plot lands on.
type FounderRoom = {
  kind: string;
  x: number;
  y: number;
  w: number;
  d: number;
  win: 0 | 1;
};
export function founderBlueprint(
  w: number,
  d: number,
  wallH: number,
  doorDir: "n" | "s",
  rooms: FounderRoom[],
): string {
  const placed =
    doorDir === "s" ? rooms.map((r) => ({ ...r, y: d - (r.y + r.d) })) : rooms;
  const roomStr = placed.map(
    (r) =>
      `room{kind:${r.kind} x:${r.x} y:${r.y} w:${r.w} d:${r.d} win:${r.win}}`,
  );
  return `house{w:${w} d:${d} wallH:${wallH} door:${doorDir}} ${roomStr.join(" ")}`;
}
/** Joe's sea-facing cottage, re-authored for his GRAND waterfront plot (spec 084 S6): a wide sea
 *  deck the door opens through, the city desk hall, a bedroom and a corner plunge pool. */
export function joeBlueprint(doorDir: "n" | "s"): string {
  return founderBlueprint(10, 8, 2, doorDir, [
    { kind: "patio", x: 0, y: 0, w: 10, d: 3, win: 0 },
    { kind: "living", x: 0, y: 3, w: 6, d: 5, win: 1 },
    { kind: "bedroom", x: 6, y: 3, w: 4, d: 3, win: 1 },
    { kind: "pool", x: 6, y: 6, w: 4, d: 2, win: 0 },
  ]);
}
/** Spec 084 S2 — a stored blueprint may only restore onto a FOUNDER plot when it belongs to that
 *  founder. A stale or foreign entry (an old save, a renamed lot, tampered storage) must never
 *  clobber a crafted founder house — Joe's cottage previously survived restore by ordering luck. */
export function canRestoreBlueprint(
  lot: Pick<Lot, "reservedFor">,
  citizenId: string,
): boolean {
  return !lot.reservedFor || lot.reservedFor === citizenId;
}

/** Viw's crewhouse (spec 084 S6) — the workbench hall fills the front band, the crew garage, bunk
 *  room and timber-yard patio sit behind. The door is fixed EAST: the builder's own house exercises
 *  the spec-084 S2 side-walkway contract on every single boot, so a regression can't hide. */
export const VIW_BLUEPRINT =
  "house{w:8 d:7 wallH:2 door:e} room{kind:living x:0 y:0 w:8 d:5 win:1} room{kind:garage x:0 y:5 w:3 d:2 win:0} room{kind:bedroom x:3 y:5 w:2 d:2 win:1} room{kind:patio x:5 y:5 w:3 d:2 win:0}";

const BIOME_LABEL: Record<number, string> = {
  [Biome.Ocean]: "Ocean",
  [Biome.Shallows]: "Shallows",
  [Biome.Beach]: "Crystal shore",
  [Biome.Plains]: "Fungal plains",
  [Biome.Forest]: "Violet forest",
  [Biome.Highland]: "Ochre highland",
  [Biome.Mountain]: "Grey mountains",
  [Biome.Peak]: "Crystal peaks",
  [Biome.River]: "Riverside",
};

export interface FirstPersonDemoEvidence {
  citizenId: string;
  citizenName: string;
  position: { x: number; y: number };
  heading: number;
  lookPitch: number;
  action: string | null;
  guidedTarget: {
    label: string;
    x: number;
    y: number;
    remainingDistance: number;
    nextWaypoint?: { x: number; y: number };
  } | null;
  blockedReason: string | null;
  clockLabel: string;
  hudLines: string[];
}

export interface FirstPersonDemoCapture {
  evidence: FirstPersonDemoEvidence;
  /** Browser-only PNG data URL when the renderer is mounted; null in headless tests. */
  pngDataUrl: string | null;
}

export type FirstPersonMouseSensitivity = "low" | "normal" | "high";

function roundTo(n: number, places = 2): number {
  return Number(n.toFixed(places));
}

function formatDistanceLabel(distance: number): string {
  return `${distance} ${distance === 1 ? "unit" : "units"} away`;
}

export interface ColonyUiState {
  running: boolean;
  paused: boolean;
  speed: number;
  clock: {
    day: number;
    hour: number;
    minute: number;
    isDay: boolean;
    sol: number;
  };
  power: {
    solarW: number;
    loadW: number;
    batteryWh: number;
    batteryCapWh: number;
    pct: number;
    brownout: boolean;
    windW: number;
  };
  colonists: number;
  colony: {
    treasury: number;
    materials: number;
    components: number;
    food: number;
    reels: number;
    fibre: number;
    linen: number;
    folios: number;
    skilled: number;
    freeLabour: number;
    capacity: number;
    watered: number;
    provisioned: number;
    health: number;
    culture: number;
    cultureFuelled: boolean;
    liveability: number;
    smog: number;
    commute: { demand: number; capacity: number; congested: boolean };
    maintenance: { worst: number; needing: number; sheds: number };
    storage: { fill: number; full: boolean; tightest: string };
    incidents: { active: number; capacity: number };
    levy: { active: boolean; rate: "low" | "normal" | "high" };
    wage: {
      active: boolean;
      rate: "low" | "standard" | "generous";
      payroll: number;
    };
    feast: { active: boolean; daysLeft: number; canCall: boolean };
    liaison: {
      active: boolean;
      standing: number;
      request: { good: string; amount: number; daysLeft: number } | null;
      canFulfil: boolean;
    };
    spire: {
      stage: number;
      total: number;
      progress: number;
      building: boolean;
      complete: boolean;
    };
    pillar: {
      stage: number;
      total: number;
      progress: number;
      building: boolean;
      complete: boolean;
      retuneTonight: boolean;
    };
    front: {
      timerDays: number;
      incoming: boolean;
      braced: boolean;
      watching: boolean;
      established: boolean;
    };
    founders: {
      active: boolean;
      seated: number;
      notable: { name: string; role: string } | null;
    };
    imports: {
      active: boolean;
      order: ImportGood | null;
      perDay: number;
      dailySpend: number;
    };
    solace: { coverage: number; shrines: number };
    education: { coverage: number; schools: number };
    prosperity: {
      active: boolean;
      score: number;
      rank: number;
      rankName: string;
      recognised: boolean;
    };
    water: { stored: number; cap: number; cisterns: number; dry: boolean };
    tools: { stored: number; cap: number; cribs: number; short: boolean };
    seed: { stored: number; cap: number; lofts: number; short: boolean };
    arrears: {
      office: boolean;
      debt: number;
      ceiling: number;
      strain: boolean;
      unmanaged: boolean;
    };
    roster: { active: boolean; mode: "essentials" | "balanced" | "industry" };
    departures: { pressure: number; atRisk: boolean; cause: string };
    confidence: {
      confidence: number;
      factor: number;
      slowed: boolean;
      halted: boolean;
    };
    births: { children: number; homes: number; growing: boolean };
    footprint: {
      radius: number;
      claims: number;
      maxClaims: number;
      progress: number;
      camp: boolean;
      atEdge: boolean;
    };
    veins: { mines: number; poorest: number };
    calendar: {
      year: number;
      month: number;
      monthsToFounders: number;
      office: boolean;
    };
    season: {
      name: string;
      modifier: number;
      solarModifier: number;
      active: boolean;
    };
    ledger: {
      ageYears: number;
      onset: number;
      turning: boolean;
      lastPassings: number;
      hall: boolean;
    };
    rimfish: { stock: number; docks: number; varied: boolean };
    driedFish: { stock: number; cap: number; racks: number };
    duskcap: { stock: number; cellars: number };
    bathhouse: {
      hygiene: number;
      baths: number;
      drawBonus: number;
      climbBonus: number;
    };
    library: { libraries: number; lending: boolean; foliosPerDay: number };
    waste: { level: number; posts: number; harmful: boolean; fevered: boolean };
    security: {
      active: boolean;
      lossPerDay: number;
      nooks: number;
      guarded: boolean;
    };
    labour: {
      active: boolean;
      unemployment: number;
      covered: number;
      penalty: number;
      dragging: boolean;
    };
    planters: { squares: number; blooming: number };
    stalls: { stalls: number; open: boolean; coinPerDay: number };
    gallery: { galleries: number; open: boolean; coinPerDay: number };
    porter: { sheds: number; working: boolean; porters: number };
    avatar: { foundries: number; staffed: boolean; capacity: number };
    fire: { posts: number; active: number; risk: number; watered: boolean };
    reclaim: { plants: number; perDay: number; active: boolean };
    festival: {
      board: boolean;
      cheerDays: number;
      bonus: number;
      active: boolean;
    };
    diet: {
      counters: number;
      covered: number;
      served: number;
      standing: number;
      share: number;
      varied: boolean;
      bonus: number;
    };
    fever: { level: number; contained: boolean };
    housewares: number;
    order: { unrest: number; warded: boolean };
    surveyed: boolean;
    trade: number;
    tiers: [number, number, number];
    buildings: number;
    building: number;
    load: number;
    jobs: number;
    employed: number;
    pollution: number;
  };
  settlers: { count: number; recent: { id: number; name: string }[] };
  bank: {
    scope: "city" | "player";
    currency: string;
    deposits: number;
    depositsZar: number;
    accounts: number;
    landOffice: number;
    recent: { id: number; memo: string }[];
    sync: { pending: number; synced: number; lastError: string | null };
  };
  border: {
    households: Household[];
    bots: Bot[];
    botSource: string;
    plots: Plot[];
  };
  citizens: {
    count: number;
    awake: number;
    list: CitizenPublic[];
    wallets: Record<string, number>;
  };
  firstPerson: {
    active: boolean;
    citizenId: string | null;
    citizenName: string | null;
    operatorCitizenId: string | null;
    /** Step-in choices allowed for this session. Operators/admins get every citizen; CITYLIFE_PLAYER gets only their own. */
    stepInCitizenIds: string[];
    view: FirstPersonView | null;
    lookPitch: number;
    mouseSensitivity: FirstPersonMouseSensitivity;
    sprintCharge: number;
    guidedTarget: {
      label: string;
      x: number;
      y: number;
      remainingDistance: number;
      nextWaypoint?: { x: number; y: number };
    } | null;
    blockedReason: string | null;
    narration: string | null;
    narrating: boolean;
    /** BUS.BOARD.PLAYER.1 / BUS.STOP.WAIT.1 — nearest bus stop card details when near stop pole */
    busStop?: {
      stopIndex: number;
      stopName: string;
      furnitureXY: { x: number; y: number };
      distance: number;
      isNearPole: boolean;
      canBoard: boolean;
      boardUnavailableReason: string | null;
      dwellingBusId: number | null;
      isWaiting: boolean;
    } | null;
  };
  race: {
    mode: RaceMode;
    available: boolean;
    countdownMs: number;
    timeMs: number;
    finishedMs: number | null;
    bestMs: number | null;
    checkpoint: number;
    checkpoints: number;
    offTrack: boolean;
  };
  // Spec 096 — the signed-in player's car + its catalog (mount toggles). null when no operator is set.
  garage: {
    carName: string;
    walletK: number;
    /** Spec 096 — a single 0..100 headline build rating (50 = stock); rises as performance parts go on. */
    tunePoints: number;
    stats: {
      topSpeed: number;
      acceleration: number;
      grip: number;
      braking: number;
    };
    parts: {
      kind: string;
      label: string;
      socket: string;
      category: "performance" | "cosmetic";
      cost: number;
      mounted: boolean;
      owned: boolean;
      /** Spec 096 — what fitting this part does to handling, as short up/down badges (empty = cosmetic). */
      effects: { label: string; up: boolean }[];
    }[];
    // Spec 096 F — the bonnet: open it to reveal the engine bay, each socket with its install state.
    bonnetOpen: boolean;
    engineBay: {
      socket: string;
      label: string;
      /** occupied = a part is fitted; installable = empty and a fitting part is owned; empty = none owned. */
      state: "occupied" | "installable" | "empty";
      mounted: { kind: string; label: string } | null;
      parts: {
        kind: string;
        label: string;
        category: "performance" | "cosmetic";
        cost: number;
        owned: boolean;
        effects: { label: string; up: boolean }[];
      }[];
    }[];
    // Spec 096 G — the Kookerbook car-part classifieds board (public listings, city coin).
    market: {
      id: string;
      kind: string;
      label: string;
      price: number;
      sellerName: string;
      mine: boolean;
    }[];
    // Spec 096 H — the car's paint: each repaintable channel, its current colour and the palette options.
    paint: {
      channel: "body" | "cabin" | "accent";
      label: string;
      current: number;
      options: number[];
    }[];
  } | null;
  // Spec 097 R4 — live presence at the hilltop Rally Point (the race rendezvous); null if no rally.
  rally: {
    x: number;
    y: number;
    present: number;
    ready: boolean;
    presentCitizens: { id: string; displayName: string }[];
  } | null;
  neighborhood: {
    lots: {
      id: string;
      built: boolean;
      owner: string | null;
      ownerId: string | null;
      occupied: boolean;
      reserved: boolean;
      price: number | null;
      priceZar: number | null;
      neighbourhoodKey: string | null;
    }[];
    free: number;
    built: number;
    houseCost: number;
    canAfford: boolean;
    buildHint: string;
  };
  commerce: {
    plots: number;
    free: number;
    byKind: { kiosk: number; store: number; showroom: number };
    canClaim: boolean;
    cheapest: { kind: ShopKind; price: number } | null;
    parcels: {
      id: string;
      kind: ShopKind;
      price: number;
      priceZar: number;
      built: boolean;
      owner: string | null;
    }[];
  };
  radio: RadioState;
  courier: { on: boolean; headline: string }; // spec 016 — the colony's own news, when a Broadcast Mast is up
  tv: boolean;
  zonesVisible: boolean;
  name: string;
  biome: string;
  view: ViewMode;
  preset: CameraPreset;
}

/** Spec 149 — camera yaw (three.js Y euler) that points the fp camera standing at `from` toward
 *  `to`, both in GRID coords (world x = grid x, world z = grid y; camera forward is (-sin, -cos)). */
function cameraYawToward(
  from: { x: number; y: number },
  to: { x: number; y: number },
): number {
  return Math.atan2(-(to.x - from.x), -(to.y - from.y));
}

type RuntimeLayoutZone = Readonly<{
  id: string;
  kind: WorldLayoutZoneKind;
}>;

type RuntimeNetworkHop = Readonly<{
  edgeId: string;
  toNodeId: string;
  modes: readonly WorldLayoutNetworkMode[];
}>;

interface RuntimeNetworkGraph {
  readonly modes: ReadonlySet<WorldLayoutNetworkMode>;
  readonly nodeIds: ReadonlySet<string>;
  readonly adjacency: ReadonlyMap<string, readonly RuntimeNetworkHop[]>;
}

interface MaterializedLayoutAuthority {
  readonly zones: readonly WorldLayoutZone[];
  readonly reservations: readonly WorldLayoutReservation[];
  readonly networks: readonly WorldLayoutNetwork[];
  readonly zonesByCell: ReadonlyMap<string, readonly RuntimeLayoutZone[]>;
  readonly reservationIdsByCell: ReadonlyMap<string, readonly string[]>;
  readonly networkGraphs: ReadonlyMap<string, RuntimeNetworkGraph>;
}

interface MaterializedTerrainAuthority {
  readonly elevation: Float32Array;
  readonly biome: Uint8Array;
  readonly water: Uint8Array;
  readonly buildability: Uint8Array;
  readonly distanceToWater: Int32Array;
}

function compareCodeUnits(left: string, right: string): number {
  return left < right ? -1 : left > right ? 1 : 0;
}

export class WorldLayoutPreflightError extends Error {
  constructor(
    readonly placementId: string | null,
    readonly evidence: readonly string[],
    message: string,
  ) {
    super(message);
    this.name = "WorldLayoutPreflightError";
  }
}

export class ColonyRuntime {
  /** Spec 180 stays opt-in until the starter garage-first slice is accepted. */
  static readonly STARTER_GARAGE_FIRST = false;
  readonly sim: ColonySim;
  private renderer: PlanetRenderer | null = null;
  private raf = 0;
  private lastFrame = 0;
  private lastUi = 0;
  private accumulator = 0;
  private speed = 1;
  private paused = false;
  private running = false;
  private view: ViewMode = "biome";
  private preset: CameraPreset = "district";
  private listeners = new Set<() => void>();
  // The forkable backend boundary — mock for dev, the real portable citylife-backend later.
  private backend: CityLifeBackend = new MockBackend(
    (Date.now() & 0x7fffffff) >>> 0,
  );
  // Newcomer bots: REAL Hermes replies via kooker inference when VITE_CITYLIFE_PAT is set, else mock.
  private botService = new BotService(defaultBotAdapter());
  // Spec 074 — registry of named citizens (each is the lead of an approved household, allocated to a plot,
  // and the eventual owner of their own Hermes pod). Public-safe slice of this is exposed through uiState.
  private citizens = new CitizenRoster();
  // The surveyed city plan the Border Patrol bot uses to allocate plots.
  private cityPlan!: CityPlan;
  // Spec 075 — the buildable neighbourhood: a street of lots where citizens raise voxel homes.
  private neighborhood!: Neighborhood;
  // Satellite hamlets retain their local street dressing for read-only scene/testbed queries.
  private satelliteNeighborhoods: Neighborhood[] = [];
  // Low Power Radio — CityLife's heartbeat. YouTube embed handles licensing; in-game ads queue up.
  private radio: RadioState = createRadio();
  // TV mode hides the operator UI so you can put the city on any screen and just watch.
  private tv =
    typeof window !== "undefined" &&
    new URLSearchParams(window.location.search).get("tv") === "1";
  // City-plan zoning overlay (zone tints + plot flags) — OFF by default. The static colour plan never
  // helped planning and is superseded by the Caesar III economy (specs 001–010) that now drives how the
  // city actually evolves. Kept as an opt-in HUD toggle while it's redesigned or retired
  // (see docs/research/2026-06-01-zoning-redesign.md).
  private zonesVisible = false;
  private adInterval: ReturnType<typeof setInterval> | null = null;
  // P1 — the logged-in operator's name, so we can mark which avatar is theirs + gate the step-into.
  private operatorName: string | null = null;
  // The authenticated kooker user id (from the JWT), the IDENTITY the player view keys off. Own-data /
  // step-into resolve to the citizen stamped with this id, not a spoofable display name. Null until a
  // signed-in player sets it (legacy tokens with no userId claim also leave it null → name fallback).
  private operatorUserId: string | null = null;
  private authoritativeCar: CarSpec | null = null;
  /** Spec 178: Multiplayer WebSocket client */
  private multiplayerClient: MultiplayerClient | null = null;
  private multiplayerInputSeq = 0;
  private lastMultiplayerInputSentAt = 0;
  private authClient: AuthClient | null = null;
  private starterCatalogueManifest: RemoteStarterCatalogueManifest | null = null;
  private authoritativeNeighbourhoodKeys: string[] = [];
  // Player data isolation: false = the privileged operator/admin view (sees every citizen + wallet,
  // the default). true = a CITYLIFE_PLAYER view — the HUD then shows only the player's own data plus
  // other citizens' public presence (stubs), never their private wallet/usage. Set by the player login
  // path (the first-login/route-gating slice); until then this stays false so nothing changes.
  private playerView = false;
  // Spec 096 F — is the Garage engine-bay (the bonnet) open in the HUD? A UI toggle, render-free.
  private bonnetOpen = false;
  // P1 — the citizen currently being viewed in first person (null = orbit camera).
  private fpCitizenId: string | null = null;
  // First-person locomotion — which movement keys are held while you walk your bot around.
  private fpKeys = new Set<string>();
  private fpWalkSpeed = 0;
  private fpLookPitch = 0;
  private fpMouseSensitivity: FirstPersonMouseSensitivity = "normal";
  private fpSprintCharge = 1;
  private fpGuidedTarget: { label: string; x: number; y: number } | null = null;
  private fpBlockedReason: string | null = null;
  private raceState: RaceState | null = null;
  private raceInput: RaceInput = {};
  private raceAnalogInput: Record<string, RaceInput> = {};
  private bestRaceMs: number | null = null;
  private readonly worldSeed: number;
  /** Spec 084 S6 / 079 — the reserved shop-district land bank at the avenue's inland end. */
  commercialReserve: { x: number; y: number; w: number; h: number } | null =
    null;
  /** Spec 079 P0 — the surveyed commercial high street + shop plots within the reserve. */
  commercialDistrict: CommercialDistrict | null = null;
  /** Spec 088 — the city bus route: a road loop visiting every hood (founders + each hamlet). */
  busRoute: BusRoute | null = null;
  /** Spec 149 — the surveyed bus depot pad + its interior layout (null: seed had no fit; the
   *  legacy single cosmetic coach keeps driving instead of the fleet). Public: e2e probes it. */
  busDepot: { site: DepotSite; layout: DepotLayout } | null = null;
  /** Spec 149 — the fleet dispatch machine (hours, stagger, breaks). Public for the e2e probe. */
  busFleet: BusFleet | null = null;
  private fleetGeom: FleetGeometry | null = null;
  private fleetPaths: FleetPaths | null = null;
  /** BUS.BOARD.1 — one boarding anchor per authored route stop: where the bus actually halts on the
   *  driven loop and where the stop furniture stands beside it. Built at boot with the fleet
   *  geometry so the render, the fleet and the Board prompt all agree on where "the stop" is. */
  private stopAnchors: BusStopAnchor[] = [];
  private initialBusAnchors: Cell[] = [];
  private initialDepotSite: DepotSite | null = null;
  /** Spec 150 PR2 — the absolute sol minute the fleet has been replayed up to; null before the
   *  first tick anchors it at the current sol day's tod=0. */
  private transitLastMin: number | null = null;
  /** Spec 149 — the fleet bus the stepped-in player is riding, or null on foot. */
  fpRidingBusId: number | null = null;
  /** Spec 149 / Bus Seats — the seat slot index on the ridden bus (0-9), or null. */
  fpRidingSeatIndex: number | null = null;
  /** BUS.STOP.WAIT.1 — the stop anchor index the player is waiting at for the next bus, or null. */
  fpWaitingBusStopIndex: number | null = null;
  /** BUS.STOP.WAIT.1 — tracking pending boarding request in-flight to prevent duplicate flooding */
  fpWaitingBoardingPending = false;
  private fpWaitingLastBoardRequestMs = 0;
  private fpWaitingAttemptSeq = 0;
  private fpWaitingInFlightAttemptId: number | null = null;
  private fpWaitingInFlightBusId: number | null = null;
  private fpWaitingInFlightEpoch: number | null = null;
  private fpWaitingInFlightSessionId: string | null = null;

  private clearWaitingInFlight(): void {
    this.fpWaitingBoardingPending = false;
    this.fpWaitingInFlightAttemptId = null;
    this.fpWaitingInFlightBusId = null;
    this.fpWaitingInFlightEpoch = null;
    this.fpWaitingInFlightSessionId = null;
  }
  /** Spec 149 — where the first-person CAMERA capsule stands (grid coords), reported by the
   *  renderer every frame. The v3 walker camera is a physics capsule independent of the roster
   *  citizen, so bus interactions measure from HERE — the prompt matches what the player sees. */
  fpCameraCell: { x: number; y: number } | null = null;
  /** Spec 149 / Spec 165 — Three.js first-person camera yaw (Euler Y in radians).
   *  Synchronized from FirstPersonController and used to calculate authoritative wire heading. */
  fpCameraYaw: number | undefined = undefined;
  /** One-shot look-at target for the first-person camera */
  fpLookAtTarget?: { x: number; y: number; z: number };
  /** Spec 149 — one-shot teleport order for the camera capsule (FirstPersonController consumes it;
   *  seq marks freshness). debugPlaceFirstPerson and alighting issue these. */
  fpTeleportRequest: {
    x: number;
    y: number;
    yaw?: number;
    seq: number;
    preserveVertical?: boolean;
    preserveVelocity?: boolean;
  } | null = null;
  private fpTeleportSeq = 0;
  fpGamepadMoving = false;
  /** Spec 088 — road centre-lines for the smooth ribbon render (rendering only; traffic uses the cells). */
  roadWays: RoadWay[] = [];
  // Spec 079 — the Nearest bar's seat cells + who's sitting there (a night crowd; cleared by day).
  private barSeatCells: { x: number; y: number }[] | null = null;
  private barOccupied = new Set<string>();
  private barSeatBy: (string | null)[] = [];
  private fpNarration: string | null = null;
  private fpNarrating = false;
  private settlerTimer = 0;
  /** WB.1c — the last exact builder survey. It is transient evidence for the Survey Map ghost,
   *  never persisted as world layout; WB.1d will own persisted revisions. */
  private lastPlacementSurvey: PlacementSurveyResult | null = null;
  /** WB.1d — one validated durable spatial head. Null deliberately preserves the seeded legacy
   *  runtime until a document is loaded; no whole ColonyState snapshot is ever stored here. */
  private activeWorldLayout: WorldLayoutDocument | null = null;
  private layoutFrames: readonly SpatialFrame[] | null = null;
  private layoutPrimarySurfaceFrameId: string | null = null;
  private layoutPortals: readonly SpatialPortal[] = [];
  private layoutTerrainEdits: readonly WorldLayoutTerrainEdit[] = [];
  private layoutZonedPlacements: readonly RuntimeZonedPlacement[] | null = null;
  private layoutRoads: readonly RuntimeRoadCell[] | null = null;
  private layoutZones: readonly WorldLayoutZone[] = [];
  private layoutReservations: readonly WorldLayoutReservation[] = [];
  private layoutNetworks: readonly WorldLayoutNetwork[] = [];
  private layoutZonesByCell: ReadonlyMap<string, readonly RuntimeLayoutZone[]> =
    new Map();
  private layoutReservationIdsByCell: ReadonlyMap<string, readonly string[]> =
    new Map();
  private layoutNetworkGraphs: ReadonlyMap<string, RuntimeNetworkGraph> =
    new Map();
  /** Immutable procedural baseline used by every hydration, including same-runtime rollback. */
  private readonly seededTerrainAuthority: MaterializedTerrainAuthority;
  /** Exact legacy placement payloads allowed to replay while their old shore/ribbon debt is fixed. */
  private seededPlacementSignatures: ReadonlySet<string> | null = null;

  /** WORLD.SURVEY.1 — built for measurement, not for play: no residents, no social, no bots.
   *  See the early return near the end of the constructor. */
  private readonly surveyOnly: boolean;

  constructor(
    seed: number = COLONY.render.seed,
    opts: { surveyOnly?: boolean; initialWorldLayout?: WorldLayoutDocument | unknown } = {},
  ) {
    this.surveyOnly = opts.surveyOnly === true;
    this.worldSeed = seed;
    this.sim = new ColonySim(seed);
    this.seededTerrainAuthority = {
      elevation: new Float32Array(this.sim.state.terrain.elev),
      biome: new Uint8Array(this.sim.state.terrain.biome),
      water: new Uint8Array(this.sim.state.terrain.water),
      buildability: new Uint8Array(this.sim.state.terrain.buildable),
      distanceToWater: new Int32Array(this.sim.state.terrain.distToWater),
    };
    this.cityPlan = makeCityPlan(this.sim.state.terrain);
    this.sim.state.cityPlan = this.cityPlan; // expose to the renderer for the zone tint + plot markers
    this.botService.setCityPlan(this.cityPlan);
    // Spec 076/084 — lay out the homestead neighbourhood. The VERGE is reserved in the roadSet only
    // (the colony never builds on it, cars never drive it); the CARRIAGEWAY merges into the road
    // network as the paved AVENUE below — AFTER reserveParcelLand, so the parcel purge can never
    // eat it (spec 084 S3). Cars finally drive the residential street.
    this.neighborhood = makeNeighborhood(this.sim.state.terrain);
    this.sim.state.neighborhood = this.neighborhood; // expose to the R3F renderer (same pattern as cityPlan above)
    const t0 = this.sim.state.terrain;
    // Spec 086 — the DISTRIBUTED CITY. Order matters: lay + reserve the coastal PRIMARY (founders),
    // then claim the COMMERCIAL reserve off its avenue, THEN scatter satellite hamlets that avoid
    // everything already placed (a shared `taken` set), then stitch trunk roads between them. Without
    // reserving commerce first, the satellites ate its land and the shop district vanished.
    const footprintCells = (nbhd: Neighborhood): { x: number; y: number }[] => {
      const out: { x: number; y: number }[] = [];
      for (const lot of nbhd.lots) {
        let minX = Infinity,
          minY = Infinity,
          maxX = -Infinity,
          maxY = -Infinity;
        for (const f of lot.fence) {
          minX = Math.min(minX, f.x);
          maxX = Math.max(maxX, f.x);
          minY = Math.min(minY, f.y);
          maxY = Math.max(maxY, f.y);
        }
        for (let y = minY; y <= maxY; y++)
          for (let x = minX; x <= maxX; x++) out.push({ x, y });
        for (const d of lot.driveway) out.push({ x: d.x, y: d.y });
      }
      return out;
    };
    // `taken` = every placed cell (parcels + their roads + the commercial reserve); satellites and the
    // commercial reserve both avoid it so nothing ever overlaps. `residentialKeys` is homestead
    // footprints only — roads may run near them but never through them.
    const taken = new Set<string>();
    const addCells = (cells: { x: number; y: number }[]) => {
      for (const c of cells) taken.add(`${c.x},${c.y}`);
    };
    const residentialKeys = new Set<string>();
    const primaryCells = footprintCells(this.neighborhood);
    for (const c of this.neighborhood.verge)
      this.sim.state.roadSet.add(`${c.x},${c.y}`);
    reserveParcelLand(this.sim.state, primaryCells);
    mergeAvenue(this.sim.state, this.neighborhood.carriage); // spec 084 S3 — the paved avenue joins the network
    addCells(primaryCells);
    addCells(this.neighborhood.carriage);
    addCells(this.neighborhood.verge);
    for (const c of primaryCells) residentialKeys.add(`${c.x},${c.y}`);
    // Spec 079 / 086 — the COMMERCIAL RESERVE, claimed BEFORE the satellites so they leave it room.
    // 086-P1: commerce now fronts the FOUNDERS' LIGHTHOUSE on the shore (the operator's scenic anchor).
    // First keep the tower + its base clear, then search the open COASTAL ground beside it, biased
    // toward the founders' side so a coast road can reach it; fall back to the old inland search off
    // the avenue's terminus when there is no lighthouse or no open shore nearby.
    const lighthouse = this.sim.state.structures.find(
      (s) => s.kind === "lighthouse",
    );
    const lighthouseBlock = new Set<string>();
    if (lighthouse) {
      for (let dy = -4; dy <= 4; dy++)
        for (let dx = -4; dx <= 4; dx++)
          lighthouseBlock.add(`${lighthouse.x + dx},${lighthouse.y + dy}`);
      for (const k of lighthouseBlock) taken.add(k); // shops never cover the tower or its immediate base
    }
    this.commercialReserve = (() => {
      const t = this.sim.state.terrain,
        W = COLONY.commerce.reserveW,
        H = COLONY.commerce.reserveH;
      const clampX = (v: number) =>
        Math.max(0, Math.min(t.size - W, Math.round(v)));
      const clampY = (v: number) =>
        Math.max(0, Math.min(t.size - H, Math.round(v)));
      const claim = (best: { x: number; y: number; w: number; h: number }) => {
        const cells: { x: number; y: number }[] = [];
        for (let y = best.y; y < best.y + best.h; y++)
          for (let x = best.x; x < best.x + best.w; x++) cells.push({ x, y });
        reserveParcelLand(this.sim.state, cells);
        addCells(cells); // the satellites must leave the shop district its room
        return best;
      };
      // 086-P1 — the shore beside the lighthouse. Score by clear COASTAL cells (dry, buildable, near
      // the waterline but not on it, unclaimed) so the district hugs the coast by the landmark.
      if (lighthouse) {
        const toLanding = Math.sign(t.landing.x - lighthouse.x) || 1;
        let best: { x: number; y: number; w: number; h: number } | null = null,
          bestScore = -1;
        for (const along of [16, 28, 40, 52, 8])
          for (const off of [0, -16, 16, -32, 32]) {
            const cx = lighthouse.x + toLanding * along,
              cy = lighthouse.y + off;
            const rx = clampX(cx - W / 2),
              ry = clampY(cy - H / 2);
            let free = 0,
              coastal = 0;
            for (let y = ry; y < ry + H; y++)
              for (let x = rx; x < rx + W; x++) {
                if (cellOk(t, x, y) && !taken.has(`${x},${y}`)) {
                  free++;
                  const d = t.distToWater[t.idx(x, y)] ?? 0;
                  if (d >= 2 && d <= 16) coastal++;
                }
              }
            const s = coastal * 2 + free; // hug the shore by the lighthouse, but demand enough clear room
            if (free >= COLONY.commerce.reserveFreePrimary && s > bestScore) {
              bestScore = s;
              best = { x: rx, y: ry, w: W, h: H };
            }
          }
        if (best) return claim(best);
      }
      // fallback — the original inland search past the avenue's terminus in its own inland direction.
      const car = this.neighborhood.carriage;
      if (car.length < 2) return null;
      const dW = (c: { x: number; y: number }) =>
        t.distToWater[t.idx(Math.round(c.x), Math.round(c.y))] ?? 0;
      let inland = car[0]!,
        shore = car[0]!;
      for (const c of car) {
        if (dW(c) > dW(inland)) inland = c;
        if (dW(c) < dW(shore)) shore = c;
      }
      let ix = inland.x - shore.x,
        iy = inland.y - shore.y;
      const len = Math.hypot(ix, iy) || 1;
      ix /= len;
      iy /= len;
      const px = -iy,
        py = ix;
      let best: { x: number; y: number; w: number; h: number } | null = null,
        bestFree = -1;
      for (const step of [12, 20, 28, 36, 44, 52])
        for (const perp of [0, -14, 14, -28, 28]) {
          const cx = inland.x + ix * step + px * perp,
            cy = inland.y + iy * step + py * perp;
          const rect = {
            x: clampX(cx - W / 2),
            y: clampY(cy - H / 2),
            w: W,
            h: H,
          };
          let free = 0;
          for (let y = rect.y; y < rect.y + H; y++)
            for (let x = rect.x; x < rect.x + W; x++)
              if (cellOk(t, x, y) && !taken.has(`${x},${y}`)) free++;
          if (free > bestFree) {
            bestFree = free;
            best = rect;
          }
        }
      if (!best || bestFree < COLONY.commerce.reserveFreeFallback) return null;
      return claim(best);
    })();
    // Spec 086 — SATELLITE HAMLETS in the woods + hills, each routed + placed AROUND everything already
    // taken (the coast, the commercial reserve, prior hamlets), so scattered clusters never overlap.
    const satellites = this.satelliteNeighborhoods;
    for (const a of findSatelliteAnchors(
      t0,
      { x: t0.landing.x, y: t0.landing.y },
      6,
    )) {
      const nbhd = makeNeighborhoodAt(t0, a, { small: true, blocked: taken });
      if (nbhd.lots.length === 0) continue;
      const b = t0.biome[t0.idx(a.x, a.y)];
      const name = `${b === Biome.Forest ? "wood" : b === Biome.Highland ? "hill" : "vale"}${satellites.length + 1}`;
      for (const lot of nbhd.lots) {
        lot.id = `${name}_${lot.id}`; // unique id; never collides with lot_1/lot_2
        lot.neighborhoodKey = name; // pairs with the backend neighbourhoods table for the buy-time access gate
      }
      this.neighborhood.parcels.push(...nbhd.parcels); // parcels === lots (same array ref), so lots update too
      const cells = footprintCells(nbhd);
      reserveParcelLand(this.sim.state, cells);
      mergeAvenue(this.sim.state, nbhd.carriage);
      for (const c of nbhd.verge) this.sim.state.roadSet.add(`${c.x},${c.y}`);
      addCells(cells);
      addCells(nbhd.carriage);
      addCells(nbhd.verge);
      for (const c of cells) residentialKeys.add(`${c.x},${c.y}`);
      satellites.push(nbhd);
    }
    // Spec 175 — WESTERN COASTAL HAMLET & COAST ROAD:
    // Survey ocean-view parcels along the western coast and connect them with a coastal road.
    let coastalNbhd: Neighborhood | null = null;
    if (this.worldSeed === 4242) {
      let bestAnchor: Cell | null = null;
      let bestScore = -Infinity;
      // Scan western shoreline between y = 330 and 420, x = 80 and 130
      for (let y = 330; y <= 420; y += 8) {
        for (let x = 80; x <= 130; x += 6) {
          if (!cellOk(t0, x, y) || taken.has(`${x},${y}`)) continue;
          let room = 0;
          for (let dy = -10; dy <= 10; dy += 2) {
            for (let dx = -10; dx <= 10; dx += 2) {
              if (
                cellOk(t0, x + dx, y + dy) &&
                !taken.has(`${x + dx},${y + dy}`)
              )
                room++;
            }
          }
          if (room < 50) continue;
          const score = room - Math.abs(y - 360) * 0.3 - x * 0.2;
          if (score > bestScore) {
            bestScore = score;
            bestAnchor = { x, y };
          }
        }
      }
      if (bestAnchor) {
        const nbhd = makeNeighborhoodAt(t0, bestAnchor, {
          small: true,
          blocked: taken,
        });
        if (nbhd.lots.length > 0) {
          const name = `coast${satellites.length + 1}`;
          for (const lot of nbhd.lots) {
            lot.id = `${name}_${lot.id}`;
            lot.neighborhoodKey = name;
          }
          this.neighborhood.parcels.push(...nbhd.parcels);
          const cells = footprintCells(nbhd);
          reserveParcelLand(this.sim.state, cells);
          mergeAvenue(this.sim.state, nbhd.carriage);
          addCells(cells);
          addCells(nbhd.carriage);
          addCells(nbhd.verge);
          for (const c of cells) residentialKeys.add(`${c.x},${c.y}`);
          coastalNbhd = nbhd;
        }
      }
    }
    // Spec 114 — roads laid after parcel placement must keep the same one-cell setback from
    // floor/border footprints. Build a deterministic exclusion halo around residential parcels
    // before routing/widening trunk connectors so no final road cell can 4-neighbour touch a fence.
    const residentialSetbackKeys = new Set(residentialKeys);
    for (const k of residentialKeys) {
      const [xs, ys] = k.split(",");
      const x = Number(xs),
        y = Number(ys);
      residentialSetbackKeys.add(`${x + 1},${y}`);
      residentialSetbackKeys.add(`${x - 1},${y}`);
      residentialSetbackKeys.add(`${x},${y + 1}`);
      residentialSetbackKeys.add(`${x},${y - 1}`);
    }
    // Spec 086 P2 — THE ROAD NETWORK. Each hamlet links to the coast AND to its nearest other hamlet
    // (a mesh, not just spokes), and every trunk is WIDENED to a ~3-cell carriageway so it reads as a
    // real road instead of a thread. Routed around every homestead; the router never crosses water.
    const nearestPair = (a: Cell[], b: Cell[]): [Cell, Cell] => {
      let from = a[0]!,
        to = b[0]!,
        bestD = Infinity;
      for (const p of a)
        for (const q of b) {
          const d = (p.x - q.x) ** 2 + (p.y - q.y) ** 2;
          if (d < bestD) {
            bestD = d;
            from = p;
            to = q;
          }
        }
      return [from, to];
    };
    // Lay a clean, uniform-width road from a raw (staircase) leastCostPath centreline:
    //  1. STRING-PULL the path into straight segments — greedily skip waypoints while the straight
    //     line of sight stays on road-able ground — so a diagonal stair-step becomes a clean diagonal
    //     and the route runs in long straight runs with tidy corners at the few real bends.
    //  2. STROKE a constant width PERPENDICULAR to each segment, so the perceived width is steady on
    //     straights + diagonals and any residual step is filled by the band.
    // The trunk roads AND the commercial connector both lay through this, so no road is a raw 1-cell
    // zig-zag any more (the staircase the operator kept seeing).
    const shopCells = new Set<string>();
    const roadLandOk = (x: number, y: number) =>
      roadCellOk(t0, x, y) &&
      !residentialSetbackKeys.has(`${x},${y}`) &&
      !shopCells.has(`${x},${y}`);
    const losClear = (a: Cell, b: Cell): boolean => {
      const steps = Math.max(Math.abs(b.x - a.x), Math.abs(b.y - a.y));
      for (let s = 0; s <= steps; s++) {
        const x = Math.round(a.x + ((b.x - a.x) * s) / Math.max(1, steps));
        const y = Math.round(a.y + ((b.y - a.y) * s) / Math.max(1, steps));
        if (!roadLandOk(x, y)) return false;
      }
      return true;
    };
    const simplifyPath = (path: Cell[]): Cell[] => {
      if (path.length <= 2) return path;
      const out: Cell[] = [path[0]!];
      let anchor = 0;
      for (let i = 2; i < path.length; i++) {
        if (!losClear(path[anchor]!, path[i]!)) {
          out.push(path[i - 1]!);
          anchor = i - 1;
        }
      }
      out.push(path[path.length - 1]!);
      return out;
    };
    const layRoad = (
      path: Cell[],
      half: number,
      kind: "avenue" | "street" = "street",
      // Spec 148 hardening — dryRun returns the cells this road WOULD occupy without the side effect
      // of pushing a ribbon way. The connectivity repair uses it to test whether a candidate connector
      // actually 4-bridges an orphan to the main web BEFORE committing it, so it never lays a road that
      // fails to merge (a diagonal LOS shortcut whose shoulders are all blocked strokes an 8-connected
      // staircase the 4-connected flood-fill still sees as split). Every existing caller omits it, so
      // their ribbons + cells stay byte-identical.
      dryRun = false,
      source?: RoadWay["source"],
    ): Cell[] => {
      const poly = simplifyPath(path);
      if (!dryRun && poly.length >= 2)
        this.roadWays.push({
          path: poly,
          kind,
          width: 4,
          ...(source ? { source } : {}),
        }); // 088 — smooth ribbon centre-line
      const out = new Set<string>();
      const add = (fx: number, fy: number) => {
        const x = Math.round(fx),
          y = Math.round(fy);
        if (roadLandOk(x, y)) out.add(`${x},${y}`);
      };
      for (let i = 0; i < poly.length - 1; i++) {
        const a = poly[i]!,
          b = poly[i + 1]!;
        const dx = b.x - a.x,
          dy = b.y - a.y;
        const len = Math.hypot(dx, dy) || 1;
        const ux = dx / len,
          uy = dy / len,
          px = -uy,
          py = ux;
        for (let s = 0; s <= len + 1e-6; s += 0.5) {
          const cxs = a.x + ux * s,
            cys = a.y + uy * s;
          add(cxs, cys);
          for (let k = 0.5; k <= half + 1e-6; k += 0.5) {
            add(cxs + px * k, cys + py * k);
            add(cxs - px * k, cys - py * k);
          }
        }
      }
      return [...out].map((k) => {
        const [x, y] = k.split(",").map(Number);
        return { x: x!, y: y! };
      });
    };
    const paveLink = (a: Cell[], b: Cell[]) => {
      if (a.length === 0 || b.length === 0) return;
      const [from, to] = nearestPair(a, b);
      const path =
        leastCostPath(t0, from, to, {
          slopeWeight: 0.5,
          diagonal: true,
          forbidBeach: true, // spec 143 — trunk roads bend inland, never along the sand
          blocked: (x, y) => residentialSetbackKeys.has(`${x},${y}`),
        }) ?? [];
      if (path.length === 0) return;
      mergeAvenue(this.sim.state, layRoad(path, 1));
    };
    const coast = this.neighborhood.carriage;
    for (let i = 0; i < satellites.length; i++) {
      paveLink(coast, satellites[i]!.carriage); // a spoke to the coast keeps every hamlet connected
    }
    const meshed = new Set<string>();
    for (let i = 0; i < satellites.length; i++) {
      let nearest = -1,
        bestD = Infinity;
      for (let j = 0; j < satellites.length; j++) {
        if (j === i) continue;
        const [p, q] = nearestPair(
          satellites[i]!.carriage,
          satellites[j]!.carriage,
        );
        const d = (p.x - q.x) ** 2 + (p.y - q.y) ** 2;
        if (d < bestD) {
          bestD = d;
          nearest = j;
        }
      }
      if (nearest < 0) continue;
      const key = `${Math.min(i, nearest)}-${Math.max(i, nearest)}`;
      if (meshed.has(key)) continue;
      meshed.add(key);
      // Snap connecting road to satellite spine endpoint if within 1 cell to ensure seamless junction alignment
      const [from, to] = nearestPair(
        satellites[i]!.carriage,
        satellites[nearest]!.carriage,
      );
      const spineEnd = satellites[nearest]!.spine.at(-1);
      const target =
        spineEnd && Math.hypot(to.x - spineEnd.x, to.y - spineEnd.y) <= 1.5
          ? spineEnd
          : to;
      const path =
        leastCostPath(t0, from, target, {
          slopeWeight: 0.5,
          diagonal: true,
          forbidBeach: true,
          blocked: (x, y) => residentialSetbackKeys.has(`${x},${y}`),
        }) ?? [];
      if (path.length > 0) mergeAvenue(this.sim.state, layRoad(path, 1));
    }
    if (coastalNbhd) satellites.push(coastalNbhd);
    // Spec 079 — survey the shop district in its reserved room; shops avoid every homestead + road.
    const blockedForShops = new Set<string>(residentialKeys);
    for (const r of this.sim.state.roads) blockedForShops.add(`${r.x},${r.y}`);
    for (const k of lighthouseBlock) blockedForShops.add(k); // 086-P1 — no shop lands on the lighthouse
    this.commercialDistrict = this.commercialReserve
      ? makeCommercialDistrict(
          this.sim.state.terrain,
          this.commercialReserve,
          blockedForShops,
        )
      : null;
    this.sim.state.commercialDistrict = this.commercialDistrict; // expose to the R3F renderer (same pattern as cityPlan)
    if (this.commercialDistrict) {
      for (const p of this.commercialDistrict.parcels)
        for (let y = p.y; y < p.y + p.h; y++)
          for (let x = p.x; x < p.x + p.w; x++) shopCells.add(`${x},${y}`);
      const mallPad = this.commercialDistrict.mallPad;
      for (let y = mallPad.y; y < mallPad.y + mallPad.h; y++)
        for (let x = mallPad.x; x < mallPad.x + mallPad.w; x++)
          shopCells.add(`${x},${y}`);
      const garagePad = this.commercialDistrict.garagePad;
      if (garagePad) {
        for (let y = garagePad.y; y < garagePad.y + garagePad.h; y++)
          for (let x = garagePad.x; x < garagePad.x + garagePad.w; x++)
            shopCells.add(`${x},${y}`);
        shopCells.add(`${garagePad.islandCell.x},${garagePad.islandCell.y}`);
      }
    }
    // Spec 079 — CONNECT the district: widen the high-street centre-line to a carriageway + route a
    // spur from the avenue's inland terminus to its nearest end (around homesteads + shops), and merge
    // both into the network so the shops front a real, drivable street.
    if (this.commercialDistrict && this.commercialDistrict.street.length > 0) {
      const t = this.sim.state.terrain;
      const widened = new Set<string>();
      for (const c of this.commercialDistrict.street)
        for (const dy of [-1, 0, 1]) {
          const x = c.x,
            y = c.y + dy;
          if (
            roadCellOk(t, x, y) && // spec 143 — the widened high street never widens onto sand
            !residentialSetbackKeys.has(`${x},${y}`) &&
            !shopCells.has(`${x},${y}`)
          )
            widened.add(`${x},${y}`);
        }
      const streetCells = [...widened].map((k) => {
        const [x, y] = k.split(",").map(Number);
        return { x: x!, y: y! };
      });
      const crossWidened = new Set<string>();
      for (const c of this.commercialDistrict.crossStreet)
        for (const dx of [-1, 0, 1]) {
          const x = c.x + dx,
            y = c.y;
          if (
            roadCellOk(t, x, y) && // spec 143 — same beach guard for the cross street
            !residentialSetbackKeys.has(`${x},${y}`) &&
            !shopCells.has(`${x},${y}`)
          )
            crossWidened.add(`${x},${y}`);
        }
      const crossStreetCells = [...crossWidened].map((k) => {
        const [x, y] = k.split(",").map(Number);
        return { x: x!, y: y! };
      });
      const car = this.neighborhood.carriage;
      // 086-P1 — connect from the founders' carriage cell NEAREST the (now coastal) district, not the
      // inland terminus, so the spur is the shortest coast road rather than a backtrack inland.
      // Guard on a NON-EMPTY founders carriage: on some seeds (e.g. 4) the founders' neighbourhood
      // degenerates to zero carriage cells, so nearestPair(car, …) returns [undefined, …] and
      // leastCostPath dereferences start.x on undefined — a boot crash (spec 148 known adjacent issue).
      // With no carriage to spur from, still widen + merge the high street below; it simply gets no
      // founders' spur that seed. Every seed with a carriage keeps its byte-identical connector.
      if (car.length > 0) {
        const [terminus, near] = nearestPair(
          car,
          this.commercialDistrict.street,
        );
        const connector =
          leastCostPath(t, terminus, near, {
            slopeWeight: 0.5,
            diagonal: true,
            forbidBeach: true, // spec 143 — the coast spur runs the grass line, not the sand
            blocked: (x, y) =>
              residentialSetbackKeys.has(`${x},${y}`) ||
              shopCells.has(`${x},${y}`),
          }) ?? [];
        mergeAvenue(
          this.sim.state,
          layRoad(connector, 1).filter(
            (c) => !shopCells.has(`${c.x},${c.y}`),
          ),
        ); // 088 — clean, uniform-width spur (not a raw 1-cell zig-zag)
      }
      // Spec 175 — coastal road connecting the commercial high street down to the coastal hamlet
      if (coastalNbhd && coastalNbhd.spine.length > 0) {
        const [nearComm, nearCoast] = nearestPair(
          this.commercialDistrict.street,
          coastalNbhd.spine,
        );
        const coastalConnector =
          leastCostPath(t, nearComm, nearCoast, {
            slopeWeight: 0.5,
            diagonal: true,
            forbidBeach: true,
            blocked: (x, y) =>
              residentialSetbackKeys.has(`${x},${y}`) ||
              shopCells.has(`${x},${y}`),
            margin: 160,
          }) ?? [];
        if (coastalConnector.length > 0) {
          mergeAvenue(
            this.sim.state,
            layRoad(coastalConnector, 1, "avenue").filter(
              (c) => !shopCells.has(`${c.x},${c.y}`),
            ),
          );
        }
      }
      mergeAvenue(this.sim.state, streetCells);
      mergeAvenue(this.sim.state, crossStreetCells);
    }
    // Spec 088 — the BUS route: a loop over the finished road network visiting every hood (the founders'
    // coast + each hamlet). Anchored on each hood's carriage centroid; makeBusRoute snaps to the nearest
    // road cell and BFS-connects them into a closed circuit. Pure + deterministic; the render-loop bus
    // drives it. Computed AFTER all the roads are merged so every hood is reachable.
    // Spec 088 — collect the remaining road centre-lines as ribbon ways (the trunk roads + connector
    // already recorded themselves through layRoad): the founders' avenue spine, each hamlet spine, and
    // the commercial high street. The smooth ribbon render draws these; traffic still uses the cells.
    //
    // These are RAW least-cost spines (cell-by-cell staircases), so unlike the trunk roads — which
    // layRoad STRING-PULLS into clean straight runs before recording — their ribbons wiggled and their
    // edge lines jittered into the ragged mess the operator saw along the founders' avenue. String-pull
    // them the same way (simplifyPath: greedily straighten while line-of-sight stays road-able) so every
    // ribbon centre-line, trunk or spine, is a clean polyline. Render-only: the road CELLS the traffic,
    // bus and rally drive are untouched.
    if (this.neighborhood.spine.length >= 2)
      this.roadWays.push({
        path: simplifyPath(this.neighborhood.spine),
        kind: "avenue",
        width: 4,
      });
    for (const s of satellites)
      if (s.spine.length >= 2)
        this.roadWays.push({
          path: simplifyPath(s.spine),
          kind: "street",
          width: 4,
        });
    if (this.commercialDistrict && this.commercialDistrict.street.length >= 2)
      this.roadWays.push({
        path: simplifyPath(this.commercialDistrict.street),
        kind: "avenue",
        width: 4,
      });
    if (
      this.commercialDistrict &&
      this.commercialDistrict.crossStreet.length >= 2
    ) {
      const rawCross = this.commercialDistrict.crossStreet;
      let curSegment: Cell[] = [];
      for (let i = 0; i < rawCross.length; i++) {
        if (curSegment.length === 0) {
          curSegment.push(rawCross[i]!);
        } else {
          const prev = curSegment[curSegment.length - 1]!;
          const c = rawCross[i]!;
          if (Math.abs(c.x - prev.x) + Math.abs(c.y - prev.y) === 1) {
            curSegment.push(c);
          } else {
            if (curSegment.length >= 2) {
              this.roadWays.push({
                path: curSegment,
                kind: "avenue",
                width: 4,
              });
            }
            curSegment = [c];
          }
        }
      }
      if (curSegment.length >= 2) {
        this.roadWays.push({
          path: curSegment,
          kind: "avenue",
          width: 4,
        });
      }
    }
    // Spec 127 — attach the centre-lines for the R3F ribbon renderer (the raceState
    // precedent: live object on sim.state, read by the React tree). Shared reference, so
    // later pushes (the rally spur) land in the same array the renderer reads.
    this.sim.state.roadWays = this.roadWays;
    const hoodCentroid = (
      cells: { x: number; y: number }[],
    ): { x: number; y: number } => {
      let sx = 0,
        sy = 0;
      for (const c of cells) {
        sx += c.x;
        sy += c.y;
      }
      return {
        x: Math.round(sx / Math.max(1, cells.length)),
        y: Math.round(sy / Math.max(1, cells.length)),
      };
    };
    const commercialStop =
      this.worldSeed === 4242
        ? { x: 125, y: 275 }
        : (this.commercialDistrict?.garagePad?.roadTarget ??
          this.commercialDistrict?.intersection);
    const busAnchors = (() => {
      if (this.worldSeed === 4242) {
        // Spec 175 / User requirement: on Seed 4242, traverse the southern highway (bottom road)
        // by ordering the perimeter circuit: Commercial -> Wood3 -> Wood1 -> Wood2 -> Coast1 -> Founders.
        const stopsMap = new Map<string, Cell>();
        for (const s of satellites) {
          const c = hoodCentroid(s.carriage);
          stopsMap.set(s.lots[0]?.neighborhoodKey ?? "", c);
        }
        const order: Cell[] = [];
        if (commercialStop) order.push(commercialStop);
        const wood3 = stopsMap.get("wood3");
        // Spec 180 R11: the hamlet shrank with the real-measure tiers, so the old hard-coded (441,128)
        // snapped to the street's dead end beside illegal terrain. Use the hamlet's own centroid.
        if (wood3) order.push(wood3);
        const wood1 = stopsMap.get("wood1");
        if (wood1) order.push(wood1);
        const wood2 = stopsMap.get("wood2");
        if (wood2) order.push(wood2);
        const coast = stopsMap.get("coast4") ?? stopsMap.get("coast1");
        if (coast) order.push(coast);
        order.push({ x: 306, y: 321 });
        return order;
      }
      return [
        hoodCentroid(this.neighborhood.carriage),
        ...satellites.map((s) => hoodCentroid(s.carriage)),
        ...(commercialStop ? [commercialStop] : []),
      ];
    })();
    this.initialBusAnchors = busAnchors;
    // TRANSIT.COMPLETE.1 — the route build MOVED from here to after the spec 148 connectivity
    // repair below. Measured: 12 of 24 seeds routed NO bus loop at all, and 11 of those failed
    // because makeBusRoute ran while the road network was still FRAGMENTED. Spec 148's own comment
    // says orphans are routine at this point, most often the commercial cross street the mall pad
    // severs from its own high street — and a seed with only two anchors is exactly one
    // neighbourhood plus that commercial stop, so the one fragile link IS the whole loop. bfsPath
    // returned null, the route came back null, and the network was repaired into a single component
    // afterwards with nothing going back to retry. The routing was never wrong; it ran too early.
    // Spec 097 R3.5 — connect the hilltop Rally Point to the road network. Route a spur from the
    // nearest existing road cell to the rally cell and lay it like any other road, mirroring the
    // commercial connector, so the guided walk and a rally-started race reach the bus-stop on a real
    // drivable road. Laid AFTER the bus route so that loop is unchanged. Fail soft when no in-margin
    // route exists: the overlook stays reachable on foot and simply gets no spur that seed.
    const rallyStruct = this.sim.state.structures.find(
      (s) => s.kind === "rally",
    );
    if (rallyStruct && this.sim.state.roads.length > 0) {
      const rallyCell = {
        x: Math.round(rallyStruct.x),
        y: Math.round(rallyStruct.y),
      };
      // Try the nearest road termini in turn (sorted deterministically by distance then x,y). The
      // route is allowed to cross homesteads so a path is always found through dense development, but
      // only the CLEAN run reaching down from the rally is paved: the ribbon climbs the knoll to the
      // bus-stop and stops where the homesteads (already road-fronted) begin, so no road is ever drawn
      // through a house. If a seat is so embedded that even its own cell is built over, it fails soft.
      const candidates: Cell[] = this.sim.state.roads
        .map((r) => ({ x: r.x, y: r.y }))
        .sort(
          (a, b) =>
            Math.hypot(a.x - rallyCell.x, a.y - rallyCell.y) -
              Math.hypot(b.x - rallyCell.x, b.y - rallyCell.y) ||
            a.x - b.x ||
            a.y - b.y,
        )
        .slice(0, 16);
      const roadable = (c: Cell) =>
        roadCellOk(t0, c.x, c.y) &&
        !residentialSetbackKeys.has(`${c.x},${c.y}`);
      for (const terminus of candidates) {
        const path =
          leastCostPath(t0, terminus, rallyCell, {
            slopeWeight: 0.5,
            diagonal: true,
            forbidBeach: true, // spec 143 — the rally spur is a paved road like any other
            margin: 160, // the hilltop can need a long detour around a ridge to reach a road
          }) ?? [];
        if (path.length < 2) continue;
        // the contiguous roadable suffix ending at the rally (the undeveloped knoll approach)
        let cut = path.length;
        for (let k = path.length - 1; k >= 0 && roadable(path[k]!); k--)
          cut = k;
        const tail = path.slice(cut);
        if (tail.length >= 2) {
          mergeAvenue(this.sim.state, layRoad(tail, 1));
          break;
        }
      }
    }
    // Spec 114 final local cleanup: late optional `street` spurs are not allowed to touch lot fence
    // borders. Keep avenue/carriage cells intact for traffic frontage and prune only ordinary street
    // cells that violate the final no-floor-touches-road invariant.
    const fenceSetbackKeys = new Set<string>();
    for (const lot of this.neighborhood.lots) {
      for (const f of lot.fence) {
        fenceSetbackKeys.add(`${f.x},${f.y}`);
        fenceSetbackKeys.add(`${f.x + 1},${f.y}`);
        fenceSetbackKeys.add(`${f.x - 1},${f.y}`);
        fenceSetbackKeys.add(`${f.x},${f.y + 1}`);
        fenceSetbackKeys.add(`${f.x},${f.y - 1}`);
      }
    }
    if (fenceSetbackKeys.size > 0) {
      const before = this.sim.state.roads.length;
      this.sim.state.roads = this.sim.state.roads.filter(
        (r) =>
          (r.kind ?? "street") !== "street" ||
          !fenceSetbackKeys.has(`${r.x},${r.y}`),
      );
      this.sim.state.roadSet.clear();
      this.sim.state.roadKind.clear();
      for (const r of this.sim.state.roads) {
        const rk = `${r.x},${r.y}`;
        this.sim.state.roadSet.add(rk);
        this.sim.state.roadKind.set(rk, r.kind ?? "street");
      }
      if (this.sim.state.roads.length !== before) this.sim.state.roadsVersion++;
    }
    // Spec 148 — CONNECTIVITY REPAIR. Up to here every road source (founders' avenue, satellite
    // hamlets + their spoke/mesh trunks, the commercial high street + cross street, the rally spur)
    // merged its cells straight into the network, but nothing GUARANTEED the pieces touched. On many
    // seeds one merged as an island — most often the commercial cross street the mall pad severs from
    // its own high street, or a rally stub the homesteads wall off — so World View showed roads that
    // plainly did not connect (~97% of cells in the main web). This pass closes those gaps: it repairs
    // the network into a SINGLE component by routing a short, coastal-legal connector (spec 140
    // forbidBeach, never on sand/water) from each orphan to the main web, laid through the same
    // string-pulled `layRoad` as every other trunk so it reads as a real road. An orphan that CANNOT
    // reach the main web without crossing water/beach (a future-bridge island, spec 123/133 lineage) or
    // a homestead setback (an embedded rally overlook, spec 097 fail-soft) is left in place — the pass
    // never strands or deletes, it only connects what a legal road can reach. Deterministic: components
    // and their anchor pairs are ordered canonically, and leastCostPath/layRoad are pure.
    {
      const size = t0.size;
      const idxToCell = (k: number): Cell => ({
        x: k % size,
        y: (k / size) | 0,
      });
      const cellIndex = (c: Cell) => c.y * size + c.x;
      // Does a candidate connector actually 4-bridge the orphan to the main web? BFS from the orphan's
      // seed cell across the CURRENT road cells plus the candidate's cells; a bridge exists the moment
      // it reaches any main cell. This is what keeps the repair honest: a connector is committed only
      // when it truly merges the orphan, never when `layRoad` happened to stroke an 8-connected diagonal
      // staircase (a simplifyPath LOS shortcut whose shoulders are all blocked) that the 4-connected
      // flood-fill still treats as split. 4-neighbour only, matching roadComponents.
      const bridges = (
        startIdx: number,
        roadIdx: ReadonlySet<number>,
        connIdx: ReadonlySet<number>,
        mainIdx: ReadonlySet<number>,
      ): boolean => {
        const seen = new Set<number>([startIdx]);
        const stack = [startIdx];
        while (stack.length) {
          const k = stack.pop()!;
          const x = k % size;
          // +/-1 stay on the same row (no horizontal wrap); +/-size are the vertical neighbours.
          const nbrs = [
            x < size - 1 ? k + 1 : -1,
            x > 0 ? k - 1 : -1,
            k + size,
            k - size,
          ];
          for (const nk of nbrs) {
            if (nk < 0 || nk >= size * size || seen.has(nk)) continue;
            if (!roadIdx.has(nk) && !connIdx.has(nk)) continue;
            if (mainIdx.has(nk)) return true;
            seen.add(nk);
            stack.push(nk);
          }
        }
        return false;
      };
      // Iterate to a fixed point: connecting one orphan grows the main web, which may then be the
      // nearest anchor for the next. Bounded so a genuinely stranded piece can never loop forever.
      for (let pass = 0; pass < 12; pass++) {
        const comps = roadComponents(this.sim.state.roads, size);
        if (comps.length <= 1) break;
        const mainCells = comps[0]!.cells.map(idxToCell);
        // Incremental sets, grown as orphans join, so later orphans in the SAME pass see the enlarged
        // web (no stale-main double-connectors) and the bridge test stays cheap.
        const roadIdx = new Set<number>(
          this.sim.state.roads.map((r) => r.y * size + r.x),
        );
        const mainIdx = new Set<number>(comps[0]!.cells);
        let joinedAny = false;
        for (let ci = 1; ci < comps.length; ci++) {
          const orphanComp = comps[ci]!;
          if (mainIdx.has(orphanComp.min)) continue; // already absorbed earlier this pass
          const orphan = orphanComp.cells.map(idxToCell);
          // Candidate anchors: each orphan cell paired with its nearest main cell. The single nearest
          // pair can be un-routable (its main end is beach-locked, or the only crossing is walled), so
          // try the best dozen distinct pairs in order.
          const pairs: { from: Cell; to: Cell; d: number }[] = [];
          for (const p of orphan) {
            let best: Cell | null = null,
              bestD = Infinity;
            for (const q of mainCells) {
              const d = (p.x - q.x) ** 2 + (p.y - q.y) ** 2;
              if (
                d < bestD ||
                (d === bestD && best && cellIndex(q) < cellIndex(best))
              ) {
                bestD = d;
                best = q;
              }
            }
            if (best) pairs.push({ from: p, to: best, d: bestD });
          }
          pairs.sort(
            (a, b) =>
              a.d - b.d ||
              cellIndex(a.from) - cellIndex(b.from) ||
              cellIndex(a.to) - cellIndex(b.to),
          );
          for (const { from, to, d } of pairs.slice(0, 12)) {
            // Search room to bend around the mall pad or a spur of water, capped well below the grid so
            // a far, genuinely stranded orphan cannot trigger a whole-grid flood on the fail path.
            const margin = Math.min(
              160,
              Math.max(64, Math.round(Math.sqrt(d)) * 2),
            );
            const path = leastCostPath(t0, from, to, {
              slopeWeight: 0.5,
              diagonal: true,
              forbidBeach: true, // spec 140 — the connector bends inland, never onto sand
              blocked: (x, y) =>
                residentialSetbackKeys.has(`${x},${y}`) ||
                shopCells.has(`${x},${y}`),
              margin,
            });
            if (!path || path.length < 2) continue;
            // Dry-run the stroke (no ribbon side effect), then commit ONLY if it truly merges the
            // orphan into the main web — never a staircase that leaves isolated cells behind.
            const cells = layRoad(path, 1, "avenue", true).filter(
              (c) => !shopCells.has(`${c.x},${c.y}`),
            );
            if (cells.length === 0) continue;
            const connIdx = new Set<number>(cells.map((c) => c.y * size + c.x));
            if (!bridges(orphanComp.min, roadIdx, connIdx, mainIdx)) continue;
            mergeAvenue(
              this.sim.state,
              layRoad(path, 1).filter((c) => !shopCells.has(`${c.x},${c.y}`)),
            ); // commit for real (records the ribbon)
            for (const k of connIdx) {
              roadIdx.add(k);
              mainIdx.add(k);
            }
            for (const k of orphanComp.cells) mainIdx.add(k); // the whole orphan is now main
            joinedAny = true;
            break;
          }
        }
        if (!joinedAny) break; // no orphan could be legally connected this pass — the rest are stranded
      }
      // Determinism-safe invariant (spec 148): after the repair the network is one web. A residual
      // orphan is a legitimate future-bridge/embedded-overlook exception, never a hard failure, so this
      // warns rather than throws — a boot must always complete. tests/roadConnectivity.test.ts pins the
      // >=99% single-component floor for the seed suite.
      const finalComps = roadComponents(this.sim.state.roads, size);
      if (finalComps.length > 1 && typeof console !== "undefined") {
        const orphanCells = this.sim.state.roads.length - finalComps[0]!.size;
        console.warn(
          `[spec148] road network has ${finalComps.length} components; ${orphanCells}/${this.sim.state.roads.length} cells stranded (largest ${((finalComps[0]!.size / this.sim.state.roads.length) * 100).toFixed(1)}%). Likely a future-bridge island or embedded rally overlook.`,
        );
      }
    }
    // Spec 149 — the BUS DEPOT: a surveyed pad beside the bus loop where the fleet parks overnight.
    // Sited AFTER the bus route (so the loop is unchanged — the rally-spur discipline) and AFTER the
    // fence cleanup (so the freshly laid gate spur is never pruned). Fail-soft: no in-margin fit means
    // no depot and the legacy single cosmetic coach keeps driving.
    // TRANSIT.COMPLETE.1 — build the route HERE, after the connectivity repair has made the road
    // network a single component and after the rally spur has laid its roads. This is the earliest
    // point at which the network the route is planned over is the network the world actually ships.
    const seedRegistry = this.seededWorldSurvey();
    const surfaceFrameId = seedRegistry.surfaceFrameId;
    const placements = this.runtimeZonedPlacements(surfaceFrameId);
    const { placementBoxes, ownedCells, residentialSetbacks } =
      extractPlacementsConstraints(placements, {
        frames: seedRegistry.frames,
        surfaceFrameId,
      });

    const corridorRouter =
      this.worldSeed === 4242
        ? createTransitCorridorPathfinder({
            terrain: t0,
            roadKind: this.sim.state.roadKind,
            roadWays: this.roadWays.filter(
              (w) => w.source !== "transit-loop" && w.source !== "depot-spur",
            ),
            placementBoxes,
            ownedCells,
            residentialSetbacks,
          })
        : undefined;

    this.busRoute = makeBusRoute(
      { roadKind: this.sim.state.roadKind },
      busAnchors,
      this.worldSeed === 4242
        ? { preserveOrder: true, pathfinder: corridorRouter }
        : undefined,
    );
    if (this.busRoute) {
      if (this.worldSeed === 4242) {
        const corridorPaving = computeTransitCorridorPavingCells(
          this.busRoute.loop,
          t0,
          residentialSetbacks,
          ownedCells,
          4.0,
        );
        mergeAvenue(this.sim.state, corridorPaving);
      }
      // ROAD.NET.CANON.1 — the bus route is planned over the authoritative drivable road graph, so
      // publish that same graph path as an authored surface way before any downstream minimap,
      // depot-siting, terrain-grading or renderer consumer reads `state.roadWays`. The authority flows
      // one way: `roadKind`/`state.roads` define the logical road graph; ribbons are derived surfaces
      // and must never be merged back into the drivable graph (their smoothed shoulders may legally
      // graze beach/kerb cells that cars and route planning must not drive).
      this.roadWays.push({
        path: [...this.busRoute.loop, this.busRoute.loop[0]!],
        kind: "avenue",
        width: 4,
        source: "transit-loop",
      });
      const tr = COLONY.transit;
      const roadKeys = new Set(this.sim.state.roadKind.keys());
      const depotBlocked = new Set<string>([
        ...taken,
        ...residentialSetbackKeys,
        ...fenceSetbackKeys,
        ...roadKeys,
      ]);
      for (const s of this.sim.state.structures)
        depotBlocked.add(`${Math.round(s.x)},${Math.round(s.y)}`);
      // Cell roads are not the rendered road footprint: smooth, multi-cell ribbons can cut across
      // cells that are absent from `roadKind`. Conservatively reserve the ribbon's smoothing/width
      // blocked-cell approximation before siting any plot, otherwise a logically cell-clean depot
      // can still overlap visible road geometry (seed 4242 regression, spec 149).
      const ribbonCells = conservativeRoadRibbonBlockedCells(
        this.roadWays,
        t0,
        tr.depotRoadRibbonClearanceCells,
      );
      for (const k of ribbonCells) depotBlocked.add(k);
      const site = findDepotSite(
        t0,
        this.busRoute.loop,
        depotBlocked,
        roadKeys,
        {
          longCells: tr.depotLongCells,
          deepCells: tr.depotDeepCells,
          minRoadGap: tr.depotMinRoadGap,
          maxRoadGap: tr.depotMaxRoadGap,
          maxHeightSpreadM: tr.depotMaxHeightSpreadM,
        },
        // The pad keeps clear of the rendered-ribbon reservation; the spur corridor does not have
        // to, because the corridor becomes a road. See corridorClear.
        ribbonCells,
      );
      if (site) {
        this.initialDepotSite = site;
        const padCells: Cell[] = [];
        for (let y = site.y; y < site.y + site.h; y++)
          for (let x = site.x; x < site.x + site.w; x++)
            padCells.push({ x, y });
        reserveParcelLand(this.sim.state, padCells); // houses can never spawn on the depot
        // The gate spur is a REAL drivable road (ribbon-rendered) — buses ride INTO the plot on it.
        const spurCells = layRoad(
          [site.roadCell, site.gate],
          1,
          "street",
          false,
          "depot-spur",
        );
        // The surveyed gate is dry/in-bounds by the siting contract but may fail the generic
        // `roadCellOk` shoulder/slope filter at a cut edge. The centre-line ribbon still reaches it;
        // pin both endpoints into the drivable graph so the apron seam can never become a visual-only
        const spurKeys = new Set(spurCells.map((c) => `${c.x},${c.y}`));
        for (const endpoint of [site.roadCell, site.gate]) {
          const k = `${endpoint.x},${endpoint.y}`;
          if (!spurKeys.has(k)) {
            spurCells.push({ ...endpoint });
            spurKeys.add(k);
          }
        }
        const outDx = -site.inward.x;
        const outDy = -site.inward.y;
        for (let s = 1; s <= 2; s++) {
          const ax = site.roadCell.x + outDx * s;
          const ay = site.roadCell.y + outDy * s;
          for (let w = -1; w <= 1; w++) {
            const wx = ax + outDy * w;
            const wy = ay + outDx * w;
            const k = `${wx},${wy}`;
            if (
              roadCellOk(t0, wx, wy) &&
              !residentialSetbackKeys.has(k) &&
              !fenceSetbackKeys.has(k) &&
              !spurKeys.has(k)
            ) {
              spurCells.push({ x: wx, y: wy });
              spurKeys.add(k);
            }
          }
        }
        mergeAvenue(this.sim.state, spurCells);
        // Spec 149 — the spur belongs to the BUSES. Fence it off from ambient car traffic (all its
        // cells except the loop junction) so a car never drives the dead-end into a maneuvering bus.
        this.sim.state.busDepotSpurCells = new Set(
          spurCells
            .filter(
              (c) =>
                !(c.x === site.roadCell.x && c.y === site.roadCell.y) &&
                // Spec 180 R11: a spur apron laid over an EXISTING street must not turn that
                // street into a car-free zone. With the smaller plots the depot can sit beside a
                // through street (seed 7), and fencing its apron cut the street in two, so ambient
                // traffic lost connectivity. Only cells the spur itself added are bus-only.
                !roadKeys.has(`${c.x},${c.y}`),
            )
            .map((c) => `${c.x},${c.y}`),
        );
        const layout = depotLayout(site, {
          baysTotal: tr.baysTotal,
          laneDepth: tr.depotLaneDepth,
          bayDepth: tr.depotBayDepth,
        });
        this.busDepot = { site, layout };
        // Terrain leveling grades the pad flat (useTerrainLeveling reads this off the state, the
        // commercial-pad path), so slab, buses and the walker's ground share one height.
        this.sim.state.busDepotPad = {
          x: site.x,
          y: site.y,
          w: site.w,
          h: site.h,
        };
        // Fleet geometry over the SAME smoothed loop the render drives, plus spur + bay paths.
        const loopPath = busLoopPath(this.busRoute.loop);
        const spurPath = buildPath(
          [
            { x: layout.gate.x, y: layout.gate.y },
            { x: site.roadCell.x, y: site.roadCell.y },
          ],
          false,
        );
        const bayPaths = layout.bays.map((b) =>
          buildPath(smoothOpen(b.path, 1), false),
        );
        this.fleetPaths = {
          loop: loopPath,
          spur: spurPath,
          bays: bayPaths,
          gateHeading: layout.gate.headingOut,
        };
        // ORDER MATTERS. The anchors resolve WHERE A BUS STOPS, and the fleet geometry must be
        // built from that answer rather than deriving a second one of its own.
        //
        // BUS.BOARD.1 — the SAME loopPath the fleet samples poses from, so the pole the player
        // walks to is exactly STOP_VERGE_OFFSET_CELLS from the halted bus at every stop.
        // BUS.LANE.1 — anchored on the pose the bus REALLY halts at (its lane), not the
        // centre-line, so the pole stays exactly the verge offset from the doors.
        // BUS.STOP.CLEAR.1 — a halt may not land inside a junction. The cap outlines are the same
        // footprint paint suppression and venue placement use; a stop whose projection falls in one
        // slides along the route until it is clear.
        const stopJunctions = attachCapPolys(findJunctionZones(this.roadWays));
        this.stopAnchors = computeBusStopAnchors(
          loopPath,
          this.busRoute.stops,
          undefined,
          COLONY.transit.busLaneOffsetCells,
          (x, y) =>
            stopJunctions.some(
              (z) => z.poly.length >= 3 && nearPoly(x, y, z.poly, 0.5),
            ),
        );
        this.fleetGeom = makeFleetGeometry(
          loopPath,
          spurPath,
          bayPaths,
          this.busRoute.stops,
          // ...and the fleet dwells at the anchored arcs. Letting it re-project the authored cells
          // put the DWELL back in the junction the anchor had just slid out of, leaving the coach
          // in the crossroads with its sign 6.7 cells up the road — out of Board range, which is
          // how the boarding test caught it.
          this.stopAnchors.map((a) => a.arc),
        );
        this.busFleet = makeFleet(COLONY.transit, this.worldSeed); // seed the free-bay lottery per world
      }
    }
    // Founder doors are deterministic seed geometry, not resident state. Both published layout
    // surveys and boots must see the same anchors before exact seeded-placement preflight.
    const [joePlot, viwPlot] = this.neighborhood.lots;
    if (joePlot) retargetParcelAccess(joePlot, streetDoorDir(joePlot));
    if (viwPlot && !viwPlot.reservedFor) retargetParcelAccess(viwPlot, "e");

    // WORLD.SURVEY.1 — a SURVEY boot stops here. Everything above built the physical world:
    // terrain, neighbourhoods, the commercial reserve, hamlets, parcels, the road network, the bus
    // route, the depot and the fleet geometry. Everything below populates it — stored social
    // timelines, the named founders, saved blueprints, the bot adapter, a window listener — none of
    // which any geometric question about a seed can depend on.
    //
    // This exists so seeds can be QUALIFIED in bulk (scripts/seedQualify.ts). It is not a "fast
    // mode" for the game: a surveyed runtime has no residents and must never be handed to the UI.
    if (opts.initialWorldLayout) {
      this.hydrateWorldLayout(opts.initialWorldLayout as WorldLayoutDocument);
    }
    if (this.surveyOnly) return;
    restoreColony(this.sim.state); // re-place settlers + restore the Kookerverse ledger
    // Spec 082 — restore stored Kookerbook profiles BEFORE seeding Joe: ensureKbProfile skips
    // citizens that already have a profile, so a restored timeline is never clobbered by a fresh
    // founder profile (the bug: seed-then-restore overwrote Joe's stored posts with a 1-post reset).
    this.restoreKookerbook();
    this.seedJoe(); // spec 078 — Joe the Crab takes up residence on the shore-most homestead
    this.seedViw(); // spec 083 — Viw the Builder takes the homestead beside him
    this.seedJack(); // player/UI lane — Jack is visible as an in-world reviewer avatar
    this.seedRallyFriend(); // phase-1 S1 — a friend waits at the night rally so the meetup completes
    this.restoreBlueprints(); // spec 077 P4.5 — stored designs regenerate their houses on reload
    // Spec 077 P4 — listen for blueprint_saved posted back by the House Builder popup. Same-origin
    // only; the script is validated before anything is stored or built. Guarded for node test runs.
    if (typeof window !== "undefined") {
      window.addEventListener("message", (e: MessageEvent) => {
        if (e.origin !== window.location.origin) return;
        const d = e.data as {
          type?: string;
          lotId?: string;
          script?: string;
        } | null;
        if (
          !d ||
          d.type !== "blueprint_saved" ||
          typeof d.lotId !== "string" ||
          typeof d.script !== "string"
        )
          return;
        this.applyBlueprint(d.lotId, d.script);
      });
    }
    // Resolve the real reply source asynchronously (in-cluster: nginx-proxied Hermes; else mock).
    void this.initBotAdapter();
  }

  /** Swap in the runtime-resolved bot adapter (Hermes via the nginx proxy in-cluster) once known. */
  private async initBotAdapter(): Promise<void> {
    try {
      const adapter = await resolveBotAdapter();
      this.botService.setAdapter(adapter);
      this.emit(); // refresh botSource in the UI
    } catch {
      /* keep the sync default (mock) on any failure */
    }
  }

  /** Roll a fresh playful settler name for the immigration dialog. */
  rollName(): string {
    return randomSettlerName(this.sim.rng);
  }

  /** Register a settler with the real kooker user service, place them, inject their holdings. */
  async registerSettler(
    name: string,
  ): Promise<{ card: KookerCard; holdings: number; settlement: number }> {
    const card = await kookerRegister(name);
    const res = addSettler(this.sim.state, this.sim.rng, card);
    saveColony(this.sim.state);
    this.emit();
    return {
      card,
      holdings: res?.holdings ?? 0,
      settlement: res?.settlement ?? 0,
    };
  }

  /** Border Control: generate the next candidate family at the border (status: triage). */
  async addNewcomer(overrides?: HouseholdOverrides): Promise<Household> {
    const h = await this.backend.addNewcomer(overrides);
    this.emit();
    return h;
  }
  /** Operator decision on a border candidate (approve / hold / decline). Approve boots a bot. */
  async decideNewcomer(id: string, decision: Decision): Promise<void> {
    const h = await this.backend.decide(id, decision);
    this.emit(); // reflect approved/held/rejected immediately
    if (h && decision === "approve" && h.status === "approved") {
      const bot = await this.botService.create(h); // boot a bot, inject its life history, get its first reply
      // Spec 074 — if the patrol bot allocated a plot, register this household's lead as a named citizen.
      // The Hermes pod + kooker user mint happen out-of-process (separate PRs against kooker-bot-spawner /
      // kooker-user, joekookerbot merges) — here we just hold the engine-side record.
      if (bot && bot.plotId) {
        const plot = this.cityPlan.plots.find((p) => p.id === bot.plotId);
        if (plot) {
          const citizen = this.citizens.register(h, plot, Date.now());
          // Spec 082 — every citizen gets a Kookerbook profile at registration.
          if (citizen) {
            const lead0 = h.members[0];
            this.ensureKbProfile({
              citizenId: citizen.id,
              alias: citizen.displayName,
              bio: lead0?.occupation
                ? `New in Landing One. Works as a ${lead0.occupation}.`
                : "New in Landing One.",
              plotId: citizen.plotId,
              address: citizen.plotName,
              kind: "human",
            });
          }
          // Spec 076 — give the newcomer a real HOMESTEAD parcel (not just the flavour plot name), so
          // their avatar walks to a homestead that is actually theirs. If the colony can afford it
          // (materials + a free hand), raise the house right away; otherwise the Build button stands
          // ready on their plot in the Homesteads panel.
          if (citizen) {
            // Spec 085 — the economic arrival: the newcomer lands with a ₭ deposit, BUYS the deed to
            // a free plot, then hires Viw to build what they can afford. The whole trade in one move.
            this.seedDeposit(citizen.id);
            const wallet = this.walletK(citizen.id);
            const freeLot = this.neighborhood.lots.find(
              (l) => !l.ownerCitizenId && !l.reservedFor && this.plotPriceK(l) <= wallet,
            );
            if (freeLot && this.purchaseLot(citizen.id, freeLot.id)) {
              this.commissionLot(freeLot.id); // Viw raises a home for the remaining purse
            }
            // Spec 079 P1 — if the newcomer can still afford a shop plot after their home, they take
            // one on the high street: the city's first shopkeepers grow from the same arrivals.
            const shop = this.cheapestFreeShop();
            if (
              shop &&
              this.walletK(citizen.id) >= this.shopPriceK(shop.kind)
            ) {
              this.buyCommercialShop(citizen.id, shop.id);
            }
          }
          // Spec 076 — mint the real kooker sub-user + Hermes pod for this citizen, owned by the player
          // (parentUserId). Best-effort: never blocks the game if the backend is unreachable.
          const lead = h.members[0];
          if (lead) {
            const { firstName, lastName } = splitName(lead.name);
            void spawnCitizenSubUser({
              firstName,
              lastName,
              age: lead.age,
              profession: lead.occupation,
            }).then((r) => {
              if (!r.ok)
                console.warn(
                  "[citylife] citizen sub-user spawn deferred:",
                  r.error,
                );
            });
          }
        }
      }
      this.emit();
    }
  }

  /** Spec 165 — where a citizen's first-person senses are sampled from. For any citizen the player
   *  is NOT driving (every NPC bot), that is the roster twin's own cell — nothing else moves them.
   *  For the one the player IS stepped into, the camera capsule wins: `fpCameraCell` is authoritative
   *  over the twin's `pos` wherever it exists, so a bot asking "where am I and what is near me"
   *  would otherwise get an answer that lags the player's actual eyes. Null means "use the twin". */
  private fpViewOrigin(citizenId: string): { x: number; y: number } | null {
    if (this.fpRidingBusId !== null && citizenId === this.fpCitizenId) {
      const pose = this.busPoseOf(this.fpRidingBusId);
      if (pose) return { x: pose.x, y: pose.y };
    }
    return citizenId === this.fpCitizenId ? this.fpCameraCell : null;
  }

  /** Spec 074 — engine-side first-person view of one citizen (cheap, deterministic JSON). The
   *  governor loop reads this every tick + may pair it with a costly PNG snapshot (vision). */
  firstPersonView(citizenId: string): FirstPersonView | null {
    return firstPersonView(
      this.sim.state,
      citizenId,
      this.citizens,
      this.fpViewOrigin(citizenId),
    );
  }

  /** Spec 074 — the citizen's VISION as a PNG data URL: what they actually see standing at their
   *  home, looking down their street. Resolves the home cell + the nearest road from the roster +
   *  first-person view, then has the renderer drop to eye height and capture one frame. Returns null
   *  before the renderer starts, for an unknown citizen, or if they have no road in sight yet. */
  firstPersonPNG(citizenId: string): string | null {
    if (!this.renderer) return null;
    const c = this.citizens.byId(citizenId);
    if (!c) return null;
    // Spec 165 — deliberately NOT the capsule origin: this PNG is rendered from `c.homeXY` below,
    // so the road it looks toward must be resolved from the same home cell, not from wherever the
    // player currently stands.
    const view = firstPersonView(this.sim.state, citizenId, this.citizens);
    const look = view?.nearestRoad ?? {
      x: this.sim.state.terrain.landing.x,
      y: this.sim.state.terrain.landing.y,
    };
    return this.renderer.firstPersonPNG(c.homeXY, { x: look.x, y: look.y });
  }

  /** Photo-mode automation hook: pair a screenshot-capable PNG with a deterministic, public-safe HUD evidence payload. */
  captureFirstPersonDemo(): FirstPersonDemoCapture | null {
    const ui = this.getUiState().firstPerson;
    const view = ui.view;
    if (!ui.active || !ui.citizenId || !view) return null;
    const round = (n: number, places = 2) => Number(n.toFixed(places));
    const action = view.interactionPrompt?.label ?? null;
    const clockLabel = `Day ${view.clock.day} ${String(view.clock.hour).padStart(2, "0")}:${String(view.clock.minute).padStart(2, "0")}`;
    const guidedTarget = ui.guidedTarget;
    const hudLines = [
      action ?? "No nearby action",
      guidedTarget
        ? `Guided walk ${guidedTarget.label} (${guidedTarget.x}, ${guidedTarget.y}) · ${formatDistanceLabel(guidedTarget.remainingDistance)}`
        : null,
      guidedTarget?.nextWaypoint
        ? `Next leg (${guidedTarget.nextWaypoint.x}, ${guidedTarget.nextWaypoint.y})`
        : null,
      ui.blockedReason ? `Blocked ${ui.blockedReason}` : null,
      view.mood.hungry ? "colony hungry" : null,
      view.mood.brownout ? "brownout" : null,
      view.mood.fever > 0.4 ? "illness spreading" : null,
    ].filter((line): line is string => Boolean(line));

    return {
      evidence: {
        citizenId: ui.citizenId,
        citizenName: ui.citizenName ?? view.citizen.displayName,
        position: {
          x: round(view.citizen.positionXY.x),
          y: round(view.citizen.positionXY.y),
        },
        heading: round(view.citizen.heading, 3),
        lookPitch: round(ui.lookPitch, 3),
        action,
        guidedTarget,
        blockedReason: ui.blockedReason,
        clockLabel,
        hudLines,
      },
      pngDataUrl: this.renderer ? this.firstPersonPNG(ui.citizenId) : null,
    };
  }

  /** P2 — turn a player's magic prompt into a PG-safe colonist personality (safety enforced on the
   *  prompt and the generated text). Returns a discriminated result so the UI shows the reason on reject. */
  generatePersonality(
    magicPrompt: string,
  ): Promise<
    { ok: true; personality: string } | { ok: false; reason: string }
  > {
    return this.botService.generatePersonality(magicPrompt);
  }

  /** P1 — record the logged-in operator name (from auth). Marks their avatar + gates the step-into.
   *  The name is now only a label + the legacy fallback; identity is keyed off the kooker userId
   *  (see setOperatorUserId). Still attempts a claim so an order of name-then-userId resolves either way. */
  setOperatorName(name: string | null): void {
    this.operatorName = name && name.trim() ? name.trim() : null;
    this.claimOwnCitizen();
    this.updateOperatorCar();
    if (this.fpCitizenId && !this.canStepIntoCitizen(this.fpCitizenId)) {
      this.exitFirstPerson();
      return;
    }
    this.emit();
  }

  /** Identity-key the player view to the authenticated kooker userId (decoded from the JWT in
   *  authClient), NOT the display name. Stamps (claims) the citizen the player owns so own-data and
   *  step-into resolve by user id even when names collide. Re-evaluates the step-into guard like
   *  setOperatorName, so flipping identity drops a now-disallowed first-person session. */
  setOperatorUserId(userId: string | null): void {
    const nextUserId = userId && userId.trim() ? userId.trim() : null;
    if (nextUserId !== this.operatorUserId) {
      this.authoritativeHomeTruth = null;
      this.starterCatalogueManifest = null;
      this.authoritativeNeighbourhoodKeys = [];
      this.ownedDriveInputGeneration++;
      this.authoritativeCar = null;
      this.ownedDrivePose = null;
      this.authoritativeWalkingPose = null;
      this.lastAppliedSnapshotSeq = 0;
      this.ownedDriveInput = {};
      this.ownedDriveSeated = false;
      this.guidedDriveActiveUntil = 0;
      this.guidedTargetHeading = null;
      this.sim.state.remoteRacers?.clear();
      if (this.sim.state.operatorCar) {
        this.sim.state.operatorCar = null as any;
      }
      if (this.multiplayerClient) {
        this.multiplayerClient.disconnect();
        this.multiplayerClient = null;
      }
    }
    this.operatorUserId = nextUserId;
    this.claimOwnCitizen();
    this.updateOperatorCar();
    if (this.fpCitizenId && !this.canStepIntoCitizen(this.fpCitizenId)) {
      this.exitFirstPerson();
      return;
    }
    this.emit();
  }

  getOperatorUserId(): string | null {
    return this.operatorUserId;
  }

  /** Identity claim / backfill: once both the login name and kooker userId are known, stamp the userId
   *  onto the citizen the player owns — matched by name ONCE, then identity-keyed forever after. A
   *  no-op if the userId is unknown, if the user already owns a stamped citizen (so a later name
   *  collision can never re-point them), or if no unclaimed name match exists yet (the citizen may be
   *  created later; operatorCitizenId still resolves it by the unclaimed-name fallback until claimed). */
  private claimOwnCitizen(): void {
    if (!this.operatorUserId) return;
    if (this.citizens.byKookerUserId(this.operatorUserId)) return; // already claimed
    const target = this.citizens.resolveOwnCitizenId(
      this.operatorUserId,
      this.operatorName,
    );
    if (target) this.citizens.setKookerUserId(target, this.operatorUserId);
  }

  /** Player-view guard: operators/admins may step into any citizen; CITYLIFE_PLAYER may only enter their own. */
  private stepInCitizenIds(): string[] {
    if (!this.playerView) return this.citizens.list().map((c) => c.id);
    const own = this.operatorCitizenId();
    return own ? [own] : [];
  }

  private canStepIntoCitizen(citizenId: string): boolean {
    return this.stepInCitizenIds().includes(citizenId);
  }

  /** Spec 096 — the handling effect of a part as short up/down badges, so the Garage HUD shows at a
   *  glance what fitting it does (the core promise: a part changes performance, not just looks). Empty
   *  for a pure cosmetic. Pure + deterministic. */
  private partEffects(kind: CarPartKind): { label: string; up: boolean }[] {
    const LABELS: [keyof CarStatVector, string][] = [
      ["topSpeed", "Spd"],
      ["acceleration", "Acc"],
      ["grip", "Grip"],
      ["braking", "Brk"],
    ];
    const d = CAR_PARTS[kind].statDeltas;
    const out: { label: string; up: boolean }[] = [];
    for (const [stat, label] of LABELS) {
      const v = d[stat];
      if (typeof v === "number" && v !== 0) out.push({ label, up: v > 0 });
    }
    return out;
  }

  /** Player data isolation: turn the restricted CITYLIFE_PLAYER view on/off. When on, the HUD shows only
   *  the player's own data + others' public presence (see uiState.citizens). The login/role-gating slice
   *  flips this on for a player; operators/admins keep the whole-colony view. */
  setPlayerView(on: boolean): void {
    this.playerView = on;
    if (this.fpCitizenId && !this.canStepIntoCitizen(this.fpCitizenId)) {
      this.exitFirstPerson();
      return;
    }
    this.emit();
  }

  /** The citizen the signed-in player owns. Identity FIRST: the citizen stamped with the operator's
   *  kooker userId (claimed at login). Falls back to a display-name match only for an UNCLAIMED citizen
   *  (legacy / not-yet-claimed), so a colliding name can never resolve to another user's citizen.
   *  Pure read with no side effects — the claim/stamp happens in setOperatorUserId / setOperatorName. */
  operatorCitizenId(): string | null {
    return this.citizens.resolveOwnCitizenId(
      this.operatorUserId,
      this.operatorName,
    );
  }

  /** Spec 096 / PLAYER.CAR.1.S5 — persist an acquired car for the operator citizen and refresh
   *  the in-world parked car mesh immediately. Guards against identity mismatch if expectedCitizenId
   *  is provided. Returns true if persisted and refreshed. */
  acquireCar(spec: CarSpec, expectedCitizenId?: string): boolean {
    const id = this.operatorCitizenId();
    if (!id) return false;
    if (expectedCitizenId && id !== expectedCitizenId) return false;
    saveCar(id, spec);
    this.updateOperatorCar();
    this.emit();
    return true;
  }

  /** Apply a server ownership read only to the identity that requested it.
   * Local tuning may survive only when its model matches the authoritative car. */
  applyVehicleOwnership(
    userId: string,
    keys: readonly string[] | null,
  ): boolean {
    if (userId !== this.operatorUserId) return false;
    const owned = resolveOwnedCar(keys);
    const carChanged = owned?.id !== this.authoritativeCar?.id || !owned;
    this.authoritativeCar = owned;
    const citizenId = this.operatorCitizenId();
    if (owned && citizenId) {
      const stored = hasStoredCar(citizenId) ? loadCar(citizenId) : null;
      if (!stored || stored.id !== owned.id) saveCar(citizenId, owned);
    }
    const truth = this.authoritativeHomeTruth;
    const isResident =
      truth &&
      (truth.onboardingState === "RESIDENT" ||
        truth.isResident === true ||
        truth.status === "RESIDENT" ||
        truth.arrivalStatus === "RESIDENT");
    const geom = truth?.geometry;
    const spawn = geom?.spawn;
    if (
      isResident &&
      owned &&
      spawn &&
      typeof spawn.x === "number" &&
      Number.isFinite(spawn.x) &&
      typeof spawn.y === "number" &&
      Number.isFinite(spawn.y)
    ) {
      this.ownedDrivePose = {
        x: spawn.x,
        y: spawn.y,
        heading:
          typeof (spawn as any).heading === "number" &&
          Number.isFinite((spawn as any).heading)
            ? (spawn as any).heading
            : 0,
        speed: 0,
      };
      this.ownedDriveInputGeneration++;
      this.ownedDriveInput = {};
    } else if (carChanged) {
      this.ownedDriveInputGeneration++;
      this.ownedDrivePose = null;
      this.ownedDriveInput = {};
    }
    this.updateOperatorCar();
    this.emit();
    return true;
  }

  /** Spec 096 / PLAYER.CAR.1.S5 — whether the operator citizen has a stored car in their garage. */
  hasStoredCar(expectedCitizenId?: string): boolean {
    const id = this.operatorCitizenId();
    if (!id) return false;
    if (expectedCitizenId && id !== expectedCitizenId) return false;
    return hasStoredCar(id);
  }

  /** Spec 096 Slice D — buy a car part with the player's in-game city coin (KCO). Records ownership so
   *  the part can then be mounted (the Street Rod buy-then-bolt-on loop). Free parts own for nothing; a
   *  paid part is gated on the exact ledger balance and moves the in-game double-entry ledger only (the
   *  real-kooker-ledger mirror is a later, furniture-lane-coordinated slice). */
  buyCarPart(kind: string): boolean {
    const id = this.operatorCitizenId();
    if (!id) return false;
    const def = CAR_PARTS[kind as CarPartKind];
    if (!def) return false;
    if (ownsCarPart(id, def.kind)) return true; // already owned (incl. free) — no charge
    const price = def.cost;
    if (price <= 0) {
      ownCarPart(id, def.kind);
      this.emit();
      return true;
    }
    if (ledgerBalance(this.sim.state.ledger, `citizen:${id}`) < price)
      return false;
    const c = this.citizens.byId(id);
    const posted = ledgerPost(
      this.sim.state.ledger,
      `${c?.displayName ?? id} buys a ${def.label} for ${price} ${CURRENCY}`,
      [
        { account: `citizen:${id}`, amount: -price },
        { account: CAR_SHOP_ACCOUNT, amount: price },
      ],
    );
    if (!posted) return false;
    ownCarPart(id, def.kind);
    this.kbPost(id, "event", `Bought a ${def.label} for ${price} city coin.`);
    this.emit();
    return true;
  }

  /** Spec 096 — mount a bolt-on part on the signed-in player's car. The part must be OWNED (buy it
   *  first); one part per socket (a new part on a socket replaces the old). No-op without an operator,
   *  for an unknown kind, or for an unowned part. */
  mountCarPart(kind: string): boolean {
    const id = this.operatorCitizenId();
    if (!id) return false;
    const def = CAR_PARTS[kind as CarPartKind];
    if (!def) return false;
    if (!ownsCarPart(id, def.kind)) return false; // must own it first
    const car = loadCar(id);
    const kept = validCarParts(car.parts).filter(
      (k) => CAR_PARTS[k].socket !== def.socket,
    );
    saveCar(id, { ...car, parts: [...kept, def.kind] });
    this.updateOperatorCar();
    this.emit();
    return true;
  }

  /** Spec 096 — remove a bolt-on part from the player's car. No-op without an operator. */
  unmountCarPart(kind: string): boolean {
    const id = this.operatorCitizenId();
    if (!id) return false;
    const car = loadCar(id);
    const next = validCarParts(car.parts).filter((k) => k !== kind);
    saveCar(id, { ...car, parts: next });
    this.updateOperatorCar();
    this.emit();
    return true;
  }

  /** Spec 096 H — repaint a channel of the signed-in player's car. The colour must be one of the curated
   *  palette swatches for that channel (so paint stays curated + deterministic). Updates the stored car
   *  and the in-world mesh. No-op without an operator, for an unknown channel, or an off-palette colour. */
  setCarPaint(channel: string, color: number): boolean {
    const id = this.operatorCitizenId();
    if (!id) return false;
    const palette = PAINT_PALETTES[channel as PaintChannel];
    if (!palette || !palette.includes(color)) return false;
    const car = loadCar(id);
    saveCar(id, { ...car, paint: { ...car.paint, [channel]: color } });
    this.updateOperatorCar();
    this.emit();
    return true;
  }

  /** Spec 096 G — list a bolt-on part the player owns on the Kookerbook car-part classifieds for city
   *  coin. The part must be owned and NOT currently mounted (unmount it first); listing escrows it out of
   *  the seller's garage onto the public board. No-op without an operator, for an unknown / free /
   *  unowned / mounted part, or a non-positive price. */
  listCarPartForSale(kind: string, price: number): boolean {
    const id = this.operatorCitizenId();
    if (!id) return false;
    const def = CAR_PARTS[kind as CarPartKind];
    if (!def || def.cost === 0) return false; // unknown or a free/universal part
    if (!ownsCarPart(id, def.kind)) return false;
    if (validCarParts(loadCar(id).parts).includes(def.kind)) return false; // unmount first
    if (!Number.isFinite(price) || price <= 0) return false;
    const market = addCarPartListing(
      loadCarPartMarket(),
      id,
      def.kind,
      Math.round(price),
    );
    if (!findCarPartListing(market, carPartListingId(id, def.kind)))
      return false; // rejected (board full)
    unownCarPart(id, def.kind);
    saveCarPartMarket(market);
    this.kbPost(
      id,
      "event",
      `Listed a ${def.label} for ${Math.round(price)} city coin.`,
    );
    this.emit();
    return true;
  }

  /** Spec 096 G — pull the player's own listing back off the board; the part returns to their garage. */
  unlistCarPart(listingId: string): boolean {
    const id = this.operatorCitizenId();
    if (!id) return false;
    const listing = findCarPartListing(loadCarPartMarket(), listingId);
    if (!listing || listing.sellerCitizenId !== id) return false;
    ownCarPart(id, listing.kind);
    saveCarPartMarket(removeCarPartListing(loadCarPartMarket(), listingId));
    this.emit();
    return true;
  }

  /** Spec 096 G — buy a listed part from another player. City coin moves buyer -> seller on the in-game
   *  ledger, the part lands in the buyer's garage and the listing clears. Gated on the buyer's exact
   *  balance; you cannot buy your own listing (unlist it) or one you already own. */
  buyCarPartListing(listingId: string): boolean {
    const id = this.operatorCitizenId();
    if (!id) return false;
    const listing = findCarPartListing(loadCarPartMarket(), listingId);
    if (!listing) return false;
    if (listing.sellerCitizenId === id) return false; // unlist your own instead
    if (ownsCarPart(id, listing.kind)) return false; // already own one
    if (ledgerBalance(this.sim.state.ledger, `citizen:${id}`) < listing.price)
      return false;
    const buyer = this.citizens.byId(id);
    const def = CAR_PARTS[listing.kind];
    const posted = ledgerPost(
      this.sim.state.ledger,
      `${buyer?.displayName ?? id} buys a ${def.label} for ${listing.price} ${CURRENCY}`,
      [
        { account: `citizen:${id}`, amount: -listing.price },
        {
          account: `citizen:${listing.sellerCitizenId}`,
          amount: listing.price,
        },
      ],
    );
    if (!posted) return false;
    ownCarPart(id, listing.kind);
    saveCarPartMarket(removeCarPartListing(loadCarPartMarket(), listingId));
    this.kbPost(
      id,
      "event",
      `Bought a ${def.label} from the classifieds for ${listing.price} city coin.`,
    );
    this.emit();
    return true;
  }

  /** Spec 096 — (re)render the signed-in player's car parked in the world, a cell off their home (the
   *  land-next-to-your-car spot). Called whenever the operator or the car changes. Render-only. */
  private updateOperatorCar(): void {
    if (!this.renderer) return;
    if (this.operatorUserId && this.authoritativeCar) {
      const ownedCar = this.currentPlayerOwnedCarSpec();
      if (!ownedCar) {
        this.renderer.setOperatorCar(null, null);
        return;
      }
      const pose = this.ownedDrivePose;
      let entrance: { x: number; y: number } | null = pose;
      if (!entrance) {
        const homeTruth = this.authoritativeHomeTruth;
        const isResident =
          homeTruth &&
          (homeTruth.onboardingState === "RESIDENT" ||
            homeTruth.isResident === true ||
            homeTruth.status === "RESIDENT" ||
            homeTruth.arrivalStatus === "RESIDENT");
        if (homeTruth && isHomeOwned(homeTruth) && !isResident) {
          entrance = this.propertyRoadEntrance(homeTruth);
        }
        if (!entrance) {
          entrance = this.commercialDistrict?.garagePad?.roadTarget ?? null;
        }
      }
      if (
        entrance &&
        (this.sim.state.roadSet.has(
          `${Math.round(entrance.x)},${Math.round(entrance.y)}`,
        ) ||
          this.isRoadSurface(entrance.x, entrance.y))
      ) {
        this.renderer.setOperatorCar(ownedCar, {
          x: entrance.x,
          y: entrance.y,
        });
        // Ownership can arrive before the world renderer/layout. Seat only when
        // both are ready; the same path runs again at world start.
        if (!pose) {
          const ahead = [
            [1, 0],
            [0, 1],
            [-1, 0],
            [0, -1],
          ].find(([dx, dy]) =>
            this.sim.state.roadSet.has(
              `${Math.round(entrance.x) + dx},${Math.round(entrance.y) + dy}`,
            ),
          );
          if (ahead) {
            this.ownedDrivePose = {
              x: entrance.x,
              y: entrance.y,
              heading: Math.atan2(ahead[1], ahead[0]),
              speed: 0,
            };
            this.ownedDriveSeated = true;
            if (this.sim.state.operatorCar) {
              this.sim.state.operatorCar.spec = ownedCar;
              this.sim.state.operatorCar.cell = { x: entrance.x, y: entrance.y };
              this.sim.state.operatorCar.heading = this.ownedDrivePose.heading;
            } else {
              this.sim.state.operatorCar = {
                spec: ownedCar,
                cell: { x: entrance.x, y: entrance.y },
                heading: this.ownedDrivePose.heading,
              };
            }
            useRoadNetwork.setState({
              builderActive: false,
              worldViewActive: false,
            });
          }
        } else {
          if (this.sim.state.operatorCar) {
            this.sim.state.operatorCar.spec = ownedCar;
            this.sim.state.operatorCar.cell = { x: entrance.x, y: entrance.y };
            this.sim.state.operatorCar.heading = pose.heading;
          } else {
            this.sim.state.operatorCar = {
              spec: ownedCar,
              cell: { x: entrance.x, y: entrance.y },
              heading: pose.heading,
            };
          }
        }
        return;
      }
      // A roster citizen's local home is not authoritative property ownership.
      this.renderer.setOperatorCar(null, null);
      return;
    }
    const id = this.operatorCitizenId();
    const c = id ? this.citizens.byId(id) : null;
    if (!id || !c) {
      // A signed-in human is not necessarily a Border Patrol household/citizen.
      // Their verified car still exists: stage it at the surveyed Gearbox road
      // entrance without minting a citizen, a local deed, or a fictional home.
      const entrance = this.commercialDistrict?.garagePad?.roadTarget;
      if (
        this.operatorUserId &&
        this.authoritativeCar &&
        entrance &&
        this.sim.state.roadSet.has(`${entrance.x},${entrance.y}`)
      ) {
        this.renderer.setOperatorCar(
          this.currentPlayerOwnedCarSpec(),
          entrance,
        );
        return;
      }
      this.renderer.setOperatorCar(null, null);
      return;
    }
    const home = c.homeXY ?? c.pos;
    const cell = { x: Math.round(home.x) + 1, y: Math.round(home.y) };
    const stored = loadCar(id);
    const spec = this.operatorUserId
      ? this.authoritativeCar && stored.id === this.authoritativeCar.id
        ? stored
        : this.authoritativeCar
      : stored;
    this.renderer.setOperatorCar(spec, spec ? cell : null);
  }

  private propertyRoadEntrance(
    homeTruth: HomeTruth,
  ): { x: number; y: number } | null {
    if (!this.operatorUserId || !isHomeOwned(homeTruth) || !homeTruth.owned) {
      return null;
    }
    const activeRev = this.getActiveLayoutRevisionId();
    if (
      !activeRev ||
      !homeTruth.layoutRevision ||
      !layoutRevisionsMatch(activeRev, homeTruth.layoutRevision)
    ) {
      return null;
    }
    if (!this.frameMatchesWorldSeed(homeTruth.frameId)) {
      return null;
    }
    if (!homeTruth.plotId) {
      return null;
    }
    if (
      homeTruth.geometry &&
      homeTruth.geometry.plotId &&
      homeTruth.geometry.plotId !== homeTruth.plotId
    ) {
      return null;
    }
    const driveway = this.getPlayerHomeDriveway();
    if (!driveway?.cells || driveway.cells.length === 0) {
      return null;
    }
    // Sourced directly from surveyed driveway cells: identify the road cell
    // immediately adjacent to the driveway entrance.
    for (const cell of driveway.cells) {
      for (const [dx, dy] of [
        [0, 1],
        [0, -1],
        [1, 0],
        [-1, 0],
      ]) {
        const rx = cell.x + dx;
        const ry = cell.y + dy;
        if (
          this.sim.state.roadSet.has(`${rx},${ry}`) ||
          this.isRoadSurface(rx, ry)
        ) {
          return { x: rx, y: ry };
        }
      }
    }
    return null;
  }

  /** Keep server ownership authoritative while retaining this owner's mounted parts for that model. */
  private currentPlayerOwnedCarSpec(): CarSpec | null {
    const owned = this.authoritativeCar;
    if (!this.operatorUserId || !owned) return null;
    const citizenId = this.operatorCitizenId();
    if (!citizenId || !hasStoredCar(citizenId)) return owned;
    const stored = loadCar(citizenId);
    return stored.id === owned.id ? stored : owned;
  }

  private ownedDrivePose: OwnedDrivePose | null = null;
  private authoritativeWalkingPose: { x: number; y: number; heading: number } | null = null;
  private lastAppliedSnapshotSeq = 0;
  private ownedDriveInput: OwnedDriveInput = {};
  private ownedDriveSeated = false;
  private preTransitionSeated = false;
  private ownedDriveInputGeneration = 0;
  private guidedDriveActiveUntil = 0;
  private guidedTargetHeading: number | null = null;

  /** Changes synchronously when input authority changes, even before React renders. */
  getOwnedDriveInputGeneration(): number {
    return this.ownedDriveInputGeneration;
  }

  getOwnedDrivePose(): OwnedDrivePose | null {
    return this.operatorUserId &&
      this.authoritativeCar &&
      this.ownedDriveSeated &&
      (!this.raceState || this.raceState.mode === "idle")
      ? this.ownedDrivePose
      : null;
  }

  isOwnedDriveSeated(): boolean {
    return this.ownedDriveSeated;
  }

  getParkedCarPose(): { x: number; y: number; heading: number } | null {
    if (!this.operatorUserId || this.ownedDriveSeated) return null;
    if (this.ownedDrivePose) {
      return { x: this.ownedDrivePose.x, y: this.ownedDrivePose.y, heading: this.ownedDrivePose.heading };
    }
    const mpParked = this.multiplayerClient?.getParkedCar();
    if (mpParked) {
      const terrain = this.sim.state.terrain;
      const size = terrain?.size ?? 128;
      return {
        x: mpParked.x / 4 + size / 2,
        y: mpParked.z / 4 + size / 2,
        heading: mpParked.heading,
      };
    }
    return null;
  }

  getAuthoritativeWalkingPose(): { x: number; y: number; heading: number } | null {
    if (this.ownedDriveSeated) return null;
    return this.authoritativeWalkingPose
      ? { ...this.authoritativeWalkingPose }
      : null;
  }

  getWalkingCell(): { x: number; y: number } | null {
    if (this.ownedDriveSeated || this.fpRidingBusId !== null) return null;
    if (this.authoritativeWalkingPose) {
      return { x: this.authoritativeWalkingPose.x, y: this.authoritativeWalkingPose.y };
    }
    if (this.fpCameraCell) return { ...this.fpCameraCell };
    if (this.fpCitizenId) {
      const c = this.citizens.byId(this.fpCitizenId);
      if (c?.pos) return { ...c.pos };
    }
    return null;
  }

  canEnterOwnedCar(): boolean {
    const car = this.ownedDrivePose;
    const at = this.getWalkingCell();
    return !!(
      this.operatorUserId &&
      this.authoritativeCar &&
      car &&
      at &&
      !this.ownedDriveSeated &&
      this.fpRidingBusId === null &&
      Math.hypot(car.x - at.x, car.y - at.y) <= 2
    );
  }

  enterOwnedCar(): boolean {
    if (!this.canEnterOwnedCar()) return false;
    this.preTransitionSeated = false;
    this.ownedDriveInputGeneration++;
    this.ownedDriveSeated = true;
    this.ownedDriveInput = {};
    if (
      this.multiplayerClient &&
      this.multiplayerClient.getStatus() === "connected" &&
      this.ownedDrivePose
    ) {
      this.multiplayerInputSeq = 0;
      this.multiplayerClient.boardVehicle();
      if (this.multiplayerClient.getProtocolVersion() === 1) {
        const terrain = this.sim.state.terrain;
        const worldX = (this.ownedDrivePose.x - terrain.size / 2) * 4;
        const worldZ = (this.ownedDrivePose.y - terrain.size / 2) * 4;
        const worldY = terrain.worldY(
          Math.round(this.ownedDrivePose.x),
          Math.round(this.ownedDrivePose.y),
        );
        this.multiplayerClient.sendPose({
          x: worldX,
          y: worldY,
          z: worldZ,
          heading: this.ownedDrivePose.heading,
          speed: 0,
          mode: "driving",
          force: true,
        });
      }
    }
    this.emit();
    return true;
  }

  exitOwnedCar(): boolean {
    const car = this.getOwnedDrivePose();
    if (!car) return false;
    const t = this.sim.state.terrain;

    // Search candidate exit positions around the car so the driver is never trapped,
    // even on coastal roads, water edges, bridges, or tight parking situations.
    const candidates: { x: number; y: number }[] = [
      // 1. Driver/passenger doors (immediate lateral offset)
      {
        x: Math.round(car.x - Math.sin(car.heading)),
        y: Math.round(car.y + Math.cos(car.heading)),
      },
      {
        x: Math.round(car.x + Math.sin(car.heading)),
        y: Math.round(car.y - Math.cos(car.heading)),
      },
      // 2. Behind or in front of the vehicle
      {
        x: Math.round(car.x - Math.cos(car.heading)),
        y: Math.round(car.y - Math.sin(car.heading)),
      },
      {
        x: Math.round(car.x + Math.cos(car.heading)),
        y: Math.round(car.y + Math.sin(car.heading)),
      },
      // 3. Diagonal corners
      {
        x: Math.round(car.x - Math.sin(car.heading) - Math.cos(car.heading)),
        y: Math.round(car.y + Math.cos(car.heading) - Math.sin(car.heading)),
      },
      {
        x: Math.round(car.x + Math.sin(car.heading) - Math.cos(car.heading)),
        y: Math.round(car.y - Math.cos(car.heading) - Math.sin(car.heading)),
      },
    ];

    const isPassable = (x: number, y: number): boolean => {
      if (
        t &&
        typeof t.size === "number" &&
        (x < 2 || x >= t.size - 2 || y < 2 || y >= t.size - 2)
      ) {
        return false;
      }
      return this.blockedStepReason(x, y) === null && !t.isWater(x, y);
    };

    const startX = Math.round(car.x);
    const startY = Math.round(car.y);

    let exitCell = candidates.find((c) => {
      if (!isPassable(c.x, c.y)) return false;
      const dx = c.x - startX;
      const dy = c.y - startY;
      // Refuse crossing two blocked orthogonal sides on diagonal moves
      if (dx !== 0 && dy !== 0) {
        if (
          !isPassable(startX + dx, startY) &&
          !isPassable(startX, startY + dy)
        ) {
          return false;
        }
      }
      return true;
    });

    // 4. Reachable path-connected fallback search (up to 6.0 cells = 24m radius)
    // Constrained to a path-connected component so the player never teleports across water or barriers.
    const MAX_EXIT_TELEPORT_RADIUS = 6.0;
    if (!exitCell) {
      // Starting seed points: the car's origin cell and immediate perimeter
      const reachable = new Set<string>();
      const queue: { x: number; y: number }[] = [];

      if (isPassable(startX, startY)) {
        reachable.add(`${startX},${startY}`);
        queue.push({ x: startX, y: startY });
      }

      // Orthogonal perimeter seeds
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        const nx = startX + dx;
        const ny = startY + dy;
        const key = `${nx},${ny}`;
        if (!reachable.has(key) && isPassable(nx, ny)) {
          reachable.add(key);
          queue.push({ x: nx, y: ny });
        }
      }

      // Diagonal perimeter seeds: refuse crossing two blocked orthogonal sides
      for (const [dx, dy] of [
        [1, 1],
        [1, -1],
        [-1, 1],
        [-1, -1],
      ]) {
        const nx = startX + dx;
        const ny = startY + dy;
        const key = `${nx},${ny}`;
        if (reachable.has(key)) continue;
        if (
          !isPassable(startX + dx, startY) &&
          !isPassable(startX, startY + dy)
        ) {
          continue;
        }
        if (isPassable(nx, ny)) {
          reachable.add(key);
          queue.push({ x: nx, y: ny });
        }
      }

      // BFS traversal expanding 8-connected neighbors with corner clearance
      while (queue.length > 0) {
        const curr = queue.shift()!;
        for (const [dx, dy] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
          [1, 1],
          [1, -1],
          [-1, 1],
          [-1, -1],
        ]) {
          const nx = curr.x + dx;
          const ny = curr.y + dy;
          const key = `${nx},${ny}`;
          if (reachable.has(key)) continue;
          if (Math.hypot(nx - car.x, ny - car.y) > MAX_EXIT_TELEPORT_RADIUS)
            continue;

          // Diagonal expansion: refuse crossing two blocked orthogonal sides
          if (dx !== 0 && dy !== 0) {
            if (
              !isPassable(curr.x + dx, curr.y) &&
              !isPassable(curr.x, curr.y + dy)
            ) {
              continue;
            }
          }

          if (!isPassable(nx, ny)) continue;

          reachable.add(key);
          queue.push({ x: nx, y: ny });
        }
      }

      if (reachable.size > 0) {
        const reachableRoads: { x: number; y: number; dist: number }[] = [];
        const reachableDry: { x: number; y: number; dist: number }[] = [];

        for (const key of reachable) {
          const [cx, cy] = key.split(",").map(Number);
          const d = Math.hypot(cx - car.x, cy - car.y);
          if (cx === startX && cy === startY) continue;

          if (this.sim.state.roadSet?.has(key)) {
            reachableRoads.push({ x: cx, y: cy, dist: d });
          } else {
            reachableDry.push({ x: cx, y: cy, dist: d });
          }
        }

        if (reachableRoads.length > 0) {
          reachableRoads.sort((a, b) => a.dist - b.dist);
          exitCell = { x: reachableRoads[0]!.x, y: reachableRoads[0]!.y };
        } else if (reachableDry.length > 0) {
          reachableDry.sort((a, b) => a.dist - b.dist);
          exitCell = { x: reachableDry[0]!.x, y: reachableDry[0]!.y };
        }
      }
    }

    if (!exitCell) return false;
    this.preTransitionSeated = true;
    this.ownedDriveInputGeneration++;
    car.speed = 0;
    this.ownedDriveSeated = false;
    this.ownedDriveInput = {};
    this.guidedDriveActiveUntil = 0;
    this.guidedTargetHeading = null;
    this.fpTeleportRequest = {
      ...exitCell,
      yaw: -car.heading - Math.PI / 2,
      seq: ++this.fpTeleportSeq,
    };
    this.fpCameraCell = { x: exitCell.x, y: exitCell.y };
    if (
      this.multiplayerClient &&
      this.multiplayerClient.getStatus() === "connected"
    ) {
      this.multiplayerInputSeq = 0;
      this.multiplayerClient.exitVehicle();
    }
    this.emit();
    return true;
  }

  setOwnedDriveInput(input: OwnedDriveInput): void {
    this.ownedDriveInput = this.getOwnedDrivePose() ? { ...input } : {};
    if (this.multiplayerClient && this.multiplayerClient.getStatus() === "connected" && this.ownedDriveSeated) {
      this.multiplayerInputSeq++;
      this.lastMultiplayerInputSentAt = Date.now();
      const throttleVal = input.throttle ? 1 : input.reverse ? -1 : 0;
      const steerVal = input.right ? 1 : input.left ? -1 : 0;
      this.multiplayerClient.sendDrivingInput({
        seq: this.multiplayerInputSeq,
        epoch: this.multiplayerClient.getModeEpoch(),
        throttle: throttleVal,
        steer: steerVal,
        brake: Boolean(input.brake),
      });
    }
  }

  /** Spec 172 / RACING — True if (x, y) is on a drivable road cell or within any road ribbon/junction surface. */
  isRoadSurface(x: number, y: number): boolean {
    return isPointOnRoadSurface(
      x,
      y,
      this.sim.state.roadSet,
      this.sim.state.roadWays ?? this.roadWays,
    );
  }

  /** Spec 174 — Toggle visual 3D and 2D test overlay of drivable surface on seed 4242 */
  showDrivableOverlay: boolean = false;

  setShowDrivableOverlay(show: boolean): void {
    this.showDrivableOverlay = show;
    this.emit();
  }

  getSeed(): number {
    return this.worldSeed;
  }

  getFleetPaths(): FleetPaths | null {
    return this.fleetPaths;
  }

  teleportCar(x: number, y: number, heading = 0): void {
    if (
      this.multiplayerClient &&
      this.multiplayerClient.getStatus() === "connected" &&
      this.multiplayerClient.getProtocolVersion() >= 2
    ) {
      console.warn(
        "[Multiplayer] Debug car teleport is disabled in active protocol v2 sessions (server-authoritative driving)",
      );
      return;
    }
    this.ownedDrivePose = { x, y, heading, speed: 0 };
    this.ownedDriveSeated = true;
    if (this.sim.state.operatorCar) {
      this.sim.state.operatorCar.cell = { x, y };
      this.sim.state.operatorCar.heading = heading;
    } else {
      const spec =
        this.currentPlayerOwnedCarSpec() ?? defaultCarSpec("test-operator");
      this.sim.state.operatorCar = {
        spec,
        cell: { x, y },
        heading,
      };
    }
    this.debugPlaceFirstPerson(x, y);
    if (
      this.multiplayerClient &&
      this.multiplayerClient.getStatus() === "connected" &&
      this.multiplayerClient.getProtocolVersion() === 1
    ) {
      const terrain = this.sim.state.terrain;
      const worldX = (x - terrain.size / 2) * 4;
      const worldZ = (y - terrain.size / 2) * 4;
      const worldY = terrain.worldY(Math.round(x), Math.round(y));
      this.multiplayerClient.sendPose({
        x: worldX,
        y: worldY,
        z: worldZ,
        heading,
        speed: 0,
        mode: "driving",
        force: true,
      });
    }
    this.emit();
  }

  setAuthClient(auth: AuthClient | null): void {
    this.authClient = auth;
  }

  getAuthClient(): AuthClient | null {
    return this.authClient;
  }

  getPartyRaceState(): PartyRaceState | null {
    return this.multiplayerClient?.getPartyRaceState() ?? null;
  }

  invitePartyRace(options?: {
    checkpoints?: PartyRaceCheckpoint[];
    countdownMs?: number;
  }): boolean {
    return this.multiplayerClient?.invitePartyRace(options) ?? false;
  }

  joinPartyRace(raceId?: string): boolean {
    return this.multiplayerClient?.joinPartyRace(raceId) ?? false;
  }

  setPartyRaceReady(ready: boolean, raceId?: string): boolean {
    return this.multiplayerClient?.setPartyRaceReady(ready, raceId) ?? false;
  }

  startPartyRace(raceId?: string): boolean {
    return this.multiplayerClient?.startPartyRace(raceId) ?? false;
  }

  cancelPartyRace(raceId?: string): boolean {
    return this.multiplayerClient?.cancelPartyRace(raceId) ?? false;
  }

  leavePartyRace(raceId?: string): boolean {
    return this.multiplayerClient?.leavePartyRace(raceId) ?? false;
  }

  getMultiplayerClient(): MultiplayerClient | null {
    return this.multiplayerClient;
  }
  private activeMultiplayerLayoutRevision?: string;
  private activeMultiplayerRoomCode?: string;

  setStarterCatalogueManifest(manifest: RemoteStarterCatalogueManifest | null): void {
    if (!manifest) {
      this.starterCatalogueManifest = null;
      this.authoritativeNeighbourhoodKeys = [];
      return;
    }
    this.starterCatalogueManifest = manifest;
    this.authoritativeNeighbourhoodKeys = this.getAuthoritativeNeighbourhoods();
  }

  getStarterCatalogueManifest(): RemoteStarterCatalogueManifest | null {
    return this.starterCatalogueManifest;
  }

  getAuthoritativeNeighbourhoods(
    expectedWorldId?: string,
    expectedLayoutRevision?: string,
  ): string[] {
    const active =
      typeof this.worldLayoutDocument === "function"
        ? this.worldLayoutDocument()
        : this.activeWorldLayout;
    if (!active || !this.starterCatalogueManifest) {
      return [];
    }
    if (expectedWorldId !== undefined && active.worldId !== expectedWorldId) {
      return [];
    }
    if (expectedLayoutRevision !== undefined) {
      const activeWireRev = `wl:v1:${active.revision.number}:${active.revision.contentHash}`;
      if (
        expectedLayoutRevision !== active.revision.contentHash &&
        expectedLayoutRevision !== activeWireRev
      ) {
        return [];
      }
    }
    const validation = validateAuthoritativeStarterManifest(
      this.starterCatalogueManifest,
      active,
    );
    if (!validation.valid) {
      return [];
    }
    return validation.keys;
  }

  resolveAuthoritativeNeighbourhood(
    requestedHood?: string,
  ): { neighbourhoodKey: string; isExplicit: boolean } | null {
    const keys = this.getAuthoritativeNeighbourhoods();
    if (keys.length === 0) {
      return null;
    }
    if (typeof requestedHood === "string" && requestedHood.trim().length > 0) {
      const trimmed = requestedHood.trim();
      if (keys.includes(trimmed)) {
        return { neighbourhoodKey: trimmed, isExplicit: true };
      }
      return null;
    }
    return { neighbourhoodKey: keys[0], isExplicit: false };
  }

  enableMultiplayer(
    roomCode = "racing-cup",
    wsUrl?: string,
    requestedHood?: string,
    options?: { useCookieAuth?: boolean },
  ): void {
    const doc = typeof this.worldLayoutDocument === "function" ? this.worldLayoutDocument() : null;
    const worldId = doc?.worldId ?? this.activeWorldLayout?.worldId ?? (this.sim?.state?.seed ? String(this.sim.state.seed) : undefined);
    const revisionObj = doc?.revision ?? this.activeWorldLayout?.revision;
    const layoutRevision = revisionObj
      ? `wl:v1:${revisionObj.number}:${revisionObj.contentHash}`
      : undefined;

    const resolvedHood = this.resolveAuthoritativeNeighbourhood(requestedHood);
    if (!resolvedHood) {
      console.warn(
        `[Multiplayer] Cannot enable multiplayer: no valid authoritative neighbourhood available for world ${worldId} (requested: ${requestedHood})`,
      );
      if (this.multiplayerClient) {
        this.multiplayerClient.disconnect();
      }
      this.multiplayerClient = new MultiplayerClient({
        url: wsUrl,
        userId: this.operatorUserId || "anonymous",
        username: this.operatorName || (this.operatorUserId ? this.operatorUserId.split("@")[0] : "anonymous"),
        roomCode,
        worldId,
        layoutRevision,
        neighbourhoodKey: requestedHood || "unknown",
        onStatusChange: () => this.emit(),
      });
      (this.multiplayerClient as any).setStatus("error");
      this.emit();
      return;
    }
    const neighbourhoodKey = resolvedHood.neighbourhoodKey;
    const explicitNeighbourhood = resolvedHood.isExplicit;

    if (
      this.multiplayerClient &&
      (this.multiplayerClient.getStatus() === "connected" ||
        this.multiplayerClient.getStatus() === "connecting")
    ) {
      const activeSession = this.multiplayerClient.getSessionInfo();
      const currentRoom = activeSession.inviteCode ?? (this as any).activeMultiplayerRoomCode;
      const sameRoom = currentRoom === roomCode;
      const sameWorld = activeSession.worldId === worldId;
      const sameRevision = (this as any).activeMultiplayerLayoutRevision === layoutRevision;
      const sameHood =
        activeSession.neighbourhoodKey === neighbourhoodKey ||
        (!explicitNeighbourhood &&
          activeSession.neighbourhoodKey !== null &&
          this.getAuthoritativeNeighbourhoods().includes(activeSession.neighbourhoodKey));

      if (sameRoom && sameWorld && sameRevision && sameHood) {
        return;
      }
      this.multiplayerClient.disconnect();
      this.sim.state.remoteRacers?.clear();
    }
    if (!this.operatorUserId) {
      console.warn(
        "[Multiplayer] Cannot enable multiplayer without authenticated operatorUserId",
      );
      return;
    }
    (this as any).activeMultiplayerLayoutRevision = layoutRevision;
    (this as any).activeMultiplayerRoomCode = roomCode;

    const userId = this.operatorUserId;
    const username = this.operatorName || (userId.includes("@") ? userId.split("@")[0] : userId);
    const rawVehicleKey = this.authoritativeCar?.id ?? null;
    const vehicleKey = rawVehicleKey ? serverVehicleKeyOf(rawVehicleKey) : null;

    const initialPose = this.getOwnedDrivePose() ?? this.ownedDrivePose;
    const terrain = this.sim.state.terrain;
    let initialWorld:
      | { x: number; y: number; z: number; heading: number; speed: number }
      | undefined;
    if (initialPose && terrain) {
      const terrainSize = terrain.size;
      if (
        initialPose.x >= 2 &&
        initialPose.x <= terrainSize - 2 &&
        initialPose.y >= 2 &&
        initialPose.y <= terrainSize - 2
      ) {
        initialWorld = {
          x: (initialPose.x - terrainSize / 2) * 4,
          y: terrain.worldY ? terrain.worldY(Math.round(initialPose.x), Math.round(initialPose.y)) : 0,
          z: (initialPose.y - terrainSize / 2) * 4,
          heading: initialPose.heading,
          speed: initialPose.speed ?? 0,
        };
      }
    }

    const hasCookieAuth = Boolean(
      this.authClient && typeof (this.authClient as any).issueCookieSession === "function",
    );
    const useCookieAuth = options?.useCookieAuth ?? hasCookieAuth;

    this.multiplayerClient = new MultiplayerClient({
      url: wsUrl,
      userId,
      username,
      vehicleKey,
      roomCode,
      worldId,
      layoutRevision,
      neighbourhoodKey,
      explicitNeighbourhood,
      getValidNeighbourhoods: (reqWorldId?: string, reqLayoutRev?: string) =>
        this.getAuthoritativeNeighbourhoods(reqWorldId, reqLayoutRev),
      autoCreate: true,
      x: initialWorld?.x,
      y: initialWorld?.y,
      z: initialWorld?.z,
      heading: initialWorld?.heading,
      speed: initialWorld?.speed,
      useCookieAuth,
      getToken: async () => this.authClient?.getValidToken() ?? null,
      ensureCookieAuth: async () =>
        this.authClient && typeof (this.authClient as any).issueCookieSession === "function"
          ? this.authClient.issueCookieSession()
          : false,
      onStatusChange: (status) => {
        if (status === "connecting" || status === "disconnected" || status === "error") {
          this.sim.state.remoteRacers?.clear();
          this.ownedDriveInput = {};
          this.authoritativeWalkingPose = null;
          this.lastAppliedSnapshotSeq = 0;
          if (status === "error") {
            this.ownedDriveSeated = this.preTransitionSeated;
          }
          if (status === "disconnected") {
            this.fpRidingBusId = null;
            this.fpRidingSeatIndex = null;
            this.fpWaitingBusStopIndex = null;
            this.clearWaitingInFlight();
            this.fpWaitingAttemptSeq++;
          }
        }
        this.emit();
      },
      onError: (err) => {
        this.ownedDriveSeated = this.preTransitionSeated;
        this.ownedDriveInput = {};
        const isBusBoardingDefinitive =
          err?.code === "BUS_FULL" ||
          err?.code === "ALREADY_SEATED" ||
          err?.code === "BUS_NOT_FOUND" ||
          err?.code === "BUS_SEATS_DISABLED" ||
          err?.code === "TRANSIT_UNAVAILABLE" ||
          err?.code === "MUST_BE_PEDESTRIAN" ||
          err?.code === "EPOCH_MISMATCH";

        const isBusBoardingTransient =
          err?.code === "BUS_NOT_BOARDABLE" ||
          err?.code === "NOT_NEAR_BUS" ||
          err?.code === "OUT_OF_BOARDING_RANGE";

        const isBusActionError =
          isBusBoardingDefinitive ||
          isBusBoardingTransient ||
          err?.code?.startsWith("BUS_") ||
          err?.code === "NOT_SEATED" ||
          err?.code === "BLOCKED" ||
          err?.code === "ALIGHT_BLOCKED" ||
          err?.code?.startsWith("ALIGHT_");

        if (isBusBoardingDefinitive || isBusBoardingTransient) {
          // PROVENANCE & FENCING:
          // If player is actively waiting at a stop with NO request in flight, an unexpected denial
          // is stale/delayed from an earlier bus or attempt: MUST NEVER cancel wait intent.
          if (this.fpWaitingBusStopIndex !== null && !this.fpWaitingBoardingPending) {
            this.emit();
            return;
          }

          // If no boarding request is pending and player is not waiting at a stop (e.g. direct test or standalone action),
          // display narration cleanly without stale-checking.
          if (!this.fpWaitingBoardingPending) {
            this.fpNarrating = false;
            this.fpNarration = err.message || "Bus action unavailable.";
            this.emit();
            return;
          }

          // Provenance correlation against current in-flight attempt
          let isStale = false;

          // 1. Session correlation: if session changed, request was on a different session
          if (
            this.fpWaitingInFlightSessionId !== null &&
            this.multiplayerClient?.getSessionId() !== this.fpWaitingInFlightSessionId
          ) {
            isStale = true;
          }

          // 2. AttemptId correlation: if server echoes attemptId, it must match exact in-flight attempt
          if (typeof err.attemptId === "number") {
            if (this.fpWaitingInFlightAttemptId !== null && err.attemptId !== this.fpWaitingInFlightAttemptId) {
              isStale = true;
            }
          } else {
            // Uncorrelated error (missing attemptId on error envelope):
            // Fail closed: without an originating attemptId, an ambiguous response cannot prove provenance to the current
            // in-flight request and must not clear wait or pending state across cancel/re-arm, retries, or mode transitions.
            isStale = true;
          }

          // 3. Mode epoch correlation
          if (typeof err.epoch === "number" && this.fpWaitingInFlightEpoch !== null) {
            if (err.epoch !== this.fpWaitingInFlightEpoch) {
              isStale = true;
            }
          }

          // 4. Bus ID correlation: check explicit busId or parse from server message (e.g. "All 10 passenger seats on bus 0 are occupied")
          let errBusId =
            typeof err.busId === "number" && Number.isSafeInteger(err.busId) ? err.busId : null;
          if (errBusId === null && typeof err.message === "string") {
            const m = err.message.match(/\bbus\s+(\d+)\b/i);
            if (m) {
              const parsed = parseInt(m[1]!, 10);
              if (Number.isSafeInteger(parsed) && parsed >= 0) {
                errBusId = parsed;
              }
            }
          }

          if (errBusId !== null && this.fpWaitingInFlightBusId !== null) {
            if (errBusId !== this.fpWaitingInFlightBusId) {
              isStale = true;
            }
          }

          if (isStale) {
            // Drop stale denial without corrupting active in-flight request or waiting intent
            this.emit();
            return;
          }

          // Correlated denial matching the in-flight request:
          this.clearWaitingInFlight();

          this.fpNarrating = false;
          this.fpNarration = err.message || "Bus action unavailable.";

          if (isBusBoardingDefinitive) {
            this.fpWaitingBusStopIndex = null;
          }
          this.emit();
          return;
        }

        if (isBusActionError) {
          this.fpNarrating = false;
          this.fpNarration = err.message || "Bus action unavailable.";
        }
        this.emit();
      },
      onSessionReady: () => {
        // Fresh or reconnected session cleans prior peer state and resets sequence
        this.multiplayerInputSeq = 0;
        this.lastAppliedSnapshotSeq = 0;
        this.authoritativeWalkingPose = null;
        this.sim.state.remoteRacers?.clear();
        this.fpWaitingBusStopIndex = null;
        this.clearWaitingInFlight();
        this.fpWaitingAttemptSeq++;
        this.emit();
      },
      onSelfAdmitted: (self) => {
        this.multiplayerInputSeq = 0;
        const t = this.sim.state.terrain;
        if (self.mode === "driving" && self.vehicleKey) {
          this.authoritativeWalkingPose = null;
          this.fpRidingBusId = null;
          this.fpRidingSeatIndex = null;
          const cellX = self.x / 4 + t.size / 2;
          const cellY = self.z / 4 + t.size / 2;
          this.ownedDrivePose = { x: cellX, y: cellY, heading: self.heading, speed: self.speed };
          this.ownedDriveSeated = true;
          this.preTransitionSeated = true;
          this.emit();
        } else if (self.mode === "riding_bus") {
          this.ownedDriveSeated = false;
          this.preTransitionSeated = false;
          this.authoritativeWalkingPose = null;
          const busId = self.seatedBusId ?? this.multiplayerClient?.getSeatedBusId() ?? null;
          const seatIndex = self.seatIndex ?? this.multiplayerClient?.getSeatIndex() ?? null;
          this.fpRidingBusId = busId;
          this.fpRidingSeatIndex = seatIndex;
          if (busId !== null) {
            const pose = this.busPoseOf(busId);
            if (pose) {
              if (this.fpCitizenId) {
                const c = this.citizens.byId(this.fpCitizenId);
                if (c) {
                  c.pos.x = pose.x;
                  c.pos.y = pose.y;
                  c.heading = pose.heading;
                  c.target = { x: pose.x, y: pose.y };
                }
              }
              this.fpCameraCell = { x: pose.x, y: pose.y };
            }
          }
          if (
            typeof self.carX === "number" &&
            Number.isFinite(self.carX) &&
            typeof self.carZ === "number" &&
            Number.isFinite(self.carZ) &&
            typeof self.carHeading === "number" &&
            Number.isFinite(self.carHeading)
          ) {
            const carCellX = self.carX / 4 + t.size / 2;
            const carCellY = self.carZ / 4 + t.size / 2;
            this.ownedDrivePose = { x: carCellX, y: carCellY, heading: self.carHeading, speed: 0 };
            if (this.sim.state.operatorCar) {
              this.sim.state.operatorCar.cell = { x: carCellX, y: carCellY };
              this.sim.state.operatorCar.heading = self.carHeading;
            }
          }
          this.emit();
        } else if (self.mode === "walking") {
          this.ownedDriveSeated = false;
          this.preTransitionSeated = false;
          this.fpRidingBusId = null;
          this.fpRidingSeatIndex = null;
          const walkCellX = self.x / 4 + t.size / 2;
          const walkCellY = self.z / 4 + t.size / 2;
          this.authoritativeWalkingPose = {
            x: walkCellX,
            y: walkCellY,
            heading: self.heading,
          };
          this.fpCameraCell = { x: walkCellX, y: walkCellY };
          this.fpCameraYaw = wireHeadingToCameraYaw(self.heading);
          this.fpTeleportRequest = {
            x: walkCellX,
            y: walkCellY,
            yaw: this.fpCameraYaw,
            seq: ++this.fpTeleportSeq,
          };
          if (this.fpCitizenId) {
            const c = this.citizens.byId(this.fpCitizenId);
            if (c) {
              c.pos.x = walkCellX;
              c.pos.y = walkCellY;
              c.heading = self.heading;
            }
          }
          if (
            typeof self.carX === "number" &&
            Number.isFinite(self.carX) &&
            typeof self.carZ === "number" &&
            Number.isFinite(self.carZ) &&
            typeof self.carHeading === "number" &&
            Number.isFinite(self.carHeading)
          ) {
            const carCellX = self.carX / 4 + t.size / 2;
            const carCellY = self.carZ / 4 + t.size / 2;
            this.ownedDrivePose = { x: carCellX, y: carCellY, heading: self.carHeading, speed: 0 };
            if (this.sim.state.operatorCar) {
              this.sim.state.operatorCar.cell = { x: carCellX, y: carCellY };
              this.sim.state.operatorCar.heading = self.carHeading;
            }
          }
          this.emit();
        }
      },
      onVehicleExited: (ev) => {
        const myParticipantId = this.multiplayerClient?.getSessionInfo().participantId;
        const terrain = this.sim.state.terrain;
        if (ev.participantId === myParticipantId) {
          this.multiplayerInputSeq = 0;
          this.ownedDriveSeated = false;
          this.preTransitionSeated = false;
          this.fpRidingBusId = null;
          this.fpRidingSeatIndex = null;
          this.ownedDriveInput = {};
          if (
            typeof ev.carX === "number" &&
            Number.isFinite(ev.carX) &&
            typeof ev.carZ === "number" &&
            Number.isFinite(ev.carZ) &&
            typeof ev.carHeading === "number" &&
            Number.isFinite(ev.carHeading)
          ) {
            const carCellX = ev.carX / 4 + terrain.size / 2;
            const carCellY = ev.carZ / 4 + terrain.size / 2;
            this.ownedDrivePose = {
              x: carCellX,
              y: carCellY,
              heading: ev.carHeading,
              speed: 0,
            };
            if (this.sim.state.operatorCar) {
              this.sim.state.operatorCar.cell = { x: carCellX, y: carCellY };
              this.sim.state.operatorCar.heading = ev.carHeading;
            }
          }
          const walkCellX = ev.x / 4 + terrain.size / 2;
          const walkCellY = ev.z / 4 + terrain.size / 2;
          this.authoritativeWalkingPose = {
            x: walkCellX,
            y: walkCellY,
            heading: ev.heading,
          };
          this.fpCameraCell = { x: walkCellX, y: walkCellY };
          this.fpCameraYaw = wireHeadingToCameraYaw(ev.heading);
          this.fpTeleportRequest = {
            x: walkCellX,
            y: walkCellY,
            yaw: this.fpCameraYaw,
            seq: ++this.fpTeleportSeq,
          };
          if (this.fpCitizenId) {
            const c = this.citizens.byId(this.fpCitizenId);
            if (c) {
              c.pos.x = walkCellX;
              c.pos.y = walkCellY;
              c.heading = ev.heading;
            }
          }
          this.emit();
        } else {
          if (!this.sim.state.remoteRacers) this.sim.state.remoteRacers = new Map();
          const racer = this.sim.state.remoteRacers.get(ev.participantId);
          if (racer) {
            racer.isPedestrian = true;
            racer.mode = "walking";
            racer.seatedBusId = null;
            racer.seatIndex = null;
            racer.cell.x = ev.x / 4 + terrain.size / 2;
            racer.cell.y = ev.z / 4 + terrain.size / 2;
            racer.worldY = ev.y;
            racer.heading = ev.heading;
            racer.modeEpoch = ev.modeEpoch;
            if (
              typeof ev.carX === "number" &&
              Number.isFinite(ev.carX) &&
              typeof ev.carZ === "number" &&
              Number.isFinite(ev.carZ) &&
              typeof ev.carHeading === "number" &&
              Number.isFinite(ev.carHeading)
            ) {
              racer.carX = ev.carX;
              racer.carY = typeof ev.carY === "number" && Number.isFinite(ev.carY) ? ev.carY : undefined;
              racer.carZ = ev.carZ;
              racer.carHeading = ev.carHeading;
            }
            this.emit();
          }
        }
      },
      onVehicleBoarded: (ev) => {
        const myParticipantId = this.multiplayerClient?.getSessionInfo().participantId;
        const terrain = this.sim.state.terrain;
        if (ev.participantId === myParticipantId) {
          this.multiplayerInputSeq = 0;
          this.authoritativeWalkingPose = null;
          this.fpRidingBusId = null;
          this.fpRidingSeatIndex = null;
          this.ownedDriveSeated = true;
          this.preTransitionSeated = true;
          this.ownedDriveInput = {};
          const cellX = ev.x / 4 + terrain.size / 2;
          const cellY = ev.z / 4 + terrain.size / 2;
          this.ownedDrivePose = {
            x: cellX,
            y: cellY,
            heading: ev.heading,
            speed: 0,
          };
          if (this.sim.state.operatorCar) {
            this.sim.state.operatorCar.cell = { x: cellX, y: cellY };
            this.sim.state.operatorCar.heading = ev.heading;
          }
          this.emit();
        } else {
          if (!this.sim.state.remoteRacers) this.sim.state.remoteRacers = new Map();
          const racer = this.sim.state.remoteRacers.get(ev.participantId);
          if (racer) {
            racer.isPedestrian = false;
            racer.mode = "driving";
            racer.seatedBusId = null;
            racer.seatIndex = null;
            racer.cell.x = ev.x / 4 + terrain.size / 2;
            racer.cell.y = ev.z / 4 + terrain.size / 2;
            racer.worldY = ev.y;
            racer.heading = ev.heading;
            racer.modeEpoch = ev.modeEpoch;
            racer.carX = undefined;
            racer.carY = undefined;
            racer.carZ = undefined;
            racer.carHeading = undefined;
            if (ev.vehicleKey) {
              racer.vehicleKey = ev.vehicleKey;
              racer.spec = resolveOwnedCar([ev.vehicleKey]) ?? null;
            }
            this.emit();
          }
        }
      },
      onBusBoarded: (ack) => {
        this.multiplayerInputSeq = 0;
        this.clearWaitingInFlight();
        this.fpWaitingBusStopIndex = null;
        this.fpRidingBusId = ack.busId;
        this.fpRidingSeatIndex = ack.seatIndex;
        const pose = this.busPoseOf(ack.busId);
        if (pose) {
          if (this.fpCitizenId) {
            const c = this.citizens.byId(this.fpCitizenId);
            if (c) {
              c.pos.x = pose.x;
              c.pos.y = pose.y;
              c.heading = pose.heading;
              c.target = { x: pose.x, y: pose.y };
            }
          }
          this.fpCameraCell = { x: pose.x, y: pose.y };
        }
        this.fpGuidedTarget = null;
        this.fpWalkSpeed = 0;
        this.fpNarrating = false;
        this.fpNarration = `You board Bus ${ack.busId + 1}. Press E at any stop to step off.`;
        this.emit();
      },
      onBusAlighted: (ack) => {
        this.multiplayerInputSeq = 0;
        this.fpRidingBusId = null;
        this.fpRidingSeatIndex = null;
        const terrain = this.sim.state.terrain;
        const walkCellX = ack.x / 4 + terrain.size / 2;
        const walkCellY = ack.z / 4 + terrain.size / 2;
        this.authoritativeWalkingPose = {
          x: walkCellX,
          y: walkCellY,
          heading: ack.heading,
        };
        this.fpCameraCell = { x: walkCellX, y: walkCellY };
        this.fpCameraYaw = wireHeadingToCameraYaw(ack.heading);
        this.fpTeleportRequest = {
          x: walkCellX,
          y: walkCellY,
          yaw: this.fpCameraYaw,
          seq: ++this.fpTeleportSeq,
        };
        if (this.fpCitizenId) {
          const c = this.citizens.byId(this.fpCitizenId);
          if (c) {
            c.pos.x = walkCellX;
            c.pos.y = walkCellY;
            c.heading = ack.heading;
            this.citizens.setTarget(this.fpCitizenId, { x: walkCellX, y: walkCellY });
          }
        }
        this.fpNarrating = false;
        this.fpNarration = "You step off the bus.";
        this.emit();
      },
      onPeerJoined: (peer) => {
        if (!this.sim.state.remoteRacers) this.sim.state.remoteRacers = new Map();
        const terrain = this.sim.state.terrain;
        const cellX = peer.x != null && !isNaN(peer.x) ? peer.x / 4 + terrain.size / 2 : 50;
        const cellY = peer.z != null && !isNaN(peer.z) ? peer.z / 4 + terrain.size / 2 : 50;
        const spec = peer.vehicleKey ? (resolveOwnedCar([peer.vehicleKey]) ?? null) : null;
        const validCar =
          typeof peer.carX === "number" &&
          Number.isFinite(peer.carX) &&
          typeof peer.carZ === "number" &&
          Number.isFinite(peer.carZ) &&
          typeof peer.carHeading === "number" &&
          Number.isFinite(peer.carHeading);
        this.sim.state.remoteRacers.set(peer.participantId, {
          participantId: peer.participantId,
          userId: peer.userId,
          username: peer.username,
          vehicleKey: peer.vehicleKey,
          mode: peer.mode,
          seatedBusId: peer.seatedBusId ?? null,
          seatIndex: peer.seatIndex ?? null,
          isPedestrian: peer.isPedestrian ?? !spec,
          cell: { x: cellX, y: cellY },
          worldY: peer.y,
          heading: peer.heading || 0,
          speed: peer.speed || 0,
          lastSeen: Date.now(),
          spec,
          carX: validCar ? peer.carX : undefined,
          carY: validCar && typeof peer.carY === "number" && Number.isFinite(peer.carY) ? peer.carY : undefined,
          carZ: validCar ? peer.carZ : undefined,
          carHeading: validCar ? peer.carHeading : undefined,
          carSpeed: validCar && typeof peer.carSpeed === "number" && Number.isFinite(peer.carSpeed) ? peer.carSpeed : undefined,
          modeEpoch: peer.modeEpoch,
        });
        this.emit();
      },
      onPeerLeft: (participantId) => {
        this.sim.state.remoteRacers?.delete(participantId);
        this.emit();
      },
      onPeerPose: (participantId, pose) => {
        if (!this.sim.state.remoteRacers) this.sim.state.remoteRacers = new Map();
        const racer = this.sim.state.remoteRacers.get(participantId);
        const terrain = this.sim.state.terrain;
        const cellX = pose.x / 4 + terrain.size / 2;
        const cellY = pose.z / 4 + terrain.size / 2;
        if (racer) {
          const prevMode = racer.mode;
          const prevIsPedestrian = racer.isPedestrian;
          const prevSeatedBusId = racer.seatedBusId;
          const prevSeatIndex = racer.seatIndex;
          racer.cell.x = cellX;
          racer.cell.y = cellY;
          racer.worldY = pose.y;
          racer.heading = pose.heading;
          racer.speed = pose.speed;
          racer.lastSeen = Date.now();
          if (pose.modeEpoch !== undefined) {
            racer.modeEpoch = pose.modeEpoch;
          }
          if (pose.vehicleKey !== undefined && pose.vehicleKey !== racer.vehicleKey) {
            racer.vehicleKey = pose.vehicleKey;
            racer.spec = pose.vehicleKey
              ? (resolveOwnedCar([pose.vehicleKey]) ?? null)
              : null;
          }
          if (pose.mode !== undefined) {
            racer.mode = pose.mode;
            racer.seatedBusId = pose.seatedBusId ?? null;
            racer.seatIndex = pose.seatIndex ?? null;
            racer.isPedestrian =
              pose.mode === "walking" ||
              Boolean(pose.isPedestrian) ||
              !racer.spec;
          } else if (pose.isPedestrian !== undefined) {
            racer.isPedestrian = Boolean(pose.isPedestrian) || !racer.spec;
          }
          if (
            typeof pose.carX === "number" &&
            Number.isFinite(pose.carX) &&
            typeof pose.carZ === "number" &&
            Number.isFinite(pose.carZ) &&
            typeof pose.carHeading === "number" &&
            Number.isFinite(pose.carHeading)
          ) {
            racer.carX = pose.carX;
            racer.carY = typeof pose.carY === "number" && Number.isFinite(pose.carY) ? pose.carY : undefined;
            racer.carZ = pose.carZ;
            racer.carHeading = pose.carHeading;
            racer.carSpeed = typeof pose.carSpeed === "number" && Number.isFinite(pose.carSpeed) ? pose.carSpeed : undefined;
          } else if (!racer.isPedestrian && racer.mode !== "riding_bus") {
            racer.carX = undefined;
            racer.carY = undefined;
            racer.carZ = undefined;
            racer.carHeading = undefined;
            racer.carSpeed = undefined;
          }
          const modeChanged =
            racer.mode !== prevMode ||
            racer.isPedestrian !== prevIsPedestrian ||
            racer.seatedBusId !== prevSeatedBusId ||
            racer.seatIndex !== prevSeatIndex;
          this.emitIfUiDue(modeChanged);
        }
      },
      onPartyRaceState: () => {
        this.emit();
      },
      onSnapshot: (snapshot) => {
        const session = this.multiplayerClient?.getSessionInfo();
        if (!session || !session.sessionId || snapshot.sessionId !== session.sessionId) {
          return;
        }
        if (typeof snapshot.seq === "number") {
          if (snapshot.seq <= this.lastAppliedSnapshotSeq) {
            return;
          }
          this.lastAppliedSnapshotSeq = snapshot.seq;
        }
        const currentModeEpoch = this.multiplayerClient?.getModeEpoch() ?? 0;
        const terrain = this.sim.state.terrain;
        const myParticipantId = session.participantId;
        let modeChanged = false;
        for (const p of snapshot.participants) {
          if (p.participantId === myParticipantId || p.userId === this.operatorUserId) {
            if (typeof p.modeEpoch === "number" && p.modeEpoch < currentModeEpoch) {
              continue;
            }
            if (typeof p.lastInputSeq === "number" && p.lastInputSeq > this.multiplayerInputSeq) {
              this.multiplayerInputSeq = p.lastInputSeq;
            }
            if (p.mode === "riding_bus") {
              const busId = p.seatedBusId ?? this.multiplayerClient?.getSeatedBusId() ?? null;
              const seatIndex = p.seatIndex ?? this.multiplayerClient?.getSeatIndex() ?? null;
              if (
                this.fpRidingBusId !== busId ||
                this.fpRidingSeatIndex !== seatIndex ||
                this.ownedDriveSeated
              ) {
                modeChanged = true;
              }
              this.fpRidingBusId = busId;
              this.fpRidingSeatIndex = seatIndex;
              this.ownedDriveSeated = false;
              this.preTransitionSeated = false;
              this.authoritativeWalkingPose = null;
              if (busId !== null) {
                const pose = this.busPoseOf(busId);
                if (pose) {
                  if (this.fpCitizenId) {
                    const c = this.citizens.byId(this.fpCitizenId);
                    if (c) {
                      c.pos.x = pose.x;
                      c.pos.y = pose.y;
                      c.heading = pose.heading;
                      c.target = { x: pose.x, y: pose.y };
                    }
                  }
                  this.fpCameraCell = { x: pose.x, y: pose.y };
                }
              }
              if (
                typeof p.carX === "number" &&
                Number.isFinite(p.carX) &&
                typeof p.carZ === "number" &&
                Number.isFinite(p.carZ) &&
                typeof p.carHeading === "number" &&
                Number.isFinite(p.carHeading)
              ) {
                const pCarCellX = p.carX / 4 + terrain.size / 2;
                const pCarCellY = p.carZ / 4 + terrain.size / 2;
                if (this.ownedDrivePose) {
                  this.ownedDrivePose.x = pCarCellX;
                  this.ownedDrivePose.y = pCarCellY;
                  this.ownedDrivePose.heading = p.carHeading;
                } else {
                  this.ownedDrivePose = { x: pCarCellX, y: pCarCellY, heading: p.carHeading, speed: 0 };
                }
                if (this.sim.state.operatorCar) {
                  this.sim.state.operatorCar.cell = { x: pCarCellX, y: pCarCellY };
                  this.sim.state.operatorCar.heading = p.carHeading;
                }
              }
              continue;
            }
            const isPed = p.mode === "walking" || Boolean(p.isPedestrian);
            if (this.ownedDriveSeated && !isPed && this.ownedDrivePose) {
              const sCellX = p.x / 4 + terrain.size / 2;
              const sCellY = p.z / 4 + terrain.size / 2;
              this.ownedDrivePose.x = sCellX;
              this.ownedDrivePose.y = sCellY;
              this.ownedDrivePose.speed = p.speed;
              this.ownedDrivePose.heading = p.heading;
              if (this.sim.state.operatorCar) {
                this.sim.state.operatorCar.cell = { x: sCellX, y: p.z / 4 + terrain.size / 2 };
                this.sim.state.operatorCar.heading = p.heading;
              }
            } else if (!this.ownedDriveSeated && isPed) {
              if (this.authoritativeWalkingPose === null || this.fpRidingBusId !== null) {
                modeChanged = true;
              }
              const wCellX = p.x / 4 + terrain.size / 2;
              const wCellY = p.z / 4 + terrain.size / 2;
              this.authoritativeWalkingPose = {
                x: wCellX,
                y: wCellY,
                heading: p.heading,
              };

              // Capture the live physical predicted body/camera position BEFORE updating fpCameraCell
              const livePhysicalCell = this.fpCameraCell ? { ...this.fpCameraCell } : null;

              this.fpCameraCell = { x: wCellX, y: wCellY };
              if (this.fpCitizenId) {
                const c = this.citizens.byId(this.fpCitizenId);
                if (c) {
                  c.pos.x = wCellX;
                  c.pos.y = wCellY;
                  c.heading = p.heading;
                }
              }

              const hasLocalInput = this.hasFpLocomotionInput();
              const prevTp = this.fpTeleportRequest;

              // Compare against the actual physical position reported by FirstPersonController before assignment.
              // If livePhysicalCell is not available yet, fall back to prevTp.
              const physicalX = livePhysicalCell?.x ?? prevTp?.x;
              const physicalY = livePhysicalCell?.y ?? prevTp?.y;

              const physicalDrifted =
                physicalX === undefined ||
                physicalY === undefined ||
                Math.abs(physicalX - wCellX) > 1e-4 ||
                Math.abs(physicalY - wCellY) > 1e-4;

              const serverPosChangedFromPrevTp =
                !prevTp ||
                Math.abs(prevTp.x - wCellX) > 1e-4 ||
                Math.abs(prevTp.y - wCellY) > 1e-4;

              if (!hasLocalInput) {
                // If the physical body drifted away from the authoritative snapshot (e.g. from local
                // movement, collision, or inertia), OR if the server snapshot moved to a new position,
                // emit a targeted correction. If already aligned, do not spam requests.
                if (physicalDrifted || serverPosChangedFromPrevTp) {
                  this.fpTeleportRequest = {
                    x: wCellX,
                    y: wCellY,
                    seq: ++this.fpTeleportSeq,
                    preserveVertical: true,
                    preserveVelocity: true,
                  };
                }
              } else {
                // When actively moving with local prediction, compare against the LIVE
                // physical predicted body/camera position captured BEFORE snapshot assignment.
                // Preserve smooth local locomotion and only reconcile if prediction error > 4 cells (16m^2).
                const liveCellX = livePhysicalCell?.x ?? prevTp?.x ?? wCellX;
                const liveCellY = livePhysicalCell?.y ?? prevTp?.y ?? wCellY;
                const dx = wCellX - liveCellX;
                const dy = wCellY - liveCellY;
                if (dx * dx + dy * dy > 4) {
                  this.fpTeleportRequest = {
                    x: wCellX,
                    y: wCellY,
                    seq: ++this.fpTeleportSeq,
                    preserveVertical: true,
                    preserveVelocity: true,
                  };
                }
              }
              if (
                typeof p.carX === "number" &&
                Number.isFinite(p.carX) &&
                typeof p.carZ === "number" &&
                Number.isFinite(p.carZ) &&
                typeof p.carHeading === "number" &&
                Number.isFinite(p.carHeading)
              ) {
                const pCarCellX = p.carX / 4 + terrain.size / 2;
                const pCarCellY = p.carZ / 4 + terrain.size / 2;
                if (this.ownedDrivePose) {
                  this.ownedDrivePose.x = pCarCellX;
                  this.ownedDrivePose.y = pCarCellY;
                  this.ownedDrivePose.heading = p.carHeading;
                } else {
                  this.ownedDrivePose = { x: pCarCellX, y: pCarCellY, heading: p.carHeading, speed: 0 };
                }
                if (this.sim.state.operatorCar) {
                  this.sim.state.operatorCar.cell = { x: pCarCellX, y: pCarCellY };
                  this.sim.state.operatorCar.heading = p.carHeading;
                }
              }
            }
          } else {
            if (!this.sim.state.remoteRacers) this.sim.state.remoteRacers = new Map();
            const racer = this.sim.state.remoteRacers.get(p.participantId);
            const cellX = p.x / 4 + terrain.size / 2;
            const cellY = p.z / 4 + terrain.size / 2;
            const isPed = p.mode === "walking" || Boolean(p.isPedestrian);
            if (racer) {
              const prevMode = racer.mode;
              const prevIsPedestrian = racer.isPedestrian;
              const prevSeatedBusId = racer.seatedBusId;
              const prevSeatIndex = racer.seatIndex;
              racer.cell.x = cellX;
              racer.cell.y = cellY;
              racer.worldY = p.y;
              racer.heading = p.heading;
              racer.speed = p.speed;
              racer.lastSeen = Date.now();
              racer.isPedestrian = isPed;
              racer.mode = p.mode;
              racer.seatedBusId = p.seatedBusId ?? null;
              racer.seatIndex = p.seatIndex ?? null;
              racer.modeEpoch = p.modeEpoch;
              if (
                typeof p.carX === "number" &&
                Number.isFinite(p.carX) &&
                typeof p.carZ === "number" &&
                Number.isFinite(p.carZ) &&
                typeof p.carHeading === "number" &&
                Number.isFinite(p.carHeading)
              ) {
                racer.carX = p.carX;
                racer.carY = typeof p.carY === "number" && Number.isFinite(p.carY) ? p.carY : undefined;
                racer.carZ = p.carZ;
                racer.carHeading = p.carHeading;
                if (typeof p.carSpeed === "number" && Number.isFinite(p.carSpeed)) {
                  racer.carSpeed = p.carSpeed;
                }
              } else if (!isPed && p.mode !== "riding_bus") {
                racer.carX = undefined;
                racer.carY = undefined;
                racer.carZ = undefined;
                racer.carHeading = undefined;
              }
              if (p.vehicleKey && p.vehicleKey !== racer.vehicleKey) {
                racer.vehicleKey = p.vehicleKey;
                racer.spec = resolveOwnedCar([p.vehicleKey]) ?? null;
              }
              if (
                racer.mode !== prevMode ||
                racer.isPedestrian !== prevIsPedestrian ||
                racer.seatedBusId !== prevSeatedBusId ||
                racer.seatIndex !== prevSeatIndex
              ) {
                modeChanged = true;
              }
            }
          }
        }
        if (this.sim.state.remoteRacers && this.sim.state.remoteRacers.size > 0) {
          const now = Date.now();
          for (const [id, r] of this.sim.state.remoteRacers.entries()) {
            if (typeof r.lastSeen === "number" && now - r.lastSeen > 15_000) {
              this.sim.state.remoteRacers.delete(id);
              modeChanged = true;
            }
          }
        }
        this.emitIfUiDue(modeChanged);
      },
    });

    this.multiplayerClient.connect();
  }

  disableMultiplayer(): void {
    if (this.multiplayerClient) {
      this.multiplayerClient.disconnect();
      this.multiplayerClient = null;
    }
    this.authoritativeWalkingPose = null;
    this.lastAppliedSnapshotSeq = 0;
    this.multiplayerInputSeq = 0;
    this.ownedDriveInput = {};
    this.fpWaitingBusStopIndex = null;
    this.clearWaitingInFlight();
    this.fpWaitingAttemptSeq++;
    this.fpRidingBusId = null;
    this.fpRidingSeatIndex = null;
    this.sim.state.remoteRacers?.clear();
    this.emit();
  }

  private getOwnedDriveCollisionCheckers(): {
    canOccupy: (x: number, y: number) => boolean;
    isRoad: (x: number, y: number) => boolean;
    isFootprintValid: (fx: number, fy: number, fheading: number) => boolean;
  } {
    const terrain = this.sim.state.terrain;
    const size = terrain.size;
    const activeBuses = this.busPoses();

    const isFootprintValid = (
      fx: number,
      fy: number,
      fheading: number,
    ): boolean => {
      const garagePad = this.commercialDistrict?.garagePad;
      if (!garagePad) return true;
      if (!isPointInGarageVicinity(fx, fy, garagePad)) return true;
      const model = this.getGarageModel();
      if (!model) return true;
      return isCarFootprintClearOfGarageObstacles(
        fx,
        fy,
        fheading,
        garagePad,
        model.obstacles,
      );
    };

    const canOccupy = (x: number, y: number): boolean => {
      if (!Number.isFinite(x) || !Number.isFinite(y)) return false;
      const ix = Math.round(x);
      const iy = Math.round(y);
      if (ix < 2 || ix >= size - 2 || iy < 2 || iy >= size - 2) return false;

      // Municipal buses are solid physical obstacles (Spec 174: no phasing through buses)
      for (let i = 0; i < activeBuses.length; i++) {
        const b = activeBuses[i]!;
        const dx = x - b.x;
        const dy = y - b.y;
        const cosB = Math.cos(b.heading);
        const sinB = Math.sin(b.heading);
        const along = dx * cosB + dy * sinB;
        const across = -dx * sinB + dy * cosB;
        // Bus is 12m long (3.0 cells, half = 1.5) and 2.5m wide (0.625 cells, half = 0.3125)
        if (Math.abs(along) < 1.7 && Math.abs(across) < 0.52) {
          return false;
        }
      }

      // Spec 175 / 177: Commercial garage pad and driveway apron
      // Discrete obstacle blocking must take precedence over underlying road surfaces.
      const garagePad = this.commercialDistrict?.garagePad;
      if (garagePad && isPointInGarageVicinity(x, y, garagePad)) {
        if (!this.isGaragePadDrivable(x, y, garagePad)) {
          // Inside garage pad bounds, non-drivable surfaces (showroom floor, exterior walls) block
          const local = localFromGridCoordinates(garagePad, x, y);
          if (
            Math.abs(local.x) <= garagePad.w / 2 + 0.8 &&
            Math.abs(local.z) <= garagePad.h / 2 + 0.5
          ) {
            return false;
          }
          // In the apron throat extension, check if it hits an obstacle
          const model = this.getGarageModel();
          if (
            model &&
            isPointInsideGarageObstacle(
              local.x,
              local.z,
              model.obstacles,
              0.08,
            )
          ) {
            return false;
          }
        } else {
          return true;
        }
      }

      // Buildings and static structures MUST ALWAYS block — never exempt!
      if (
        this.sim.state.buildings.some(
          (b) => Math.round(b.x) === ix && Math.round(b.y) === iy,
        )
      ) {
        return false;
      }
      if (
        this.sim.state.structures?.some(
          (s) => Math.round(s.x) === ix && Math.round(s.y) === iy,
        )
      ) {
        return false;
      }

      // Public road ribbons are elevated, paved surfaces (bridges, causeways, coastal avenues)
      // and are always drivable regardless of water or terrain elevation underneath.
      if (this.isRoadSurface(x, y)) return true;

      // Keep car on drivable land when off-road; deep ocean water blocks
      if (terrain.isWater(ix, iy) || terrain.worldY(ix, iy) <= 0.05)
        return false;

      // Spec 175: Homestead driveway and front yard access for owned home is drivable
      if (this.isHomesteadDriveway(ix, iy)) {
        return true;
      }

      const stepReason = this.blockedStepReason(x, y);
      if (stepReason !== null) return false;
      return true;
    };

    return {
      canOccupy,
      isRoad: (x: number, y: number) => this.isRoadSurface(x, y),
      isFootprintValid,
    };
  }

  tickOwnedDrive(dt: number): void {
    const ownedCar = this.currentPlayerOwnedCarSpec();
    if (!this.getOwnedDrivePose() || !this.ownedDrivePose || !ownedCar) return;

    if (this.guidedDriveActiveUntil > 0) {
      if (Date.now() > this.guidedDriveActiveUntil) {
        this.guidedDriveActiveUntil = 0;
        this.guidedTargetHeading = null;
        this.setOwnedDriveInput({});
      } else if (this.guidedTargetHeading !== null && this.ownedDrivePose) {
        let diff = this.guidedTargetHeading - this.ownedDrivePose.heading;
        while (diff > Math.PI) diff -= 2 * Math.PI;
        while (diff < -Math.PI) diff += 2 * Math.PI;
        const left = diff < -0.08;
        const right = diff > 0.08;
        if (this.ownedDriveInput.left !== left || this.ownedDriveInput.right !== right) {
          this.setOwnedDriveInput({
            throttle: true,
            left,
            right,
            brake: false,
          });
        }
      }
    }

    const { canOccupy, isRoad, isFootprintValid } =
      this.getOwnedDriveCollisionCheckers();

    this.ownedDrivePose = stepOwnedDrive(
      this.ownedDrivePose,
      this.ownedDriveInput,
      deriveStats(ownedCar),
      dt,
      canOccupy,
      isRoad,
      isFootprintValid,
    );
    const car = this.sim.state.operatorCar;
    if (car) {
      car.cell = { x: this.ownedDrivePose.x, y: this.ownedDrivePose.y };
      car.heading = this.ownedDrivePose.heading;
      this.renderer?.setOperatorCar(ownedCar, {
        x: this.ownedDrivePose.x,
        y: this.ownedDrivePose.y,
      });
    }
    if (this.multiplayerClient && this.multiplayerClient.getStatus() === "connected") {
      const now = Date.now();
      if (now - this.lastMultiplayerInputSentAt >= 50) {
        this.lastMultiplayerInputSentAt = now;
        this.multiplayerInputSeq++;
        const throttleVal = this.ownedDriveInput.throttle ? 1 : this.ownedDriveInput.reverse ? -1 : 0;
        const steerVal = this.ownedDriveInput.right ? 1 : this.ownedDriveInput.left ? -1 : 0;
        this.multiplayerClient.sendDrivingInput({
          seq: this.multiplayerInputSeq,
          epoch: this.multiplayerClient.getModeEpoch(),
          throttle: throttleVal,
          steer: steerVal,
          brake: Boolean(this.ownedDriveInput.brake),
        });
      }
      if (this.multiplayerClient.getProtocolVersion() === 1) {
        const terrain = this.sim.state.terrain;
        const size = terrain.size;
        const worldX = (this.ownedDrivePose.x - size / 2) * 4;
        const worldZ = (this.ownedDrivePose.y - size / 2) * 4;
        const worldY = terrain.worldY(Math.round(this.ownedDrivePose.x), Math.round(this.ownedDrivePose.y));
        this.multiplayerClient.sendPose({
          x: worldX,
          y: worldY,
          z: worldZ,
          heading: this.ownedDrivePose.heading,
          speed: this.ownedDrivePose.speed,
          mode: "driving",
        });
      }
    }
    this.emit();
  }

  tickWalkingMultiplayer(): void {
    if (
      !this.multiplayerClient ||
      this.multiplayerClient.getStatus() !== "connected" ||
      this.ownedDriveSeated ||
      this.fpRidingBusId !== null ||
      this.multiplayerClient.getMode() !== "walking"
    ) {
      return;
    }

    const at =
      this.fpCameraCell ??
      (this.fpCitizenId ? this.citizens.byId(this.fpCitizenId)?.pos : null);
    if (!at) return;

    const c = this.fpCitizenId ? this.citizens.byId(this.fpCitizenId) : null;
    const heading = this.getFirstPersonWireHeading();
    if (c) {
      c.heading = heading;
    }

    const k = this.fpKeys;
    const forwardHeld = k.has("fwd");
    const backHeld = k.has("back");
    const strafeLeftHeld = k.has("strafeLeft");
    const strafeRightHeld = k.has("strafeRight");
    const opposingWalkInput = forwardHeld && backHeld;
    const opposingStrafeInput = strafeLeftHeld && strafeRightHeld;
    let forward = 0;
    let strafe = 0;
    if (!opposingWalkInput && forwardHeld) forward += 1;
    if (!opposingWalkInput && backHeld) forward -= 1;
    if (!opposingStrafeInput && strafeRightHeld) strafe += 1;
    if (!opposingStrafeInput && strafeLeftHeld) strafe -= 1;
    const sprint = k.has("sprint");

    const gp = this.sampleGamepadWalkingAxes();
    if (gp.active) {
      forward = Math.max(-1, Math.min(1, forward + gp.forward));
      strafe = Math.max(-1, Math.min(1, strafe + gp.strafe));
    }

    const now = Date.now();
    if (now - this.lastMultiplayerInputSentAt >= 50) {
      this.lastMultiplayerInputSentAt = now;
      this.multiplayerInputSeq++;
      this.multiplayerClient.sendWalkingInput({
        seq: this.multiplayerInputSeq,
        epoch: this.multiplayerClient.getModeEpoch(),
        forward,
        strafe,
        heading,
        sprint,
      });
    }
  }

  private garageModelCache: GarageAnchorShellModel | null = null;
  getGarageModel(): GarageAnchorShellModel | null {
    const pad = this.commercialDistrict?.garagePad;
    if (!pad) return null;
    const cx = pad.x + (pad.w - 1) / 2;
    const cy = pad.y + (pad.h - 1) / 2;
    if (
      !this.garageModelCache ||
      this.garageModelCache.center.x !== cx ||
      this.garageModelCache.center.y !== cy
    ) {
      this.garageModelCache = buildGarageAnchorShellModel(pad, (gx, gy) =>
        this.sim.state.terrain.worldY(Math.round(gx), Math.round(gy)),
      );
    }
    return this.garageModelCache;
  }

  /** Spec 175 / 177: Test whether coordinate (x, y) is within a drivable garage surface (apron, forecourt, open service bay) and clear of obstacles. */
  isGaragePadDrivable(x: number, y: number, garagePad: GaragePad): boolean {
    const model = this.getGarageModel();
    if (!model) return false;
    const local = localFromGridCoordinates(garagePad, x, y);
    // 1. Must be inside a designated drivable surface (apron throat, forecourt, open bay floor)
    if (!isPointInDrivableSurface(local.x, local.z, model.surfaces)) {
      return false;
    }
    // 2. Must not penetrate any discrete obstacle (walls, closed rollup doors, columns, pylon)
    if (isPointInsideGarageObstacle(local.x, local.z, model.obstacles, 0.08)) {
      return false;
    }
    return true;
  }

  /** Spec 176 / 177: Test whether coordinate (x, y) is walkable on foot (apron, forecourt, open bay, showroom floor) and clear of obstacles. */
  isGaragePadWalkable(x: number, y: number, garagePad: GaragePad): boolean {
    const model = this.getGarageModel();
    if (!model) return false;
    const local = localFromGridCoordinates(garagePad, x, y);
    // 1. Must be inside a designated walkable surface
    if (!isPointInWalkableSurface(local.x, local.z, model.surfaces)) {
      return false;
    }
    // 2. Turntable plinth collision for pedestrian avatars
    const plinthDist = Math.hypot(
      local.x - (model.showroom.x - model.showroom.w * 0.1),
      local.z - (model.showroom.z + model.showroom.d * 0.04),
    );
    if (plinthDist < 1.4) return false;

    // 3. Must not penetrate any discrete obstacle
    if (isPointInsideGarageObstacle(local.x, local.z, model.obstacles, 0.05)) {
      return false;
    }
    return true;
  }

  /** Spec 175: Test whether a coordinate is on the operator citizen's owned homestead driveway/yard. */
  isHomesteadDriveway(ix: number, iy: number): boolean {
    const opUserId = this.operatorUserId;
    if (!opUserId) return false;

    let lot: any = undefined;
    const truth = this.authoritativeHomeTruth;
    if (truth) {
      if (!isHomeOwned(truth) || !truth.owned) {
        return false;
      }
      // Validate layout revision
      const activeRev = this.getActiveLayoutRevisionId();
      if (
        !activeRev ||
        !truth.layoutRevision ||
        !layoutRevisionsMatch(activeRev, truth.layoutRevision)
      ) {
        return false;
      }
      // Validate world seed from frameId
      if (!this.frameMatchesWorldSeed(truth.frameId)) {
        return false;
      }
      if (!truth.plotId) {
        return false;
      }
      if (
        truth.geometry &&
        truth.geometry.plotId &&
        truth.geometry.plotId !== truth.plotId
      ) {
        return false;
      }
      lot = this.neighborhood?.lots?.find(
        (l: any) =>
          l &&
          (l.id === truth.plotId ||
            l.id === `lot-${truth.plotId}` ||
            l.id === `lot_${truth.plotId}`),
      );
    } else {
      const citizenId = this.operatorCitizenId();
      if (!citizenId) return false;
      lot = this.neighborhood?.lots?.find(
        (l: any) => l.ownerCitizenId === citizenId,
      );
    }
    if (!lot && (!truth || !truth.geometry)) return false;

    // Solid house interior MUST ALWAYS block — never exempt!
    if (truth?.geometry?.houseZone) {
      const hz = truth.geometry.houseZone;
      const w = (hz as any).width ?? (hz as any).w ?? 1;
      const d = (hz as any).depth ?? (hz as any).d ?? 1;
      if (ix >= hz.x && ix < hz.x + w && iy >= hz.y && iy < hz.y + d) {
        return false;
      }
    }
    if (lot?.houseZone) {
      const hz = lot.houseZone;
      const w = hz.width ?? hz.w ?? 1;
      const d = hz.depth ?? hz.d ?? 1;
      const isLotDoorThreshold = lot.doorX === ix && lot.doorY === iy;
      if (
        !isLotDoorThreshold &&
        ix >= hz.x &&
        ix < hz.x + w &&
        iy >= hz.y &&
        iy < hz.y + d
      ) {
        return false;
      }
    }

    // Static buildings and structures MUST ALWAYS block — never exempt!
    if (
      this.sim?.state?.buildings?.some(
        (b: { x: number; y: number }) =>
          Math.round(b.x) === ix && Math.round(b.y) === iy,
      )
    ) {
      return false;
    }
    if (
      this.sim?.state?.structures?.some(
        (s: { x: number; y: number }) =>
          Math.round(s.x) === ix && Math.round(s.y) === iy,
      )
    ) {
      return false;
    }

    // Commercial garage pad obstacles block
    const garagePad = this.commercialDistrict?.garagePad;
    if (garagePad && isPointInGarageVicinity(ix, iy, garagePad)) {
      if (!this.isGaragePadDrivable(ix, iy, garagePad)) {
        return false;
      }
    }

    // Driveway cells are drivable
    if (
      truth?.geometry?.driveway?.some(
        (c) => Math.round(c.x) === ix && Math.round(c.y) === iy,
      )
    ) {
      return true;
    }
    if (
      truth?.geometry?.spawn &&
      Math.round(truth.geometry.spawn.x) === ix &&
      Math.round(truth.geometry.spawn.y) === iy
    ) {
      return true;
    }
    if (
      lot?.driveway?.some(
        (c: { x: number; y: number }) =>
          Math.round(c.x) === ix && Math.round(c.y) === iy,
      )
    ) {
      return true;
    }
    if (
      lot?.gate &&
      Math.round(lot.gate.x) === ix &&
      Math.round(lot.gate.y) === iy
    ) {
      return true;
    }
    if (lot?.doorX === ix && lot?.doorY === iy) {
      return true;
    }

    // Yard within lot bounds (lot.x, lot.y is parcel center; gate sits on street edge)
    if (lot) {
      const xHalf = (lot.w - 1) / 2;
      const x0 = lot.x - xHalf;
      const x1 = lot.x + xHalf;
      const yHalf = (lot.h - 1) / 2;
      const hasGateWithSide =
        lot.gate && (lot.side === 1 || lot.side === -1);
      const y0 = hasGateWithSide
        ? lot.side === 1
          ? lot.gate.y
          : lot.gate.y - lot.h + 1
        : lot.y - yHalf;
      const y1 = hasGateWithSide
        ? lot.side === 1
          ? lot.gate.y + lot.h - 1
          : lot.gate.y
        : lot.y + yHalf;
      if (ix >= x0 && ix <= x1 && iy >= y0 && iy <= y1) {
        return true;
      }
    }
    return false;
  }

  private isGpsNavigatingHome = false;

  isGpsNavigating(): boolean {
    return this.isGpsNavigatingHome;
  }

  setGpsNavigating(active: boolean): void {
    this.isGpsNavigatingHome = active;
    this.emit();
  }

  private authoritativeHomeTruth: HomeTruth | null = null;

  getActiveLayoutRevisionId(): string | null {
    return this.activeWorldLayout
      ? worldLayoutRevisionId(this.activeWorldLayout.revision)
      : null;
  }

  private frameMatchesWorldSeed(frameId: string | null | undefined): boolean {
    if (!frameId || !Number.isFinite(this.worldSeed)) return false;
    const expectedWorldId = `seed-${this.worldSeed}`;
    const worldSegment = frameId.match(/(?:^|:)world:([^:]+)(?::|$)/);
    if (worldSegment) {
      return worldSegment[1] === expectedWorldId;
    }
    const escapedWorldId = expectedWorldId.replace(
      /[.*+?^${}()|[\]\\]/g,
      "\\$&",
    );
    return new RegExp(`(?:^|:)${escapedWorldId}(?::|$)`).test(frameId);
  }

  setAuthoritativeOwnedVehicle(
    vehicle: { id: string; model: string; x: number; y: number; heading: number } | null,
  ): void {
    if (!vehicle) {
      this.authoritativeCar = null;
      this.ownedDrivePose = null;
      this.emit();
      return;
    }
    if (
      typeof vehicle.id === "string" &&
      vehicle.id.trim().length > 0 &&
      typeof vehicle.model === "string" &&
      vehicle.model.trim().length > 0 &&
      typeof vehicle.x === "number" &&
      Number.isFinite(vehicle.x) &&
      typeof vehicle.y === "number" &&
      Number.isFinite(vehicle.y)
    ) {
      const carSpec =
        resolveOwnedCar([vehicle.model, vehicle.id]) ??
        resolveOwnedCar([vehicle.model]) ??
        resolveOwnedCar([vehicle.id]);
      this.ownedDrivePose = {
        x: vehicle.x,
        y: vehicle.y,
        heading:
          typeof vehicle.heading === "number" && Number.isFinite(vehicle.heading)
            ? vehicle.heading
            : 0,
        speed: 0,
      };
      if (carSpec) {
        this.authoritativeCar = carSpec;
        const citizenId = this.operatorCitizenId();
        if (citizenId) {
          const stored = hasStoredCar(citizenId) ? loadCar(citizenId) : null;
          if (!stored || stored.id !== carSpec.id) saveCar(citizenId, carSpec);
        }
        this.updateOperatorCar();
      }
      this.emit();
    }
  }

  getPhysicalCarPosition(): { x: number; y: number } | null {
    if (this.ownedDrivePose) {
      return { x: this.ownedDrivePose.x, y: this.ownedDrivePose.y };
    }
    return null;
  }

  stepGuidedDrive(dir: "up" | "down" | "left" | "right"): boolean {
    const ownedCar = this.currentPlayerOwnedCarSpec();
    if (!this.operatorUserId || !this.authoritativeCar || !ownedCar) return false;
    if (!this.ownedDrivePose) return false;

    // Check layout revision match and complete canonical contract
    const activeRev = this.getActiveLayoutRevisionId();
    const truth = this.authoritativeHomeTruth;
    if (truth) {
      if (!isHomeOwned(truth) || !truth.owned) {
        return false;
      }
      if (
        !activeRev ||
        !truth.layoutRevision ||
        !layoutRevisionsMatch(activeRev, truth.layoutRevision)
      ) {
        return false;
      }
      if (!this.frameMatchesWorldSeed(truth.frameId)) {
        return false;
      }
      if (!truth.plotId) {
        return false;
      }
      if (
        truth.geometry &&
        truth.geometry.plotId &&
        truth.geometry.plotId !== truth.plotId
      ) {
        return false;
      }
    }

    const d = {
      up: { dx: 0, dy: -1 },
      down: { dx: 0, dy: 1 },
      left: { dx: -1, dy: 0 },
      right: { dx: 1, dy: 0 },
    }[dir];

    const targetHeading = Math.atan2(d.dy, d.dx);
    const { canOccupy, isFootprintValid } =
      this.getOwnedDriveCollisionCheckers();

    const cfg = COLONY.ownedDriving;

    // Inspect target heading footprint before movement: check both rotation at current pose and forward step
    const targetInspection = inspectFootprint(
      this.ownedDrivePose.x,
      this.ownedDrivePose.y,
      targetHeading,
      canOccupy,
      cfg.halfLengthMetres,
      cfg.halfWidthMetres,
      cfg.cellMetres,
      isFootprintValid,
    );
    if (targetInspection.total > 0) {
      return false;
    }

    const stepAheadInspection = inspectFootprint(
      this.ownedDrivePose.x + d.dx * 0.5,
      this.ownedDrivePose.y + d.dy * 0.5,
      targetHeading,
      canOccupy,
      cfg.halfLengthMetres,
      cfg.halfWidthMetres,
      cfg.cellMetres,
      isFootprintValid,
    );
    if (stepAheadInspection.total > 0) {
      return false;
    }

    // Seating and controller input application occur ONLY after all validation passes
    this.ownedDriveSeated = true;

    let diff = targetHeading - this.ownedDrivePose.heading;
    while (diff > Math.PI) diff -= 2 * Math.PI;
    while (diff < -Math.PI) diff += 2 * Math.PI;
    const left = diff < -0.08;
    const right = diff > 0.08;

    this.setOwnedDriveInput({
      throttle: true,
      left,
      right,
      brake: false,
    });
    this.guidedDriveActiveUntil = Date.now() + 350;
    this.guidedTargetHeading = targetHeading;
    this.emit();
    return true;
  }

  getAuthoritativeCar(): CarSpec | null {
    return this.authoritativeCar;
  }

  setAuthoritativeHomeTruth(truth: HomeTruth | null): void {
    this.authoritativeHomeTruth = truth;
    this.emit();
  }

  getAuthoritativeHomeTruth(): HomeTruth | null {
    return this.authoritativeHomeTruth;
  }

  /** Render-only readback of the operator's owned home driveway approach cells. */
  getPlayerHomeDriveway(): {
    plotId: string;
    cells: readonly Cell[];
    gate?: { x: number; y: number };
    side?: number;
  } | null {
    if (this.authoritativeHomeTruth) {
      const truth = this.authoritativeHomeTruth;
      if (!isHomeOwned(truth)) return null;
      if (truth.geometry?.driveway && truth.geometry.driveway.length > 0) {
        return {
          plotId: truth.plotId ?? (truth.geometry.plotId ?? "starter-home"),
          cells: truth.geometry.driveway,
          gate:
            truth.geometry.door ??
            (truth.geometry.houseZone
              ? { x: truth.geometry.houseZone.x, y: truth.geometry.houseZone.y }
              : undefined),
        };
      }
      if (truth.plotId) {
        const lot = this.neighborhood.lots.find(
          (l) =>
            l &&
            (l.id === truth.plotId ||
              l.id === `lot-${truth.plotId}` ||
              l.id === `lot_${truth.plotId}`),
        );
        if (lot && lot.driveway && lot.driveway.length > 0) {
          return {
            plotId: lot.id,
            cells: lot.driveway,
            gate: lot.gate,
            side: lot.side,
          };
        }
      }
      return null;
    }
    const citizenId = this.operatorCitizenId();
    if (!citizenId) return null;
    const lot = this.neighborhood.lots.find(
      (l) => l.ownerCitizenId === citizenId,
    );
    if (!lot || !lot.built || !lot.driveway || lot.driveway.length === 0) {
      return null;
    }
    return {
      plotId: lot.id,
      cells: lot.driveway,
      gate: lot.gate,
      side: lot.side,
    };
  }

  getOperatorHomeTarget(): {
    x: number;
    y: number;
    lotId: string;
    name: string;
  } | null {
    if (this.authoritativeHomeTruth) {
      const truth = this.authoritativeHomeTruth;
      if (!isHomeOwned(truth)) return null;
      if (truth.layoutRevision && this.getActiveLayoutRevisionId()) {
        if (!layoutRevisionsMatch(truth.layoutRevision, this.getActiveLayoutRevisionId())) {
          return null;
        }
      }
      const target = homeTargetCell(truth, this);
      if (target) {
        return {
          x: target.x,
          y: target.y,
          lotId: truth.plotId ?? "starter-home",
          name: truth.plotId ? `Plot ${truth.plotId}` : "Starter Home",
        };
      }
      return null;
    }
    const citizenId = this.operatorCitizenId();
    if (!citizenId) return null;
    const lot = this.neighborhood.lots.find(
      (l) => l.ownerCitizenId === citizenId,
    );
    if (!lot) return null;
    return {
      x: lot.doorX ?? Math.round(lot.houseZone.x + (lot.houseZone.w - 1) / 2),
      y: lot.doorY ?? Math.round(lot.houseZone.y + (lot.houseZone.d - 1) / 2),
      lotId: lot.id,
      name: `Plot ${lot.id}`,
    };
  }

  hasOperatorHome(): boolean {
    if (this.authoritativeHomeTruth && isHomeOwned(this.authoritativeHomeTruth)) {
      return this.getOperatorHomeTarget() !== null;
    }
    const target = this.getOperatorHomeTarget();
    if (!target) return false;
    const lot = this.neighborhood.lots.find((l) => l.id === target.lotId);
    return !!(lot && lot.built);
  }

  getWorldGridSize(): number {
    return this.sim?.state?.terrain?.size ?? 608;
  }

  claimStarterHome(target?: string | HomeTruth, opts: { starterGarageFirst?: boolean } = {}): boolean {
    const citizenId = this.operatorCitizenId();
    if (!citizenId) return false;

    let targetPlotId: string | null = null;
    let targetNeighbourhoodKey: string | null = null;

    const truth = typeof target === "object" ? target : undefined;
    if (truth) {
      // Authority-bound resolution: only an unambiguously owned truth may claim a starter home
      if (truth.owned === false) {
        // An explicit negative read is authoritative; do not resurrect a stale local lot.
        this.isGpsNavigatingHome = false;
        this.setAuthoritativeHomeTruth(truth);
        return false;
      }
      if (!isHomeOwned(truth)) return false;
      targetPlotId = truth.plotId ?? null;
      targetNeighbourhoodKey = truth.neighbourhoodKey ?? null;
      // An authoritative HomeTruth must specify a server-allocated plot ID or neighbourhood key.
      // An unambiguous owned status is not an authoritative plot allocation.
      // Fail closed if neither identifier is provided — never fall back to arbitrary open land.
      if (!targetPlotId && !targetNeighbourhoodKey) {
        return false;
      }
    } else if (typeof target === "string" && target.trim().length > 0) {
      const clean = target.trim();
      // Check if the string matches an existing lot ID
      const directLot = this.neighborhood.lots.find(
        (l) =>
          l.id === clean || l.id === `lot-${clean}` || l.id === `lot_${clean}`,
      );
      if (directLot) {
        targetPlotId = directLot.id;
        targetNeighbourhoodKey =
          directLot.neighborhoodKey ?? neighbourhoodKeyForLot(directLot.id);
      } else {
        // Treat as a neighbourhood key (e.g. "coast4", "wood1", "vale2")
        targetNeighbourhoodKey = clean;
      }
    }

    let lot: (typeof this.neighborhood.lots)[number] | null = null;

    if (targetPlotId) {
      // Must match the exact plot ID
      const found = this.neighborhood.lots.find(
        (l) =>
          l.id === targetPlotId ||
          l.id === `lot-${targetPlotId}` ||
          l.id === `lot_${targetPlotId}`,
      );
      if (!found) {
        return false; // Mismatched or non-existent plot ID — fail closed
      }
      if (targetNeighbourhoodKey) {
        const lotKey =
          found.neighborhoodKey ?? neighbourhoodKeyForLot(found.id);
        if (lotKey && lotKey !== targetNeighbourhoodKey) {
          return false; // Neighbourhood key mismatch with plot ID — fail closed
        }
      }
      if (found.ownerCitizenId && found.ownerCitizenId !== citizenId) {
        return false; // Already owned by another citizen
      }
      lot = found;
    } else if (targetNeighbourhoodKey) {
      // Must resolve strictly within the requested neighbourhood
      const matchingLots = this.neighborhood.lots.filter(
        (l) =>
          l.neighborhoodKey === targetNeighbourhoodKey ||
          neighbourhoodKeyForLot(l.id) === targetNeighbourhoodKey,
      );
      if (matchingLots.length === 0) {
        return false; // Requested neighbourhood does not exist on this island — fail closed
      }
      // Prefer lot already owned by this operator, or first free residential lot in this neighbourhood
      lot =
        matchingLots.find((l) => l.ownerCitizenId === citizenId) ??
        matchingLots.find(
          (l) => !l.ownerCitizenId && l.zone !== "commercial" && !l.built,
        ) ??
        matchingLots.find(
          (l) => !l.ownerCitizenId && l.zone !== "commercial",
        ) ??
        null;
      if (!lot) {
        return false; // No available lots in requested neighbourhood — fail closed, never fall back to unrelated lots
      }
    } else {
      if (truth) {
        return false; // Truth objects must never enter open land fallback
      }
      // Default open land fallback (no specific neighbourhood or plot requested)
      lot =
        this.neighborhood.lots.find((l) => l.ownerCitizenId === citizenId) ??
        this.neighborhood.lots.find(
          (l) =>
            !l.built &&
            !l.ownerCitizenId &&
            l.zone !== "commercial" &&
            !l.neighborhoodKey &&
            !neighbourhoodKeyForLot(l.id),
        ) ??
        this.neighborhood.lots.find(
          (l) =>
            !l.ownerCitizenId &&
            l.zone !== "commercial" &&
            !l.neighborhoodKey &&
            !neighbourhoodKeyForLot(l.id),
        ) ??
        null;
      if (!lot) {
        return false;
      }
    }

    if (!lot) return false;

    // Check assignment
    if (lot.ownerCitizenId !== citizenId) {
      const assigned = this.assignLot(citizenId, lot.id);
      if (!assigned) return false;
    }

    if (opts.starterGarageFirst === true && ColonyRuntime.STARTER_GARAGE_FIRST) {
      lot.starterGarage = true;
      lot.built = true;
    } else if (!lot.built) {
      this.buildHouse(lot.id);
    }
    // Only a claim that resolved and passed the local authority checks may be projected.
    if (truth) this.authoritativeHomeTruth = truth;
    this.isGpsNavigatingHome = true;
    this.emit();
    return true;
  }

  /** Spec 096 E — the land-next-to-your-car payoff. Drop the signed-in player into first person
   *  standing on a walkable cell beside their own parked car (the car sits a cell east of the home,
   *  see updateOperatorCar), facing it, ready to walk up and open the bonnet. No-op without an
   *  operator citizen. Deterministic: takes the first walkable spot from a fixed candidate order. */
  jumpToMyHouse(): boolean {
    const id = this.operatorCitizenId();
    if (!id) return false;
    const c = this.citizens.byId(id);
    if (!c) return false;
    let home = c.homeXY ?? c.pos;
    const truthHz = this.authoritativeHomeTruth?.geometry?.houseZone;
    const isInsideAnyHouseZone = (x: number, y: number): boolean => {
      if (this.isCellInHouseZone(truthHz, x, y)) return true;
      return (this.neighborhood?.lots ?? []).some((l) =>
        this.isCellInHouseZone(l?.houseZone, x, y),
      );
    };
    if (isInsideAnyHouseZone(home.x, home.y)) {
      const truthDriveway = this.authoritativeHomeTruth?.geometry?.driveway;
      const exteriorTruthCell = Array.isArray(truthDriveway)
        ? [...truthDriveway]
            .reverse()
            .find((cell) => !isInsideAnyHouseZone(cell.x, cell.y))
        : undefined;
      if (exteriorTruthCell) {
        home = { x: exteriorTruthCell.x, y: exteriorTruthCell.y };
      } else {
        const ownedLot =
          (this.authoritativeHomeTruth?.plotId
            ? this.neighborhood?.lots?.find(
                (l) => l.id === this.authoritativeHomeTruth?.plotId,
              )
            : undefined) ??
          this.neighborhood?.lots?.find((l) => l.ownerCitizenId === id) ??
          this.neighborhood?.lots?.find((l) =>
            this.isCellInHouseZone(l?.houseZone, home.x, home.y),
          );
        if (ownedLot) {
          home = this.lotDoorstepCell(ownedLot);
        }
      }
    }
    const hx = Math.round(home.x);
    const hy = Math.round(home.y);
    const car = { x: hx + 1, y: hy };
    // stand on a walkable cell next to the car, in a fixed order so the spawn is deterministic
    const spots = [
      { x: hx + 2, y: hy }, // east of the car: looks back west over the car and the house
      { x: hx + 1, y: hy + 1 }, // south of the car
      { x: hx + 1, y: hy - 1 }, // north of the car
      { x: hx, y: hy }, // the home cell, looking east at the car
    ];
    const stand =
      spots.find(
        (s) =>
          !isInsideAnyHouseZone(s.x, s.y) &&
          this.blockedStepReason(s.x, s.y) === null,
      ) ??
      (!isInsideAnyHouseZone(hx, hy)
        ? { x: hx, y: hy }
        : (spots.find((s) => !isInsideAnyHouseZone(s.x, s.y)) ?? c.pos));
    c.pos = { x: stand.x, y: stand.y };
    c.target = { x: stand.x, y: stand.y };
    c.heading = Math.atan2(car.y - stand.y, car.x - stand.x); // face the car
    return this.enterFirstPerson(id);
  }

  /** Spec 096 F — open the bonnet to reveal the engine bay. The Garage HUD then shows each engine-bay
   *  socket (engine, hood) with its install state so a part can be bought and fitted from there. Requires
   *  an operator (the panel is operator-gated). The engineBay snapshot lives on uiState.garage. */
  openBonnet(): boolean {
    if (!this.operatorCitizenId()) return false;
    this.bonnetOpen = true;
    this.emit();
    return true;
  }

  /** Spec 096 F — close the bonnet, back to the car overview. */
  closeBonnet(): void {
    this.bonnetOpen = false;
    this.emit();
  }

  /** P1 — the bot/governor points a citizen's avatar at a destination cell (it walks there). */
  setAvatarTarget(citizenId: string, cell: { x: number; y: number }): boolean {
    const ok = this.citizens.setTarget(citizenId, cell);
    if (ok) this.emit();
    return ok;
  }

  /** P1 — step the operator INTO a citizen for a live first-person view through the bot's eyes. */
  enterFirstPerson(citizenId: string): boolean {
    const c = this.citizens.byId(citizenId);
    if (!c) return false;
    if (!this.canStepIntoCitizen(citizenId)) return false;
    this.fpCitizenId = citizenId;
    this.fpCameraYaw = wireHeadingToCameraYaw(c.heading);
    this.fpTeleportRequest = {
      x: c.pos.x,
      y: c.pos.y,
      yaw: this.fpCameraYaw,
      seq: ++this.fpTeleportSeq,
    };
    this.fpKeys.clear();
    this.fpWalkSpeed = 0;
    this.fpLookPitch = 0;
    this.fpSprintCharge = 1;
    this.fpGuidedTarget = null;
    this.fpBlockedReason = null;
    this.renderer?.enterFirstPerson(citizenId);
    this.emit();
    return true;
  }
  /** P1 — leave first-person, restoring the orbit camera. */
  exitFirstPerson(): void {
    this.fpCitizenId = null;
    this.fpRidingBusId = null; // spec 149 — stepping out of the citizen also steps off the bus
    this.fpRidingSeatIndex = null;
    this.fpWaitingBusStopIndex = null;
    this.clearWaitingInFlight();
    this.fpWaitingAttemptSeq++;
    this.fpCameraCell = null;
    this.fpCameraYaw = undefined;
    this.fpKeys.clear();
    this.fpWalkSpeed = 0;
    this.fpLookPitch = 0;
    this.fpSprintCharge = 1;
    this.fpGuidedTarget = null;
    this.fpBlockedReason = null;
    this.fpNarration = null;
    this.fpNarrating = false;
    this.renderer?.exitFirstPerson();
    this.emit();
  }

  /** First-person locomotion — hold W/S (or up/down) to walk, A/D to strafe, and left/right arrows to turn.
   *  The HUD keydown/keyup feed this; movement is applied per-frame in the loop so it is smooth. */
  setFpKey(key: string, down: boolean): void {
    const map: Record<string, string> = {
      w: "fwd",
      keyw: "fwd",
      arrowup: "fwd",
      s: "back",
      keys: "back",
      arrowdown: "back",
      a: "strafeLeft",
      keya: "strafeLeft",
      arrowleft: "left",
      d: "strafeRight",
      keyd: "strafeRight",
      arrowright: "right",
      shiftleft: "sprint",
      shiftright: "sprint",
    };
    const m = map[key.toLowerCase()];
    if (!m) return;
    if (down) this.fpKeys.add(m);
    else this.fpKeys.delete(m);
  }

  setFirstPersonKey(key: string, down: boolean): void {
    this.setFpKey(key, down);
  }

  setFirstPersonYaw(yaw: number): void {
    this.fpCameraYaw = yaw;
    if (this.fpCitizenId) {
      const c = this.citizens.byId(this.fpCitizenId);
      if (c) {
        c.heading = cameraYawToWireHeading(yaw);
      }
    }
  }

  setFirstPersonLookAt(target: { x: number; y: number; z: number }): void {
    this.fpLookAtTarget = target;
  }

  getFirstPersonWireHeading(): number {
    if (this.fpCameraYaw !== undefined && Number.isFinite(this.fpCameraYaw)) {
      return cameraYawToWireHeading(this.fpCameraYaw);
    }
    const c = this.fpCitizenId ? this.citizens.byId(this.fpCitizenId) : null;
    return c?.heading ?? 0;
  }

  /** Sample normalized, deadzoned gamepad axes for translational walking locomotion.
   *  Matches FirstPersonController: left stick axes[0] (strafe) and axes[1] (forward/back).
   *  Deadzone 0.1 filters neutral stick noise. Look axes[2]/axes[3] are omitted. */
  sampleGamepadWalkingAxes(): { forward: number; strafe: number; active: boolean } {
    if (
      typeof navigator !== "undefined" &&
      typeof navigator.getGamepads === "function"
    ) {
      try {
        const pads = navigator.getGamepads();
        const gp = pads && pads[0];
        if (gp && gp.axes) {
          const rawX = gp.axes[0] ?? 0;
          const rawY = gp.axes[1] ?? 0;
          const strafe =
            Math.abs(rawX) > 0.1 ? Math.max(-1, Math.min(1, rawX)) : 0;
          const forward =
            Math.abs(rawY) > 0.1 ? Math.max(-1, Math.min(1, -rawY)) : 0;
          const active = strafe !== 0 || forward !== 0;
          return { forward, strafe, active };
        }
      } catch {
        // Defensive: ignore gamepad API access exceptions
      }
    }
    return { forward: 0, strafe: 0, active: false };
  }

  /** Returns true if active translational locomotion input is held (fwd, back, strafeLeft, strafeRight,
   *  or gamepad translational stick axes).
   *  Turn-only keys / look axes (left/right rotation) do not produce translational movement and must
   *  not suppress authoritative walking position corrections. */
  hasFpLocomotionInput(): boolean {
    const gp = this.sampleGamepadWalkingAxes();
    return (
      this.fpKeys.has("fwd") ||
      this.fpKeys.has("back") ||
      this.fpKeys.has("strafeLeft") ||
      this.fpKeys.has("strafeRight") ||
      this.fpGamepadMoving ||
      gp.active
    );
  }

  /** Pointer-lock mouse-look math: positive dx yaws right; positive dy looks down. */
  applyFirstPersonMouseLook(dx: number, dy: number): boolean {
    const c = this.fpCitizenId ? this.citizens.byId(this.fpCitizenId) : null;
    if (!c) return false;
    const cfg = COLONY.firstPerson;
    const sensitivity =
      cfg.mouseSensitivity * cfg.mouseSensitivityScale[this.fpMouseSensitivity];
    c.heading += dx * sensitivity;
    this.fpCameraYaw = wireHeadingToCameraYaw(c.heading);
    this.fpLookPitch = Math.max(
      -cfg.maxLookPitch,
      Math.min(cfg.maxLookPitch, this.fpLookPitch - dy * sensitivity),
    );
    this.emit();
    return true;
  }

  setFirstPersonMouseSensitivity(level: FirstPersonMouseSensitivity): boolean {
    if (!(level in COLONY.firstPerson.mouseSensitivityScale)) return false;
    this.fpMouseSensitivity = level;
    this.emit();
    return true;
  }

  /** Mouse-look comfort affordance: re-level vertical look without snapping yaw/heading. */
  levelFirstPersonLook(): boolean {
    if (!this.fpCitizenId) return false;
    this.fpLookPitch = 0;
    this.emit();
    return true;
  }

  /** Spec 150 PR2 — the bus fleet is a DETERMINISTIC REPLAY of canonical sol time. The absolute sol
   *  minute is the only input: frame dt, sim speed and pause no longer move it, so the fleet and the
   *  sky (which reads the same clock) can never disagree, and the same sol minute always reproduces
   *  the same fleet. Each sol day is replayed from its tod=0 anchor in whole-minute steps, bounded to
   *  one day of catch-up so a slept tab can never spin. A backward clock (debug time travel) or an
   *  over-long gap re-anchors and replays from tod=0 rather than stepping negative or unbounded.
   *
   *  A riding player stays PINNED to their bus: pos, target and heading all follow the pose, so the
   *  fp camera rides along and stepAvatars/wander can never fight the pin. */
  private transitTick(): void {
    if (!this.busFleet || !this.fleetGeom || !this.fleetPaths) return;
    const nowMinFrac = solMinutesFracSinceEpoch(solNowMs());
    const nowMinInt = Math.floor(nowMinFrac);
    const dayStartMin =
      nowMinInt -
      (((nowMinInt % MINUTES_PER_SOL) + MINUTES_PER_SOL) % MINUTES_PER_SOL);
    const behind =
      this.transitLastMin === null
        ? Infinity
        : nowMinFrac - this.transitLastMin;
    if (behind < 0 || behind > MINUTES_PER_SOL) {
      // First tick, a backward clock, or a gap longer than a sol day: re-anchor at this day's
      // tod=0 and replay forward from a freshly seeded fleet so the result stays deterministic.
      this.busFleet = makeFleet(COLONY.transit, this.worldSeed);
      this.transitLastMin = dayStartMin;
    }
    let stepsLeft = MINUTES_PER_SOL + 2;
    while (this.transitLastMin! < nowMinFrac && stepsLeft-- > 0) {
      const nextBoundary = Math.floor(this.transitLastMin! + 1);
      const targetMin = Math.min(nextBoundary, nowMinFrac);
      const step = targetMin - this.transitLastMin!;
      if (step <= 1e-9) {
        this.transitLastMin = targetMin;
        break;
      }
      const drivePose = this.getOwnedDrivePose();
      const opCar = this.sim.state.operatorCar;
      const obstacles = drivePose
        ? [
            {
              x: drivePose.x,
              y: drivePose.y,
              heading: drivePose.heading,
              speed: drivePose.speed,
            },
          ]
        : opCar
          ? [
              {
                x: opCar.cell.x,
                y: opCar.cell.y,
                heading: opCar.heading ?? 0,
                speed: 0,
              },
            ]
          : undefined;

      stepFleet(
        this.busFleet,
        step,
        this.transitLastMin!,
        this.fleetGeom,
        COLONY.transit,
        obstacles,
      );
      this.transitLastMin = targetMin;
    }
    if (this.fpRidingBusId !== null) {
      const pose = this.busPoseOf(this.fpRidingBusId);
      const c = this.fpCitizenId ? this.citizens.byId(this.fpCitizenId) : null;
      if (pose && (c || this.multiplayerClient !== null)) {
        if (c) {
          c.pos.x = pose.x;
          c.pos.y = pose.y;
          c.target = { x: pose.x, y: pose.y };
          c.heading = pose.heading;
        }
        this.fpCameraCell = { x: pose.x, y: pose.y };
      } else {
        this.fpRidingBusId = null;
        this.fpRidingSeatIndex = null;
      }
    }
    this.checkWaitingBusArrival();
  }

  isFirstPersonOrMultiplayerFootActive(): boolean {
    if (this.fpCitizenId !== null) return true;
    if (this.fpRidingBusId !== null) return true;
    if (
      !this.ownedDriveSeated &&
      this.multiplayerClient !== null &&
      (this.fpCameraCell !== null || this.authoritativeWalkingPose !== null)
    ) {
      return true;
    }
    return false;
  }

  isRaceActive(): boolean {
    return (this.raceState?.mode ?? "idle") !== "idle";
  }

  private getFirstPersonOrFootCell(): { x: number; y: number } | null {
    if (this.fpCameraCell) return this.fpCameraCell;
    if (this.authoritativeWalkingPose) {
      return { x: this.authoritativeWalkingPose.x, y: this.authoritativeWalkingPose.y };
    }
    if (this.fpCitizenId) {
      const c = this.citizens.byId(this.fpCitizenId);
      if (c) return c.pos;
    }
    return null;
  }

  /** Spec 149 — where fleet bus `id` physically is right now (grid coords), or null without a fleet. */
  busPoseOf(id: number): BusPose | null {
    if (!this.busFleet || !this.fleetGeom || !this.fleetPaths) return null;
    const b = this.busFleet.buses[id];
    return b
      ? busPose(b, this.fleetPaths, this.fleetGeom, COLONY.transit)
      : null;
  }

  /** BUS.BOARD.1 — the route's boarding anchors (empty when this seed has no fleet). The render
   *  layer stands the stop furniture on `furniture`; e2e/tests walk the player there. */
  busStopAnchors(): BusStopAnchor[] {
    return this.stopAnchors;
  }

  /** Spec 149 — all fleet bus poses in bus-id order (the render layer draws these). */
  busPoses(): BusPose[] {
    if (!this.busFleet || !this.fleetGeom || !this.fleetPaths) return [];
    return this.busFleet.buses.map((b) =>
      busPose(b, this.fleetPaths!, this.fleetGeom!, COLONY.transit),
    );
  }

  /** Spec 149 — the bus action available RIGHT NOW: board a dwelling (doors-open) bus in range, or
   *  step off the one being ridden while its doors are open. Bus prompts outrank ground prompts
   *  because the window closes when the bus pulls away. */
  private busInteraction(): {
    action: "board" | "exit";
    busId: number;
    prompt: {
      kind: "bus";
      label: string;
      targetName: string;
      targetXY: { x: number; y: number };
      distance: number;
    };
  } | null {
    if (!this.busFleet || !this.isFirstPersonOrMultiplayerFootActive()) return null;
    if (this.fpCitizenId && !this.citizens.byId(this.fpCitizenId)) return null;
    // Measure from the CAMERA capsule when the renderer reports one — that is where the player
    // actually stands; the roster citizen is the data twin.
    const at = this.getFirstPersonOrFootCell();
    if (!at) return null;
    if (this.fpRidingBusId !== null) {
      const pose = this.busPoseOf(this.fpRidingBusId);
      if (!pose || !pose.doorsOpen) return null;
      return {
        action: "exit",
        busId: this.fpRidingBusId,
        prompt: {
          kind: "bus",
          label: "Exit bus",
          targetName: `Bus ${this.fpRidingBusId + 1}`,
          targetXY: { x: pose.x, y: pose.y },
          distance: 0,
        },
      };
    }
    const maxD = COLONY.transit.boardMaxDistanceCells;
    let best: { busId: number; d: number; pose: BusPose } | null = null;
    for (const b of this.busFleet.buses) {
      const pose = this.busPoseOf(b.id);
      if (!pose?.doorsOpen) continue;
      const d = Math.hypot(pose.x - at.x, pose.y - at.y);
      if (d <= maxD && (!best || d < best.d)) best = { busId: b.id, d, pose };
    }
    if (!best) return null;
    return {
      action: "board",
      busId: best.busId,
      prompt: {
        kind: "bus",
        label: `Board bus ${best.busId + 1}`,
        targetName: `Bus ${best.busId + 1}`,
        targetXY: { x: best.pose.x, y: best.pose.y },
        distance: Number(best.d.toFixed(1)),
      },
    };
  }

  /** BUS.STOP.WAIT.1 / BUS.BOARD.PLAYER.1 — nearest bus stop anchor and current service state */
  getNearbyBusStop(maxDistanceCells = COLONY.transit.boardMaxDistanceCells): {
    anchor: BusStopAnchor;
    stopIndex: number;
    stopName: string;
    furnitureXY: { x: number; y: number };
    distance: number;
    isNearPole: boolean;
    canBoard: boolean;
    boardUnavailableReason: string | null;
    dwellingBusId: number | null;
    isWaiting: boolean;
  } | null {
    if (
      !this.stopAnchors ||
      this.stopAnchors.length === 0 ||
      !this.isFirstPersonOrMultiplayerFootActive() ||
      this.fpRidingBusId !== null
    )
      return null;
    if (this.fpCitizenId && !this.citizens.byId(this.fpCitizenId)) return null;
    const at = this.getFirstPersonOrFootCell();
    if (!at) return null;

    let nearest: { anchor: BusStopAnchor; stopIndex: number; distance: number } | null = null;
    for (let i = 0; i < this.stopAnchors.length; i++) {
      const a = this.stopAnchors[i]!;
      const dFurn = Math.hypot(a.furniture.x - at.x, a.furniture.y - at.y);
      const dAt = Math.hypot(a.at.x - at.x, a.at.y - at.y);
      const d = Math.min(dFurn, dAt);
      if (d <= maxDistanceCells && (!nearest || d < nearest.distance)) {
        nearest = { anchor: a, stopIndex: i, distance: Number(d.toFixed(2)) };
      }
    }

    if (!nearest) return null;

    let dwellingBusId: number | null = null;
    let canBoard = false;
    let boardUnavailableReason: string | null = null;

    if (this.busFleet) {
      for (const b of this.busFleet.buses) {
        const pose = this.busPoseOf(b.id);
        if (!pose) continue;
        const dBusToStop = Math.hypot(pose.x - nearest.anchor.at.x, pose.y - nearest.anchor.at.y);
        const dPlayerToBus = Math.hypot(pose.x - at.x, pose.y - at.y);
        if (dBusToStop <= maxDistanceCells && b.mode === "service" && b.dwell > 0) {
          dwellingBusId = b.id;
          if (!pose.doorsOpen) {
            canBoard = false;
            boardUnavailableReason = "Doors closed — bus preparing to depart";
          } else if (dPlayerToBus > maxDistanceCells) {
            canBoard = false;
            boardUnavailableReason = "Approach bus doors to board";
          } else {
            canBoard = true;
            boardUnavailableReason = null;
          }
          break;
        }
      }
    }

    const isWaiting = this.fpWaitingBusStopIndex === nearest.stopIndex;
    if (dwellingBusId === null) {
      boardUnavailableReason = isWaiting
        ? "Waiting for next bus — will board automatically on arrival"
        : "No bus currently at stop";
    }

    return {
      anchor: nearest.anchor,
      stopIndex: nearest.stopIndex,
      stopName: `Bus Stop ${nearest.stopIndex + 1}`,
      furnitureXY: { x: nearest.anchor.furniture.x, y: nearest.anchor.furniture.y },
      distance: nearest.distance,
      isNearPole: true,
      canBoard,
      boardUnavailableReason,
      dwellingBusId,
      isWaiting,
    };
  }

  /** BUS.STOP.WAIT.1 — start waiting for the next bus at a stop pole */
  queueNextBus(stopIndex: number): boolean {
    if (this.fpRidingBusId !== null || this.getOwnedDrivePose()) return false;
    if (!this.stopAnchors || stopIndex < 0 || stopIndex >= this.stopAnchors.length) return false;
    if (!this.isFirstPersonOrMultiplayerFootActive()) return false;
    if (this.fpCitizenId && !this.citizens.byId(this.fpCitizenId)) return false;
    const a = this.stopAnchors[stopIndex]!;
    const at = this.getFirstPersonOrFootCell();
    if (!at) return false;
    const d = Math.min(
      Math.hypot(a.furniture.x - at.x, a.furniture.y - at.y),
      Math.hypot(a.at.x - at.x, a.at.y - at.y),
    );
    if (d > COLONY.transit.boardMaxDistanceCells * 1.5) return false;

    this.fpWaitingBusStopIndex = stopIndex;
    this.clearWaitingInFlight();
    this.fpWaitingLastBoardRequestMs = 0;
    this.fpWaitingAttemptSeq++;
    this.fpNarrating = false;
    this.fpNarration = `Waiting for next bus at Stop ${stopIndex + 1}. Press E or Cancel to stop waiting.`;
    this.emit();
    return true;
  }

  /** BUS.STOP.WAIT.1 — cancel waiting for next bus */
  cancelBusWait(): boolean {
    if (this.fpWaitingBusStopIndex === null && !this.fpWaitingBoardingPending) return false;
    this.fpWaitingBusStopIndex = null;
    this.clearWaitingInFlight();
    this.fpWaitingAttemptSeq++;
    this.fpNarrating = false;
    this.fpNarration = "Bus wait cancelled.";
    this.emit();
    return true;
  }

  /** BUS.STOP.WAIT.1 — check arrival of bus for waiting passenger and boarding pending expiry */
  private checkWaitingBusArrival(): void {
    const now = Date.now();
    if (this.fpWaitingBoardingPending && now - this.fpWaitingLastBoardRequestMs > 5000) {
      const wasDirect = this.fpWaitingBusStopIndex === null;
      this.clearWaitingInFlight();
      this.fpWaitingAttemptSeq++;
      if (wasDirect) {
        this.fpNarrating = false;
        this.fpNarration = "Boarding request timed out. Press E or click Board to try again.";
        this.emit();
      }
    }

    if (
      this.fpWaitingBusStopIndex === null ||
      !this.busFleet ||
      !this.isFirstPersonOrMultiplayerFootActive()
    )
      return;
    const stopIdx = this.fpWaitingBusStopIndex;
    const anchor = this.stopAnchors?.[stopIdx];
    if (!anchor) {
      this.fpWaitingBusStopIndex = null;
      this.clearWaitingInFlight();
      this.fpWaitingAttemptSeq++;
      return;
    }
    const c = this.fpCitizenId ? this.citizens.byId(this.fpCitizenId) : null;
    if (this.fpCitizenId && !c) {
      this.fpWaitingBusStopIndex = null;
      this.clearWaitingInFlight();
      this.fpWaitingAttemptSeq++;
      return;
    }
    const at = this.getFirstPersonOrFootCell();
    if (!at) {
      this.fpWaitingBusStopIndex = null;
      this.clearWaitingInFlight();
      this.fpWaitingAttemptSeq++;
      return;
    }
    const dPlayerToStop = Math.min(
      Math.hypot(anchor.furniture.x - at.x, anchor.furniture.y - at.y),
      Math.hypot(anchor.at.x - at.x, anchor.at.y - at.y),
    );
    if (dPlayerToStop > COLONY.transit.boardMaxDistanceCells * 1.5) {
      this.fpWaitingBusStopIndex = null;
      this.clearWaitingInFlight();
      this.fpWaitingAttemptSeq++;
      this.fpNarrating = false;
      this.fpNarration = "Stepped away from stop pole — bus wait cancelled.";
      this.emit();
      return;
    }

    for (const b of this.busFleet.buses) {
      const pose = this.busPoseOf(b.id);
      if (!pose || !pose.doorsOpen) continue;
      const dBusToStop = Math.hypot(pose.x - anchor.at.x, pose.y - anchor.at.y);
      const dPlayerToBus = Math.hypot(pose.x - at.x, pose.y - at.y);
      if (dBusToStop <= COLONY.transit.boardMaxDistanceCells && dPlayerToBus <= COLONY.transit.boardMaxDistanceCells) {
        if (this.multiplayerClient) {
          if (this.multiplayerClient.getStatus() === "connected") {
            if (!this.fpWaitingBoardingPending && now - this.fpWaitingLastBoardRequestMs >= 1000) {
              const attemptId = ++this.fpWaitingAttemptSeq;
              const sent = this.multiplayerClient.boardBus(b.id, undefined, attemptId);
              if (sent) {
                this.fpWaitingBoardingPending = true;
                this.fpWaitingInFlightAttemptId = attemptId;
                this.fpWaitingInFlightBusId = b.id;
                this.fpWaitingInFlightEpoch = this.multiplayerClient.getModeEpoch();
                this.fpWaitingInFlightSessionId = this.multiplayerClient.getSessionId();
                this.fpWaitingLastBoardRequestMs = now;
                this.fpNarrating = false;
                this.fpNarration = `Bus ${b.id + 1} arrived! Requesting boarding from server...`;
                this.emit();
              }
            }
          } else {
            // Multiplayer authority disconnected/connecting: fail closed, do not fake seat or ride
            this.fpNarrating = false;
            this.fpNarration = "Multiplayer server authority unavailable — cannot board bus.";
            this.emit();
          }
          break;
        }

        if (!c) break;
        // Single-player compatibility: no multiplayer client configured
        this.fpWaitingBusStopIndex = null;
        this.fpWaitingBoardingPending = false;
        this.fpRidingBusId = b.id;
        this.fpRidingSeatIndex = 0;
        c.pos.x = pose.x;
        c.pos.y = pose.y;
        c.target = { x: pose.x, y: pose.y };
        c.heading = pose.heading;
        this.fpCameraCell = { x: pose.x, y: pose.y };
        this.fpGuidedTarget = null;
        this.fpWalkSpeed = 0;
        this.citizens.setTarget(c.id, { x: c.pos.x, y: c.pos.y });
        this.fpNarrating = false;
        this.fpNarration = `Bus ${b.id + 1} arrived! You board at seat 1. Press E at any stop to step off.`;
        this.emit();
        break;
      }
    }
  }

  /** Spec 149 — step off the ridden bus onto the pavement beside its door (falls back to the bus
   *  cell itself when the kerb side is blocked). */
  private alightBus(c: { pos: { x: number; y: number } }): void {
    const busId = this.fpRidingBusId;
    this.fpRidingBusId = null;
    this.fpRidingSeatIndex = null;
    const pose = busId !== null ? this.busPoseOf(busId) : null;
    let spot = pose ? { x: pose.x, y: pose.y } : { x: c.pos.x, y: c.pos.y };
    if (pose) {
      const kerb = {
        x: pose.x - Math.sin(pose.heading) * 1.5,
        y: pose.y + Math.cos(pose.heading) * 1.5,
      };
      if (
        this.blockedStepReason(Math.round(kerb.x), Math.round(kerb.y)) === null
      )
        spot = kerb;
    }
    c.pos.x = spot.x;
    c.pos.y = spot.y;
    if (this.fpCitizenId)
      this.citizens.setTarget(this.fpCitizenId, { x: spot.x, y: spot.y });
    // Drop the camera capsule on the kerb too, facing the departing bus.
    this.fpTeleportRequest = {
      x: spot.x,
      y: spot.y,
      ...(pose ? { yaw: cameraYawToward(spot, pose) } : {}),
      seq: ++this.fpTeleportSeq,
    };
    this.fpNarrating = false;
    this.fpNarration = "You step off the bus.";
  }

  /** Build the current root/frame graph without consulting persisted layout state. Hydration uses
   *  this isolated registry to prove that the original island's identity and transform survive. */
  private seededWorldSurvey(): WorldSurveyRegistry {
    const state = this.sim.state;
    return createWorldSurvey({
      terrain: state.terrain,
      worldId: `seed-${this.worldSeed}`,
      structures: state.structures,
      buildings: state.buildings,
      cityPlan: state.cityPlan,
      neighborhood: this.activeWorldLayout ? null : state.neighborhood,
      commercialDistrict: this.activeWorldLayout
        ? null
        : this.commercialDistrict,
      roads: state.roads,
      roadKind: state.roadKind,
      roadWays: this.roadWays,
      busRoute: this.busRoute,
      busDepotPad: state.busDepotPad,
      placementSurvey: this.lastPlacementSurvey,
    });
  }

  private worldLayoutPlacementVertical(
    cells: readonly { x: number; y: number }[],
  ) {
    const policy = zonedPlotDefinition("residential", "COMPACT").vertical;
    const elevations = cells.map((cell) =>
      this.sim.state.terrain.worldY(cell.x, cell.y),
    );
    const groundMin = elevations.length > 0 ? Math.min(...elevations) : 0;
    const groundMax = elevations.length > 0 ? Math.max(...elevations) : 0;
    return {
      min: groundMin + policy.minOffset,
      max: groundMax + policy.maxOffset,
      clearanceBelow: policy.clearanceBelow,
      clearanceAbove: policy.clearanceAbove,
    };
  }

  private runtimeZonedPlacements(
    surfaceFrameId: string,
  ): RuntimeZonedPlacement[] {
    const parcels = [
      ...this.neighborhood.parcels,
      ...(this.commercialDistrict?.parcels ?? []),
    ];
    return parcels.map((parcel) => {
      const bounds =
        "kind" in parcel
          ? { x: parcel.x, y: parcel.y, w: parcel.w, h: parcel.h }
          : {
              x: parcel.x - Math.floor((parcel.w - 1) / 2),
              y: parcel.y - Math.floor((parcel.h - 1) / 2),
              w: parcel.w,
              h: parcel.h,
            };
      const cells: { x: number; y: number }[] = [];
      for (let y = bounds.y; y < bounds.y + bounds.h; y++)
        for (let x = bounds.x; x < bounds.x + bounds.w; x++)
          cells.push({ x, y });
      return zonedPlacementFromParcel(
        parcel,
        surfaceFrameId,
        this.worldLayoutPlacementVertical(cells),
      );
    });
  }

  private currentWorldLayoutRoads(): RuntimeRoadCell[] {
    if (!this.activeWorldLayout)
      return this.sim.state.roads.map((road) => ({
        x: road.x,
        y: road.y,
        kind: road.kind ?? "street",
      }));
    const tiles = useRoadNetwork.getState().tiles;
    return this.sim.state.roads.map((road) => {
      const tileType = tiles[`${road.x},${road.y}`]?.type;
      const kind =
        tileType === "avenue" ||
        tileType === "gravel" ||
        tileType === "culdesac"
          ? tileType
          : (road.kind ?? "street");
      return { x: road.x, y: road.y, kind };
    });
  }

  private currentWorldLayoutRoadWays(
    roads: readonly RuntimeRoadCell[],
  ): RoadWay[] {
    const logical = new Set(roads.map((road) => `${road.x},${road.y}`));
    const source = this.sim.state.roadWays ?? this.roadWays;
    if (!this.activeWorldLayout)
      return source.map((way) => ({
        path: way.path.map((cell) => ({ ...cell })),
        kind: way.kind,
        width: way.width,
        ...(way.source ? { source: way.source } : {}),
      }));
    const ways: RoadWay[] = [];
    for (const way of source) {
      let segment: { x: number; y: number }[] = [];
      const flush = (): void => {
        if (segment.length > 0)
          ways.push({
            path: segment,
            kind: way.kind,
            width: way.width,
            ...(way.source ? { source: way.source } : {}),
          });
        segment = [];
      };
      for (const cell of way.path) {
        if (logical.has(`${cell.x},${cell.y}`)) segment.push({ ...cell });
        else flush();
      }
      flush();
    }
    return ways;
  }

  private currentWorldLayoutTerrainEdits(
    surfaceFrameId: string,
  ): WorldLayoutTerrainEdit[] {
    const elevations = terrainEditsFromLandscapeOffsets(
      useRoadNetwork.getState().landscapeEdits,
      surfaceFrameId,
      (x, y) => this.sim.state.terrain.worldY(x, y),
    );
    if (!this.activeWorldLayout) return [...elevations];

    const edits = new Map<string, WorldLayoutTerrainEdit>();
    for (const edit of this.layoutTerrainEdits) {
      const key = `${edit.frameId}:${edit.cell.x},${edit.cell.y}`;
      if (edit.frameId !== surfaceFrameId) {
        edits.set(key, { ...edit, cell: { ...edit.cell } });
        continue;
      }
      edits.set(key, {
        id: edit.id,
        frameId: edit.frameId,
        cell: { ...edit.cell },
        ...(edit.elevation !== undefined ? { elevation: edit.elevation } : {}),
        ...(edit.biome !== undefined ? { biome: edit.biome } : {}),
        ...(edit.buildability !== undefined
          ? { buildability: edit.buildability }
          : {}),
        ...(edit.provenance ? { provenance: edit.provenance } : {}),
      });
    }
    for (const edit of elevations) {
      const key = `${edit.frameId}:${edit.cell.x},${edit.cell.y}`;
      const prior = edits.get(key);
      edits.set(key, {
        ...prior,
        ...edit,
        cell: { ...edit.cell },
        ...(prior?.provenance ? { provenance: prior.provenance } : {}),
      });
    }
    return [...edits.values()];
  }

  private worldLayoutRoadSignature(road: WorldLayoutRoad): string {
    return JSON.stringify({
      frameId: road.frameId,
      layer: road.layer,
      kind: road.kind,
      cells: road.cells,
      vertical: road.vertical,
    });
  }

  private worldLayoutWaySignature(way: WorldLayoutWay): string {
    return JSON.stringify({
      frameId: way.frameId,
      layer: way.layer,
      kind: way.kind,
      width: way.width,
      cells: way.cells,
    });
  }

  private worldLayoutStableSuffix(value: string): string {
    let hash = 0x811c9dc5;
    for (let index = 0; index < value.length; index++) {
      hash ^= value.charCodeAt(index);
      hash = Math.imul(hash, 0x01000193);
    }
    return (hash >>> 0).toString(16).padStart(8, "0");
  }

  private uniqueWorldLayoutId(
    preferred: string,
    signature: string,
    used: Set<string>,
  ): string {
    if (!used.has(preferred)) {
      used.add(preferred);
      return preferred;
    }
    const stem = `${preferred}:${this.worldLayoutStableSuffix(signature)}`;
    let candidate = stem;
    let occurrence = 1;
    while (used.has(candidate)) candidate = `${stem}:${occurrence++}`;
    used.add(candidate);
    return candidate;
  }

  private worldLayoutDurableSignature(document: WorldLayoutDocument): string {
    return JSON.stringify({
      worldId: document.worldId,
      seed: document.seed,
      generator: document.generator,
      frames: document.frames,
      zones: document.zones,
      reservations: document.reservations,
      placements: document.placements,
      roads: document.roads,
      ways: document.ways,
      terrainEdits: document.terrainEdits,
      networks: document.networks,
      portals: document.portals,
    });
  }

  /** ARCADE.2A — append the Gamehouse venue (building frame, arcade-floor room, the inverse enter/exit
   *  door portals and the Commons_Arcade cabinet) to the freshly SEEDED layout, anchored on the governed
   *  `kooker_gamehouse` commercial plot's door. This is what puts the venue's portals into the durable
   *  first head and therefore the runtime portal lifecycle (they are registered from `layoutPortals` on
   *  hydration) instead of remaining authoring/test-only. It reads the district and copies its door
   *  cell/owner verbatim — it never moves a coordinate or rewrites ownership. Fails SAFE: with no
   *  district or no Gamehouse plot it returns the layout untouched (never blocks world boot), and it is
   *  idempotent — if the venue is already present it returns the layout unchanged. Only ever called on
   *  the seed path (no active layout yet), so a re-capture of an already-hydrated world never re-appends.
   *
   *  MIGRATION BOUNDARY (ARCADE.2A, deliberate): a world hydrated from a durable layout persisted BEFORE
   *  this feature is carried through verbatim and is NOT backfilled with the venue. That is intentional,
   *  not an oversight — `citylife-arcade-3d-v1` is globally OFF and fail-closed, so an un-migrated world
   *  is behaviourally identical for every user today, while an on-hydration backfill would mutate the
   *  durable spatial layout of every existing world (collision/determinism risk) and belongs in its own
   *  reviewed slice. The boundary is locked by the exclusion test in gamehousePortalRuntime.test.ts and
   *  tracked as a governed follow-up (see docs/arcade-2a-migration-boundary.md). */
  private withSeedGamehouseVenue(
    document: WorldLayoutDocument,
  ): WorldLayoutDocument {
    const district = this.commercialDistrict;
    if (!district) return document;
    if (!resolveGamehousePortalSite(district)) return document;
    // Idempotency guard: never append a second copy if the seed already carries the Gamehouse building.
    const alreadyPresent = document.frames.some((f) =>
      f.id.endsWith(`:building:${GAMEHOUSE_LOCAL_ID}`),
    );
    if (alreadyPresent) return document;
    try {
      const input = withGamehousePortal(
        document as unknown as WorldLayoutDocumentInput,
        district,
      );
      return createWorldLayoutDocument(input);
    } catch (e) {
      // A NO_GAMEHOUSE_PARCEL / ALREADY_PRESENT authoring error must never strand world boot; fall back
      // to the un-augmented layout (fail-closed: the venue simply does not appear).
      if (e instanceof GamehousePortalError) return document;
      if (e instanceof Error && e.name === "GamehouseInteriorError")
        return document;
      throw e;
    }
  }

  /** HQ.SEED.1 — append Kooker HQ (building frame, reception room, the inverse enter/exit door portals)
   *  to the freshly SEEDED layout, anchored on a surveyed cell in the CIVIC centre. This is what puts
   *  the HQ portals into the durable first head and therefore the runtime portal lifecycle (they are
   *  registered from `layoutPortals` on hydration) instead of leaving `kookerHqInterior.ts` imported by
   *  tests only, which is what it was until this slice.
   *
   *  Same contract as `withSeedGamehouseVenue`, deliberately — this is that seam's sibling, not a new
   *  pattern. Fails SAFE: with no civic site it returns the layout untouched and world boot proceeds
   *  without an HQ (far better than a building in the sea). Idempotent: if the HQ frame is already
   *  present it returns the layout unchanged. Only ever called on the seed path, so a re-capture of an
   *  already-hydrated world never re-appends.
   *
   *  MIGRATION BOUNDARY (matching ARCADE.2A, deliberate): a world hydrated from a durable layout
   *  persisted BEFORE this feature is carried through verbatim and is NOT backfilled. `kooker-hq-v1` is
   *  globally OFF and fail-closed, so an un-migrated world is behaviourally identical for every user
   *  today, while an on-hydration backfill would mutate the durable spatial layout of every existing
   *  world (collision/determinism risk) and belongs in its own reviewed slice. */
  private withSeedKookerHq(document: WorldLayoutDocument): WorldLayoutDocument {
    const terrain = this.sim.state.terrain;
    if (!terrain) return document;
    // Idempotency guard: never append a second HQ if the seed already carries the building frame.
    if (
      document.frames.some((f) =>
        f.id.endsWith(`:building:${KOOKER_HQ_LOCAL_ID}`),
      )
    )
      return document;
    const roadCells = new Set<string>();
    for (const r of this.sim.state.roads) roadCells.add(`${r.x},${r.y}`);
    const occupied = new Set<string>();
    for (const s of this.sim.state.structures) occupied.add(`${s.x},${s.y}`);
    const survey: KookerHqSiteSurvey = {
      landing: { x: terrain.landing.x, y: terrain.landing.y },
      isBuildable: (x, y) =>
        x >= 0 &&
        y >= 0 &&
        x < terrain.size &&
        y < terrain.size &&
        !terrain.isWater(x, y),
      isRoad: (x, y) => roadCells.has(`${x},${y}`),
      isOccupied: (x, y) => occupied.has(`${x},${y}`),
    };
    try {
      return createWorldLayoutDocument(
        withKookerHqPortal(
          document as unknown as WorldLayoutDocumentInput,
          survey,
        ),
      );
    } catch (e) {
      // A NO_CIVIC_SITE / authoring error must never strand world boot; fall back to the un-augmented
      // layout (fail-closed: the HQ simply does not appear).
      if (e instanceof KookerHqPortalError) return document;
      if (e instanceof Error && e.name === "KookerHqInteriorError")
        return document;
      throw e;
    }
  }

  /** WB.1d — capture only durable spatial intent. The codec/adapter strict allow-list prevents
   *  citizens, occupants, wallets, blueprints, renderer objects or the rest of ColonyState leaking
   *  into the document. */
  captureWorldLayout(): WorldLayoutDocument {
    const seedRegistry = this.seededWorldSurvey();
    const surfaceFrameId = seedRegistry.surfaceFrameId;
    const terrainEdits = this.currentWorldLayoutTerrainEdits(surfaceFrameId);
    const roads = this.currentWorldLayoutRoads();
    const roadWays = this.currentWorldLayoutRoadWays(roads);
    const roadPolicy = ROAD_PLACEABLES.street.vertical;
    const active = this.activeWorldLayout;
    const capture = active
      ? captureRuntimeWorldLayout
      : importLegacyWorldLayoutDocument;
    const captured = capture({
      worldId: `seed-${this.worldSeed}`,
      seed: this.worldSeed,
      ...(active ? { generator: active.generator } : {}),
      revision: active
        ? {
            number: active.revision.number,
            parentHash: active.revision.parentHash,
          }
        : { number: 0, parentHash: null },
      surfaceFrameId,
      frames: this.layoutFrames ?? [...seedRegistry.frames.values()],
      portals: this.layoutPortals,
      ...(active
        ? {
            zones: active.zones,
            reservations: active.reservations,
            networks: active.networks,
          }
        : {}),
      terrainEdits,
      zonedPlacements:
        this.layoutZonedPlacements ??
        this.runtimeZonedPlacements(surfaceFrameId),
      roads,
      roadWays,
      roadVertical: {
        min: roadPolicy.minOffset,
        max: roadPolicy.maxOffset,
        clearanceBelow: roadPolicy.clearanceBelow,
        clearanceAbove: roadPolicy.clearanceAbove,
      },
    });
    if (!active)
      return this.withSeedKookerHq(this.withSeedGamehouseVenue(captured));

    const activeRoads = new Map<string, WorldLayoutRoad[]>();
    for (const road of active.roads) {
      const signature = this.worldLayoutRoadSignature(road);
      const matches = activeRoads.get(signature) ?? [];
      matches.push(road);
      activeRoads.set(signature, matches);
    }
    const usedRoadIds = new Set<string>();
    const roadIdMap = new Map<string, string>();
    const preservedRoads = captured.roads.map((road) => {
      const signature = this.worldLayoutRoadSignature(road);
      const prior = activeRoads.get(signature)?.shift();
      const id = this.uniqueWorldLayoutId(
        prior?.id ?? road.id,
        signature,
        usedRoadIds,
      );
      roadIdMap.set(road.id, id);
      return {
        ...road,
        id,
        ...(prior?.provenance ? { provenance: prior.provenance } : {}),
      };
    });

    const activeWays = new Map<string, WorldLayoutWay[]>();
    for (const way of active.ways) {
      const signature = this.worldLayoutWaySignature(way);
      const matches = activeWays.get(signature) ?? [];
      matches.push(way);
      activeWays.set(signature, matches);
    }
    const usedWayIds = new Set<string>();
    const preservedWays = captured.ways.map((way) => {
      const signature = this.worldLayoutWaySignature(way);
      const prior = activeWays.get(signature)?.shift();
      const id = this.uniqueWorldLayoutId(
        prior?.id ?? way.id,
        signature,
        usedWayIds,
      );
      return {
        ...way,
        id,
        ...(prior?.provenance ? { provenance: prior.provenance } : {}),
        ...(way.roadIds
          ? { roadIds: way.roadIds.map((roadId) => roadIdMap.get(roadId)!) }
          : {}),
      };
    });

    const sameRevision = createWorldLayoutDocument({
      worldId: captured.worldId,
      seed: captured.seed,
      generator: captured.generator,
      revision: {
        number: active.revision.number,
        parentHash: active.revision.parentHash,
      },
      frames: captured.frames,
      zones: captured.zones,
      reservations: captured.reservations,
      placements: captured.placements,
      roads: preservedRoads,
      ways: preservedWays,
      terrainEdits: captured.terrainEdits,
      networks: captured.networks,
      portals: captured.portals,
    });
    if (
      this.worldLayoutDurableSignature(sameRevision) ===
      this.worldLayoutDurableSignature(active)
    )
      return parseWorldLayoutDocument(serializeWorldLayoutDocument(active));

    return createWorldLayoutDocument({
      worldId: sameRevision.worldId,
      seed: sameRevision.seed,
      generator: sameRevision.generator,
      revision: {
        number: active.revision.number + 1,
        parentHash: active.revision.contentHash,
      },
      frames: sameRevision.frames,
      zones: sameRevision.zones,
      reservations: sameRevision.reservations,
      placements: sameRevision.placements,
      roads: sameRevision.roads,
      ways: sameRevision.ways,
      terrainEdits: sameRevision.terrainEdits,
      networks: sameRevision.networks,
      portals: sameRevision.portals,
    });
  }

  /** Current immutable layout head, or null while the legacy seeded world is authoritative. */
  worldLayoutDocument(): WorldLayoutDocument | null {
    return this.activeWorldLayout
      ? parseWorldLayoutDocument(
          serializeWorldLayoutDocument(this.activeWorldLayout),
        )
      : null;
  }

  private worldLayoutCellKey(
    frameId: string,
    cell: { x: number; y: number },
  ): string {
    return `${frameId}:${cell.x},${cell.y}`;
  }

  private materializeLayoutAuthority(
    candidate: HydratedWorldLayout,
  ): MaterializedLayoutAuthority {
    const zonesByCell = new Map<string, RuntimeLayoutZone[]>();
    for (const zone of candidate.zones)
      for (const cell of zone.cells) {
        const key = this.worldLayoutCellKey(zone.frameId, cell);
        const values = zonesByCell.get(key) ?? [];
        values.push({ id: zone.id, kind: zone.kind });
        zonesByCell.set(key, values);
      }
    const canonicalZonesByCell = new Map<
      string,
      readonly RuntimeLayoutZone[]
    >();
    for (const [key, zones] of zonesByCell)
      canonicalZonesByCell.set(
        key,
        zones.sort((left, right) => compareCodeUnits(left.id, right.id)),
      );

    const reservationsByCell = new Map<string, string[]>();
    for (const reservation of candidate.reservations)
      for (const cell of reservation.cells) {
        const key = this.worldLayoutCellKey(reservation.frameId, cell);
        const ids = reservationsByCell.get(key) ?? [];
        ids.push(reservation.id);
        reservationsByCell.set(key, ids);
      }
    const canonicalReservationsByCell = new Map<string, readonly string[]>();
    for (const [key, ids] of reservationsByCell)
      canonicalReservationsByCell.set(key, ids.sort(compareCodeUnits));

    const networkGraphs = new Map<string, RuntimeNetworkGraph>();
    for (const network of candidate.networks) {
      const adjacency = new Map<string, RuntimeNetworkHop[]>();
      for (const node of network.nodes) adjacency.set(node.id, []);
      for (const edge of network.edges) {
        adjacency.get(edge.fromNodeId)!.push({
          edgeId: edge.id,
          toNodeId: edge.toNodeId,
          modes: [...edge.modes],
        });
        if (edge.bidirectional)
          adjacency.get(edge.toNodeId)!.push({
            edgeId: edge.id,
            toNodeId: edge.fromNodeId,
            modes: [...edge.modes],
          });
      }
      const canonicalAdjacency = new Map<
        string,
        readonly RuntimeNetworkHop[]
      >();
      for (const [nodeId, hops] of adjacency)
        canonicalAdjacency.set(
          nodeId,
          hops.sort(
            (left, right) =>
              compareCodeUnits(left.toNodeId, right.toNodeId) ||
              compareCodeUnits(left.edgeId, right.edgeId),
          ),
        );
      networkGraphs.set(network.id, {
        modes: new Set(network.modes),
        nodeIds: new Set(network.nodes.map((node) => node.id)),
        adjacency: canonicalAdjacency,
      });
    }

    return {
      zones: candidate.zones,
      reservations: candidate.reservations,
      networks: candidate.networks,
      zonesByCell: canonicalZonesByCell,
      reservationIdsByCell: canonicalReservationsByCell,
      networkGraphs,
    };
  }

  private materializeTerrainAuthority(
    edits: readonly WorldLayoutTerrainEdit[],
    surfaceFrameId: string,
  ): MaterializedTerrainAuthority {
    const terrain = this.sim.state.terrain;
    const elevation = new Float32Array(this.seededTerrainAuthority.elevation);
    const biome = new Uint8Array(this.seededTerrainAuthority.biome);
    const water = new Uint8Array(this.seededTerrainAuthority.water);
    const buildability = new Uint8Array(
      this.seededTerrainAuthority.buildability,
    );
    let waterTruthChanged = false;

    for (const edit of edits) {
      if (edit.frameId !== surfaceFrameId) continue;
      if (
        !Number.isSafeInteger(edit.cell.x) ||
        !Number.isSafeInteger(edit.cell.y) ||
        !terrain.inBounds(edit.cell.x, edit.cell.y)
      )
        throw new Error(
          `world layout terrain edit ${edit.id} is outside the primary surface`,
        );
      const index = terrain.idx(edit.cell.x, edit.cell.y);
      if (edit.elevation !== undefined) {
        const normalized =
          edit.elevation / COLONY.world.heightScale + COLONY.world.seaLevel;
        if (!Number.isFinite(Math.fround(normalized)))
          throw new Error(
            `world layout terrain edit ${edit.id} has an unsupported elevation`,
          );
        elevation[index] = normalized;
        waterTruthChanged = true;
      }
      if (edit.biome !== undefined) {
        biome[index] = edit.biome;
        water[index] =
          edit.biome === Biome.Ocean ||
          edit.biome === Biome.Shallows ||
          edit.biome === Biome.River
            ? 1
            : 0;
        waterTruthChanged = true;
      }
      if (edit.buildability !== undefined)
        buildability[index] = edit.buildability;
    }

    const distanceToWater = new Int32Array(
      this.seededTerrainAuthority.distanceToWater,
    );
    if (waterTruthChanged) {
      distanceToWater.fill(-1);
      const queue = new Int32Array(terrain.size * terrain.size);
      let read = 0;
      let write = 0;
      for (let index = 0; index < elevation.length; index++)
        if (water[index] === 1 || elevation[index]! < COLONY.world.seaLevel) {
          distanceToWater[index] = 0;
          queue[write++] = index;
        }
      while (read < write) {
        const index = queue[read++]!;
        const x = index % terrain.size;
        const y = Math.floor(index / terrain.size);
        const distance = distanceToWater[index]! + 1;
        for (const [dx, dy] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ] as const) {
          const nx = x + dx;
          const ny = y + dy;
          if (!terrain.inBounds(nx, ny)) continue;
          const neighbor = terrain.idx(nx, ny);
          if (distanceToWater[neighbor] !== -1) continue;
          distanceToWater[neighbor] = distance;
          queue[write++] = neighbor;
        }
      }
    }
    return { elevation, biome, water, buildability, distanceToWater };
  }

  /** Build an isolated Terrain view over preflight arrays without touching the live simulation. */
  private preflightTerrain(authority: MaterializedTerrainAuthority): Terrain {
    const live = this.sim.state.terrain;
    return Object.assign(Object.create(Object.getPrototypeOf(live)), {
      size: live.size,
      elev: authority.elevation,
      moisture: new Float32Array(live.moisture),
      biome: authority.biome,
      water: authority.water,
      buildable: authority.buildability,
      distToWater: authority.distanceToWater,
      landing: { ...live.landing },
    }) as Terrain;
  }

  private catalogPlacement(definitionId: string): {
    readonly definition: PlaceableDefinition;
    readonly zone: PlacementZone;
  } | null {
    const match =
      /^zoned-plot:(residential|commercial):(compact|big|estate|grand)$/.exec(
        definitionId,
      );
    if (!match) return null;
    const zone = match[1] as PlacementZone;
    const sizeName = match[2]!.toUpperCase() as ZonedPlotSize;
    return { definition: zonedPlotDefinition(zone, sizeName), zone };
  }

  private placementSignature(placement: RuntimeZonedPlacement): string {
    return JSON.stringify({
      id: placement.id,
      definitionId: placement.definitionId,
      frameId: placement.frameId,
      layer: placement.layer,
      source: placement.source,
      cells: [...placement.cells].sort(
        (left, right) => left.y - right.y || left.x - right.x,
      ),
      bounds: placement.bounds,
      vertical: placement.vertical,
      anchors: [...placement.anchors].sort((left, right) =>
        compareCodeUnits(left.id, right.id),
      ),
      ...(placement.orientation ? { orientation: placement.orientation } : {}),
    });
  }

  private validateAuthoritativePlacements(
    candidate: HydratedWorldLayout,
    surfaceFrameId: string,
    terrainAuthority: MaterializedTerrainAuthority,
  ): void {
    const terrain = this.preflightTerrain(terrainAuthority);
    if (this.seededPlacementSignatures === null) {
      this.seededPlacementSignatures = new Set(
        this.runtimeZonedPlacements(surfaceFrameId).map((placement) =>
          this.placementSignature(placement),
        ),
      );
    }
    const surfaceRoadCells = new Set(
      candidate.roads.map((road) => `${road.x},${road.y}`),
    );
    const renderedRoadCells = conservativeRoadRibbonBlockedCells(
      [...candidate.roadWays],
      terrain,
    );
    const reservationsByCell = new Map<string, WorldLayoutReservation[]>();
    for (const reservation of candidate.reservations)
      for (const cell of reservation.cells) {
        const key = this.worldLayoutCellKey(reservation.frameId, cell);
        const values = reservationsByCell.get(key) ?? [];
        values.push(reservation);
        reservationsByCell.set(key, values);
      }
    const zonesByCell = new Map<string, WorldLayoutZone[]>();
    for (const zone of candidate.zones)
      for (const cell of zone.cells) {
        const key = this.worldLayoutCellKey(zone.frameId, cell);
        const values = zonesByCell.get(key) ?? [];
        values.push(zone);
        zonesByCell.set(key, values);
      }

    const occupiedVolumes = new Map<
      string,
      {
        readonly id: string;
        readonly vertical: RuntimeZonedPlacement["vertical"];
      }[]
    >();
    const volumeOverlaps = (
      left: RuntimeZonedPlacement["vertical"],
      right: RuntimeZonedPlacement["vertical"],
    ): boolean =>
      left.min - left.clearanceBelow < right.max + right.clearanceAbove &&
      right.min - right.clearanceBelow < left.max + left.clearanceAbove;

    for (const placement of candidate.zonedPlacements) {
      const evidence: string[] = [];
      const exactLegacySeed = this.seededPlacementSignatures.has(
        this.placementSignature(placement),
      );
      const catalog = this.catalogPlacement(placement.definitionId);
      if (placement.definitionId.startsWith("zoned-plot:") && !catalog)
        evidence.push("UNKNOWN_CATALOG_DEFINITION");

      if (catalog) {
        if (!placement.orientation) evidence.push("ORIENTATION_REQUIRED");
        else {
          const footprint = catalog.definition.footprint;
          if (footprint.type !== "front-centred-rectangle")
            evidence.push("CATALOG_FOOTPRINT_TYPE_MISMATCH");
          else {
            const width =
              placement.orientation === "n" || placement.orientation === "s"
                ? footprint.width
                : footprint.depth;
            const height =
              placement.orientation === "n" || placement.orientation === "s"
                ? footprint.depth
                : footprint.width;
            const cellKeys = new Set(
              placement.cells.map((cell) => `${cell.x},${cell.y}`),
            );
            if (
              placement.bounds.w !== width ||
              placement.bounds.h !== height ||
              placement.cells.length !== width * height
            )
              evidence.push("CATALOG_FOOTPRINT_MISMATCH");
            else
              for (
                let y = placement.bounds.y;
                y < placement.bounds.y + height;
                y++
              )
                for (
                  let x = placement.bounds.x;
                  x < placement.bounds.x + width;
                  x++
                )
                  if (!cellKeys.has(`${x},${y}`))
                    evidence.push("CATALOG_FOOTPRINT_MISMATCH");
          }
        }
      }

      if (placement.frameId === surfaceFrameId) {
        const overlappingOccupiedCells = new Set<string>();
        const overlappingReservedCells = new Set<string>();
        for (const cell of placement.cells) {
          const spatialKey = this.worldLayoutCellKey(placement.frameId, cell);
          const cellKey = `${cell.x},${cell.y}`;
          if (
            (occupiedVolumes.get(spatialKey) ?? []).some((prior) =>
              volumeOverlaps(placement.vertical, prior.vertical),
            )
          )
            overlappingOccupiedCells.add(cellKey);
          if (
            (reservationsByCell.get(spatialKey) ?? []).some((reservation) =>
              volumeOverlaps(placement.vertical, reservation.vertical),
            )
          )
            overlappingReservedCells.add(cellKey);
        }
        const genericDefinition: PlaceableDefinition = catalog?.definition ?? {
          id: placement.definitionId,
          kind: "zoned-plot",
          footprint: { type: "supplied-cells" },
          vertical: {
            minOffset: 0,
            maxOffset: 0,
            clearanceBelow: placement.vertical.clearanceBelow,
            clearanceAbove: placement.vertical.clearanceAbove,
          },
          terrain: {
            water: "forbid",
            shore: "allow",
            minBuildability: 1,
          },
          requiresRoadConnection: false,
          renderedRoadClearanceCells: 0,
        };
        // Connectivity is a separate network invariant. Persisted footprints still use the exact
        // catalog terrain/volume policy, but do not invent a transient road anchor on import.
        const definition = {
          ...genericDefinition,
          requiresRoadConnection: false,
        };
        const survey = surveyPlacement({
          definition,
          context: {
            terrain,
            layoutRevision: candidate.layoutRevision,
            logicalRoadCells: surfaceRoadCells,
            renderedRoadCells,
            occupiedCells: overlappingOccupiedCells,
            reservedCells: overlappingReservedCells,
          },
          cells: placement.cells,
          ...(placement.orientation
            ? { orientation: placement.orientation }
            : {}),
          anchors: placement.anchors
            .filter((anchor) => ["gate", "road", "centre"].includes(anchor.id))
            .map((anchor) => ({
              id: anchor.id as "gate" | "road" | "centre",
              cell: anchor.cell,
            })),
          ...(catalog ? { zone: catalog.zone } : {}),
        });
        // Existing seeded parcels predate the exact shore/ribbon contract. Grandfather only their
        // byte-for-byte durable payload; any edited or newly imported placement is fully surveyed.
        if (!exactLegacySeed)
          evidence.push(...survey.failures.map((failure) => failure.code));
        if (catalog) {
          const sameVertical =
            Math.abs(survey.vertical.min - placement.vertical.min) < 1e-5 &&
            Math.abs(survey.vertical.max - placement.vertical.max) < 1e-5 &&
            survey.vertical.clearanceBelow ===
              placement.vertical.clearanceBelow &&
            survey.vertical.clearanceAbove ===
              placement.vertical.clearanceAbove;
          if (!sameVertical) evidence.push("CATALOG_VERTICAL_MISMATCH");
        }
      }

      for (const cell of placement.cells) {
        const key = this.worldLayoutCellKey(placement.frameId, cell);
        for (const prior of occupiedVolumes.get(key) ?? [])
          if (volumeOverlaps(placement.vertical, prior.vertical))
            evidence.push(`PLACEMENT_COLLISION:${prior.id}`);
        for (const reservation of reservationsByCell.get(key) ?? [])
          if (volumeOverlaps(placement.vertical, reservation.vertical))
            evidence.push(`RESERVED_VOLUME:${reservation.id}`);

        const zones = zonesByCell.get(key) ?? [];
        for (const zone of zones) {
          if (!volumeOverlaps(placement.vertical, zone.vertical)) continue;
          if (zone.kind === "protected")
            evidence.push(`ZONE_MISMATCH:${zone.id}:protected`);
          else if (
            catalog &&
            zone.kind !== catalog.zone &&
            zone.kind !== "mixed-use"
          )
            evidence.push(`ZONE_MISMATCH:${zone.id}:${zone.kind}`);
        }
      }

      if (evidence.length > 0) {
        const canonicalEvidence = [...new Set(evidence)].sort(compareCodeUnits);
        throw new WorldLayoutPreflightError(
          placement.id,
          canonicalEvidence,
          `world layout placement ${placement.id} failed preflight: ${canonicalEvidence.join(", ")}`,
        );
      }

      for (const cell of placement.cells) {
        const key = this.worldLayoutCellKey(placement.frameId, cell);
        const values = occupiedVolumes.get(key) ?? [];
        values.push({ id: placement.id, vertical: placement.vertical });
        occupiedVolumes.set(key, values);
      }
    }
  }

  /** Complete side-effect-free candidate validation shared by import CAS and boot hydration. */
  preflightWorldLayout(document: WorldLayoutDocument): HydratedWorldLayout {
    const candidate = applyWorldLayoutDocument(document);
    const expectedWorldId = `seed-${this.worldSeed}`;
    if (
      candidate.worldId !== expectedWorldId ||
      candidate.seed !== this.worldSeed
    )
      throw new Error(
        `world layout identity mismatch: expected ${expectedWorldId}/${this.worldSeed}`,
      );

    const seedRegistry = this.seededWorldSurvey();
    for (const required of seedRegistry.frames.values()) {
      const frame = candidate.frames.find((item) => item.id === required.id);
      if (
        !frame ||
        frame.parentId !== required.parentId ||
        frame.kind !== required.kind ||
        frame.layer !== required.layer ||
        JSON.stringify(frame.transform) !==
          JSON.stringify(required.transform) ||
        JSON.stringify(frame.grid ?? null) !==
          JSON.stringify(required.grid ?? null)
      )
        throw new Error(
          `world layout changed the original island frame ${required.id}`,
        );
    }

    // Materialize every derived authority here even when the caller only wants an import dry-run.
    // This catches float overflow, malformed graph state and placement policy before any CAS write.
    this.materializeLayoutAuthority(candidate);
    const terrainAuthority = this.materializeTerrainAuthority(
      candidate.terrainEdits,
      seedRegistry.surfaceFrameId,
    );
    this.validateAuthoritativePlacements(
      candidate,
      seedRegistry.surfaceFrameId,
      terrainAuthority,
    );
    return candidate;
  }

  /** Public-safe policy lookup: ownerRef and reservation purpose never cross this boundary. */
  worldLayoutZonesAt(
    frameId: string,
    x: number,
    y: number,
  ): readonly RuntimeLayoutZone[] {
    return (this.layoutZonesByCell.get(`${frameId}:${x},${y}`) ?? []).map(
      (zone) => ({ ...zone }),
    );
  }

  /** Public-safe reservation lookup: only stable spatial IDs are exposed. */
  worldLayoutReservationIdsAt(
    frameId: string,
    x: number,
    y: number,
  ): readonly string[] {
    return [
      ...(this.layoutReservationIdsByCell.get(`${frameId}:${x},${y}`) ?? []),
    ];
  }

  /** Stable public-safe network registry projection; graph internals remain runtime-owned. */
  worldLayoutNetworkIds(): readonly string[] {
    return this.layoutNetworks
      .map((network) => network.id)
      .sort(compareCodeUnits);
  }

  /** Deterministic graph traversal over the authoritative network registry. */
  worldLayoutNetworkRoute(
    networkId: string,
    fromNodeId: string,
    toNodeId: string,
    mode?: WorldLayoutNetworkMode,
  ): readonly string[] | null {
    const graph = this.layoutNetworkGraphs.get(networkId);
    if (
      !graph ||
      !graph.nodeIds.has(fromNodeId) ||
      !graph.nodeIds.has(toNodeId) ||
      (mode !== undefined && !graph.modes.has(mode))
    )
      return null;
    if (fromNodeId === toNodeId) return [fromNodeId];
    const queue = [fromNodeId];
    const previous = new Map<string, string | null>([[fromNodeId, null]]);
    for (let read = 0; read < queue.length; read++) {
      const nodeId = queue[read]!;
      for (const hop of graph.adjacency.get(nodeId) ?? []) {
        if (mode !== undefined && !hop.modes.includes(mode)) continue;
        if (previous.has(hop.toNodeId)) continue;
        previous.set(hop.toNodeId, nodeId);
        if (hop.toNodeId === toNodeId) {
          const route: string[] = [];
          let cursor: string | null = toNodeId;
          while (cursor !== null) {
            route.push(cursor);
            cursor = previous.get(cursor) ?? null;
          }
          return route.reverse();
        }
        queue.push(hop.toNodeId);
      }
    }
    return null;
  }

  /** WB.1d — validate and fully materialize a candidate before publishing it. This method is a boot
   *  seam: a renderer/simulation already running may never observe a half-replaced layout. */
  hydrateWorldLayout(document: WorldLayoutDocument): HydratedWorldLayout {
    if (this.running)
      throw new Error(
        "world layout hydration must complete before runtime start",
      );

    const candidate = this.preflightWorldLayout(document);
    const seedRegistry = this.seededWorldSurvey();
    const authority = this.materializeLayoutAuthority(candidate);
    const terrainAuthority = this.materializeTerrainAuthority(
      candidate.terrainEdits,
      seedRegistry.surfaceFrameId,
    );

    const roadCells = candidate.roads.map((road) => ({
      x: road.x,
      y: road.y,
      kind:
        road.kind === "avenue" || road.kind === "path"
          ? road.kind
          : ("street" as const),
    }));
    const roadKind = new Map(
      roadCells.map((road) => [`${road.x},${road.y}`, road.kind] as const),
    );
    const roadSet = new Set(roadKind.keys());
    const tileKind = (kind: RuntimeRoadCell["kind"]): RoadTile["type"] =>
      kind === "avenue" || kind === "gravel" || kind === "culdesac"
        ? kind
        : "street";
    const tileKey = (cell: { x: number; y: number }) => `${cell.x},${cell.y}`;
    const tiles: Record<string, RoadTile> = {};
    for (const road of candidate.roads)
      tiles[tileKey(road)] = {
        x: road.x,
        y: road.y,
        mask: RoadMask.None,
        type: tileKind(road.kind),
      };
    for (const tile of Object.values(tiles)) {
      if (tiles[tileKey({ x: tile.x, y: tile.y - 1 })]) tile.mask |= RoadMask.N;
      if (tiles[tileKey({ x: tile.x + 1, y: tile.y })]) tile.mask |= RoadMask.E;
      if (tiles[tileKey({ x: tile.x, y: tile.y + 1 })]) tile.mask |= RoadMask.S;
      if (tiles[tileKey({ x: tile.x - 1, y: tile.y })]) tile.mask |= RoadMask.W;
    }
    const canonical = parseWorldLayoutDocument(
      serializeWorldLayoutDocument(document),
    );

    const terrainFacade = createDepotTerrainFacade(
      terrainAuthority,
      this.sim.state.terrain.size,
    );
    const transitPlan = deriveTransitMaterialization({
      candidateRoads: candidate.roads,
      candidateRoadWays: candidate.roadWays,
      terrain: terrainFacade,
      busAnchors: this.initialBusAnchors,
      worldSeed: this.worldSeed,
      candidateSite: this.initialDepotSite,
      structures: this.sim.state.structures,
      placements: candidate.zonedPlacements,
      reservations: candidate.reservations,
      frames: candidate.frames,
      surfaceFrameId: seedRegistry.surfaceFrameId,
    });

    // One synchronous publish boundary. Everything above is isolated and may throw without changing
    // the currently observable runtime or builder store.
    this.sim.state.terrain.elev.set(terrainAuthority.elevation);
    this.sim.state.terrain.biome.set(terrainAuthority.biome);
    this.sim.state.terrain.water.set(terrainAuthority.water);
    this.sim.state.terrain.buildable.set(terrainAuthority.buildability);
    this.sim.state.terrain.distToWater.set(terrainAuthority.distanceToWater);
    this.activeWorldLayout = canonical;
    if (
      this.starterCatalogueManifest &&
      this.starterCatalogueManifest.layoutRevision !== canonical.revision.contentHash
    ) {
      this.setStarterCatalogueManifest(null);
    }
    this.layoutFrames = candidate.frames;
    this.layoutPrimarySurfaceFrameId = seedRegistry.surfaceFrameId;
    this.layoutPortals = candidate.portals;
    this.layoutTerrainEdits = candidate.terrainEdits;
    this.layoutZonedPlacements = candidate.zonedPlacements;
    this.layoutRoads = candidate.roads;
    this.layoutZones = authority.zones;
    this.layoutReservations = authority.reservations;
    this.layoutNetworks = authority.networks;
    this.layoutZonesByCell = authority.zonesByCell;
    this.layoutReservationIdsByCell = authority.reservationIdsByCell;
    this.layoutNetworkGraphs = authority.networkGraphs;
    this.roadWays = candidate.roadWays.map((way) => ({
      ...way,
      path: way.path.map((cell) => ({ ...cell })),
    }));
    this.sim.state.roads = roadCells;
    this.sim.state.roadKind = roadKind;
    this.sim.state.roadSet = roadSet;
    this.sim.state.roadWays = this.roadWays;
    this.sim.state.roadsVersion++;
    this.lastPlacementSurvey = null;
    // Terrain arrays now hold the absolute durable truth. Reapplying a renderer offset here would
    // double the edit; future builder offsets start from this hydrated base and capture back to an
    // absolute elevation on save.
    useRoadNetwork.setState({ tiles, landscapeEdits: new Map() });
    if (transitPlan.valid) {
      this.busRoute = transitPlan.busRoute;
      this.busDepot = transitPlan.busDepot;
      this.fleetPaths = transitPlan.fleetPaths;
      this.fleetGeom = transitPlan.fleetGeom;
      this.stopAnchors = [...transitPlan.stopAnchors];
      this.busFleet = transitPlan.busFleet;
      this.sim.state.busDepotPad = transitPlan.busDepotPad;
      this.sim.state.busDepotSpurCells = new Set(transitPlan.busDepotSpurCells);
      this.transitLastMin = null;
      this.renderer?.setBusRoute(this.busRoute);
    } else {
      this.busRoute = null;
      this.busDepot = null;
      this.fleetPaths = null;
      this.fleetGeom = null;
      this.stopAnchors = [];
      this.busFleet = null;
      this.sim.state.busDepotPad = null;
      this.sim.state.busDepotSpurCells = new Set();
      this.transitLastMin = null;
      this.renderer?.setBusRoute(null);
    }
    return candidate;
  }

  /** Spec 149 / Task e81ea9de — Export standalone canonical transit authority v1. */
  exportCanonicalTransitAuthority(document?: WorldLayoutDocument): CanonicalTransitAuthority | null {
    const doc = document ?? this.captureWorldLayout();
    const currentLayoutHash =
      this.activeWorldLayout?.revision.contentHash ??
      (document ? this.captureWorldLayout().revision.contentHash : doc.revision.contentHash);
    // A pending terrain edit invalidates cached transit even if the caller omitted the document.
    const isCleanActive =
      useRoadNetwork.getState().landscapeEdits.size === 0 &&
      currentLayoutHash === doc.revision.contentHash &&
      (doc.layoutId === `seed-${this.worldSeed}` ||
        doc.worldId === `seed-${this.worldSeed}` ||
        doc.layoutId === this.activeWorldLayout?.layoutId);

    let route = this.busRoute;
    let depot = this.busDepot;
    let fleetPaths = this.fleetPaths;
    let stopAnchors = this.stopAnchors;

    if (!isCleanActive || !route || !depot || !fleetPaths) {
      try {
        const candidate = this.preflightWorldLayout(doc);
        const seedRegistry = this.seededWorldSurvey();
        const terrainAuthority = this.materializeTerrainAuthority(
          candidate.terrainEdits,
          seedRegistry.surfaceFrameId,
        );
        const terrainFacade = createDepotTerrainFacade(
          terrainAuthority,
          this.sim.state.terrain.size,
        );
        const plan = deriveTransitMaterialization({
          candidateRoads: candidate.roads,
          candidateRoadWays: candidate.roadWays,
          terrain: terrainFacade,
          busAnchors: this.initialBusAnchors,
          worldSeed: this.worldSeed,
          candidateSite: this.initialDepotSite,
          structures: this.sim.state.structures,
          placements: candidate.zonedPlacements,
          reservations: candidate.reservations,
          frames: candidate.frames,
          surfaceFrameId: seedRegistry.surfaceFrameId,
        });

        if (!plan.valid || !plan.busRoute || !plan.busDepot || !plan.fleetPaths) {
          return null;
        }
        route = plan.busRoute;
        depot = plan.busDepot;
        fleetPaths = plan.fleetPaths;
        stopAnchors = [...plan.stopAnchors];
      } catch {
        return null;
      }
    }

    return {
      schemaVersion: CANONICAL_TRANSIT_SCHEMA_VERSION,
      geometryCapability: CANONICAL_TRANSIT_GEOMETRY_CAPABILITY,
      worldId: doc.layoutId,
      layoutRevision: doc.revision.contentHash,
      route: {
        loop: route.loop.map((p) => ({ x: p.x, y: p.y })),
        stops: route.stops.map((p) => ({ x: p.x, y: p.y })),
        stopAnchors: stopAnchors.map((a) => ({
          cell: { x: a.cell.x, y: a.cell.y },
          arc: a.arc,
          at: { x: a.at.x, y: a.at.y },
          heading: a.heading,
          verge: { x: a.verge.x, y: a.verge.y },
          furniture: { x: a.furniture.x, y: a.furniture.y },
        })),
      },
      depot: {
        gate: {
          x: depot.layout.gate.x,
          y: depot.layout.gate.y,
        },
        roadCell: {
          x: depot.site.roadCell.x,
          y: depot.site.roadCell.y,
        },
        gateHeading: depot.layout.gate.headingOut,
        baysTotal: fleetPaths.bays.length,
        site: {
          x: depot.site.x,
          y: depot.site.y,
          w: depot.site.w,
          h: depot.site.h,
          inward: { x: depot.site.inward.x, y: depot.site.inward.y },
        },
        spur: fleetPaths.spur.pts.map((p) => ({ x: p.x, y: p.y })),
        bays: fleetPaths.bays.map((b, idx) => ({
          bayIndex: idx,
          park: { x: depot.layout.bays[idx].park.x, y: depot.layout.bays[idx].park.y },
          heading: depot.layout.bays[idx].heading,
          path: b.pts.map((p) => ({ x: p.x, y: p.y })),
        })),
      },
    };
  }

  /** Adopt a store-confirmed revision for the already-published live spatial payload. Unlike boot
   *  hydration this is safe while running: it cannot replace roads, terrain, renderer inputs or
   *  builder state, only the validated immutable head and its matching layout metadata. */
  adoptWorldLayoutRevision(document: WorldLayoutDocument): WorldLayoutDocument {
    const active = this.activeWorldLayout;
    if (!active)
      throw new Error("cannot adopt a world layout revision before hydration");

    const candidate = applyWorldLayoutDocument(document);
    const expectedWorldId = `seed-${this.worldSeed}`;
    if (
      candidate.worldId !== expectedWorldId ||
      candidate.seed !== this.worldSeed
    )
      throw new Error(
        `world layout identity mismatch: expected ${expectedWorldId}/${this.worldSeed}`,
      );
    const authority = this.materializeLayoutAuthority(candidate);
    const canonical = parseWorldLayoutDocument(
      serializeWorldLayoutDocument(document),
    );
    const currentIntent = this.captureWorldLayout();
    if (
      this.worldLayoutDurableSignature(canonical) !==
      this.worldLayoutDurableSignature(currentIntent)
    )
      throw new Error(
        "saved world layout payload does not match current runtime intent",
      );

    const sameHead =
      canonical.revision.number === active.revision.number &&
      canonical.revision.parentHash === active.revision.parentHash &&
      canonical.revision.contentHash === active.revision.contentHash;
    const nextHead =
      canonical.revision.number === active.revision.number + 1 &&
      canonical.revision.parentHash === active.revision.contentHash;
    if (!sameHead && !nextHead)
      throw new Error(
        "saved world layout revision does not extend the active head",
      );

    // One metadata-only publish boundary. Candidate arrays are already isolated copies produced by
    // the adapter; no simulation, Zustand or renderer-owned value is touched here.
    this.activeWorldLayout = canonical;
    if (
      this.starterCatalogueManifest &&
      this.starterCatalogueManifest.layoutRevision !== canonical.revision.contentHash
    ) {
      this.setStarterCatalogueManifest(null);
    }
    this.layoutFrames = candidate.frames;
    this.layoutPortals = candidate.portals;
    this.layoutTerrainEdits = candidate.terrainEdits;
    this.layoutZonedPlacements = candidate.zonedPlacements;
    this.layoutRoads = candidate.roads;
    this.layoutZones = authority.zones;
    this.layoutReservations = authority.reservations;
    this.layoutNetworks = authority.networks;
    this.layoutZonesByCell = authority.zonesByCell;
    this.layoutReservationIdsByCell = authority.reservationIdsByCell;
    this.layoutNetworkGraphs = authority.networkGraphs;
    if (
      this.multiplayerClient &&
      (this.multiplayerClient.getStatus() === "connected" ||
        this.multiplayerClient.getStatus() === "connecting")
    ) {
      const room = this.multiplayerClient.getSessionInfo().inviteCode || "racing-cup";
      this.multiplayerClient.disconnect();
      this.sim.state.remoteRacers?.clear();
      this.enableMultiplayer(room);
    }
    return parseWorldLayoutDocument(serializeWorldLayoutDocument(canonical));
  }

  /** Graft the active layout's custom child frames onto a registry, parents before children. Shared
   *  by the full survey and the cheap presence frame graph so the two can never diverge. */
  private mergeLayoutFrames(registry: WorldSurveyRegistry): void {
    if (!this.activeWorldLayout || !this.layoutFrames) return;
    const pending = this.layoutFrames.filter(
      (frame) => !registry.frames.has(frame.id),
    );
    while (pending.length > 0) {
      const index = pending.findIndex(
        (frame) => !frame.parentId || registry.frames.has(frame.parentId),
      );
      if (index < 0)
        throw new Error("world layout contains an unresolved frame graph");
      const [frame] = pending.splice(index, 1);
      registry.addFrame({ ...frame!, metadata: {} });
    }
  }

  /** Spec 152 — build a read-only registry from the active durable head when present. Custom child
   *  frames and portals remain addressable even though their streamed scenes are not loaded yet. */
  worldSurvey(): WorldSurveyRegistry {
    const registry = this.seededWorldSurvey();
    if (!this.activeWorldLayout || !this.layoutFrames) return registry;

    this.mergeLayoutFrames(registry);
    const surfaceAddress = registry.frames.get(
      registry.surfaceFrameId,
    )!.address;
    const orientationYaw = {
      n: 0,
      e: Math.PI / 2,
      s: Math.PI,
      w: -Math.PI / 2,
    };
    for (const placement of this.layoutZonedPlacements ?? []) {
      const definition = placement.definitionId.toLowerCase();
      const kind = definition.includes("commercial")
        ? ("commercial-plot" as const)
        : definition.startsWith("zoned-plot:residential")
          ? ("residential-plot" as const)
          : definition.includes("garage")
            ? ("garage" as const)
            : definition.includes("mall")
              ? ("mall" as const)
              : definition.includes("building") ||
                  definition.includes("kooker-hq") ||
                  definition.includes("library")
                ? ("building" as const)
                : ("structure" as const);
      const frameAddress =
        registry.frames.get(placement.frameId)?.address ?? surfaceAddress;
      registry.addRecord({
        id: placement.id,
        address: `${frameAddress}/placement/${placement.id}`,
        frameId: placement.frameId,
        layer: placement.layer,
        kind,
        geometry: {
          type: "footprint",
          bounds: { ...placement.bounds },
          elevation: placement.vertical.min,
          yaw: placement.orientation
            ? orientationYaw[placement.orientation]
            : 0,
          vertical: { ...placement.vertical },
        },
        metadata: {
          definitionId: placement.definitionId,
          source: placement.source,
          persisted: true,
        },
      });
    }
    for (const portal of this.layoutPortals)
      if (!registry.portals.has(portal.id)) registry.addPortal(portal);
    return registry;
  }

  /** BUG.GEO.1 — the authoritative frame graph WITHOUT the terrain/road/building survey. Presence
   *  resolution needs only frames, and the HUD resolves on every render, so paying for a full survey
   *  there would be wasteful. Built by the same `createWorldFrameRegistry` the survey uses, so the
   *  readout and the survey map can never disagree about a frame id, transform or grid extent. */
  presenceFrames(): WorldSurveyRegistry {
    const registry = createWorldFrameRegistry({
      terrain: this.sim.state.terrain,
      worldId: `seed-${this.worldSeed}`,
    });
    this.mergeLayoutFrames(registry);
    return registry;
  }

  /** BUG.GEO.1 — the presence RECORD LIST behind the on-screen geolocation readout. The local
   *  player/bot is one entry among the others, so multiplayer and other-bot markers are a data change
   *  rather than a UI rewrite. A citizen the roster holds no live pose for yields a record with a null
   *  address; the readout then hides that marker instead of inventing one. */
  presenceRecords(): PresenceRecord[] {
    const surfaceFrameId = this.presenceFrames().surfaceFrameId;
    const terrain = this.sim.state.terrain;
    const localId = this.fpCitizenId ?? this.operatorCitizenId();
    const avatars = this.citizens.avatars();
    // Deterministic order: the local subject first, then everyone else by stable id.
    const ordered = [...avatars].sort((a, b) => {
      const aLocal = a.id === localId ? 0 : 1;
      const bLocal = b.id === localId ? 0 : 1;
      return aLocal - bLocal || a.id.localeCompare(b.id);
    });
    const subjects: any[] = ordered.map((a) => ({
      subjectId: a.id,
      displayName: a.displayName,
      subjectKind: a.hasPod ? ("bot" as const) : ("player" as const),
      isLocal: a.id === localId,
      pose: { x: a.x, y: a.y, heading: a.heading },
    }));

    if (this.sim.state.remoteRacers && this.sim.state.remoteRacers.size > 0) {
      const now = Date.now();
      for (const [id, racer] of [...this.sim.state.remoteRacers.entries()]) {
        if (typeof racer.lastSeen === "number" && now - racer.lastSeen > 15_000) {
          this.sim.state.remoteRacers.delete(id);
          continue;
        }
        subjects.push({
          subjectId: `peer:${racer.participantId}`,
          displayName: racer.username,
          subjectKind: "player" as const,
          isLocal: false,
          pose: { x: racer.cell.x, y: racer.cell.y, heading: racer.heading },
        });
      }
    }

    return surfacePresenceRecords(
      subjects,
      {
        surfaceFrameId,
        terrainSize: terrain.size,
        groundY: (x, y) => terrain.worldY(x, y),
      },
    );
  }

  /** BUG.GEO.1 — resolve the presence list into the on-screen readout. Spec 152's visibility policy is
   *  enforced here by reusing the EXISTING step-in authorization rail: a viewer resolves the exact
   *  room/anchor only for subjects they are already authorized to enter, and everyone else coarsens to
   *  a public building/region. The stamp carries the world seed and canonical sol so a shared
   *  screenshot is reproducible. */
  presenceReadout(): PresenceReadout {
    const registry = this.presenceFrames();
    const clock = canonicalSolClock(solNowMs());
    return resolvePresenceReadout(this.presenceRecords(), {
      frames: registry.frames,
      projectionFrameId: registry.surfaceFrameId,
      exactSubjectIds: this.stepInCitizenIds(),
      stamp: {
        worldSeed: this.worldSeed,
        sol: clock.sol,
        solHour: clock.hour,
        solMinute: clock.minute,
        layoutRevision: this.activeWorldLayout
          ? worldLayoutRevisionId(this.activeWorldLayout.revision)
          : null,
      },
    });
  }

  /** Focus the live aerial camera on an exact surveyed grid cell. Returns false before the R3F
   *  scene/controls are mounted, allowing the map to remain a safe read-only inspector. */
  focusSurveyCell(x: number, y: number): boolean {
    if (!this.sim.state.terrain.inBounds(Math.round(x), Math.round(y)))
      return false;
    return this.renderer?.focusSurveyCell({ x, y }) ?? false;
  }

  /** Spec 149 e2e/dev helper — jump the sim clock to hh:mm on the current day. The fleet reads the
   *  new time on its next tick; daylight refreshes on the next sim step. */
  debugSetClock(hour: number, minute = 0): void {
    const c = this.sim.state.clock;
    const h = Math.max(0, Math.min(23, Math.round(hour)));
    const m = Math.max(0, Math.min(59, Math.round(minute)));
    c.totalMinutes = c.day * 1440 + h * 60 + m;
    c.hour = h;
    c.minute = m;
    c.isDay = h >= COLONY.time.dayStartHour && h < COLONY.time.dayEndHour;
    this.emit();
  }

  /** Spec 150 PR2 e2e/dev helper — jump CANONICAL SOL time to hh:mm inside the current sol day by
   *  offsetting the one shared instant, so the bus fleet, the sky and the HUD all move together.
   *  Always resolves forward to the next occurrence of hh:mm (an in-sol minute is 15 real seconds);
   *  replacing a large offset with a small one steps the clock back, which the transit driver's
   *  backward-clock guard re-anchors deterministically. */
  debugSetSolTimeOfDay(hour: number, minute = 0): void {
    const h = Math.max(0, Math.min(23, Math.round(hour)));
    const m = Math.max(0, Math.min(59, Math.round(minute)));
    const targetTod = h * 60 + m;
    const currentTod = solMinutesSinceEpoch(Date.now()) % MINUTES_PER_SOL;
    const deltaMin =
      (((targetTod - currentTod) % MINUTES_PER_SOL) + MINUTES_PER_SOL) %
      MINUTES_PER_SOL;
    setSolDebugOffsetMs(deltaMin * (MS_PER_SOL / MINUTES_PER_SOL));
    this.emit();
  }

  /** Synchronize canonical sol clock to an exact epoch timestamp (or reset when null) and tick fleet. */
  debugSetSolNowMs(targetNowMs: number | null): void {
    if (targetNowMs === null || !Number.isFinite(targetNowMs)) {
      setSolDebugOffsetMs(0);
    } else {
      setSolDebugOffsetMs(targetNowMs - Date.now());
    }
    this.transitTick();
    this.emit();
  }

  /** Spec 149 e2e/dev helper — teleport the stepped-in walker (roster citizen AND the camera
   *  capsule) to a cell, optionally facing a target cell. */
  debugPlaceFirstPerson(
    x: number,
    y: number,
    faceX?: number,
    faceY?: number,
  ): boolean {
    const id = this.fpCitizenId;
    if (!id) return false;
    const c = this.citizens.byId(id);
    if (!c) return false;
    c.pos.x = x;
    c.pos.y = y;
    this.fpCameraCell = { x, y };
    this.citizens.setTarget(id, { x, y });
    this.fpGuidedTarget = null;
    this.fpTeleportRequest = {
      x,
      y,
      ...(faceX !== undefined && faceY !== undefined
        ? { yaw: cameraYawToward({ x, y }, { x: faceX, y: faceY }) }
        : {}),
      seq: ++this.fpTeleportSeq,
    };
    this.emit();
    return true;
  }

  /** Execute the current first-person Action prompt with deterministic player-facing feedback. */
  activateFirstPersonInteraction(): boolean {
    if (!this.isFirstPersonOrMultiplayerFootActive()) return false;
    const id = this.fpCitizenId;
    const c = id ? this.citizens.byId(id) : null;
    if (id && !c) return false;
    const busAct = this.busInteraction();
    // BUS.STOP.WAIT.1 — if actively waiting for a bus and no dwelling bus is ready to board, activating interaction toggles wait off
    if (this.fpWaitingBusStopIndex !== null && !busAct) {
      this.cancelBusWait();
      return true;
    }
    // Spec 149 — the bus branch comes first: boarding windows are time-limited (the bus leaves),
    // and while RIDING the only ground action is stepping off.
    if (busAct) {
      if (this.multiplayerClient) {
        if (this.multiplayerClient.getStatus() === "connected") {
          this.fpWaitingBusStopIndex = null;
          this.clearWaitingInFlight();
          const attemptId = ++this.fpWaitingAttemptSeq;
          if (busAct.action === "board") {
            const sent = this.multiplayerClient.boardBus(busAct.busId, undefined, attemptId);
            if (sent) {
              this.fpWaitingBoardingPending = true;
              this.fpWaitingInFlightAttemptId = attemptId;
              this.fpWaitingInFlightBusId = busAct.busId;
              this.fpWaitingInFlightEpoch = this.multiplayerClient.getModeEpoch();
              this.fpWaitingInFlightSessionId = this.multiplayerClient.getSessionId();
              this.fpWaitingLastBoardRequestMs = Date.now();
              this.fpNarrating = false;
              this.fpNarration = `Bus ${busAct.busId + 1} arrived! Requesting boarding from server...`;
              this.emit();
            }
            return true;
          } else {
            this.multiplayerClient.alightBus();
            return true;
          }
        } else {
          this.fpNarrating = false;
          this.fpNarration = "Multiplayer server authority unavailable — cannot board or alight bus.";
          this.emit();
          return false;
        }
      }
      if (!c || !id) return false;
      if (busAct.action === "board") {
        this.fpRidingBusId = busAct.busId;
        this.fpRidingSeatIndex = 0;
        const pose = this.busPoseOf(busAct.busId);
        if (pose) {
          c.pos.x = pose.x;
          c.pos.y = pose.y;
          c.target = { x: pose.x, y: pose.y };
          c.heading = pose.heading;
          this.fpCameraCell = { x: pose.x, y: pose.y };
        }
        this.fpGuidedTarget = null;
        this.fpWalkSpeed = 0;
        this.citizens.setTarget(id, { x: c.pos.x, y: c.pos.y });
        this.fpNarrating = false;
        this.fpNarration = `You board Bus ${busAct.busId + 1}. Press E at any stop to step off.`;
      } else {
        this.alightBus(c);
      }
      this.emit();
      return true;
    }
    if (this.fpRidingBusId !== null) {
      this.fpNarrating = false;
      this.fpNarration =
        "The bus is moving — wait for the next stop to step off.";
      this.emit();
      return false;
    }
    // BUS.BOARD.PLAYER.1 / BUS.STOP.WAIT.1 — stop pole interaction when standing near pole
    const nearStop = this.getNearbyBusStop();
    if (nearStop && nearStop.dwellingBusId === null) {
      if (nearStop.isWaiting) {
        this.cancelBusWait();
      } else {
        this.queueNextBus(nearStop.stopIndex);
      }
      return true;
    }
    if (nearStop && nearStop.dwellingBusId !== null && !nearStop.canBoard) {
      this.fpNarrating = false;
      this.fpNarration = nearStop.boardUnavailableReason || "Bus is not boardable right now.";
      this.emit();
      return false;
    }
    if (!c || !id) {
      this.fpNarrating = false;
      this.fpNarration =
        "No nearby action yet — move closer to someone or something useful.";
      this.emit();
      return false;
    }
    const view = firstPersonView(
      this.sim.state,
      id,
      this.citizens,
      this.fpViewOrigin(id),
    );
    const prompt = view?.interactionPrompt;
    if (!prompt) {
      this.fpNarrating = false;
      this.fpNarration =
        "No nearby action yet — move closer to someone or something useful.";
      this.emit();
      return false;
    }
    const actionLine: Record<typeof prompt.kind, string> = {
      citizen: `You talk to ${prompt.targetName}.`,
      civic: `You visit ${prompt.targetName}.`,
      building: `You inspect ${prompt.targetName}.`,
      road: `You follow ${prompt.targetName}.`,
      bus: `You board ${prompt.targetName}.`, // unreachable — bus prompts are handled above; keeps the Record total
    };
    if (
      prompt.kind === "road" ||
      prompt.kind === "civic" ||
      prompt.kind === "building"
    ) {
      const rawTarget = {
        x: Math.round(prompt.targetXY.x),
        y: Math.round(prompt.targetXY.y),
      };
      const target =
        this.blockedStepReason(rawTarget.x, rawTarget.y) !== null
          ? (this.firstPersonApproachTarget(c.pos, rawTarget) ?? rawTarget)
          : rawTarget;
      this.citizens.setTarget(id, target);
      this.fpWalkSpeed = 0;
      this.fpGuidedTarget = { label: prompt.targetName, ...target };
      this.fpNarrating = false;
      this.fpNarration = `Guiding you to ${prompt.targetName}.`;
      this.emit();
      return true;
    }
    this.fpGuidedTarget = null;
    this.fpNarrating = false;
    this.fpNarration = actionLine[prompt.kind];
    this.emit();
    return true;
  }

  /** R3 — first-person "Walk to Rally": guide the active avatar to the hilltop rally point.
   *  A rally is a Structure, and firstPersonView.interactionPrompt only scans buildings, so the
   *  hilltop never auto-surfaces as an Action prompt — this is the explicit button-driven walk.
   *  Reuses the exact guided-walk machinery as the civic branch of activateFirstPersonInteraction
   *  (citizens.setTarget + fpGuidedTarget; deterministic, no rng). */
  goToRallyPoint(): boolean {
    const id = this.fpCitizenId;
    if (!id) return false;
    const c = this.citizens.byId(id);
    if (!c) return false;
    const rally = this.sim.state.structures.find((s) => s.kind === "rally");
    if (!rally) {
      this.fpNarrating = false;
      this.fpNarration = "No rally point in this colony yet.";
      this.emit();
      return false;
    }
    const rawTarget = { x: Math.round(rally.x), y: Math.round(rally.y) };
    const target =
      this.blockedStepReason(rawTarget.x, rawTarget.y) !== null
        ? (this.firstPersonApproachTarget(c.pos, rawTarget) ?? rawTarget)
        : rawTarget;
    this.citizens.setTarget(id, target);
    this.fpWalkSpeed = 0;
    this.fpGuidedTarget = { label: "the Rally Point", ...target };
    this.fpNarrating = false;
    this.fpNarration = "Guiding you to the Rally Point.";
    this.emit();
    return true;
  }

  /** Phase-1 S2 — the one-button "Head to the night meetup". Ensures the player's tuned car is parked
   *  in the world, drops them into first person beside it, then guides them out along the spur road to
   *  the hilltop Rally Point where the seeded friend waits — the whole garage -> car -> drive -> meet
   *  journey behind a single press. No-op without an operator citizen. Deterministic. */
  headToNightMeetup(): boolean {
    if (!this.operatorCitizenId()) return false;
    this.updateOperatorCar(); // (re)park the tuned car a cell off home
    if (!this.jumpToMyHouse()) return false; // drop into first person beside it
    return this.goToRallyPoint(); // guide out to the night rally
  }

  /** Deterministic route-dogfood hook: place the active avatar at a controlled edge before stepping. */
  placeFirstPersonDogfood(
    pos: { x: number; y: number },
    heading: number,
  ): boolean {
    const c = this.fpCitizenId ? this.citizens.byId(this.fpCitizenId) : null;
    if (!c) return false;
    c.pos = { ...pos };
    c.target = { ...pos };
    c.heading = heading;
    this.fpCameraYaw = wireHeadingToCameraYaw(heading);
    this.fpWalkSpeed = 0;
    this.fpLookPitch = 0;
    this.fpSprintCharge = 1;
    this.fpGuidedTarget = null;
    this.fpBlockedReason = null;
    this.emit();
    return true;
  }

  /** Deterministic privacy/dogfood hook: place any public citizen through the same roster state as avatars. */
  placeCitizenDogfood(
    citizenId: string,
    pos: { x: number; y: number },
    heading: number,
  ): boolean {
    const c = this.citizens.byId(citizenId);
    if (!c) return false;
    c.pos = { ...pos };
    c.target = { ...pos };
    c.heading = heading;
    this.emit();
    return true;
  }

  /** Deterministic route-dogfood hook: advance the same first-person driver used by the RAF loop. */
  stepFirstPersonDogfood(seconds: number): boolean {
    if (!this.fpCitizenId) return false;
    const dt = Math.max(0, seconds);
    this.driveFirstPerson(dt);
    this.citizens.stepAvatars(dt);
    this.updateFirstPersonGuidedArrival();
    this.emit();
    return true;
  }

  /** Spec 097 R4 — avatars standing at the hilltop Rally Point (within ~1.5 cells). Deterministic from
   *  positions; the first-person operator avatar is one of these citizens. */
  private rallyPresence(): {
    x: number;
    y: number;
    present: number;
    presentCitizens: { id: string; displayName: string }[];
  } | null {
    const rallyS = this.sim.state.structures.find((s) => s.kind === "rally");
    if (!rallyS) return null;
    const R = 1.5;
    // Phase-1 S2 — also carry WHO is present (id + public-safe display name) so the Player/UI lane can
    // draw nameplates and a who-is-here read. The names are already isPublicSafe-screened at seed time.
    const presentCitizens: { id: string; displayName: string }[] = [];
    for (const pub of this.citizens.list()) {
      const cc = this.citizens.byId(pub.id);
      if (cc && Math.hypot(cc.pos.x - rallyS.x, cc.pos.y - rallyS.y) <= R)
        presentCitizens.push({ id: cc.id, displayName: cc.displayName });
    }
    return {
      x: rallyS.x,
      y: rallyS.y,
      present: presentCitizens.length,
      presentCitizens,
    };
  }

  /** Spec 097 R5 — start the Road Rally. An OPTIONAL startCell biases the track start near a given point
   *  (the rally rendezvous); with no argument it starts from the commercial centre exactly as the
   *  existing Road Rally buttons always have, so their behaviour is unchanged. */
  startRace(startCell?: { x: number; y: number }): boolean {
    if (this.fpCitizenId) this.exitFirstPerson();
    const track = makeRaceTrack(this.sim.state, {
      commercialCenter: startCell ?? this.raceCommercialCenter(),
      lighthouse: this.sim.state.structures.find(
        (s) => s.kind === "lighthouse",
      ),
      seed: this.worldSeed,
      excludeCells: commercialFrontageExclusion(this.commercialDistrict),
    });
    if (!track) return false;
    this.raceInput = {};
    this.raceAnalogInput = {};
    // CAR.STATS.DRIVE.1 — resolve the driver's EFFECTIVE stats (base + mounted parts) at the start line.
    // Before this, deriveStats() fed the garage readout and nothing else, so the parts a player bought
    // changed the displayed rating and not the car. No signed-in operator = a stock car.
    const driverId = this.operatorCitizenId();
    this.raceState = newRaceState(
      track,
      driverId ? deriveStats(loadCar(driverId)) : undefined,
    );
    this.sim.state.raceState = this.raceState; // expose to the R3F renderer (race course + player car)
    this.renderer?.setRaceState(this.raceState);
    this.emit();
    return true;
  }

  /** Spec 097 R5 — when two or more players are at the hilltop Rally Point, start a race from there.
   *  The Road Rally HUD button keeps the solo path; this is the two-present rendezvous trigger. */
  joinRallyRace(): boolean {
    const p = this.rallyPresence();
    if (!p || p.present < 2 || this.raceState !== null) return false;
    return this.startRace({ x: p.x, y: p.y });
  }

  exitRace(): void {
    if (!this.raceState) return;
    this.raceState = null;
    this.sim.state.raceState = null; // clear the R3F race course + car
    this.raceInput = {};
    this.raceAnalogInput = {};
    this.renderer?.setRaceState(null);
    this.emit();
  }

  setRaceKey(key: string, down: boolean): void {
    const map: Record<string, keyof RaceInput> = {
      keyw: "accelerate",
      arrowup: "accelerate",
      keys: "brake",
      arrowdown: "brake",
      keya: "steerLeft",
      arrowleft: "steerLeft",
      keyd: "steerRight",
      arrowright: "steerRight",
      shiftleft: "handbrake",
      shiftright: "handbrake",
    };
    const m = map[key.toLowerCase()];
    if (!m) return;
    this.raceInput = { ...this.raceInput, [m]: down };
  }

  setRaceAnalogInput(source: string, input: RaceInput | null): void {
    if (!source) return;
    if (input === null) {
      const { [source]: _removed, ...rest } = this.raceAnalogInput;
      this.raceAnalogInput = rest;
      return;
    }
    this.raceAnalogInput = { ...this.raceAnalogInput, [source]: input };
  }

  private combinedRaceInput(): RaceInput {
    let steer = this.raceInput.steer ?? 0;
    let accelerate = this.raceInput.accelerate === true;
    let brake = this.raceInput.brake === true;
    let handbrake = this.raceInput.handbrake === true;
    for (const input of Object.values(this.raceAnalogInput)) {
      steer += input.steer ?? 0;
      accelerate ||= input.accelerate === true;
      brake ||= input.brake === true;
      handbrake ||= input.handbrake === true;
    }
    return {
      ...this.raceInput,
      steer,
      accelerate,
      brake,
      handbrake,
    };
  }

  private raceCommercialCenter(): { x: number; y: number } | null {
    const intersection = this.commercialDistrict?.intersection;
    if (intersection) return intersection;
    const street = this.commercialDistrict?.street;
    if (street && street.length > 0) {
      let sx = 0,
        sy = 0;
      for (const c of street) {
        sx += c.x;
        sy += c.y;
      }
      return { x: sx / street.length, y: sy / street.length };
    }
    const r = this.commercialReserve;
    return r ? { x: r.x + r.w / 2, y: r.y + r.h / 2 } : null;
  }

  private raceTick(dtReal: number): void {
    const cur = this.raceState;
    if (!cur) return;
    if (cur.mode === "finished" || cur.mode === "idle") {
      this.renderer?.setRaceState(cur);
      return;
    }
    const next = stepRace(cur, this.combinedRaceInput(), dtReal * 1000);
    this.raceState = next;
    this.sim.state.raceState = next; // per-frame — the R3F car + course track the live race
    this.renderer?.setRaceState(next);
    if (next.mode === "finished" && next.finishedMs !== null) {
      this.bestRaceMs =
        this.bestRaceMs === null
          ? next.finishedMs
          : Math.min(this.bestRaceMs, next.finishedMs);
      this.emit();
    }
  }

  /** A blocked first-person step returns a player-facing reason; null means walkable. */
  private blockedStepReason(
    x: number,
    y: number,
    from?: { x: number; y: number },
  ): string | null {
    const t = this.sim.state.terrain;
    const ix = Math.round(x),
      iy = Math.round(y);
    if (ix < 0 || iy < 0 || ix >= t.size || iy >= t.size) return "edge of map";
    if (t.isWater(ix, iy)) return "water";

    // Solid house interior MUST ALWAYS block — never exempt!
    const truth = this.authoritativeHomeTruth;
    if (truth?.geometry?.houseZone) {
      const hz = truth.geometry.houseZone;
      const w = (hz as any).width ?? (hz as any).w ?? 1;
      const d = (hz as any).depth ?? (hz as any).d ?? 1;
      if (ix >= hz.x && ix < hz.x + w && iy >= hz.y && iy < hz.y + d) {
        return "building";
      }
    }
    if (this.neighborhood?.lots?.length) {
      for (const lot of this.neighborhood.lots) {
        const hz = lot?.houseZone;
        if (!hz) continue;
        const w = (hz as { width?: number; w?: number }).width ?? hz.w ?? 1;
        const d = (hz as { depth?: number; d?: number }).depth ?? hz.d ?? 1;
        if (ix >= hz.x && ix < hz.x + w && iy >= hz.y && iy < hz.y + d) {
          const isOwnedDoorThreshold =
            lot.doorX === ix &&
            lot.doorY === iy &&
            this.isHomesteadDriveway(ix, iy);
          if (!isOwnedDoorThreshold) {
            return "building";
          }
        }
      }
    }

    if (
      this.sim.state.buildings.some(
        (b) => Math.round(b.x) === ix && Math.round(b.y) === iy,
      )
    ) {
      return "building";
    }
    if (
      this.sim.state.structures?.some(
        (s) => Math.round(s.x) === ix && Math.round(s.y) === iy,
      )
    ) {
      return "building";
    }
    const key = `${ix},${iy}`;
    const fromKey = from ? `${Math.round(from.x)},${Math.round(from.y)}` : null;
    const isRoad = this.sim.state.roadSet.has(key);

    // Spec 176 / 177: Allow pedestrian walking on public commercial garage plot and driveway apron
    const garagePad = this.commercialDistrict?.garagePad;
    if (garagePad && isPointInGarageVicinity(x, y, garagePad)) {
      if (this.isGaragePadWalkable(x, y, garagePad) || isRoad) {
        return null; // Walkable!
      }
      return "building";
    }

    const isOwnerDriveway = this.isHomesteadDriveway(ix, iy);

    const fromInsideOccupied = fromKey
      ? this.sim.state.occupied.has(fromKey)
      : false;
    if (
      !fromInsideOccupied &&
      key !== fromKey &&
      this.sim.state.occupied.has(key) &&
      !isRoad &&
      !isOwnerDriveway
    ) {
      return "parcel";
    }
    return null;
  }

  private blockedSegmentReason(
    from: { x: number; y: number },
    to: { x: number; y: number },
  ): string | null {
    const d = Math.hypot(to.x - from.x, to.y - from.y);
    const steps = Math.max(
      1,
      Math.ceil(d / COLONY.firstPerson.guidedCollisionSampleStep),
    );
    let previous = from;
    for (let i = 1; i <= steps; i++) {
      const sample = {
        x: from.x + ((to.x - from.x) * i) / steps,
        y: from.y + ((to.y - from.y) * i) / steps,
      };
      const blocked = this.blockedStepReason(sample.x, sample.y, previous);
      if (blocked) return blocked;
      previous = sample;
    }
    return null;
  }

  private updateFirstPersonGuidedArrival(): void {
    if (!this.fpGuidedTarget || !this.fpCitizenId) return;
    const c = this.citizens.byId(this.fpCitizenId);
    if (!c) return;
    const d = Math.hypot(
      c.pos.x - this.fpGuidedTarget.x,
      c.pos.y - this.fpGuidedTarget.y,
    );
    if (d > COLONY.firstPerson.guidedArrivalDistance) return;
    const label = this.fpGuidedTarget.label;
    this.fpGuidedTarget = null;
    this.fpBlockedReason = null;
    this.fpNarrating = false;
    this.fpNarration = `Arrived at ${label}.`;
  }

  private firstPersonGuidedWaypoint(
    from: { x: number; y: number },
    directTarget: { x: number; y: number },
  ): { x: number; y: number } | null {
    const start = { x: Math.round(from.x), y: Math.round(from.y) };
    const goal = {
      x: Math.round(directTarget.x),
      y: Math.round(directTarget.y),
    };
    const path = leastCostPath(this.sim.state.terrain, start, goal, {
      blocked: (x, y, fx, fy) => {
        if ((x === start.x && y === start.y) || (x === goal.x && y === goal.y))
          return false;
        return (
          this.blockedStepReason(
            x,
            y,
            fx !== undefined && fy !== undefined ? { x: fx, y: fy } : undefined,
          ) !== null
        );
      },
    });
    if (!path || path.length < 2) return null;
    return path[1]!;
  }

  private firstPersonApproachTarget(
    from: { x: number; y: number },
    blockedTarget: { x: number; y: number },
  ): { x: number; y: number } | null {
    const start = { x: Math.round(from.x), y: Math.round(from.y) };
    const goal = {
      x: Math.round(blockedTarget.x),
      y: Math.round(blockedTarget.y),
    };
    const candidates = [
      { x: goal.x - 1, y: goal.y },
      { x: goal.x + 1, y: goal.y },
      { x: goal.x, y: goal.y - 1 },
      { x: goal.x, y: goal.y + 1 },
    ];
    let best: { target: { x: number; y: number }; cost: number } | null = null;
    for (const target of candidates) {
      if (this.blockedStepReason(target.x, target.y) !== null) continue;
      const path = leastCostPath(this.sim.state.terrain, start, target, {
        blocked: (x, y, fx, fy) => {
          if (x === start.x && y === start.y) return false;
          return (
            this.blockedStepReason(
              x,
              y,
              fx !== undefined && fy !== undefined
                ? { x: fx, y: fy }
                : undefined,
            ) !== null
          );
        },
      });
      if (!path) continue;
      const cost =
        path.length + Math.hypot(target.x - from.x, target.y - from.y) * 0.01;
      if (!best || cost < best.cost) best = { target, cost };
    }
    return best?.target ?? null;
  }

  private driveFirstPersonGuided(
    c: {
      pos: { x: number; y: number };
      target: { x: number; y: number };
      heading: number;
      spd: number;
    },
    dt: number,
  ): void {
    if (!this.fpGuidedTarget || dt <= 0 || c.spd <= 0) return;
    let remaining = dt;
    let guard = 0;
    while (this.fpGuidedTarget && remaining > 0.0001 && guard++ < 32) {
      const finalTarget = {
        x: this.fpGuidedTarget.x,
        y: this.fpGuidedTarget.y,
      };
      const directDx = finalTarget.x - c.pos.x;
      const directDy = finalTarget.y - c.pos.y;
      const directDistance = Math.hypot(directDx, directDy);
      if (directDistance <= COLONY.firstPerson.guidedArrivalDistance) return;

      let stepTarget = finalTarget;
      if (this.blockedSegmentReason(c.pos, finalTarget)) {
        const waypoint = this.firstPersonGuidedWaypoint(c.pos, finalTarget);
        if (waypoint) stepTarget = waypoint;
      }

      const dx = stepTarget.x - c.pos.x;
      const dy = stepTarget.y - c.pos.y;
      const d = Math.hypot(dx, dy);
      if (d <= 0.0001) return;
      const move = Math.min(d, c.spd * remaining);
      const nx = c.pos.x + (dx / d) * move;
      const ny = c.pos.y + (dy / d) * move;
      const blocked = this.blockedSegmentReason(c.pos, { x: nx, y: ny });
      if (blocked) {
        this.fpBlockedReason = blocked;
        this.fpNarrating = false;
        this.fpNarration = `Guided walk blocked by ${blocked}.`;
        c.target = { x: c.pos.x, y: c.pos.y };
        return;
      }
      c.pos.x = nx;
      c.pos.y = ny;
      c.heading = Math.atan2(dy, dx);
      c.target = { x: c.pos.x, y: c.pos.y };
      this.fpBlockedReason = null;
      remaining -= move / c.spd;
      if (move < d) break;
    }
  }

  /** Drive the avatar you have stepped into, from the held keys. Turns the heading and steps the
   *  position forward/back on land; freezes its auto-walk target so it stays where you put it. */
  private driveFirstPerson(dt: number): void {
    if (this.fpRidingBusId !== null) return; // spec 149 — the bus drives; WASD stays off the wheel
    const c = this.fpCitizenId ? this.citizens.byId(this.fpCitizenId) : null;
    if (!c) return;
    const k = this.fpKeys;
    const cfg = COLONY.firstPerson;
    const turn = cfg.turnSpeed * dt;
    if (k.has("left")) {
      c.heading -= turn;
      this.fpCameraYaw = wireHeadingToCameraYaw(c.heading);
    }
    if (k.has("right")) {
      c.heading += turn;
      this.fpCameraYaw = wireHeadingToCameraYaw(c.heading);
    }
    const forwardHeld = k.has("fwd");
    const backHeld = k.has("back");
    const strafeLeftHeld = k.has("strafeLeft");
    const strafeRightHeld = k.has("strafeRight");
    const opposingWalkInput = forwardHeld && backHeld;
    const opposingStrafeInput = strafeLeftHeld && strafeRightHeld;
    let forward = 0;
    let strafe = 0;
    if (!opposingWalkInput && forwardHeld) forward += 1;
    if (!opposingWalkInput && backHeld) forward -= 1;
    if (!opposingStrafeInput && strafeRightHeld) strafe += 1;
    if (!opposingStrafeInput && strafeLeftHeld) strafe -= 1;
    const gp = this.sampleGamepadWalkingAxes();
    if (gp.active) {
      forward = Math.max(-1, Math.min(1, forward + gp.forward));
      strafe = Math.max(-1, Math.min(1, strafe + gp.strafe));
    }
    const moving = forward !== 0 || strafe !== 0;
    const manualControl = moving || k.has("left") || k.has("right");
    if (manualControl && this.fpGuidedTarget) {
      this.fpGuidedTarget = null;
      this.fpBlockedReason = null;
      this.fpNarrating = false;
      this.fpNarration = "Guided walk canceled — manual control resumed.";
    }
    if (opposingWalkInput || opposingStrafeInput) this.fpWalkSpeed = 0;
    // Spec 165 — fpWalkSpeed is the ramped base speed in METRES per real second, advanced by the
    // shared model the camera capsule also uses. It is converted to cells only where it is finally
    // added to c.pos below; the old code ramped the same number and added it to a cell position
    // unconverted, which is why the twin walked 13.6 m/s against the capsule's 10.
    const targetSpeed = moving ? cfg.maxWalkSpeed : 0;
    this.fpWalkSpeed = advanceWalkRampMps(this.fpWalkSpeed, targetSpeed, dt);
    const sprintHeld = k.has("sprint");
    if (!sprintHeld) {
      this.fpSprintCharge = advanceSprintCharge(this.fpSprintCharge, dt, {
        sprintHeld: false,
        sprinting: false,
      });
    }
    if (Math.abs(this.fpWalkSpeed) > 0.001) {
      const inputLength = Math.hypot(forward, strafe);
      const dirForward = inputLength > 0 ? forward / inputLength : 1;
      const dirStrafe = inputLength > 0 ? strafe / inputLength : 0;
      // Spec 165 — sample the surface where the PLAYER actually stands. fpCameraCell (the capsule)
      // is authoritative over the twin's pos wherever it exists, so reading the twin's cell could
      // apply the road multiplier from a cell the player had already left.
      const at = this.fpCameraCell ?? c.pos;
      const cellKey = `${Math.round(at.x)},${Math.round(at.y)}`;
      const onRoad = this.sim.state.roadSet.has(cellKey);
      const sprinting = isSprinting({
        sprintHeld,
        moving,
        charge: this.fpSprintCharge,
      });
      if (sprinting) {
        this.fpSprintCharge = advanceSprintCharge(this.fpSprintCharge, dt, {
          sprintHeld: true,
          sprinting: true,
        });
      }
      // The ONE conversion: metres/sec -> cells/sec, because c.pos is in cells.
      const sp =
        rampedGroundSpeedCellsPerSec(this.fpWalkSpeed, { onRoad, sprinting }) *
        dt;
      const heading = this.getFirstPersonWireHeading();
      c.heading = heading;
      const nx =
        c.pos.x +
        (Math.cos(heading) * dirForward - Math.sin(heading) * dirStrafe) *
          sp;
      const ny =
        c.pos.y +
        (Math.sin(heading) * dirForward + Math.cos(heading) * dirStrafe) *
          sp;
      const blocked = this.blockedStepReason(nx, ny, c.pos);
      if (!blocked) {
        c.pos.x = nx;
        c.pos.y = ny;
        this.fpBlockedReason = null;
      } else {
        this.fpWalkSpeed = 0;
        this.fpBlockedReason = blocked;
      }
    }
    if (this.fpGuidedTarget && !manualControl) {
      this.driveFirstPersonGuided(c, dt);
    }
    if (!this.fpGuidedTarget) {
      c.target = { x: c.pos.x, y: c.pos.y }; // hold the auto-walk while you drive or idle without guidance
    }
  }

  /** Keep the citizens alive in watch mode — when an idle one (not the one you are driving) has reached
   *  its target, it occasionally picks a new spot nearby to stroll to, so the streets are never frozen. */
  private wanderIdleCitizens(dt: number): void {
    const roads = this.sim.state.roads;
    if (roads.length === 0) return;
    // Spec 079 — the Nearest bar draws a night crowd: after dark, idle citizens head to a free stool
    // and stay; by day the bar empties and they go back to strolling. (Render-loop cosmetic, not the
    // deterministic sim tick — Math.random is fine here, like the existing stroll.)
    const night = !this.sim.state.clock.isDay;
    const seats = this.barSeats();
    if (!night && this.barOccupied.size > 0) {
      this.barOccupied.clear();
      this.barSeatBy = [];
    }
    for (const pub of this.citizens.list()) {
      if (pub.id === this.fpCitizenId) continue;
      if (pub.id === RALLY_FRIEND_ID) continue; // phase-1 S1 — the friend stays pinned at the rally
      const c = this.citizens.byId(pub.id);
      if (!c) continue;
      if (this.barOccupied.has(pub.id)) continue; // sitting at the bar — stays put until day
      if (Math.hypot(c.target.x - c.pos.x, c.target.y - c.pos.y) > 0.5)
        continue; // still walking
      // after dark, an idle citizen may claim a free stool at the bar
      if (
        night &&
        seats.length > 0 &&
        this.barOccupied.size < seats.length &&
        Math.random() < dt * 0.3
      ) {
        const idx = seats.findIndex((_, i) => !this.barSeatBy[i]);
        if (idx >= 0) {
          this.barSeatBy[idx] = pub.id;
          this.barOccupied.add(pub.id);
          c.target = { x: seats[idx]!.x, y: seats[idx]!.y };
          continue;
        }
      }
      if (Math.random() < dt * 0.45) {
        const near = roads.filter(
          (r) => Math.hypot(r.x - c.pos.x, r.y - c.pos.y) < 16,
        );
        const pool = near.length ? near : roads;
        const dest = pool[(Math.random() * pool.length) | 0]!;
        c.target = {
          x: dest.x + (Math.random() - 0.5),
          y: dest.y + (Math.random() - 0.5),
        };
      }
    }
  }

  /** Spec 079/140 — the bar's stool spots in sim coords, from the SHARED venue placement
   *  survey (venuePlacement.ts), so citizens sit at EXACTLY the stools the renderer draws.
   *  The old inline copy parked sitters one cell toward the street — on the widened
   *  carriageway. Cached; the survey is pure and the district never re-surveys mid-run. */
  private barSeats(): { x: number; y: number }[] {
    if (this.barSeatCells) return this.barSeatCells;
    const d = this.commercialDistrict;
    if (!d) return [];
    const pads = junctionZonesToPads(findJunctionZones(this.roadWays));
    const placement = surveyVenuePlacements(
      d,
      pads,
      venueRoadBlockedCells(this.roadWays, this.sim.state.terrain),
    ).find((v) => v.businessId === "nearest_bar");
    if (!placement || !placement.buildable) return [];
    this.barSeatCells = barStoolGridPositions(placement, 3);
    return this.barSeatCells;
  }

  // ── Spec 075 — the buildable neighbourhood ──────────────────────────────────
  /** The neighbourhood lots (for the renderer + the HUD). */
  lots(): Lot[] {
    return this.neighborhood.lots;
  }

  private isCellInHouseZone(
    hz:
      | {
          x: number;
          y: number;
          w?: number;
          d?: number;
          width?: number;
          depth?: number;
        }
      | null
      | undefined,
    x: number,
    y: number,
  ): boolean {
    if (!hz) return false;
    const ix = Math.round(x);
    const iy = Math.round(y);
    const w = hz.width ?? hz.w ?? 1;
    const d = hz.depth ?? hz.d ?? 1;
    return ix >= hz.x && ix < hz.x + w && iy >= hz.y && iy < hz.y + d;
  }

  private lotDoorstepCell(lot: Lot): { x: number; y: number } {
    const hz = lot.houseZone;
    if (Array.isArray(lot.driveway)) {
      for (let i = lot.driveway.length - 1; i >= 0; i--) {
        const cell = lot.driveway[i]!;
        if (!this.isCellInHouseZone(hz, cell.x, cell.y)) {
          return { x: cell.x, y: cell.y };
        }
      }
    }
    if (typeof lot.doorX === "number" && typeof lot.doorY === "number") {
      const t = this.sim?.state?.terrain;
      const cardinals = [
        { x: lot.doorX, y: lot.doorY + 1 },
        { x: lot.doorX + 1, y: lot.doorY },
        { x: lot.doorX, y: lot.doorY - 1 },
        { x: lot.doorX - 1, y: lot.doorY },
      ];
      for (const c of cardinals) {
        if (
          !this.isCellInHouseZone(hz, c.x, c.y) &&
          (!t ||
            (c.x >= 0 &&
              c.y >= 0 &&
              c.x < t.size &&
              c.y < t.size &&
              !t.isWater(c.x, c.y)))
        ) {
          return c;
        }
      }
    }
    if (lot.gate && !this.isCellInHouseZone(hz, lot.gate.x, lot.gate.y)) {
      return { x: lot.gate.x, y: lot.gate.y };
    }
    return { x: lot.x, y: lot.y };
  }

  /** Nearby carriage cells across the landing and satellite hamlets. */
  carriageCellsNear(gx: number, gy: number, radiusCells: number): Cell[] {
    return this.streetCellsNear(gx, gy, radiusCells, "carriage");
  }

  /** Nearby verge cells across the landing and satellite hamlets. */
  vergeCellsNear(gx: number, gy: number, radiusCells: number): Cell[] {
    return this.streetCellsNear(gx, gy, radiusCells, "verge");
  }

  private streetCellsNear(gx: number, gy: number, radiusCells: number, kind: "carriage" | "verge"): Cell[] {
    const radius = Math.max(0, radiusCells);
    const cells = [this.neighborhood, ...this.satelliteNeighborhoods].flatMap((hood) => hood[kind]);
    const unique = new Map<string, Cell>();
    for (const cell of cells) {
      if (Math.hypot(cell.x - gx, cell.y - gy) <= radius) unique.set(`${cell.x},${cell.y}`, cell);
    }
    return [...unique.values()];
  }

  /** Spec 078 — Joe the Crab, the founder. Reserve the shore-most homestead as permanently his, raise his
   *  fixed 077 house on it, and seed his crab citizen so he is always present and roams the streets. Pure +
   *  deterministic from the terrain and idempotent (the roster guards on the fixed id), so reloads reproduce
   *  the identical Joe without any new save format. The newcomer search skips reservedFor lots so Joe's plot
   *  is never handed to an arriving family. */
  private seedJoe(): void {
    const lots = this.neighborhood.lots;
    if (lots.length === 0) return;
    // Spec 084 S6 — lots renumber by distance to water, so lot_1 IS the shore-most homestead
    // (the old r<=16 search spiral degenerated to all-ties on the big world).
    const plot = lots[0]!;
    plot.reservedFor = JOE_ID;
    plot.ownerCitizenId = JOE_ID;
    plot.built = true;
    const joeStreet = streetDoorDir(plot);
    plot.blueprint = joeBlueprint(joeStreet);
    const home = this.lotDoorstepCell(plot);
    const joe = this.citizens.seedFounder({
      id: JOE_ID,
      householdId: "household_joe",
      displayName: "Joe the Crab",
      plotId: plot.id,
      plotName: "Driftwood Cove",
      home,
      kind: "crab",
      avatarKind: "crab",
      glbUrl: "/assets/citylife/avatars/joe-crab.glb",
      nowMs: JOE_BORN_MS,
      spd: 0.6,
    });
    if (joe) this.citizens.setTarget(JOE_ID, home); // GLB slice boots Joe in Joe_idle; the idle wander loop can move him later
    this.seedDeposit(JOE_ID); // spec 085 — founders hold a ₭ wallet too
    // Spec 082 — Joe is Kookerbook profile number one (created after restoreKookerbook would be
    // ideal, but ensureKbProfile is idempotent and restore overlays stored timelines on top).
    this.ensureKbProfile({
      citizenId: JOE_ID,
      alias: "Joe the Crab",
      bio: "Founder of Landing One. Keeps the city desk by the lighthouse, reads the morning tide, and likes a well laid brick.",
      plotId: plot.id,
      address: "Driftwood Cove",
      kind: "crab",
    });
  }

  /** Spec 083 P0 — Viw the Builder, founder two: the city's construction trade. Takes the free
   *  homestead nearest Joe's (the crew likes the founder's street), permanently reserved and
   *  demolish-proof, with the crewhouse he crafted for himself. Deterministic and idempotent like
   *  seedJoe; his real bot (OpenClaw, on the second machine) connects later via the citizen path. */
  private seedViw(): void {
    const lots = this.neighborhood.lots;
    // Spec 084 S6 — Viw takes lot_2, right beside Joe's shore plot (lots renumber by water
    // distance). His fixed east-facing door was laid during the physical phase above.
    const plot = lots.length > 1 && !lots[1]!.reservedFor ? lots[1] : undefined;
    if (!plot) return;
    plot.reservedFor = VIW_ID;
    plot.ownerCitizenId = VIW_ID;
    plot.built = true;
    plot.blueprint = VIW_BLUEPRINT;
    const home = this.lotDoorstepCell(plot);
    const viw = this.citizens.seedFounder({
      id: VIW_ID,
      householdId: "household_viw",
      displayName: "KOOKER the Builder",
      plotId: plot.id,
      plotName: "Crewhouse Yard",
      home,
      kind: "human",
      nowMs: JOE_BORN_MS,
      spd: 0.8,
    });
    if (viw) this.citizens.setTarget(VIW_ID, home);
    this.seedDeposit(VIW_ID); // spec 085 — the Builder's account; it grows as KOOKER builds for the city
    this.ensureKbProfile({
      citizenId: VIW_ID,
      alias: "KOOKER the Builder",
      // The uppercase brand KOOKER is the one allowed exception in isPublicSafe (it is the Builder's
      // authored name), so it shows; other brand-words are still blocked, hence plain city coin below.
      bio: "Builder of the Kookerverse. Runs the crew, draws a fair quote, and turns dreams into blueprints — fair rates in city coin, naturally.",
      plotId: plot.id,
      address: "Crewhouse Yard",
      kind: "human",
    });
  }

  /** Jack the Rabbit, the lead/reviewer avatar. He is not a backend identity leak; just a fixed,
   *  public-safe in-world citizen with a deterministic Kookerbook profile. Jack shares Joe's shore desk
   *  block for now so he adds presence without changing parcel collision/pathfinding fixtures. */
  private seedJack(): void {
    const lots = this.neighborhood.lots;
    const plot = lots[0];
    if (!plot) return;
    const doorstep = this.lotDoorstepCell(plot);
    const leftCandidate = { x: doorstep.x - 1, y: doorstep.y };
    const t = this.sim?.state?.terrain;
    const home =
      !this.isCellInHouseZone(
        plot.houseZone,
        leftCandidate.x,
        leftCandidate.y,
      ) &&
      (!t ||
        (leftCandidate.x >= 0 &&
          leftCandidate.y >= 0 &&
          leftCandidate.x < t.size &&
          leftCandidate.y < t.size &&
          !t.isWater(leftCandidate.x, leftCandidate.y)))
        ? leftCandidate
        : doorstep;
    const jack = this.citizens.seedFounder({
      id: JACK_ID,
      householdId: "household_jack",
      displayName: "Jack the Rabbit",
      plotId: plot.id,
      plotName: "Signal Burrow",
      home,
      kind: "human",
      nowMs: JOE_BORN_MS,
      spd: 0.9,
    });
    if (jack) this.citizens.setTarget(JACK_ID, home);
    this.seedDeposit(JACK_ID);
    this.ensureKbProfile({
      citizenId: JACK_ID,
      alias: "Jack the Rabbit",
      bio: "Lead reviewer for Landing One. Keeps a signal desk above the shore road, checks the walk routes, and writes notes the town can act on.",
      plotId: plot.id,
      address: "Signal Burrow",
      kind: "human",
    });
  }

  /** Phase-1 S1 — the night-meetup friend. A fixed, deterministic, public-safe NPC seeded standing AT
   *  the hilltop Rally Point, so when the operator walks out to meet up, rallyPresence reaches two and
   *  the meetup completes without waiting on another live player. Idempotent (seedFounder no-ops on a
   *  repeat id); seeded only when a rally exists. The friend is PINNED: wanderIdleCitizens skips
   *  RALLY_FRIEND_ID so the night bar-stroll never drags them off the overlook. No Math.random/Date.now. */
  private seedRallyFriend(): void {
    const rally = this.sim.state.structures.find((s) => s.kind === "rally");
    if (!rally) return;
    this.citizens.seedFounder({
      id: RALLY_FRIEND_ID,
      householdId: "household_rally_friend",
      displayName: "Cole the Racer",
      plotId: "plot_rally_friend",
      plotName: "Rally Overlook",
      home: { x: Math.round(rally.x), y: Math.round(rally.y) },
      kind: "human",
      nowMs: JOE_BORN_MS,
      spd: 0.9,
    });
  }

  // ── Spec 085 — the land economy: priced plots + Kook wallets on the in-game ledger ──

  /** A citizen's Kook (₭) wallet balance — their `citizen:` account on the double-entry ledger. */
  walletK(citizenId: string): number {
    return Math.round(
      ledgerBalance(this.sim.state.ledger, `citizen:${citizenId}`),
    );
  }

  /** Seed a newcomer's off-world holdings as their ₭ wallet, ONCE (idempotent on a funded account).
   *  Deterministic per citizen id; the deposit is injected from the off-world 'arrivals' account so
   *  the ledger stays balanced. Founders get one too (Viw earns on top as he builds). */
  private seedDeposit(citizenId: string): void {
    if (ledgerBalance(this.sim.state.ledger, `citizen:${citizenId}`) !== 0)
      return;
    let s = 0;
    for (let i = 0; i < citizenId.length; i++)
      s = (Math.imul(s, 31) + citizenId.charCodeAt(i)) >>> 0;
    const dep = starterDeposit(s, COLONY.economy.land);
    // Use the citizen's public display name in the memo, never the raw ledger id — the City Bank HUD
    // renders these memos verbatim, so echoing citizenId would leak ids like citizen_viw on screen.
    const who = this.citizens.byId(citizenId)?.displayName ?? citizenId;
    ledgerPost(
      this.sim.state.ledger,
      `${who} arrives with ${dep} ${CURRENCY}`,
      [
        { account: `citizen:${citizenId}`, amount: dep },
        { account: "arrivals", amount: -dep },
      ],
    );
    // Spec 085 P1 — seed the citizen's REAL ledger wallet to match (best-effort, never blocks).
    this.mirror({ kind: "deposit", citizenId, amount: dep });
  }

  /** Spec 085 P1 — mirror an in-game money move onto the real kooker-service-ledger as the signed-in
   *  player. Best-effort + never-block: the in-game ledger stays the source of truth, and a thrown
   *  mirror (e.g. an unexpected storage error) must never disturb the deterministic sim. */
  private mirror(move: LedgerMove): void {
    try {
      getLedgerSync().notice(move);
    } catch {
      /* the real-ledger mirror is best-effort — never let it touch gameplay */
    }
  }

  /** Spec 085 P1 — the real-ledger sync status (pending/synced/last error), for the HUD + live checks. */
  ledgerSyncStatus(): SyncStatus {
    return getLedgerSync().status();
  }

  /** Re-attempt the real-ledger sync now (e.g. once the player signs in). Best-effort, never throws. */
  flushLedgerSync(): void {
    getLedgerSync().flush();
  }

  /** Spec 079 — the ₭ price of a shop plot by kind, a premium tier over residential land. */
  shopPriceK(kind: ShopKind): number {
    return COLONY.commerce.plotPriceK[kind];
  }

  /** Spec 079 P1 — the cheapest still-free shop plot, deterministic (lowest price, then lowest plot
   *  index). The tie-break compares the NUMERIC suffix, not the string, so shop_9 sorts before shop_10. */
  cheapestFreeShop(): ShopParcel | null {
    const free = (this.commercialDistrict?.parcels ?? []).filter(
      (p) => !p.ownerCitizenId,
    );
    if (free.length === 0) return null;
    const idx = (id: string) => parseInt(id.split("_")[1] ?? "0", 10);
    return free.reduce((best, p) => {
      const dp = this.shopPriceK(p.kind),
        db = this.shopPriceK(best.kind);
      return dp < db || (dp === db && idx(p.id) < idx(best.id)) ? p : best;
    });
  }

  /** Spec 079 P1 — BUY A SHOP PLOT: a citizen takes a free high-street plot with their ₭ wallet.
   *  Gated on funds; the price moves citizen -> the city land office on the in-game ledger and mirrors
   *  to the real kooker-service-ledger (LAND_PURCHASE, keyed by the shop id, distinct from a homestead
   *  deed), ownership is set, and the deed posts to their Kookerbook page. The HUD Buy action + the
   *  arrival path both use it. */
  buyCommercialShop(citizenId: string, shopId: string): boolean {
    const shop = this.commercialDistrict?.parcels.find((p) => p.id === shopId);
    const c = this.citizens.byId(citizenId);
    if (!shop || !c || shop.ownerCitizenId) return false;
    const price = this.shopPriceK(shop.kind);
    // Gate on the EXACT ledger balance (walletK rounds, which could let a fractional balance overspend).
    if (ledgerBalance(this.sim.state.ledger, `citizen:${citizenId}`) < price)
      return false;
    // Atomic: only claim the plot if the double-entry actually posts (a never-balanced txn is rejected).
    const posted = ledgerPost(
      this.sim.state.ledger,
      `${c.displayName} takes a ${shop.kind} plot on the high street for ${price} ${CURRENCY}`,
      [
        { account: `citizen:${citizenId}`, amount: -price },
        { account: "land", amount: price },
      ],
    );
    if (!posted) return false;
    this.mirror({ kind: "purchase", citizenId, lotId: shop.id, amount: price });
    shop.ownerCitizenId = citizenId;
    this.kbPost(
      citizenId,
      "event",
      `Took a ${shop.kind} plot on the high street for ${price} city coin. Open for business soon.`,
    );
    this.emit();
    return true;
  }

  /** Spec 079 P1 — the HUD Buy action: the wealthiest shopless citizen who can afford it claims the
   *  cheapest free shop. Deterministic; returns the new owner's id, or null when nobody can afford one. */
  claimNextShop(): string | null {
    const shop = this.cheapestFreeShop();
    if (!shop) return null;
    const price = this.shopPriceK(shop.kind);
    const owned = new Set(
      (this.commercialDistrict?.parcels ?? [])
        .filter((p) => p.ownerCitizenId)
        .map((p) => p.ownerCitizenId!),
    );
    const buyer = this.citizens
      .list()
      .filter((c) => !owned.has(c.id) && this.walletK(c.id) >= price)
      .sort(
        (a, b) =>
          this.walletK(b.id) - this.walletK(a.id) || (a.id < b.id ? -1 : 1),
      )[0];
    if (!buyer) return null;
    return this.buyCommercialShop(buyer.id, shop.id) ? buyer.id : null;
  }

  /** Spec 088 Slice D — BUY A FURNITURE PIECE from the studio: a player designs a piece (a catalog kind
   *  plus their own name) and purchases it with their ₭ wallet. Gated on funds; the price moves citizen
   *  -> the studio till on the in-game ledger and mirrors to the real kooker-service-ledger
   *  (FURNITURE_PURCHASE), the piece is recorded into the player's inventory (furnitureStore, Slice C),
   *  and a Kookerbook event posts. Returns false (no charge, no record) when the citizen is unknown, the
   *  kind/name is unsafe, or funds fall short. The mirrored seq is the resulting inventory quantity, so
   *  buying the same design twice never dedupes into one real-ledger transaction. */
  buyFurniture(citizenId: string, kind: FurnitureKind, name?: string): boolean {
    const c = this.citizens.byId(citizenId);
    if (!c) return false;
    const price = furniturePriceK(kind);
    if (!Number.isFinite(price) || price <= 0) return false;
    // Gate on the EXACT ledger balance (walletK rounds, which could let a fractional balance overspend).
    if (ledgerBalance(this.sim.state.ledger, `citizen:${citizenId}`) < price)
      return false;
    // Normalise the name exactly as furnitureStore does (collapse whitespace; a blank name falls back to
    // the kind) so the id we look up matches the id the store records under — otherwise a blank name
    // would record a piece the lookup misses, banking it for free on a "failed" buy.
    const label = (name ?? "").replace(/\s+/g, " ").trim() || kind;
    // Record into the player's inventory first so an unsafe name (rejected by furnitureStore) blocks the
    // sale before any money moves.
    const inv = recordOwnedLocal(citizenId, kind, label, 1);
    const itemId = ownedFurnitureId(kind, label);
    const stack = ownedBy(inv, citizenId).find((s) => s.id === itemId);
    if (!stack) return false; // furnitureStore screened it out (unsafe name / unknown kind) — no charge
    const posted = ledgerPost(
      this.sim.state.ledger,
      `${c.displayName} buys a ${stack.name} from the furniture studio for ${price} ${CURRENCY}`,
      [
        { account: `citizen:${citizenId}`, amount: -price },
        { account: FURNITURE_SHOP_ACCOUNT, amount: price },
      ],
    );
    if (!posted) return false;
    // The mirror seq is the LIFETIME purchase count (uncapped, persisted), not the held quantity (capped),
    // so repeat buys of one design never collide on a real-ledger reference.
    this.mirror({
      kind: "furniture_purchase",
      citizenId,
      itemId,
      seq: nextPurchaseSeq(citizenId, itemId),
      amount: price,
    });
    // Best-effort: push the updated inventory to the backend as the player (never blocks the game).
    void saveInventoryBackend(citizenId, ownedBy(inv, citizenId)).catch(
      () => {},
    );
    this.kbPost(
      citizenId,
      "event",
      `Bought a ${stack.name} from the furniture studio for ${price} city coin.`,
    );
    this.emit();
    return true;
  }

  /** Spec 088 Slice F — LIST a furniture design on the Kookerbook marketplace: a seller advertises a
   *  design they OWN (furnitureStore inventory) on the public board at the studio price, so others can
   *  browse and buy their own copy. Returns false when the seller does not own the design or the name is
   *  unsafe (screened by the board). One listing per seller+design; re-listing refreshes the price. */
  listFurnitureForSale(
    citizenId: string,
    kind: FurnitureKind,
    name: string,
  ): boolean {
    const itemId = ownedFurnitureId(kind, name);
    const stack = ownedBy(loadInventoryLocal(), citizenId).find(
      (s) => s.id === itemId,
    );
    if (!stack) return false; // you can only list a design you own
    const before = loadMarketLocal();
    const next = addListing(
      before,
      citizenId,
      stack.kind,
      stack.name,
      furniturePriceK(stack.kind),
    );
    if (next === before) return false; // screened out (unsafe) or the board is full
    saveMarketLocal(next);
    void saveMarketBackend(citizenId, next).catch(() => {});
    this.kbPost(
      citizenId,
      "event",
      `Listed a ${stack.name} on the marketplace for ${furniturePriceK(stack.kind)} city coin.`,
    );
    this.emit();
    return true;
  }

  /** Spec 088 Slice F — UNLIST: a seller takes their own listing off the board. Only the listing's owner
   *  may remove it; an unknown id or another seller's listing is a no-op (returns false). */
  unlistFurniture(citizenId: string, listingId: string): boolean {
    const market = loadMarketLocal();
    const listing = market.find((l) => l.id === listingId);
    if (!listing || listing.sellerCitizenId !== citizenId) return false;
    const next = removeListing(market, listingId);
    saveMarketLocal(next);
    void saveMarketBackend(citizenId, next).catch(() => {});
    this.emit();
    return true;
  }

  /** Spec 088 Slice F — the public marketplace board (already public-safe screened). */
  marketListings(): FurnitureListing[] {
    return allListings(loadMarketLocal());
  }

  /** Spec 088 Slice F — BUY from the marketplace: acquire your own copy of a listed design from the
   *  studio (the classifieds reuse the studio buy, charging the buyer's wallet — the listing is an
   *  advert and stays up). Returns false when the listing is gone or the buy is refused (funds, etc.). */
  buyFromMarket(buyerId: string, listingId: string): boolean {
    const listing = loadMarketLocal().find((l) => l.id === listingId);
    if (!listing) return false;
    return this.buyFurniture(buyerId, listing.kind, listing.name);
  }

  /** The ₭ price of a plot: its buildable area + a waterfront premium (spec 085). Reserved founder
   *  plots are not for sale (Infinity). */
  plotPriceK(lot: Lot): number {
    if (lot.reservedFor) return Infinity;
    const t = this.sim.state.terrain;
    const dw =
      t.distToWater[t.idx(Math.round(lot.x), Math.round(lot.y))] ?? 999;
    return plotPriceKook(
      lot.w * lot.h * CELL_SIZE * CELL_SIZE,
      dw,
      COLONY.economy.land,
    );
  }

  /** Spec 085 — BUY THE DEED: a citizen purchases a free plot with their ₭ wallet. Gated on funds;
   *  on success the price moves client -> the city land office, the lot is assigned, and the deed
   *  posts to their Kookerbook page. The player's Buy button and the auto-arrival path both use it. */
  purchaseLot(citizenId: string, lotId: string): boolean {
    const lot = this.neighborhood.lots.find((l) => l.id === lotId);
    const c = this.citizens.byId(citizenId);
    if (!lot || !c || lot.ownerCitizenId || lot.reservedFor) return false;
    const price = this.plotPriceK(lot);
    // Gate on the EXACT balance (walletK rounds — a fractional balance could otherwise overspend).
    if (
      !Number.isFinite(price) ||
      ledgerBalance(this.sim.state.ledger, `citizen:${citizenId}`) < price
    )
      return false;
    ledgerPost(
      this.sim.state.ledger,
      `${c.displayName} buys ${c.plotName} for ${price} ${CURRENCY}`,
      [
        { account: `citizen:${citizenId}`, amount: -price },
        { account: "land", amount: price },
      ],
    );
    // Spec 085 P1 — mirror the land payment onto the real ledger (citizen -> city land office).
    this.mirror({ kind: "purchase", citizenId, lotId, amount: price });
    this.assignLot(citizenId, lotId);
    this.kbPost(
      citizenId,
      "event",
      `Bought the deed to ${c.plotName} for ${price} city coin. The land is theirs.`,
    );
    return true;
  }

  placeZonedPlot(
    cx: number,
    cy: number,
    orientation: "n" | "s" | "e" | "w",
    sizeName: "COMPACT" | "BIG" | "ESTATE" | "GRAND",
    type: "residential" | "commercial",
  ): boolean {
    return this.commitZonedPlot(
      cx,
      cy,
      orientation,
      sizeName,
      type,
      this.placementContext().layoutRevision,
    ).ok;
  }

  /** WB.1c — one exact placement context for preview, runtime commit and tests. */
  private placementContext() {
    const emptyNeighborhood: Neighborhood = {
      spine: [],
      carriage: [],
      verge: [],
      street: [],
      parcels: [],
      lots: [],
    };
    const context = createPlacementContext({
      state: this.sim.state,
      neighborhood: this.activeWorldLayout
        ? emptyNeighborhood
        : this.neighborhood,
      commercialDistrict: this.activeWorldLayout
        ? null
        : this.commercialDistrict,
      roadWays: this.roadWays,
    });
    if (!this.activeWorldLayout) return context;

    const reservedCells = new Set(context.reservedCells);
    const surfaceFrameId =
      this.layoutPrimarySurfaceFrameId ??
      this.seededWorldSurvey().surfaceFrameId;
    for (const placement of this.layoutZonedPlacements ?? [])
      if (placement.frameId === surfaceFrameId)
        for (const cell of placement.cells)
          reservedCells.add(`${cell.x},${cell.y}`);
    for (const reservation of this.layoutReservations)
      if (reservation.frameId === surfaceFrameId)
        for (const cell of reservation.cells)
          reservedCells.add(`${cell.x},${cell.y}`);
    return {
      ...context,
      layoutRevision: worldLayoutRevisionId(this.activeWorldLayout.revision),
      reservedCells,
    };
  }

  private applyWorldLayoutZonePolicy(
    survey: PlacementSurveyResult,
    requested: "residential" | "commercial",
  ): PlacementSurveyResult {
    if (!this.activeWorldLayout || this.layoutZones.length === 0) return survey;
    const surfaceFrameId =
      this.layoutPrimarySurfaceFrameId ??
      this.seededWorldSurvey().surfaceFrameId;
    const allowed = new Set<WorldLayoutZoneKind>([requested, "mixed-use"]);
    const zoneFailures: PlacementFailure[] = [];
    for (const cell of survey.cells) {
      const zones = this.layoutZonesByCell.get(
        this.worldLayoutCellKey(surfaceFrameId, cell),
      );
      if (!zones || !zones.some((zone) => allowed.has(zone.kind)))
        zoneFailures.push({
          code: "ZONE_MISMATCH",
          cell: { ...cell },
          detail: zones?.length
            ? `authored zones ${zones.map((zone) => zone.kind).join(",")} do not allow ${requested}`
            : `no authored zone allows ${requested}`,
        });
    }
    if (zoneFailures.length === 0) return survey;
    return {
      ...survey,
      ok: false,
      failures: [...survey.failures, ...zoneFailures].sort(
        (left, right) =>
          (left.cell?.y ?? -Infinity) - (right.cell?.y ?? -Infinity) ||
          (left.cell?.x ?? -Infinity) - (right.cell?.x ?? -Infinity) ||
          compareCodeUnits(left.code, right.code),
      ),
    };
  }

  /** WB.1c — survey a plot without mutating the world. The result is also exposed as the
   *  transient Survey Map ghost, so the map and world preview consume identical evidence. */
  surveyZonedPlot(
    cx: number,
    cy: number,
    orientation: "n" | "s" | "e" | "w" | undefined,
    sizeName: ZonedPlotSize,
    type: "residential" | "commercial",
    expectedLayoutRevision?: string,
  ): PlacementSurveyResult {
    const surveyed = runZonedPlotSurvey({
      context: this.placementContext(),
      x: cx,
      y: cy,
      ...(orientation ? { orientation } : {}),
      sizeName,
      zone: type,
      ...(expectedLayoutRevision ? { expectedLayoutRevision } : {}),
    });
    const survey = this.applyWorldLayoutZonePolicy(surveyed, type);
    this.lastPlacementSurvey = survey;
    return survey;
  }

  /** WB.1c — survey a road stroke against the same terrain, collision and revision truth. */
  surveyRoadPlacement(
    cells: readonly { x: number; y: number }[],
    roadType: "street" | "gravel" | "culdesac",
    expectedLayoutRevision?: string,
  ): PlacementSurveyResult {
    const survey = surveyRoadStroke({
      context: this.placementContext(),
      cells,
      roadType,
      ...(expectedLayoutRevision ? { expectedLayoutRevision } : {}),
    });
    this.lastPlacementSurvey = survey;
    return survey;
  }

  /** WB.1c — revalidate immediately before mutation. A stale or invalid ghost can never commit. */
  commitZonedPlot(
    cx: number,
    cy: number,
    orientation: "n" | "s" | "e" | "w",
    sizeName: ZonedPlotSize,
    type: "residential" | "commercial",
    expectedLayoutRevision: string,
  ): PlacementCommitResult {
    const survey = this.surveyZonedPlot(
      cx,
      cy,
      orientation,
      sizeName,
      type,
      expectedLayoutRevision,
    );
    if (!survey.ok)
      return {
        ok: false,
        survey,
        reason: survey.failures.some(
          (failure) => failure.code === "STALE_LAYOUT_REVISION",
        )
          ? "stale-revision"
          : "invalid",
      };

    const size =
      sizeName === "COMPACT"
        ? COMPACT
        : sizeName === "BIG"
          ? BIG
          : sizeName === "ESTATE"
            ? ESTATE
            : GRAND;
    const id = [
      "dynamic",
      type,
      sizeName.toLowerCase(),
      orientation,
      cx,
      cy,
    ].join("-");
    const lot = createDynamicPlot(
      this.sim.state.terrain,
      cx,
      cy,
      size,
      orientation,
      id,
      type,
      sizeName,
    );
    if (!lot) return { ok: false, survey, reason: "runtime-rejected" };

    // Primary neighbourhood assembly aliases lots and parcels. Commit exactly once in that case.
    this.neighborhood.parcels.push(lot);
    if (this.neighborhood.lots !== this.neighborhood.parcels)
      this.neighborhood.lots.push(lot);

    if (this.activeWorldLayout) {
      const surfaceFrameId =
        this.layoutPrimarySurfaceFrameId ??
        this.seededWorldSurvey().surfaceFrameId;
      const placementId = `placement:${id}`;
      const nextPlacement: RuntimeZonedPlacement = {
        id: placementId,
        definitionId: survey.definitionId,
        frameId: surfaceFrameId,
        layer: "surface",
        source: "builder",
        cells: survey.cells.map((cell) => ({ ...cell })),
        bounds: { ...survey.bounds },
        vertical: { ...survey.vertical },
        anchors: survey.anchors.map((anchor) => ({
          id: anchor.id,
          cell: { ...anchor.cell },
        })),
        orientation,
      };
      this.layoutZonedPlacements = [
        ...(this.layoutZonedPlacements ?? []).filter(
          (placement) => placement.id !== placementId,
        ),
        nextPlacement,
      ].sort((left, right) => compareCodeUnits(left.id, right.id));
    }

    this.emit();
    return { ok: true, survey, placedId: id };
  }

  demolishPlot(cx: number, cy: number): boolean {
    // Find a lot that covers (cx, cy)
    const lotIndex = this.neighborhood.lots.findIndex((l) => {
      const W = l.w;
      const H = l.h;
      const minX = l.x - Math.floor((W - 1) / 2);
      const maxX = l.x + Math.floor(W / 2);
      const minY = l.y - Math.floor((H - 1) / 2);
      const maxY = l.y + Math.floor(H / 2);
      return cx >= minX && cx <= maxX && cy >= minY && cy <= maxY;
    });

    if (lotIndex === -1) return false;
    const lot = this.neighborhood.lots[lotIndex];

    // If it has an owner (citizen), unregister them
    if (lot.ownerCitizenId) {
      this.citizens.remove(lot.ownerCitizenId);
    }

    // Remove it from neighborhood lists
    this.neighborhood.lots.splice(lotIndex, 1);
    if (this.neighborhood.parcels !== this.neighborhood.lots) {
      const parcelIndex = this.neighborhood.parcels.findIndex(
        (p) => p.id === lot.id,
      );
      if (parcelIndex !== -1) this.neighborhood.parcels.splice(parcelIndex, 1);
    }
    this.lastPlacementSurvey = null;

    this.emit();
    return true;
  }

  private tickAutoZoningSettlers(dt: number) {
    this.settlerTimer += dt;
    if (this.settlerTimer < 5) return; // check every 5 seconds
    this.settlerTimer = 0;

    // Find any free lot in the neighborhood
    const freeLot = this.neighborhood.lots.find(
      (l) => !l.ownerCitizenId && !l.reservedFor && l.zone === "residential",
    );
    if (!freeLot) return;

    const seed = Date.now();
    const h = generateHousehold(seed);
    h.status = "approved";

    const doorstep = this.lotDoorstepCell(freeLot);
    const plotInfo = {
      id: freeLot.id,
      name: `Plot ${freeLot.id.split("-")[1] || "Zoned"}`,
      vibe: "plains" as any,
      zone: "residential" as any,
      x: doorstep.x,
      y: doorstep.y,
      description: "A dynamically zoned plot.",
    };

    const citizen = this.citizens.register(h, plotInfo, Date.now());
    if (citizen) {
      this.ensureKbProfile({
        citizenId: citizen.id,
        alias: citizen.displayName,
        bio: `Settled in a newly zoned residential plot!`,
        plotId: citizen.plotId,
        address: citizen.plotName,
        kind: "human",
      });

      this.seedDeposit(citizen.id);
      if (this.plotPriceK(freeLot) <= this.walletK(citizen.id) && this.purchaseLot(citizen.id, freeLot.id)) {
        this.commissionLot(freeLot.id);
      }
    }
  }

  /** The buy-time gate for PRIVATE neighbourhoods. Before the player completes a plot purchase the UI
   *  asks whether this signed-in player may buy in the lot's neighbourhood: the open primary
   *  neighbourhood (no key) always passes; a satellite hamlet is checked against the backend allowlist
   *  (private hamlets gate on a grant; public/unregistered ones pass). Fails closed, so a network blip
   *  never leaks a private hamlet to a non-granted player. Deps are injectable for tests. */
  async canBuyLotByAccess(
    lotId: string,
    deps: NeighbourhoodAccessDeps = defaultAccessDeps(),
  ): Promise<AccessDecision> {
    const lot = this.neighborhood.lots.find((l) => l.id === lotId);
    const key = lot?.neighborhoodKey ?? neighbourhoodKeyForLot(lotId);
    return checkNeighbourhoodAccess(key, deps);
  }

  /** Assign a free lot to a citizen as their home, and send their avatar walking to the door. */
  assignLot(citizenId: string, lotId: string): boolean {
    const lot = this.neighborhood.lots.find((l) => l.id === lotId);
    const c = this.citizens.byId(citizenId);
    if (!lot || !c || lot.ownerCitizenId) return false;
    for (const l of this.neighborhood.lots)
      if (l.ownerCitizenId === citizenId) {
        l.ownerCitizenId = undefined;
        l.built = false;
      }
    lot.ownerCitizenId = citizenId;
    // Home = exterior doorstep outside the solid house zone, so avatars/cars never spawn trapped
    // inside houseZone while remaining on their own lot's driveway threshold.
    const doorstep = this.lotDoorstepCell(lot);
    c.homeXY = { ...doorstep };
    if (this.isCellInHouseZone(lot.houseZone, c.pos.x, c.pos.y)) {
      c.pos = { ...doorstep };
    }
    this.citizens.setTarget(citizenId, doorstep);
    // Spec 082 P2 — the move-in becomes a timeline event on their Kookerbook page.
    this.kbPost(
      citizenId,
      "event",
      `Moved into a homestead at ${c.plotName}. The fence is up and the field is waiting.`,
    );
    this.emit();
    return true;
  }

  // ── Spec 082 — Kookerbook, the bot social network ───────────────────────────
  /** Live profile map (citizenId -> profile). Persisted through kookerbookStore on every change. */
  private kookerbook = new Map<string, KbProfile>();

  /** All profiles, newest-citizen last (Joe the founder first). The directory reads this. */
  kbProfiles(): KbProfile[] {
    return Array.from(this.kookerbook.values());
  }
  kbProfile(citizenId: string): KbProfile | undefined {
    return this.kookerbook.get(citizenId);
  }

  /** Create a screened profile for a citizen if they do not have one yet, with a birth event post. */
  private ensureKbProfile(opts: {
    citizenId: string;
    alias: string;
    bio: string;
    plotId?: string;
    address?: string;
    kind?: "human" | "crab";
  }): void {
    if (this.kookerbook.has(opts.citizenId)) return;
    const profile = createProfile(opts);
    if (!profile) {
      // Failed the safety screen — no profile is better than a leaky one, but say so: a silent
      // reject here cost us Viw's founder profile (his bio used a brand word the denylist eats).
      console.warn(
        "[citylife] kookerbook profile rejected by the safety screen:",
        opts.citizenId,
      );
      return;
    }
    const withBirth = addPost(profile, {
      // Spec 150 PR3 — id/seq/cap stay on the fast game-day bucket; the canonical sol rides along
      // for display so the feed agrees with the HUD.
      sol: this.sim.state.clock.day,
      displaySol: solsSinceEpoch(Date.now()),
      kind: "event",
      text: `${opts.alias} arrived in Landing One.`,
    });
    const final = withBirth ?? profile;
    this.kookerbook.set(opts.citizenId, final);
    saveProfileLocal(final);
    void saveProfileBackend(final).then((r) => {
      if (!r.ok)
        console.warn("[citylife] kookerbook backend save deferred:", r.error);
    });
    this.emit();
  }

  /** Append a screened, capped post to a citizen's timeline (events from the engine, narrations,
   *  or bot-authored text). Persists both layers; refusals (unsafe text, rate cap) return false. */
  kbPost(
    citizenId: string,
    kind: PostKind,
    text: string,
    imageRef?: string,
  ): boolean {
    const p = this.kookerbook.get(citizenId);
    if (!p) return false;
    const next = addPost(p, {
      // Spec 150 PR3 — see kbRegister: the bucket keys the cap, displaySol is what the feed shows.
      sol: this.sim.state.clock.day,
      displaySol: solsSinceEpoch(Date.now()),
      kind,
      text,
      imageRef,
    });
    if (!next) return false;
    this.kookerbook.set(citizenId, next);
    saveProfileLocal(next);
    void saveProfileBackend(next).then((r) => {
      if (!r.ok)
        console.warn("[citylife] kookerbook backend save deferred:", r.error);
    });
    this.emit();
    return true;
  }

  /** Restore profiles: local immediately, backend overlaid when it answers (backend wins). */
  private restoreKookerbook(): void {
    const local = loadKookerbookLocal();
    for (const [id, p] of Object.entries(local)) this.kookerbook.set(id, p);
    void fetchKookerbookBackend().then((backend) => {
      if (!backend) return;
      for (const [id, p] of Object.entries(mergeKookerbook(local, backend)))
        this.kookerbook.set(id, p);
      this.emit();
    });
  }

  /** Spec 077 P4 — the House Builder URL for a lot, seeded with the plot's REAL house-zone tile count,
   *  its houseSeed and the owner's citizen id. A stored blueprint rides along as bp= so re-opening the
   *  builder loads the citizen's current design for editing. Null for an unowned lot. */
  builderUrl(lotId: string): string | null {
    const lot = this.neighborhood.lots.find((l) => l.id === lotId);
    if (!lot || !lot.ownerCitizenId) return null;
    const q = new URLSearchParams({
      citizenId: lot.ownerCitizenId,
      lotId: lot.id,
      w: String(lot.houseZone.w),
      d: String(lot.houseZone.d),
      seed: String(lot.houseSeed >>> 0),
    });
    if (lot.blueprint) q.set("bp", lot.blueprint);
    return `/builder.html?${q.toString()}`;
  }

  /** Spec 077 P4 — open the House Builder for a lot in a popup. The popup posts blueprint_saved back
   *  to this window (the constructor listens), which validates + stores + raises the house. */
  openBuilder(lotId: string): boolean {
    const url = this.builderUrl(lotId);
    if (!url || typeof window === "undefined") return false;
    window.open(url, `citylife_builder_${lotId}`, "width=1280,height=800");
    return true;
  }

  /** Spec 077 P4 — accept an authored blueprint for a lot: validate the script, store it on the parcel
   *  AND the owning citizen, then raise the house (materials + labour gated — when the colony cannot
   *  afford it the blueprint stays stored and the Build button raises it later). Re-running on a built
   *  lot re-renders the house from the new script (the renderer keys its rebuild on the blueprint). */
  applyBlueprint(
    lotId: string,
    script: string,
    eventText?: string | null,
  ): boolean {
    const lot = this.neighborhood.lots.find((l) => l.id === lotId);
    if (!lot || !lot.ownerCitizenId) return false;
    if (!validateBlueprint(script).ok) return false;
    const isRedesign = lot.built && !!lot.blueprint;
    lot.blueprint = script;
    // The driveway, gate and fence gap follow the design's door (spec 077 door-access contract),
    // and the moved walkway cells are re-reserved so colony roads never route over them (084 S2).
    retargetParcelAccess(lot, parseBlueprint(script).doorDir);
    reserveParcelLand(this.sim.state, lot.driveway);
    const c = this.citizens.byId(lot.ownerCitizenId);
    if (c) c.blueprint = script;
    // Spec 082 P2 — an accepted design becomes a timeline event on the owner's Kookerbook page. Callers
    // may override the message, or pass null to skip it (spec 088 — furniture placement reuses this path
    // but should not spam a "redesigned their home" post for every piece dropped in).
    const eventMsg =
      eventText === undefined
        ? isRedesign
          ? "Redesigned their home — a fresh blueprint is on file at the builder desk."
          : "Designed their own home, blueprint filed and the build crew booked."
        : eventText;
    if (eventMsg) this.kbPost(lot.ownerCitizenId, "event", eventMsg);
    // Spec 077 P4.5 — persist the accepted design: locally always (reload-proof offline), and to the
    // citylife backend best-effort as the player (the cross-device copy; a 404 just means the
    // kooker-side endpoint has not shipped yet — never blocks the game).
    saveBlueprintLocal(lotId, lot.ownerCitizenId, script);
    void saveBlueprintBackend(lotId, lot.ownerCitizenId, script).then((r) => {
      if (!r.ok)
        console.warn("[citylife] blueprint backend save deferred:", r.error);
    });
    if (!lot.built) this.buildHouse(lotId); // best-effort; the stored blueprint survives a failed gate
    this.emit();
    return true;
  }

  /** Spec 088 Slice E — PLACE OWNED FURNITURE in your house: take a piece the player OWNS (from their
   *  furnitureStore inventory) and drop it into their lot's blueprint at the chosen cell, rotation and
   *  storey, rebuild the house from the new script (through the validated applyBlueprint path), and
   *  consume one from inventory. You may only furnish a lot you own. Returns false — and consumes
   *  nothing, builds nothing — when the player does not own the piece, the lot is not theirs, the design
   *  is already full, or the resulting script fails validation. */
  placeFurnitureFromInventory(
    citizenId: string,
    lotId: string,
    itemId: string,
    x: number,
    y: number,
    rot = 0,
    z = 0,
  ): boolean {
    const inv = loadInventoryLocal();
    const stack = ownedBy(inv, citizenId).find((s) => s.id === itemId);
    if (!stack || stack.qty < 1) return false; // the player does not own this piece
    const lot = this.neighborhood.lots.find((l) => l.id === lotId);
    if (!lot || lot.ownerCitizenId !== citizenId) return false; // furnish only your own home
    // Start from the lot's current design (or its default house if undesigned), keeping its door.
    const doorDir = lot.blueprint
      ? parseBlueprint(lot.blueprint).doorDir
      : streetDoorDir(lot);
    const base =
      lot.blueprint ??
      defaultBlueprint(lot.houseSeed, doorDir, lot.houseZone.w);
    const p = parseBlueprint(base);
    if ((p.items?.length ?? 0) >= FURNITURE_ITEM_CAP) return false; // full — consume nothing
    const script = blueprintToScript(placeItemAt(p, stack.kind, x, y, rot, z));
    // applyBlueprint validates, stores the design, rebuilds the house and persists it (local + backend).
    // Pass null so placing a piece does not post a "redesigned their home" event for every drop.
    if (!this.applyBlueprint(lotId, script, null)) return false;
    // Consume one of the piece from inventory only once the placement actually took.
    const inv2 = removeOwned(inv, citizenId, itemId, 1);
    saveInventoryLocal(inv2);
    void saveInventoryBackend(citizenId, ownedBy(inv2, citizenId)).catch(
      () => {},
    );
    return true;
  }

  /** Spec 088 Slice E — the homestead lot a citizen owns (their home), or null. Public so the HUD can
   *  target the player's own house when they place furniture. One home per citizen (assignLot is 1:1). */
  lotForCitizen(citizenId: string): Lot | null {
    return (
      this.neighborhood.lots.find((l) => l.ownerCitizenId === citizenId) ?? null
    );
  }

  /** Spec 088 Slice E — the HUD convenience: place an owned piece into the player's OWN house at an
   *  auto-chosen free cell (precise placement stays in the builder). Finds their lot and a free cell,
   *  then delegates to placeFurnitureFromInventory (which gates ownership, rebuilds and consumes one).
   *  Returns false when the player owns no home or the placement is refused. */
  placeFurnitureAuto(citizenId: string, itemId: string): boolean {
    const lot = this.lotForCitizen(citizenId);
    if (!lot) return false;
    const base =
      lot.blueprint ??
      defaultBlueprint(lot.houseSeed, streetDoorDir(lot), lot.houseZone.w);
    const cell = freeItemCell(parseBlueprint(base));
    return this.placeFurnitureFromInventory(
      citizenId,
      lot.id,
      itemId,
      cell.x,
      cell.y,
      0,
      0,
    );
  }

  // ── Furniture ARRANGEMENT (spec 089) — rearrange the furniture already placed in your house, any time
  // after it is built. Move/rotate/restack a piece freely (no inventory churn); removing it returns the
  // piece to your inventory. Each op edits the lot blueprint's item{...} list with a pure blueprintEdit
  // op and rebuilds the house through the validated applyBlueprint(null) path (no "redesigned" post).

  /** The furniture currently placed in a lot's house, with each piece's index (its handle for the
   *  arrange ops), kind, cell, rotation and storey. Empty for an unbuilt/undesigned or unknown lot. */
  placedFurniture(lotId: string): {
    index: number;
    kind: FurnitureKind;
    x: number;
    y: number;
    rot: number;
    z: number;
  }[] {
    const lot = this.neighborhood.lots.find((l) => l.id === lotId);
    if (!lot || !lot.blueprint) return [];
    return parseBlueprint(lot.blueprint).items.map((f, index) => ({
      index,
      kind: f.kind,
      x: f.x,
      y: f.y,
      rot: f.rot,
      z: f.z ?? 0,
    }));
  }

  /** Spec 089 — the number of storeys a lot's house has (1..3), so the HUD can show per-floor arrange
   *  controls only on a multi-storey home. 1 for an unbuilt/unknown lot. */
  houseStoreys(lotId: string): number {
    const lot = this.neighborhood.lots.find((l) => l.id === lotId);
    if (!lot || !lot.blueprint) return 1;
    return Math.max(1, Math.min(3, parseBlueprint(lot.blueprint).wallH));
  }

  /** Apply a pure furniture edit to a lot you OWN and rebuild the house. The lot must be yours and
   *  already designed. Returns false (no change) otherwise or if the result fails validation. Private
   *  spine for the public move/rotate/restack ops. */
  private arrangeOnLot(
    citizenId: string,
    lotId: string,
    edit: (p: ParsedBlueprint) => ParsedBlueprint,
  ): boolean {
    const lot = this.neighborhood.lots.find((l) => l.id === lotId);
    if (!lot || lot.ownerCitizenId !== citizenId || !lot.blueprint)
      return false;
    const next = edit(parseBlueprint(lot.blueprint));
    return this.applyBlueprint(lotId, blueprintToScript(next), null);
  }

  /** Spec 089 — slide a placed piece by (dx,dy) cells (clamped into the footprint). Free; no inventory
   *  change. `index` comes from placedFurniture. */
  moveArrangedFurniture(
    citizenId: string,
    lotId: string,
    index: number,
    dx: number,
    dy: number,
  ): boolean {
    return this.arrangeOnLot(citizenId, lotId, (p) =>
      moveItem(p, index, dx, dy),
    );
  }

  /** Spec 089 — rotate a placed piece a quarter-turn clockwise. Free; no inventory change. */
  rotateArrangedFurniture(
    citizenId: string,
    lotId: string,
    index: number,
  ): boolean {
    return this.arrangeOnLot(citizenId, lotId, (p) => rotateItem(p, index));
  }

  /** Spec 089 — move a placed piece up/down a storey (dz = +1 up, -1 down), clamped to the design's
   *  floors. Free; no inventory change — the multi-level "arrange whenever" reaches every floor. */
  restackArrangedFurniture(
    citizenId: string,
    lotId: string,
    index: number,
    dz: number,
  ): boolean {
    return this.arrangeOnLot(citizenId, lotId, (p) =>
      moveItemStorey(p, index, dz),
    );
  }

  /** Spec 089 — take a placed piece back out of the house and RETURN it to your inventory (so you can
   *  re-place it elsewhere, or sell it). The piece returns as its catalog kind — the blueprint does not
   *  store the custom name, so a once-named "Cozy Couch" comes back as a plain sofa. Returns false when
   *  the lot is not yours or the index is out of range. */
  removeArrangedFurniture(
    citizenId: string,
    lotId: string,
    index: number,
  ): boolean {
    const lot = this.neighborhood.lots.find((l) => l.id === lotId);
    if (!lot || lot.ownerCitizenId !== citizenId || !lot.blueprint)
      return false;
    const p = parseBlueprint(lot.blueprint);
    const piece = p.items[index];
    if (!piece) return false; // nothing at that handle
    if (
      !this.applyBlueprint(lotId, blueprintToScript(removeItem(p, index)), null)
    )
      return false;
    // Hand the piece back to the player's inventory (best-effort backend sync, never blocks).
    const inv = recordOwnedLocal(citizenId, piece.kind, piece.kind, 1);
    void saveInventoryBackend(citizenId, ownedBy(inv, citizenId)).catch(
      () => {},
    );
    this.emit();
    return true;
  }

  /** Spec 077 P4.5 — restore stored designs onto their lots: the local map immediately (so the houses
   *  stand before first paint), then the backend layer overlaid when it answers (backend wins — it is
   *  the cross-device truth). Every script was validated + screened by the store before it gets here. */
  private restoreBlueprints(): void {
    const apply = (
      map: Record<string, { citizenId: string; script: string }>,
    ) => {
      let applied = 0;
      for (const [lotId, entry] of Object.entries(map)) {
        const lot = this.neighborhood.lots.find((l) => l.id === lotId);
        if (!lot) continue;
        // Spec 084 S2 — founder plots only restore THEIR OWN stored design: a stale or foreign
        // entry must never clobber a crafted founder house.
        if (!canRestoreBlueprint(lot, entry.citizenId)) continue;
        lot.blueprint = entry.script;
        lot.built = true; // the design was accepted and built before; it stands again on reload
        retargetParcelAccess(lot, parseBlueprint(entry.script).doorDir);
        reserveParcelLand(this.sim.state, lot.driveway);
        const c = this.citizens.byId(lot.ownerCitizenId ?? "");
        if (c) c.blueprint = entry.script;
        applied++;
      }
      if (applied > 0) this.emit();
    };
    const local = loadBlueprintsLocal();
    apply(local);
    void fetchBlueprintsBackend().then((backend) => {
      if (backend) apply(mergeBlueprints(local, backend));
    });
  }

  /** Spec 077 P6 — the citizen's bot designs its own home: start from the lot's current design (or
   *  the per-citizen generated one), run the capped inspect/mutate self-design loop, and accept the
   *  result through the same validated applyBlueprint path the builder popup uses. Returns the loop's
   *  trace so callers (and the HUD/bots) can narrate what the citizen changed and why. */
  selfDesignLot(lotId: string): SelfDesignResult | null {
    const lot = this.neighborhood.lots.find((l) => l.id === lotId);
    if (!lot || !lot.ownerCitizenId) return null;
    // Spec 084 S2 — self-design respects the citizen's CHOSEN door: a bot that put its door on the
    // east side keeps it there through every improvement pass (the old code forced the street door,
    // silently undoing an authored choice). Fresh lots still start street-facing.
    const doorDir = lot.blueprint
      ? parseBlueprint(lot.blueprint).doorDir
      : streetDoorDir(lot);
    const start =
      lot.blueprint ??
      defaultBlueprint(lot.houseSeed, doorDir, lot.houseZone.w);
    const result = selfDesign(
      start,
      { w: lot.houseZone.w, d: lot.houseZone.d },
      lot.houseSeed >>> 0,
      doorDir,
    );
    this.applyBlueprint(lotId, result.script);
    return result;
  }

  /** Spec 083 P2/P4a — the citizen COMMISSIONS their home from Viw the Builder: their seeded dream
   *  meets Viw's quote through the negotiation engine, and on a deal the agreed brief compiles to a
   *  blueprint, the crew raises it (the door-access contract included), and the commission posts to
   *  BOTH Kookerbook timelines. Deterministic from the citizen's house seed — the same deal the
   *  Builder Desk shows. The real wallet move (client -> Viw city coin via kooker-service-ledger) is
   *  P4b, gated on that service; until then the price lives in the timeline events. Founders and the
   *  builder himself don't commission. Returns the session so the HUD/bots can narrate the haggle. */
  commissionLot(lotId: string): NegotiationSession | null {
    const lot = this.neighborhood.lots.find((l) => l.id === lotId);
    if (
      !lot ||
      !lot.ownerCitizenId ||
      lot.ownerCitizenId === VIW_ID ||
      lot.reservedFor
    )
      return null;
    const seed = lot.houseSeed >>> 0;
    const zone = { w: lot.houseZone.w, d: lot.houseZone.d };
    const dream = dreamBrief(seed, zone, streetDoorDir(lot));
    // Spec 085 — the citizen builds what their ₭ WALLET can afford (after land): the negotiation
    // runs against their real purse. A citizen with no wallet yet falls back to the seeded allowance
    // so the standalone "Hire Viw" still works before the land economy funds them.
    const budget =
      this.walletK(lot.ownerCitizenId) || seededBudget(seed, dream);
    const session = negotiate({
      clientSeed: seed,
      builderSeed: VIW_SEED,
      dream,
      budget,
    });
    const client = this.citizens.byId(lot.ownerCitizenId);
    const clientFirst = (client?.displayName ?? "a newcomer").split(" ")[0];
    if (session.state === "agreed" && session.agreedBrief) {
      this.applyBlueprint(lotId, briefToBlueprint(session.agreedBrief, seed)); // builds + posts the design event
      // Spec 085 — the ₭ actually moves: client -> the Builder for the build (double-entry, conserved).
      ledgerPost(
        this.sim.state.ledger,
        `${clientFirst} pays KOOKER ${session.agreedPrice} ${CURRENCY} for the build`,
        [
          {
            account: `citizen:${lot.ownerCitizenId}`,
            amount: -(session.agreedPrice ?? 0),
          },
          { account: `citizen:${VIW_ID}`, amount: session.agreedPrice ?? 0 },
        ],
      );
      // Spec 085 P1 — mirror the build fee onto the real ledger (client -> the Builder, KOOKER).
      this.mirror({
        kind: "commission",
        fromCitizenId: lot.ownerCitizenId,
        toCitizenId: VIW_ID,
        lotId,
        amount: session.agreedPrice ?? 0,
      });
      this.kbPost(
        lot.ownerCitizenId,
        "event",
        `Shook hands with KOOKER the Builder — a home for ${session.agreedPrice} city coin. The crew starts this week.`,
      );
      this.kbPost(
        VIW_ID,
        "event",
        `Booked a build for ${clientFirst} — ${session.agreedPrice} city coin, crew on site.`,
      );
    } else {
      this.kbPost(
        lot.ownerCitizenId,
        "event",
        "Met KOOKER the Builder about a home, but the quote ran past the purse. Saving up for another season.",
      );
    }
    this.emit();
    return session;
  }

  /** Build a voxel home on a lot — raised by the BUILD CREW. The crew draws on the colony stockpile
   *  when it has materials and sources off-island when it does not, so Build never dead-locks (the
   *  old materials+labour gate locked forever in bot-city saves with no workforce economy). The real
   *  economic gate arrives with spec 083: Viw the Builder charges Kookercurrency for the job. */
  buildHouse(lotId: string): boolean {
    const lot = this.neighborhood.lots.find((l) => l.id === lotId);
    if (!lot || lot.built) return false;
    const s = this.sim.state;
    s.materials = Math.max(0, s.materials - COLONY.build.matNeighborHouse);
    lot.built = true;
    // Spec 077 P2 — seed a deterministic house BLUEPRINT (door facing the street) so the home raises as the
    // fancy greedy-meshed brick house, not the legacy minecraft cottage. The builder route (P3) and the
    // bot/human-authored script storage (P4) will overwrite this with the citizen's own design.
    if (!lot.blueprint) {
      const doorDir = streetDoorDir(lot);
      lot.blueprint = defaultBlueprint(lot.houseSeed, doorDir, lot.houseZone.w);
      retargetParcelAccess(lot, doorDir);
    }
    this.emit();
    return true;
  }

  /** Demolish a lot's house (frees the lot, keeps the citizen). Returns the freed owner id, if any.
   *  Founder plots (spec 078) are protected — they cannot be demolished. */
  demolishLot(lotId: string): string | null {
    const lot = this.neighborhood.lots.find((l) => l.id === lotId);
    if (!lot || lot.reservedFor) return null;
    const owner = lot.ownerCitizenId ?? null;
    lot.built = false;
    lot.ownerCitizenId = undefined;
    this.emit();
    return owner;
  }

  /** Demolish the lot AND destroy the citizen who lived there, agent and all — like a legend. */
  demolishLotAndCitizen(lotId: string): boolean {
    const owner = this.demolishLot(lotId);
    if (owner) this.removeCitizen(owner);
    return true;
  }

  /** Destroy a citizen: free any lot they held, exit first-person if you were inside them, tear down
   *  their Hermes pod (best-effort, server-side), and drop them from the roster. */
  removeCitizen(citizenId: string): boolean {
    const c = this.citizens.byId(citizenId);
    if (!c) return false;
    for (const l of this.neighborhood.lots)
      if (l.ownerCitizenId === citizenId) {
        l.ownerCitizenId = undefined;
        l.built = false;
      }
    // Spec 079 P1 — free any high-street shop plot they held too, so it returns to the market (else
    // the plot is stranded as a ghost owner: counted not-free but unclaimable).
    for (const p of this.commercialDistrict?.parcels ?? [])
      if (p.ownerCitizenId === citizenId) {
        p.ownerCitizenId = undefined;
        p.built = false;
      }
    if (this.fpCitizenId === citizenId) this.exitFirstPerson();
    if (c.hasPod) void this.teardownPod(citizenId);
    this.citizens.remove(citizenId);
    this.emit();
    return true;
  }

  /** Best-effort Hermes pod teardown. The real DELETE /bots/{label} is server-side (DMZ unreachable
   *  from the browser); here we POST the citylife backend destroy intent. Never throws. */
  private async teardownPod(citizenId: string): Promise<void> {
    try {
      await fetch(
        `/kooker/api/v1/citylife/citizens/${encodeURIComponent(citizenId)}/destroy`,
        { method: "POST" },
      );
    } catch {
      /* expected offline / internal-only */
    }
  }

  /** Spec 090 — a ground click at grid (gx,gy): if it lands inside a homestead with an OWNER, open that
   *  citizen's Kookerbook page in a new tab (a deep link the Book reads via ?citizen=). Empty / free plots
   *  are left to the HUD plot list, which already shows their price + actions. */
  private openPlotBook(gx: number, gy: number): void {
    for (const lot of this.neighborhood.lots) {
      const f = lot.fence;
      if (!f || f.length === 0) continue;
      let minX = Infinity,
        minY = Infinity,
        maxX = -Infinity,
        maxY = -Infinity;
      for (const c of f) {
        if (c.x < minX) minX = c.x;
        if (c.x > maxX) maxX = c.x;
        if (c.y < minY) minY = c.y;
        if (c.y > maxY) maxY = c.y;
      }
      if (gx < minX || gx > maxX || gy < minY || gy > maxY) continue;
      const owner = lot.ownerCitizenId;
      if (owner && typeof window !== "undefined")
        window.open(
          `/kookerbook.html?citizen=${encodeURIComponent(owner)}`,
          "_blank",
          "noopener",
        );
      return;
    }
  }

  /** P1 — move the active first-person citizen by (dx, dy) cells and fire a narration. */
  walkStep(dx: number, dy: number): void {
    const id = this.fpCitizenId;
    if (!id) return;
    const c = this.citizens.byId(id);
    if (!c) return;
    const S = this.sim.state.terrain.size;
    const from = { ...c.pos };
    const target = {
      x: Math.max(0, Math.min(S - 1, Math.round(c.pos.x + dx))),
      y: Math.max(0, Math.min(S - 1, Math.round(c.pos.y + dy))),
    };
    const blocked = this.blockedSegmentReason(from, target);
    if (blocked) {
      this.fpBlockedReason = blocked;
      this.emit();
      return;
    }
    this.fpGuidedTarget = null;
    this.fpBlockedReason = null;
    this.fpWalkSpeed = 0;
    c.pos = target;
    c.target = target;
    this.emit();
    void this.narrate();
  }

  /** Ask the bot to narrate what the first-person citizen currently sees. */
  async narrate(): Promise<void> {
    const id = this.fpCitizenId;
    if (!id || this.fpNarrating) return;
    const view = firstPersonView(
      this.sim.state,
      id,
      this.citizens,
      this.fpViewOrigin(id),
    );
    if (!view) return;
    const c = this.citizens.byId(id);
    if (!c) return;
    this.fpNarrating = true;
    this.fpNarration = null;
    this.emit();
    try {
      const line = await this.botService.narrateView(
        c.displayName,
        c.plotName,
        view,
      );
      this.fpNarration = line;
    } catch {
      this.fpNarration = null;
    }
    this.fpNarrating = false;
    this.emit();
  }

  /** Poll until the avatar reaches the target cell, then trigger a narration. */
  private async narrateOnArrival(
    citizenId: string,
    target: { x: number; y: number },
  ): Promise<void> {
    const deadline = Date.now() + 15_000;
    while (Date.now() < deadline) {
      await new Promise<void>((r) => setTimeout(r, 300));
      const c = this.citizens.byId(citizenId);
      if (!c) return;
      const dx = c.pos.x - target.x,
        dy = c.pos.y - target.y;
      if (Math.hypot(dx, dy) < 1.5) {
        await this.narrate();
        return;
      }
    }
  }

  /** Border patrol asks an approved household's bot another question (the reply is the bot's own). */
  async askBot(botId: string, question: string): Promise<void> {
    await this.botService.ask(botId, question);
    this.emit();
  }

  /** Reset the Kookerverse: clear saved settlers + ledger so the game starts fresh (caller reloads). */
  reset(): void {
    clearColony();
  }

  // ── Low Power Radio ──────────────────────────────────────────────────────────
  /** Turn the radio on or off. First on picks the first configured channel. */
  toggleRadio(): void {
    this.radio = radioToggleOn(this.radio);
    if (this.radio.on) this.startAdLoop();
    else this.stopAdLoop();
    this.emit();
  }
  /** Tune to a channel by id. */
  tuneRadio(channelId: string): void {
    this.radio = tuneTo(this.radio, channelId);
    this.startAdLoop();
    this.emit();
  }
  toggleRadioMuted(): void {
    this.radio = radioToggleMuted(this.radio);
    this.emit();
  }
  /** Drop into TV mode — hides operator UI, kicks off the cinematic fly-around, keeps the radio on. */
  setTv(on: boolean): void {
    this.tv = on;
    if (typeof document !== "undefined")
      document.body.classList.toggle("tv-mode", on);
    this.renderer?.setCinematic(on);
    this.emit();
  }
  toggleTv(): void {
    this.setTv(!this.tv);
  }
  /** Login-screen attract backdrop: the cinematic fly-around ONLY, without the global tv-mode body class
   *  (that class hides the operator HUD, which must never bleed into the authed app). Used by the
   *  pre-login CinematicBackdrop, which runs its own throwaway runtime behind the login card. */
  setCinematicOnly(on: boolean): void {
    this.renderer?.setCinematic(on);
  }
  /** Toggle the city-plan zoning overlay (zone tints + plot flags). */
  toggleZones(): void {
    this.zonesVisible = !this.zonesVisible;
    this.renderer?.setZonesVisible(this.zonesVisible);
    this.emit();
  }
  /** Spec 025 — set the household levy rate (the council's fiscal lever; only bites with a staffed Levy Office). */
  setLevy(rate: "low" | "normal" | "high"): void {
    this.sim.state.levyRate = rate;
    this.emit();
  }
  /** Spec 029 — set the colony-wide wage rate (the council's pay lever; only bites with a staffed Pay Office). */
  setWage(rate: "low" | "standard" | "generous"): void {
    this.sim.state.wageRate = rate;
    this.emit();
  }
  /** Spec 030 — fund a Civic Feast (spends treasury + supplies; needs a staffed Feast Deck). Returns whether it ran. */
  callFeast(): boolean {
    const ok = callFeast(this.sim.state);
    if (ok) this.emit();
    return ok;
  }
  /** Spec 032 — fulfil the open Kookerverse Civic Request (spends the goods, raises standing). Returns whether it ran. */
  fulfillRequest(): boolean {
    const ok = fulfillRequest(this.sim.state);
    if (ok) this.emit();
    return ok;
  }
  /** Spec 033 — fund the next stage of the Horizon Spire (spends its bundle, reserves a crew). Returns whether it began. */
  fundSpire(): boolean {
    const ok = fundSpireStage(this.sim.state);
    if (ok) this.emit();
    return ok;
  }

  /** Spec 144 — fund the next Ironwork Pillar stage. Mechanics only; renderer lane reads the stage later. */
  fundIronworkStage(): boolean {
    const ok = fundIronworkStage(this.sim.state);
    if (ok) this.emit();
    return ok;
  }
  /** Spec 036 — set (or clear) the standing import order (only buys with a built, staffed Import Office). */
  setImportOrder(good: ImportGood | null): void {
    this.sim.state.importOrder = good;
    this.emit();
  }
  /** Spec 038 — set the labour-priority mode (only bites under a shortage with a staffed Roster Office). */
  setRosterMode(mode: "essentials" | "balanced" | "industry"): void {
    this.sim.state.rosterMode = mode;
    this.emit();
  }
  /** Capture the current view as a PNG data URL (HUD snapshot button); null before the renderer starts. */
  snapshot(): string | null {
    return this.renderer?.capturePNG() ?? null;
  }

  /**
   * BUG.CAPTURE.1 — file a bug from inside CityLife. Pairs a PNG with a deterministic, public-safe
   * context record (camera pose, presence address, world seed, canonical sol) that another session can
   * replay via `planBugReproduction`. Mirrors `captureFirstPersonDemo`'s evidence + PNG shape.
   *
   * READ-ONLY: it reads the camera, the survey registry and the clock, and mutates no world, player,
   * sim or score state. Returns null before the renderer starts, exactly like `snapshot()`.
   *
   * `location` is BUG.GEO.1's payload — the authoritative presence address of the reporter. It is
   * required rather than defaulted: guessing a presence address would file reports that point at the
   * wrong place, which is the one thing this record exists to prevent.
   */
  captureBugContext(input: {
    location: SpatialLocation;
    /** Times the reporter re-aimed while composing; the compose UI passes its own count. */
    composeSteps?: number;
    includeScreenshot?: boolean;
  }): { context: BugCaptureContext; pngDataUrl: string | null } | null {
    const renderer = this.renderer;
    if (!renderer) return null;
    const worldPose = renderer.cameraPose();
    const viewport = renderer.viewport();
    if (!worldPose || !viewport) return null;

    const survey = this.worldSurvey();
    const frames = survey.frames;
    let draft = openBugCaptureDraft({
      world: { worldId: `seed-${this.worldSeed}`, seed: this.worldSeed },
      viewport,
    });
    // The live pose is in renderer/root space; store it relative to the reporter's own frame so the
    // capture stays valid if that frame is later re-sited (spec 152: cameras reference the registry).
    const camera = bugCameraPoseFromWorld(
      worldPose,
      input.location.frameId,
      survey.universeFrameId,
      frames,
    );
    const steps = Math.max(1, Math.floor(input.composeSteps ?? 1));
    for (let step = 0; step < steps; step += 1)
      draft = aimBugCaptureDraft(draft, { camera, location: input.location });

    const pngDataUrl =
      input.includeScreenshot === false ? null : renderer.capturePNG();
    if (pngDataUrl)
      draft = attachBugCaptureScreenshot(draft, {
        mimeType: "image/png",
        width: viewport.width,
        height: viewport.height,
        payload: pngDataUrl,
      });

    return {
      context: commitBugCapture(draft, { capturedAtMs: solNowMs(), frames }),
      pngDataUrl,
    };
  }
  /** Compose a shareable "poster" of the colony over the current view, mounted as a fixed overlay.
   *  Returns false if the renderer has not started (no hero to capture). Driven by the morning routine. */
  shareCard(info?: {
    headline?: string;
    tagline?: string;
    sol?: number;
    specTitle?: string;
    format?: CardFormat;
  }): boolean {
    const hero = this.snapshot();
    if (!hero || typeof document === "undefined") return false;
    const ui = this.getUiState();
    document.getElementById(CARD_ID)?.remove();
    document.body.appendChild(
      buildShareCard({
        hero,
        sol: info?.sol ?? ui.clock.sol,
        headline: info?.headline ?? headlineFor(info?.specTitle),
        tagline: info?.tagline ?? DEFAULT_TAGLINE,
        stats: shareStats(ui),
        site: siteLabel(ui),
        format: info?.format ?? "wide",
      }),
    );
    // Hide everything else (live canvas + HUD) so the poster is clean — the hero is already frozen into the card.
    for (const ch of Array.from(document.body.children)) {
      if (!(ch instanceof HTMLElement) || ch.id === CARD_ID) continue;
      ch.dataset.kvPrevDisplay = ch.style.display || "∅";
      ch.style.display = "none";
    }
    return true;
  }
  /** Remove the share-card overlay and restore the normal game view. */
  clearShareCard(): void {
    if (typeof document === "undefined") return;
    document.getElementById(CARD_ID)?.remove();
    for (const ch of Array.from(document.body.children)) {
      if (!(ch instanceof HTMLElement) || !ch.dataset.kvPrevDisplay) continue;
      ch.style.display =
        ch.dataset.kvPrevDisplay === "∅" ? "" : ch.dataset.kvPrevDisplay;
      delete ch.dataset.kvPrevDisplay;
    }
  }
  private startAdLoop() {
    if (this.adInterval) return;
    // One sponsor / house ad every 90 seconds — the demo of the ad-revenue surface.
    this.adInterval = setInterval(() => {
      this.radio = spinHouseAd(this.radio, Date.now());
      this.emit();
    }, 90_000);
    // First ad immediately so the panel is never empty.
    this.radio = spinHouseAd(this.radio, Date.now());
  }
  private stopAdLoop() {
    if (this.adInterval) clearInterval(this.adInterval);
    this.adInterval = null;
  }

  start(container: HTMLElement) {
    if (this.running) return;
    this.renderer = new PlanetRenderer(container, this.sim, this);
    this.renderer.setZonesVisible(this.zonesVisible);
    // P1 — feed the renderer the live citizen avatars each frame, marking the operator's own.
    this.renderer.setAvatarSource((): AvatarView[] => {
      const mine = this.operatorCitizenId();
      return this.citizens.avatars().map((a) => ({
        ...a,
        isOperator: a.id === mine,
        lookPitch: a.id === this.fpCitizenId ? this.fpLookPitch : 0,
      }));
    });
    if (this.fpCitizenId) this.renderer.enterFirstPerson(this.fpCitizenId);
    this.renderer.setNeighborhood(this.neighborhood); // spec 075 — lot pads + voxel homes
    this.renderer.setCommercialDistrict(this.commercialDistrict); // spec 079 — the vibrant shop strip
    this.renderer.setRoadWays(this.roadWays); // spec 088 — smooth ribbon road surfaces over the cell roads
    this.renderer.setBusRoute(this.busRoute); // spec 088 — the bus that loops between the hoods
    this.renderer.setRaceState(this.raceState);
    this.updateOperatorCar(); // spec 096 — park the player's car in the world if an operator is set
    this.renderer.onGroundClick = (gx, gy) => this.openPlotBook(gx, gy); // spec 090 — click a plot to open its Kookerbook
    this.running = true;
    this.lastFrame = performance.now();
    this.lastUi = this.lastFrame;
    this.raf = requestAnimationFrame(this.loop);
  }

  stop() {
    this.running = false;
    cancelAnimationFrame(this.raf);
    this.renderer?.dispose();
    this.renderer = null;
  }

  private loop = (now: number) => {
    if (!this.running) return;
    // Spec 165 — MAX_LOCOMOTION_DT is the same 0.25 this line always used, now shared with the
    // camera capsule so a frame hitch cannot advance one movement path further than the other.
    const dtReal = Math.min(MAX_LOCOMOTION_DT, (now - this.lastFrame) / 1000);
    this.lastFrame = now;
    if (!this.paused) {
      this.accumulator += dtReal * this.speed;
      const stepDt = 1 / COLONY.time.stepsPerSec;
      let steps = 0;
      while (this.accumulator >= stepDt && steps < 2000) {
        this.sim.step();
        this.accumulator -= stepDt;
        steps++;
      }
    }
    if (this.fpCitizenId) this.driveFirstPerson(dtReal); // walk your bot with WASD when stepped in
    this.citizens.stepAvatars(dtReal); // P1 — walk the avatars in real time toward their targets
    this.updateFirstPersonGuidedArrival();
    this.wanderIdleCitizens(dtReal); // keep the citizens strolling so watch mode is never frozen
    this.tickAutoZoningSettlers(dtReal);
    this.raceTick(dtReal);
    this.tickOwnedDrive(dtReal);
    this.tickWalkingMultiplayer();
    this.transitTick(); // spec 150 PR2 — the bus fleet rides canonical sol time, not the sim clock
    this.renderer?.frame(dtReal);
    if (now - this.lastUi > 200) {
      this.lastUi = now;
      this.emit();
    }
    this.raf = requestAnimationFrame(this.loop);
  };

  setSpeed(m: number) {
    this.speed = Math.max(0, Math.min(20, m));
    this.emit();
  }
  setPaused(p: boolean) {
    this.paused = p;
    this.emit();
  }
  setView(v: ViewMode) {
    this.view = v;
    this.renderer?.setView(v);
    this.emit();
  }
  setPreset(p: CameraPreset) {
    this.preset = p;
    this.renderer?.applyPreset(p);
    this.emit();
  }
  resize() {
    this.renderer?.resize();
  }
  buildNow() {
    autoGrow(this.sim.state, this.sim.rng);
    this.emit();
  }

  subscribe(cb: () => void): () => void {
    this.listeners.add(cb);
    return () => this.listeners.delete(cb);
  }
  private emit() {
    for (const cb of this.listeners) cb();
  }

  private emitIfUiDue(forceImmediate = false) {
    if (!this.running) {
      this.emit();
      return;
    }
    const now = performance.now();
    if (forceImmediate || now - this.lastUi > 200) {
      this.lastUi = now;
      this.emit();
    }
  }

  getUiState(): ColonyUiState {
    const s = this.sim.state;
    const nowMs = solNowMs(); // spec 150 PR2 — the same instant the fleet and sky read
    const canonicalClock = canonicalSolClock(nowMs);
    const li = s.terrain.idx(s.terrain.landing.x, s.terrain.landing.y);
    const p = s.power;
    const playerViewerId = this.playerView ? this.operatorCitizenId() : null;
    const playerScopedOwner = (ownerCitizenId: string | undefined) => {
      if (!ownerCitizenId) return { owner: null, ownerId: null };
      if (!this.playerView || ownerCitizenId === playerViewerId) {
        return {
          owner: this.citizens.byId(ownerCitizenId)?.displayName ?? null,
          ownerId: ownerCitizenId,
        };
      }
      return { owner: "Occupied", ownerId: null };
    };
    return {
      running: this.running,
      paused: this.paused,
      speed: this.speed,
      clock: {
        day: canonicalClock.earthDay,
        hour: canonicalClock.hour,
        minute: canonicalClock.minute,
        isDay: canonicalClock.isDay,
        sol: solsSinceEpoch(nowMs),
      },
      power: {
        solarW: p.solarW,
        loadW: p.loadW,
        batteryWh: p.batteryWh,
        batteryCapWh: p.batteryCapWh,
        pct: p.batteryWh / p.batteryCapWh,
        brownout: inBrownout(s),
        windW: Math.round(turbinePower(s) * 10) / 10,
      },
      colonists: Math.round(s.colonists),
      colony: {
        treasury: Math.round(s.treasury),
        materials: Math.round(s.materials),
        components: Math.round(s.components),
        food: Math.round(s.food),
        reels: Math.round(s.reels),
        fibre: Math.round(s.fibre ?? 0),
        linen: Math.round(s.linen ?? 0),
        folios: Math.round(s.folios ?? 0),
        skilled: Math.floor(Math.min(s.colonists, s.skilled)),
        freeLabour: Math.floor(freeLabour(s)),
        capacity: housingCapacity(s),
        watered: Math.round(wateredFraction(s) * 100),
        provisioned: Math.round(provisionedFraction(s) * 100),
        health: Math.round(healthFraction(s) * 100),
        culture: Math.round(cultureFraction(s) * 100),
        cultureFuelled: cultureFuelFactor(s) >= 1,
        liveability: Math.round(colonyLiveability(s) * 100),
        smog: Math.round(pollutedFraction(s) * 100),
        commute: (() => {
          const c = commute(s);
          return {
            demand: Math.round(c.demand),
            capacity: c.capacity,
            congested: c.congested,
          };
        })(),
        maintenance: (() => {
          const m = maintenanceStatus(s);
          return {
            worst: Math.round(m.worstWear * 100),
            needing: m.needing,
            sheds: m.sheds,
          };
        })(),
        storage: (() => {
          const st = storageStatus(s);
          return {
            fill: Math.round(st.fill * 100),
            full: st.full,
            tightest: st.tightest,
          };
        })(),
        incidents: incidentStatus(s),
        levy: levyStatus(s),
        wage: wageStatus(s),
        feast: feastStatus(s),
        liaison: liaisonStatus(s),
        spire: spireStatus(s),
        pillar: pillarStatus(s),
        front: frontStatus(s),
        founders: foundersStatus(s),
        imports: importStatus(s),
        solace: (() => {
          const sl = solaceStatus(s);
          return {
            coverage: Math.round(sl.coverage * 100),
            shrines: sl.shrines,
          };
        })(),
        education: (() => {
          const ed = educationStatus(s);
          return {
            coverage: Math.round(ed.coverage * 100),
            schools: ed.schools,
          };
        })(),
        prosperity: prosperityStatus(s),
        water: waterStatus(s),
        tools: toolStatus(s),
        seed: seedStatus(s),
        arrears: arrearsStatus(s),
        roster: rosterStatus(s),
        departures: (() => {
          const d = departureStatus(s);
          return {
            pressure: Math.round(d.pressure * 100),
            atRisk: d.atRisk,
            cause: d.cause,
          };
        })(),
        confidence: confidenceStatus(s),
        births: birthStatus(s),
        footprint: footprintStatus(s),
        veins: veinStatus(s),
        calendar: calendarStatus(s),
        season: seasonStatus(s),
        ledger: ledgerStatus(s),
        rimfish: rimfishStatus(s),
        driedFish: driedFishStatus(s),
        duskcap: duskcapStatus(s),
        bathhouse: bathhouseStatus(s),
        library: libraryStatus(s),
        waste: wasteStatus(s),
        security: securityStatus(s),
        labour: labourStatus(s),
        planters: planterStatus(s),
        stalls: stallStatus(s),
        gallery: galleryStatus(s),
        porter: porterStatus(s),
        avatar: avatarStatus(s),
        fire: fireStatus(s),
        reclaim: reclaimStatus(s),
        festival: festivalStatus(s),
        diet: dietVarietyStatus(s),
        fever: (() => {
          const f = feverStatus(s);
          return {
            level: Math.round(f.outbreak * 100),
            contained: f.contained,
          };
        })(),
        housewares: Math.round(housewaresFraction(s) * 100),
        order: (() => {
          const o = unrestStatus(s);
          return { unrest: Math.round(o.unrest * 100), warded: o.warded };
        })(),
        surveyed: surveyAvailable(s),
        trade: Math.round(tradeExportRate(s)),
        tiers: housingTierCounts(s),
        buildings: s.buildings.length,
        building: s.jobs.length,
        load: Math.round(s.power.loadW * 10) / 10,
        jobs: s.totalJobs,
        employed:
          s.colonists > 0
            ? Math.round(
                (Math.min(s.colonists, s.totalJobs) / s.colonists) * 100,
              )
            : 0,
        pollution: Math.round(s.pollution),
      },
      settlers: {
        count: s.settlers.length,
        recent: s.settlers
          .slice(-6)
          .reverse()
          .map((x) => ({
            id: x.kookerId,
            name: this.playerView ? "Resident" : x.name,
          })),
      },
      bank: (() => {
        // Spec 085 — the bank panel reads the ACTIVE ₭ economy (citizen wallets), not the retired
        // settler accounts. deposits = ₭ held by residents, landOffice = ₭ paid for deeds, plus the
        // ZAR bridge and the real-ledger mirror's queue health.
        const allHeld = Math.round(walletDeposits(s.ledger));
        const viewerHeld = playerViewerId ? this.walletK(playerViewerId) : 0;
        const held = this.playerView ? viewerHeld : allHeld;
        const st = this.ledgerSyncStatus();
        return {
          scope: this.playerView ? "player" : "city",
          currency: CURRENCY,
          deposits: held,
          depositsZar: kookToZar(held, COLONY.economy.land),
          accounts: this.playerView
            ? playerViewerId
              ? 1
              : 0
            : walletCount(s.ledger),
          landOffice: this.playerView
            ? 0
            : Math.round(ledgerBalance(s.ledger, "land")),
          recent: this.playerView
            ? []
            : s.ledger.txns
                .slice(0, 6)
                .map((tx) => ({ id: tx.id, memo: tx.memo })),
          sync: this.playerView
            ? { pending: 0, synced: 0, lastError: null }
            : {
                pending: st.pending,
                synced: st.synced,
                lastError: st.lastError,
              },
        };
      })(),
      border: this.playerView
        ? {
            households: [],
            bots: [],
            botSource: "hidden",
            plots: [],
          }
        : {
            households: this.backend.households(),
            bots: this.botService.bots,
            botSource: this.botService.source,
            plots: this.cityPlan.plots,
          },
      citizens: (() => {
        // Player data isolation: a CITYLIFE_PLAYER (playerView) sees only their own full record + others'
        // public-presence stubs, and only their OWN wallet balance; the operator/admin sees everything.
        const viewerId = playerViewerId;
        const roster = this.playerView
          ? this.citizens.listFor(
              viewerId ?? "__unmatched_player__",
              viewerId ? VIW_ID : undefined,
            )
          : this.citizens.list();
        const walletCitizens = this.playerView
          ? viewerId
            ? this.citizens.list().filter((c) => c.id === viewerId)
            : []
          : this.citizens.list();
        return {
          count: this.citizens.size(),
          awake: this.citizens.awakeCount(),
          list: roster,
          // Spec 085 — each citizen's ₭ wallet, for the HUD (Buy/Hire gating + a balance readout).
          wallets: Object.fromEntries(
            walletCitizens.map((c) => [c.id, this.walletK(c.id)]),
          ),
        };
      })(),
      firstPerson: (() => {
        const opId = this.operatorCitizenId();
        const isFpActive = this.isFirstPersonOrMultiplayerFootActive();
        const c = this.fpCitizenId
          ? this.citizens.byId(this.fpCitizenId)
          : null;
        const rawView = this.fpCitizenId
          ? firstPersonView(
              this.sim.state,
              this.fpCitizenId,
              this.citizens,
              this.fpViewOrigin(this.fpCitizenId),
            )
          : null;
        let view =
          this.playerView && rawView
            ? {
                ...rawView,
                neighbours: rawView.neighbours.map((n) => ({
                  ...n,
                  plotName: "Occupied",
                })),
              }
            : rawView;
        if (!view && isFpActive) {
          const at = this.getFirstPersonOrFootCell() ?? { x: 0, y: 0 };
          const clk = this.sim.state.clock;
          view = {
            citizen: {
              id: this.operatorUserId ?? "player",
              displayName: this.operatorName ?? "Player",
              plotName: "City Street",
              homeXY: { x: at.x, y: at.y },
              positionXY: { x: at.x, y: at.y },
              heading: this.getFirstPersonWireHeading(),
            },
            interactionPrompt: null,
            ground: {
              biome: "plains",
              elevation: this.sim.state.terrain.worldY(Math.round(at.x), Math.round(at.y)),
              isWater: this.sim.state.terrain.isWater(Math.round(at.x), Math.round(at.y)),
              distToWater: 0,
            },
            nearestRoad: null,
            neighbours: [],
            nearestBuildings: [],
            nearestCivic: [],
            clock: {
              day: clk.day,
              hour: clk.hour,
              minute: clk.minute,
              isDay: clk.isDay,
            },
            mood: {
              liveability: 0.5,
              hygiene: 1,
              fever: 0,
              unrest: 0,
              brownout: false,
              hungry: false,
            },
          };
        }
        const busStop = this.getNearbyBusStop();
        // Spec 149 / BUS.BOARD.PLAYER.1 — inject bus and stop-wait prompts
        if (view) {
          const busAct = this.busInteraction();
          if (this.fpRidingBusId !== null)
            view = { ...view, interactionPrompt: busAct?.prompt ?? null };
          else if (busAct) view = { ...view, interactionPrompt: busAct.prompt };
          else if (this.fpWaitingBusStopIndex !== null && this.stopAnchors?.[this.fpWaitingBusStopIndex]) {
            const anchor = this.stopAnchors[this.fpWaitingBusStopIndex];
            view = {
              ...view,
              interactionPrompt: {
                kind: "bus",
                label: "Cancel wait",
                targetName: `Bus Stop ${this.fpWaitingBusStopIndex + 1}`,
                targetXY: anchor.furniture,
                distance: 0,
              },
            };
          } else if (busStop && busStop.dwellingBusId === null) {
            view = {
              ...view,
              interactionPrompt: {
                kind: "bus",
                label: "Wait for next bus",
                targetName: busStop.stopName,
                targetXY: busStop.furnitureXY,
                distance: busStop.distance,
              },
            };
          }
        }
        return {
          active: isFpActive,
          citizenId: this.fpCitizenId ?? (isFpActive ? (this.operatorUserId ?? "player") : null),
          citizenName: c?.displayName ?? (isFpActive ? (this.operatorName ?? "Player") : null),
          operatorCitizenId: opId,
          stepInCitizenIds: this.stepInCitizenIds(),
          view,
          busStop,
          lookPitch: this.fpLookPitch,
          mouseSensitivity: this.fpMouseSensitivity,
          sprintCharge: Math.round(this.fpSprintCharge * 100),
          guidedTarget:
            this.fpGuidedTarget && c
              ? (() => {
                  const finalTarget = {
                    x: this.fpGuidedTarget.x,
                    y: this.fpGuidedTarget.y,
                  };
                  const nextWaypoint = this.blockedSegmentReason(
                    c.pos,
                    finalTarget,
                  )
                    ? this.firstPersonGuidedWaypoint(c.pos, finalTarget)
                    : null;
                  return {
                    label: this.fpGuidedTarget.label,
                    x: Math.round(this.fpGuidedTarget.x),
                    y: Math.round(this.fpGuidedTarget.y),
                    remainingDistance: roundTo(
                      Math.hypot(
                        c.pos.x - this.fpGuidedTarget.x,
                        c.pos.y - this.fpGuidedTarget.y,
                      ),
                      1,
                    ),
                    ...(nextWaypoint
                      ? {
                          nextWaypoint: {
                            x: Math.round(nextWaypoint.x),
                            y: Math.round(nextWaypoint.y),
                          },
                        }
                      : {}),
                  };
                })()
              : null,
          blockedReason: this.fpBlockedReason,
          narration: this.fpNarration,
          narrating: this.fpNarrating,
        };
      })(),
      race: (() => {
        const r = this.raceState;
        if (!r)
          return {
            mode: "idle" as RaceMode,
            available: s.roadKind.size > 0,
            countdownMs: 0,
            timeMs: 0,
            finishedMs: null,
            bestMs: this.bestRaceMs,
            checkpoint: 0,
            checkpoints: 0,
            offTrack: false,
          };
        return {
          mode: r.mode,
          available: true,
          countdownMs: Math.max(0, Math.ceil(r.countdownMs)),
          timeMs: Math.round(r.raceTimeMs),
          finishedMs: r.finishedMs === null ? null : Math.round(r.finishedMs),
          bestMs: this.bestRaceMs === null ? null : Math.round(this.bestRaceMs),
          checkpoint: Math.min(
            r.checkpoints.length,
            Math.max(0, r.nextCheckpoint),
          ),
          checkpoints: r.checkpoints.length,
          offTrack: r.offTrack,
        };
      })(),
      garage: (() => {
        const id = this.operatorCitizenId();
        if (!id) return null;
        const car = loadCar(id);
        const mounted = new Set<string>(validCarParts(car.parts));
        const owned = new Set<string>(ownedCarParts(id));
        // Spec 096 F — the engine bay revealed by the bonnet: the engine + hood sockets, each with the
        // parts that fit it and an install state (occupied / installable / empty). One part per socket.
        const ENGINE_BAY: CarSocket[] = ["engine", "hood"];
        const SOCKET_LABEL: Record<string, string> = {
          engine: "Engine",
          hood: "Hood",
          exhaust: "Exhaust",
          wheels: "Wheels",
          spoiler: "Spoiler",
        };
        const allKinds = Object.keys(CAR_PARTS) as CarPartKind[];
        const stats = deriveStats(car);
        // Spec 096 (PLAN 1.3) — a single headline build rating out of 100 derived from the effective
        // stats: a stock car (all 0.5) reads 50, and every performance part pushes it toward 100.
        const tunePoints = Math.round(
          (stats.topSpeed + stats.acceleration + stats.grip + stats.braking) *
            25,
        );
        return {
          carName: car.name,
          walletK: this.walletK(id),
          stats,
          tunePoints,
          parts: allKinds.map((k) => {
            const d = CAR_PARTS[k];
            return {
              kind: k,
              label: d.label,
              socket: d.socket,
              category: d.category,
              cost: d.cost,
              mounted: mounted.has(k),
              owned: owned.has(k),
              effects: this.partEffects(k),
            };
          }),
          bonnetOpen: this.bonnetOpen,
          engineBay: ENGINE_BAY.map((sock) => {
            const fitting = allKinds.filter(
              (k) => CAR_PARTS[k].socket === sock,
            );
            const mountedKind = fitting.find((k) => mounted.has(k)) ?? null;
            const state: "occupied" | "installable" | "empty" = mountedKind
              ? "occupied"
              : fitting.some((k) => owned.has(k))
                ? "installable"
                : "empty";
            return {
              socket: sock,
              label: SOCKET_LABEL[sock] ?? sock,
              state,
              mounted: mountedKind
                ? { kind: mountedKind, label: CAR_PARTS[mountedKind].label }
                : null,
              parts: fitting.map((k) => ({
                kind: k,
                label: CAR_PARTS[k].label,
                category: CAR_PARTS[k].category,
                cost: CAR_PARTS[k].cost,
                owned: owned.has(k),
                effects: this.partEffects(k),
              })),
            };
          }),
          market: loadCarPartMarket().map((l) => ({
            id: l.id,
            kind: l.kind,
            label: CAR_PARTS[l.kind]?.label ?? l.kind,
            price: l.price,
            sellerName:
              this.citizens.byId(l.sellerCitizenId)?.displayName ?? "a citizen",
            mine: l.sellerCitizenId === id,
          })),
          paint: (
            [
              { channel: "body", label: "Body" },
              { channel: "cabin", label: "Cabin" },
              { channel: "accent", label: "Accent" },
            ] as const
          ).map((p) => ({
            channel: p.channel,
            label: p.label,
            current: car.paint[p.channel],
            options: PAINT_PALETTES[p.channel],
          })),
        };
      })(),
      // Spec 097 R4 — count avatars standing at the hilltop Rally Point (the race rendezvous). Live and
      // deterministic from positions; the first-person operator avatar is one of these citizens. R5 will
      // gate a Join Race offer on present >= 2. Bar-seat presence is the model (proximity within ~1.5).
      rally: (() => {
        const p = this.rallyPresence();
        if (!p) return null;
        return {
          x: p.x,
          y: p.y,
          present: p.present,
          ready: p.present >= 2 && this.raceState === null,
          presentCitizens: p.presentCitizens,
        };
      })(),
      neighborhood: (() => {
        const lots = this.neighborhood.lots.map((l) => {
          const price = this.plotPriceK(l); // spec 085 — Infinity for reserved founder plots
          const scopedOwner = playerScopedOwner(l.ownerCitizenId);
          return {
            id: l.id,
            built: l.built,
            owner: scopedOwner.owner,
            ownerId: scopedOwner.ownerId,
            occupied: !!l.ownerCitizenId,
            reserved: !!l.reservedFor, // spec 078 — founder plots show a nameplate and hide demolish/evict
            price: Number.isFinite(price) ? price : null, // ₭ — null = not for sale
            priceZar: Number.isFinite(price)
              ? kookToZar(price, COLONY.economy.land)
              : null,
            // null = the open primary neighbourhood; a key = a satellite hamlet that may be private
            // (the Buy button checks access against the backend before completing the purchase).
            neighbourhoodKey: l.neighborhoodKey ?? null,
          };
        });
        // The crew always builds — canAfford only colours the hint (stockpile vs sourced off-island).
        const cost = COLONY.build.matNeighborHouse;
        const canAfford = s.materials >= cost;
        const buildHint = this.playerView
          ? "The build crew handles the home build privately for this resident."
          : canAfford
            ? `The build crew raises the house — ${cost} materials from the stockpile`
            : `The build crew raises the house — the stockpile is short (${s.materials}/${cost}) so the crew sources the rest off-island`;
        return {
          lots,
          free: lots.filter((l) => !l.occupied).length,
          built: lots.filter((l) => l.built).length,
          houseCost: cost,
          canAfford: this.playerView ? true : canAfford,
          buildHint,
        };
      })(),
      commerce: (() => {
        // Spec 079 P0 — the commercial district readout: surveyed shop plots, their ₭ + ZAR price by
        // kind, and how many are still free. The buy/build economy fills ownerCitizenId + built.
        const parcels = (this.commercialDistrict?.parcels ?? []).map((p) => {
          const price = this.shopPriceK(p.kind);
          const scopedOwner = playerScopedOwner(p.ownerCitizenId);
          return {
            id: p.id,
            kind: p.kind,
            price,
            priceZar: kookToZar(price, COLONY.economy.land),
            built: p.built,
            owner: scopedOwner.owner,
          };
        });
        const byKind = { kiosk: 0, store: 0, showroom: 0 };
        for (const p of parcels) byKind[p.kind]++;
        // Spec 079 P1 — the Buy action's gate: the cheapest free shop + whether any shopless citizen
        // can afford it (so the button enables only when a real claim is possible).
        const cheap = this.cheapestFreeShop();
        const cheapest = cheap
          ? { kind: cheap.kind, price: this.shopPriceK(cheap.kind) }
          : null;
        const owners = new Set(
          (this.commercialDistrict?.parcels ?? [])
            .filter((p) => p.ownerCitizenId)
            .map((p) => p.ownerCitizenId!),
        );
        const richestShopless = Math.max(
          0,
          ...this.citizens
            .list()
            .filter((c) => !owners.has(c.id))
            .map((c) => this.walletK(c.id)),
        );
        const canClaim = this.playerView
          ? !!cheapest &&
            !!playerViewerId &&
            !owners.has(playerViewerId) &&
            this.walletK(playerViewerId) >= cheapest.price
          : !!cheapest && richestShopless >= cheapest.price;
        // free is counted off the underlying ownerCitizenId (not the display-name owner, which would
        // read free for a ghost/removed owner) so it always agrees with cheapestFreeShop.
        const free = (this.commercialDistrict?.parcels ?? []).filter(
          (p) => !p.ownerCitizenId,
        ).length;
        return {
          plots: parcels.length,
          free,
          byKind,
          canClaim,
          cheapest,
          parcels,
        };
      })(),
      radio: this.radio,
      courier: (() => {
        // Spec 016 — the Kookerverse Courier: rotate through the colony's currently-true headlines.
        const on = courierAvailable(s);
        const lines = on ? colonyHeadlines(s) : [];
        return {
          on,
          headline: lines.length
            ? lines[Math.floor(s.clock.totalMinutes / 15) % lines.length]!
            : "",
        };
      })(),
      tv: this.tv,
      zonesVisible: this.zonesVisible,
      name: s.name,
      biome: BIOME_LABEL[s.terrain.biome[li]!] ?? "Unknown",
      view: this.view,
      preset: this.preset,
    };
  }
}
