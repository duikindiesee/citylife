import React, { useEffect, useState, useMemo, useRef } from "react";
import { createRoot, Root } from "react-dom/client";
import { Canvas } from "@react-three/fiber";
import { ContactShadows } from "@react-three/drei";
import {
  EffectComposer,
  Bloom,
  ToneMapping,
  HueSaturation,
  BrightnessContrast,
  Vignette,
  SMAA,
} from "@react-three/postprocessing";
import { Physics, RigidBody } from "@react-three/rapier";
import { ToneMappingMode, BlendFunction } from "postprocessing";
import * as THREE from "three";

import type { ColonySim } from "../sim";
import type { Terrain } from "../terrain";
import type { Neighborhood } from "../neighborhood";
import type { CommercialDistrict } from "../commerce/district";
import type { RoadWay } from "./roadRibbon";
import type { BusRoute } from "../transit/busRoute";
import type { RaceState } from "../racing/race";
import type { CarSpec } from "../car/carSpec";
import { FirstPersonController } from "../../render/components/FirstPersonController";
import { CommercialBlock } from "../../render/components/CommercialBlock";
import { clusterCommercialLots } from "./commercialClusters";
import { commercialBlockSeatY } from "./commercialBlockSeat";
import { Island } from "../../render/components/Island";

export type ViewMode = "biome" | "buildable" | "elevation";
export type CameraPreset = "street" | "district" | "planet";
export interface AvatarView {
  id: string;
  displayName: string;
  x: number;
  y: number;
  heading: number;
  lookPitch?: number;
  hasPod: boolean;
  kind: "human" | "crab";
  isOperator: boolean;
}

import { R3FPerfProbe } from "./R3FPerfProbe";
import { perfExperiment } from "../perf/perfExperiment";
import { R3FTerrain } from "./R3FTerrain";
import { R3FOcean } from "./R3FOcean";
import { R3FFoliage } from "./R3FFoliage";
import { R3FQuiverTrees } from "./R3FQuiverTrees";
import { R3FCloud } from "./R3FCloud";
import { R3FFoam } from "./R3FFoam";
import { R3FRoadBuilder } from "./R3FRoadBuilder";
import { R3FRoadNetwork } from "./R3FRoadNetwork";
import { R3FRoadRibbons } from "./R3FRoadRibbons";
import { buildShoreProps } from "./shoreProps";
import { buildVenueProps } from "./venueProps";
import { buildLandingCamp } from "./landingCampLayer";
import { buildAmbient } from "./ambientLayer";
import { useTerrainLeveling } from "./useTerrainLeveling";
import { leveledWorldY } from "./terrainLeveling";
import { groundAtFromLeveling } from "./kitGround";
import { solClockOfDay } from "../sol";
import { solNowMs } from "../solRuntimeClock";
import { buildStampParts, formatBuildStamp } from "../buildStamp";
import { useRoadNetwork } from "../stores/useRoadNetwork";
import { COLONY } from "../config";
import { Html, MapControls } from "@react-three/drei";
import { useThree, useFrame } from "@react-three/fiber";

import { VoxelHouseMesh } from "./VoxelHouseMesh";
import { GlbHouse } from "./GlbHouse";
import { ParcelFence } from "./ParcelFence";
import { ForSaleBoard } from "./ForSaleBoard";
import { StarterGarage } from "./StarterGarage";
import { ZoneLotOverlay } from "./ZoneLotOverlay";
import { padSeatY } from "./useTerrainLeveling";
import { useWorldAssets } from "../stores/useWorldAssets";
import { R3FPlayerCar } from "./R3FPlayerCar";
import { ErrorBoundary } from "./ErrorBoundary";
import { useSimSignal, type SimBridge } from "./useSimSignal";
import { zoneSignature, spawnSignature, roadwaySignature } from "./simSignals";
import { ribbonCoverage } from "./roadRibbon";
import { findJunctionZones } from "./roadJunctions";
import { attachCapPolys, capCoverageCells } from "./junctionCap";
import { getSmoothRoadY } from "./roadSurface";
import { nextBootStage } from "./bootStage";
import { R3FAvatars, type AvatarRefs } from "./R3FAvatars";
import { R3FPedestrians } from "./R3FPedestrians";
import { R3FBus } from "./R3FBus";
import { R3FRace } from "./R3FRace";
import { R3FTarentaal } from "./R3FTarentaal";
import { R3FArtifacts } from "./R3FArtifacts";
import { R3FPorters } from "./R3FPorters";
import { R3FOperatorCar } from "./R3FOperatorCar";
import { R3FRemoteRacers } from "./R3FRemoteRacers";
import { R3FRallyNameplates } from "./R3FRallyNameplates";
import { R3FCameraDirector } from "./R3FCameraDirector";
import { HomeDrivewaySurface } from "./HomeDrivewaySurface";
import { R3FCommercialDistrict } from "./R3FCommercialDistrict";
import { R3FDrivableOverlay } from "./R3FDrivableOverlay";
import { R3FDarkCity } from "./R3FDarkCity";
import { R3FIronworkPillar } from "./R3FIronworkPillar";
import { isPublicSafe } from "../newcomers";
import { aerialMouseButtons } from "./panControls";

export function ZoneManager({
  sim,
  runtime,
  terrainLevel,
}: {
  sim: ColonySim;
  runtime?: SimBridge;
  terrainLevel?: ReadonlyMap<number, number> | null;
}) {
  const state = sim.state;
  const { assets, fetchManifest } = useWorldAssets();

  useEffect(() => {
    fetchManifest();
  }, []);

  // Subscribe to the mutable sim — a lot placed, demolished or built must re-render here.
  const zoneSig = useSimSignal(runtime, () => zoneSignature(state));
  const buildings = useMemo(() => {
    const elements: React.ReactElement[] = [];
    const overlays: React.ReactElement[] = [];

    // Spec 139 — the giant red building fix. CommercialBlock is a ~100 m gas-station SCENE, so
    // one per 4 m lot fused into a red wall. Collect the built commercial lots and render ONE
    // block per contiguous cluster (below), instead of one per lot. (The old cityPlan-commercial
    // branch was dead code — makeCityPlan only ever emits residential plots — and is removed.)
    const commercialLots: {
      id: string;
      x: number;
      y: number;
      footprint: { x: number; y: number; w: number; d: number };
    }[] = [];

    if (state.neighborhood?.lots) {
      const size = state.terrain.size;
      // Spec 128 — houses SEAT on their leveled pad: the SHARED padSeatY formula
      // useTerrainLeveling grades the pad with (max of the houseZone-centre ground and the
      // dry floor), so the house and its pad always agree. The old absolute y=0.05 buried
      // every house under the 8-17m-high city terrain — and the inlined copy of the formula
      // sampled raw worldY at the fractional zone centre (NaN off the integer grid).
      const seatOf = (hz: { x: number; y: number; w: number; d: number }) =>
        padSeatY(state.terrain, hz.x, hz.y, hz.w, hz.d);
      for (const lot of state.neighborhood.lots) {
        if (!lot.ownerCitizenId && !lot.built && !lot.starterGarage && !lot.reservedFor && lot.fenceType === "fence") {
          const t = state.terrain;
          const distToWater = t.distToWater[t.idx(Math.round(lot.x),Math.round(lot.y))] ?? 999;
          elements.push(<React.Suspense key={`for-sale-${lot.id}`} fallback={null}>
            <ParcelFence parcel={lot} mapSize={size} groundAt={groundAtFromLeveling(state.terrain, terrainLevel)}/>
            <ForSaleBoard parcel={lot} mapSize={size} distToWater={distToWater} groundAt={groundAtFromLeveling(state.terrain, terrainLevel)}/>
          </React.Suspense>);
        }
        if (lot.built) {
          if (lot.starterGarage) {
            elements.push(<React.Suspense key={`starter-garage-${lot.id}`} fallback={null}>
              <ParcelFence parcel={lot} mapSize={state.terrain.size} groundAt={groundAtFromLeveling(state.terrain, terrainLevel)} />
              <StarterGarage parcel={lot} mapSize={state.terrain.size} groundAt={groundAtFromLeveling(state.terrain, terrainLevel)} />
            </React.Suspense>);
            continue;
          }
          if (lot.zone === "commercial") {
            const hz = lot.houseZone;
            commercialLots.push({
              id: lot.id,
              x: lot.x,
              y: lot.y,
              footprint: { x: hz.x, y: hz.y, w: hz.w, d: hz.d },
            });
          } else {
            const hz = lot.houseZone;
            const seat = seatOf(hz);
            // If the microservice has a functional garage asset, use the GLB House!
            // We wrap in ErrorBoundary + Suspense so bad models fall back to voxel houses.
            if (assets["functional_garage"]) {
              // grid → world transform + pad seat (spec 128): the old call passed RAW GRID
              // coords as world position, stacking every garage near world (380, 0.1, 350).
              const gX = (hz.x + (hz.w - 1) / 2 - size / 2) * 4;
              const gZ = (hz.y + (hz.d - 1) / 2 - size / 2) * 4;
              elements.push(
                <ErrorBoundary
                  key={`res-err-${lot.id}`}
                  fallback={
                    <VoxelHouseMesh
                      lot={lot}
                      mapSize={size}
                      seatY={seat + 0.02}
                    />
                  }
                >
                  <React.Suspense
                    fallback={
                      <VoxelHouseMesh
                        lot={lot}
                        mapSize={size}
                        seatY={seat + 0.02}
                      />
                    }
                  >
                    <GlbHouse
                      assetId="functional_garage"
                      position={[gX, seat + 0.02, gZ]}
                      footprint={{ w: hz.w, d: hz.d }}
                    />
                  </React.Suspense>
                </ErrorBoundary>,
              );
            } else {
              elements.push(
                <VoxelHouseMesh
                  key={`res-${lot.id}`}
                  lot={lot}
                  mapSize={size}
                  seatY={seat + 0.02}
                />,
              );
            }
          }
        } else {
          // Unbuilt/zoned plot: the draped per-cell "purchasable land" tint (spec 128).
          // Gated by the HUD zones toggle (spec 131) via the zone-overlays group below.
          overlays.push(
            <ZoneLotOverlay
              key={`zone-ground-${lot.id}`}
              lot={lot}
              terrain={state.terrain}
            />,
          );
        }
      }

      // Spec 139 — one CommercialBlock per contiguous commercial cluster, at its centroid, so a
      // painted commercial run reads as a single street scene instead of a fused red wall. Seat
      // the block on the union of its graded lot pads using the shared spec-128 formula.
      for (const c of clusterCommercialLots(commercialLots)) {
        const seat = commercialBlockSeatY(state.terrain, c);
        elements.push(
          <CommercialBlock
            key={`comm-${c.id}`}
            name={`commercialBlock.${c.id}`}
            position={[(c.x - size / 2) * 4, seat, (c.y - size / 2) * 4]}
            userData={{
              commercialCluster: {
                id: c.id,
                seatY: seat,
                footprint: c.footprint,
              },
            }}
          />,
        );
      }
    }

    return { elements, overlays };
  }, [sim, zoneSig, assets, terrainLevel]);

  const homeDriveway = (runtime as any)?.getPlayerHomeDriveway?.();
  const drivewaySig = useSimSignal(runtime, () => {
    const home = (runtime as any)?.getPlayerHomeDriveway?.();
    return home ? `${home.plotId}:${home.cells.map((c: any) => `${c.x},${c.y}`).join(";")}` : "";
  });

  return (
    <group>
      {buildings.elements}
      {homeDriveway && (
        <HomeDrivewaySurface
          sim={sim}
          terrainLevel={terrainLevel}
          plotId={homeDriveway.plotId}
          cells={homeDriveway.cells}
          gate={homeDriveway.gate}
          side={homeDriveway.side}
          key={drivewaySig}
        />
      )}
      <group name="zone-overlays" visible={state.zonesVisible !== false}>
        {buildings.overlays}
      </group>
    </group>
  );
}

// Spec 175: 3D Homestead GPS Waypoint Beacon
function R3FHomeGpsBeacon({
  sim,
  runtime,
  terrainLevel,
}: {
  sim: ColonySim;
  runtime?: SimBridge;
  terrainLevel?: Map<number, number>;
}) {
  const beaconRef = useRef<THREE.Group>(null);
  const ringRef = useRef<THREE.Mesh>(null);

  const sig = useSimSignal(runtime, () => {
    const rt = runtime as any;
    const isNav = rt?.isGpsNavigating?.() ?? false;
    const target = rt?.getOperatorHomeTarget?.();
    return `${isNav}:${target ? `${target.x},${target.y}` : "none"}`;
  });

  const rt = runtime as any;
  const isNavigating = rt?.isGpsNavigating?.() ?? false;
  const homeTarget = rt?.getOperatorHomeTarget?.();

  useFrame((state, delta) => {
    if (!beaconRef.current || !isNavigating || !homeTarget) return;
    if (ringRef.current) {
      ringRef.current.rotation.z += delta * 1.5;
      const s = 1 + Math.sin(state.clock.elapsedTime * 3) * 0.15;
      ringRef.current.scale.set(s, s, 1);
    }
  });

  if (!isNavigating || !homeTarget) return null;

  const t = sim.state.terrain;
  const N = t.size;
  const wx = (homeTarget.x - N / 2) * 4;
  const wz = (homeTarget.y - N / 2) * 4;
  const wy = Math.max(
    0,
    leveledWorldY(
      t,
      terrainLevel,
      Math.round(homeTarget.x),
      Math.round(homeTarget.y),
    ),
  );

  return (
    <group ref={beaconRef} name="home-gps-beacon" position={[wx, wy, wz]}>
      {/* Vertical light beam stretching into the sky */}
      <mesh position={[0, 16, 0]}>
        <cylinderGeometry args={[0.3, 0.6, 32, 16, 1, true]} />
        <meshStandardMaterial
          color={0x00f0ff}
          emissive={0x00d0ff}
          emissiveIntensity={1.2}
          transparent
          opacity={0.35}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>

      {/* Ground pulsing beacon rings */}
      <mesh
        ref={ringRef}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.08, 0]}
      >
        <ringGeometry args={[0.8, 1.4, 24]} />
        <meshStandardMaterial
          color={0x50ff78}
          emissive={0x50ff78}
          emissiveIntensity={1.0}
          transparent
          opacity={0.65}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Center glowing flare */}
      <mesh position={[0, 0.6, 0]}>
        <sphereGeometry args={[0.45, 12, 12]} />
        <meshStandardMaterial
          color={0xffffff}
          emissive={0x50ff78}
          emissiveIntensity={1.5}
        />
      </mesh>
    </group>
  );
}

const DAY_BG = new THREE.Color("#5b9bd5"); // Softer, desaturated daytime blue
const NIGHT_BG = new THREE.Color("#1a2035"); // Brightened from #050510 to a deep dusk/moonlight blue

function DayNightCycle({ sim }: { sim: ColonySim }) {
  const bgRef = useRef<THREE.Color>(null);
  const fogRef = useRef<THREE.FogExp2>(null);
  const ambientLightRef = useRef<THREE.AmbientLight>(null);
  const dirLightRef = useRef<THREE.DirectionalLight>(null);

  // The shadow map used to re-render EVERY frame (three's autoUpdate default) over every
  // castShadow caster — thousands of foliage instances, houses and crowds — because the sun
  // light was repositioned each frame. Refresh on a 4-frame cadence instead (~15 Hz shadows
  // for the ambient walkers, imperceptible) and only re-aim the sun when it actually moved.
  const gl = useThree((s) => s.gl);
  const shadowFrame = useRef(0);
  const lastSun = useRef({ x: 9999, y: 9999 });
  useEffect(() => {
    gl.shadowMap.autoUpdate = false;
    gl.shadowMap.needsUpdate = true;
    return () => {
      gl.shadowMap.autoUpdate = true;
    };
  }, [gl]);

  useFrame(() => {
    // Build mode always shows daylight (operator request): clamp the clock to noon while
    // the BUILDER is open. World view is NOT clamped (spec 136) — the floating-island
    // night vista (stars, gas giant, lit roads) lives there, and clamping it made night
    // unreachable from above. getState() (not a hook) so the frame loop never re-renders.
    // Spec 150 PR2 — the sky rides CANONICAL SOL time, the same instant the bus fleet replays
    // from, so sun, fog and ambient can never drift from the fleet's schedule.
    const { builderActive } = useRoadNetwork.getState();
    const solTod = solClockOfDay(solNowMs());
    const time = builderActive ? 12 : solTod.hour + solTod.minute / 60;

    // Calculate sun position (0=midnight, 6=dawn, 12=noon, 18=dusk)
    const sunAngle = ((time - 6) / 24) * Math.PI * 2;
    const sunX = Math.cos(sunAngle) * 200;
    const sunY = Math.max(-10, Math.sin(sunAngle) * 200);
    const sunZ = 0;

    // Determine day/night blend factor (0 = night, 1 = day)
    let dayFactor = 0;
    if (time > 5 && time < 7) {
      dayFactor = (time - 5) / 2; // dawn blend
    } else if (time >= 7 && time <= 17) {
      dayFactor = 1; // full day
    } else if (time > 17 && time < 19) {
      dayFactor = 1 - (time - 17) / 2; // dusk blend
    }

    // Apply interpolated values
    if (bgRef.current) bgRef.current.lerpColors(NIGHT_BG, DAY_BG, dayFactor);
    if (fogRef.current) {
      fogRef.current.color.lerpColors(NIGHT_BG, DAY_BG, dayFactor);
      // Exponential fog is much smoother. Adjust density instead of near/far
      // Night density: 0.003 (thinned out to improve visibility), Day density: 0.001
      fogRef.current.density = 0.003 - dayFactor * 0.002;
    }
    if (ambientLightRef.current) {
      // Increased base night ambient light from 0.2 to 0.5 so it's never too dark
      ambientLightRef.current.intensity = 0.5 + dayFactor * 0.3;
    }
    if (dirLightRef.current) {
      // re-aim the sun (and its shadow camera) only when it moved meaningfully — the sim
      // clock advances slowly, so during a pan the light is stationary
      if (
        Math.abs(sunX - lastSun.current.x) +
          Math.abs(sunY - lastSun.current.y) >
        0.5
      ) {
        dirLightRef.current.position.set(sunX, sunY, sunZ);
        lastSun.current.x = sunX;
        lastSun.current.y = sunY;
      }
      dirLightRef.current.intensity = dayFactor * 2;
    }
    // Spec 158 — the cadence is a measurement knob (shipped default 4). The harness turns it
    // off / stretches it to weigh the shadow pass without editing this file.
    const experiment = perfExperiment();
    if (
      experiment.shadows &&
      shadowFrame.current++ % Math.max(1, experiment.shadowCadence) === 0
    )
      gl.shadowMap.needsUpdate = true;
  });

  return (
    <>
      <color ref={bgRef} attach="background" args={["#050510"]} />
      <fogExp2 ref={fogRef} attach="fog" args={["#050510", 0.005]} />

      <ambientLight ref={ambientLightRef} intensity={0.2} />
      <directionalLight
        ref={dirLightRef}
        castShadow
        position={[0, -10, 0]}
        intensity={0}
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-200}
        shadow-camera-right={200}
        shadow-camera-top={200}
        shadow-camera-bottom={-200}
        shadow-camera-far={500}
      />
      {/* Spec 136 — no Sky dome: the sky has always been the lerped background colour (the
          drei Sky sat beyond the old far plane, invisible; the raised far plane let a corner
          of its box in as a beige wall). The void + stars + gas giant ARE the sky. */}
    </>
  );
}

/** Live probe in the spirit of window.__colony — exposes the three.js scene so Playwright
 *  specs (and the operator console) can assert on what is actually rendered, not just on
 *  sim state. See e2e/reactivity.spec.ts. */
/** Module-scoped bridge from the R3F store to the imperative PlanetRenderer class — the
 *  snapshot button (capturePNG, spec 131) needs the live renderer/scene/camera. */
const r3fProbe: {
  gl: THREE.WebGLRenderer | null;
  scene: THREE.Scene | null;
  camera: THREE.Camera | null;
  controls: { target: THREE.Vector3; update: () => void } | null;
} = { gl: null, scene: null, camera: null, controls: null };

function SceneProbe() {
  const scene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera);
  const controls = useThree((s) => s.controls);
  const gl = useThree((s) => s.gl);
  useEffect(() => {
    const w = window as unknown as {
      __r3fScene?: THREE.Scene;
      __r3fCamera?: THREE.Camera;
      __r3fControls?: unknown;
    };
    w.__r3fScene = scene;
    // Spec 127 — the camera + active controls too, so e2e specs can FRAME what they assert
    // on (screenshots of roads/junctions), not just count meshes.
    w.__r3fCamera = camera;
    w.__r3fControls = controls;
    r3fProbe.gl = gl;
    r3fProbe.scene = scene;
    r3fProbe.camera = camera;
    r3fProbe.controls =
      controls &&
      typeof controls === "object" &&
      "target" in controls &&
      "update" in controls
        ? (controls as { target: THREE.Vector3; update: () => void })
        : null;
    return () => {
      if (w.__r3fScene === scene) w.__r3fScene = undefined;
      if (w.__r3fCamera === camera) w.__r3fCamera = undefined;
      if (w.__r3fControls === controls) w.__r3fControls = undefined;
      if (r3fProbe.gl === gl) {
        r3fProbe.gl = null;
        r3fProbe.scene = null;
        r3fProbe.camera = null;
        r3fProbe.controls = null;
      }
    };
  }, [scene, camera, controls, gl]);
  return null;
}

function AerialCameraController({ sim }: { sim: ColonySim }) {
  const { camera, size } = useThree();
  const worldViewActive = useRoadNetwork((state) => state.worldViewActive);
  const controls = useThree((state) => state.controls) as
    | { target?: THREE.Vector3; update?: () => void }
    | undefined;

  useEffect(() => {
    // Position camera high up looking down
    camera.position.set(0, 150, 0);
    camera.rotation.set(-Math.PI / 2, 0, 0);
  }, [camera]);

  useEffect(() => {
    if (!import.meta.env.DEV || !controls?.target || !controls.update) return;
    if (!["localhost", "127.0.0.1", "::1"].includes(window.location.hostname))
      return;
    if (new URLSearchParams(window.location.search).get("pillarView") !== "1")
      return;
    const pillar = sim.state.structures.find(
      (structure) => structure.kind === "ironworkPillar",
    );
    if (!pillar) return;
    const terrain = sim.state.terrain;
    const px = (pillar.x - terrain.size / 2) * 4;
    const pz = (pillar.y - terrain.size / 2) * 4;
    const py = Math.max(0, terrain.worldY(pillar.x, pillar.y));
    const awayX = pillar.x - terrain.landing.x;
    const awayZ = pillar.y - terrain.landing.y;
    const length = Math.hypot(awayX, awayZ) || 1;
    const portrait = size.height > size.width * 1.2;
    const distance = portrait ? 178 : 118;
    const lateral = portrait ? 28 : 34;
    // Frame from the colony side so the hike enters from the foreground and the monolith rises
    // against the remote highland. A small lateral offset keeps the route and silhouette separate.
    camera.position.set(
      px - (awayX / length) * distance - (awayZ / length) * lateral,
      py + (portrait ? 96 : 68),
      pz - (awayZ / length) * distance + (awayX / length) * lateral,
    );
    controls.target.set(px, py + (portrait ? 39 : 27), pz);
    controls.update();
    camera.updateMatrixWorld();
  }, [camera, controls, sim, size.height, size.width]);

  return (
    <MapControls
      makeDefault
      dampingFactor={0.1}
      enablePan
      enableRotate
      minPolarAngle={0}
      maxPolarAngle={Math.PI / 2.2}
      minDistance={10}
      maxDistance={2500}
      mouseButtons={aerialMouseButtons(worldViewActive)}
    />
  );
}

function findDrySpawn(terrain: any) {
  const N = terrain.size;
  const cx = terrain.landing.x;
  const cz = terrain.landing.y;

  const isLand = (x: number, y: number) => {
    const i = y * N + x;
    return terrain.elev[i] >= COLONY.world.seaLevel && !terrain.water[i];
  };

  for (let r = 0; r < N; r++) {
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        const x = Math.round(cx + dx);
        const y = Math.round(cz + dy);
        if (x < 0 || y < 0 || x >= N || y >= N) continue;
        if (isLand(x, y)) {
          const wx = (x - N / 2) * 4;
          const wz = (y - N / 2) * 4;
          return [wx, terrain.worldY(x, y) + 2, wz] as [number, number, number];
        }
      }
    }
  }
  return [0, COLONY.world.seaLevel * COLONY.world.heightScale + 2, 0] as [
    number,
    number,
    number,
  ];
}

/** Spec 117 — staged mount. Advance the boot stage on PRESENTED frames so the first paint
 *  (terrain + sea) is never blocked by the city or the dressing. */
function useBootStage(): number {
  const [stage, setStage] = useState(0);
  const frames = useRef(0);
  useFrame(() => {
    frames.current += 1;
    const next = nextBootStage(stage, frames.current);
    if (next !== stage) setStage(next);
  });
  return stage;
}

export function R3FWorld({
  sim,
  runtime,
  avatarRefs,
}: {
  sim: ColonySim;
  runtime?: any;
  avatarRefs: AvatarRefs;
}) {
  const terrainSize = sim.state.terrain.size;
  const bootStage = useBootStage();

  // Extract road cells for terrain leveling
  const tiles = useRoadNetwork((state) => state.tiles);
  const landscapeEdits = useRoadNetwork((state) => state.landscapeEdits);
  const isDrawing = useRoadNetwork((state) => state.isDrawing);
  const builderMode = useRoadNetwork((state) => state.builderMode);

  // Spec 130 — the leveling grades the cells the ribbon ACTUALLY covers, each to the
  // SURFACE height the mesh renders there (segment-bridged over dips), unioned with the
  // tile cells (gravel/cul-de-sacs and the dry-floor/water guards that key off them).
  // Tile keys alone missed the ribbon's wider, curve-cutting footprint — the ungraded
  // slopes the walker saw under.
  const roadwaySig = useSimSignal(runtime, () => roadwaySignature(sim.state));
  const roadCells = useMemo(() => {
    const terrain = sim.state.terrain;
    const roadY = (x: number, y: number) => getSmoothRoadY(terrain, x, y);
    const cover = ribbonCoverage(sim.state.roadWays ?? [], terrain, roadY);
    // Spec 137 — the junction caps' hull corners reach 1-3 cells beyond the ribbon
    // sweep; union their cells so the grading rises under the corner aprons too (the
    // old slab hovered with 1.2-2.1 m of open air under its corners).
    const capCover = capCoverageCells(
      attachCapPolys(findJunctionZones(sim.state.roadWays ?? [])),
      terrain,
      roadY,
    );
    for (const [k, h] of capCover) {
      const cur = cover.get(k);
      if (cur === undefined || h > cur) cover.set(k, h);
    }
    for (const k of Object.keys(tiles)) {
      if (!cover.has(k)) {
        const c = k.indexOf(",");
        cover.set(
          k,
          Math.max(0, getSmoothRoadY(terrain, +k.slice(0, c), +k.slice(c + 1))),
        );
      }
    }
    return cover;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tiles, sim, roadwaySig]);
  const terrainLevel = useTerrainLeveling(
    sim,
    roadCells,
    landscapeEdits,
    runtime,
  );

  // DEBOUNCE: Only rebuild the 370k-vertex terrain mesh on mouse-release when plotting roads.
  // Terraforming (Raise/Lower/Flatten) still updates live.
  const [debouncedTerrainLevel, setDebouncedTerrainLevel] =
    useState(terrainLevel);
  useEffect(() => {
    if (!isDrawing || builderMode !== "roads") {
      setDebouncedTerrainLevel(terrainLevel);
    }
  }, [isDrawing, builderMode, terrainLevel]);

  // Construct static props (Founders' Lighthouse and Rally Overlook props).
  // Spec 117: built only once the dressing stage arrives — building them during the
  // first commit blocked the first paint.
  const { shoreProps, venueProps, landingCamp, ambient } = useMemo(() => {
    if (bootStage < 2)
      return {
        shoreProps: null,
        venueProps: null,
        landingCamp: null,
        ambient: null,
      };
    const N = sim.state.terrain.size;
    const wx = (x: number) => (x - N / 2) * 4;
    const wz = (y: number) => (y - N / 2) * 4;

    const sp = buildShoreProps({
      terrain: sim.state.terrain,
      structures: sim.state.structures,
      roadSet: sim.state.roadSet,
      occupied: sim.state.occupied,
      wx,
      wz,
    });

    const vp = buildVenueProps({
      terrain: sim.state.terrain,
      structures: sim.state.structures,
      roadSet: sim.state.roadSet,
      occupied: sim.state.occupied,
      wx,
      wz,
    });

    // Spec 151 — the founders' landing camp (caravan/rocket/solar/battery), unported until now.
    const lc = buildLandingCamp({
      terrain: sim.state.terrain,
      structures: sim.state.structures,
      wx,
      wz,
    });

    // Spec 092 — ambient gulls over the sea (ported layer had been left orphaned).
    const amb = buildAmbient({ worldSize: N });

    return { shoreProps: sp, venueProps: vp, landingCamp: lc, ambient: amb };
  }, [sim, bootStage]);

  // Update dynamic lights / animations on lighthouse and venue props in frame loop
  useFrame((state) => {
    const timeMs = state.clock.getElapsedTime() * 1000;
    // Same daylight clamp as DayNightCycle — the lighthouse beacon and venue lamps must
    // not burn their night lights while the builder forces daylight. World view stays
    // unclamped (spec 136), matching the sky.
    const { builderActive } = useRoadNetwork.getState();
    const beaconTod = solClockOfDay(solNowMs()); // spec 150 PR2 — same sol clock as the sky
    const time = builderActive ? 12 : beaconTod.hour + beaconTod.minute / 60;
    let dayFactor = 0;
    if (time > 5 && time < 7) {
      dayFactor = (time - 5) / 2;
    } else if (time >= 7 && time <= 17) {
      dayFactor = 1;
    } else if (time > 17 && time < 19) {
      dayFactor = 1 - (time - 17) / 2;
    }

    if (shoreProps) shoreProps.update(dayFactor, timeMs);
    if (venueProps) venueProps.update(dayFactor, timeMs);
    if (landingCamp) landingCamp.update(timeMs);
    if (ambient) ambient.update(timeMs);
  });

  const spawnSig = useSimSignal(runtime, () => spawnSignature(sim.state));
  const startPos = useMemo(() => {
    const size = sim.state.terrain.size;
    const roads = sim.state.roads;
    if (roads && roads.length > 0) {
      const road = roads[0];
      const wx = (road.x - size / 2) * 4;
      const wz = (road.y - size / 2) * 4;
      // Spawn on the RENDERED surface: road grading / pad leveling can move the visible mesh
      // away from the raw sim height, and the walker must not start under (or above) it.
      const wy = leveledWorldY(
        sim.state.terrain,
        debouncedTerrainLevel,
        road.x,
        road.y,
      );
      return [wx, wy + 2, wz] as [number, number, number];
    }
    return findDrySpawn(sim.state.terrain);
  }, [sim, spawnSig, debouncedTerrainLevel]);

  return (
    <>
      <SceneProbe />
      <DayNightCycle sim={sim} />

      <Physics>
        {/* Spec 158 — frame-timing instrumentation. Inert unless ?perf= arms it; it lives
            inside <Physics> so it can time the Rapier step, and inside <Canvas> so it can
            time the draw submission. */}
        <R3FPerfProbe />
        {/* Stage 0 — the world exists: terrain, sea, camera, physics floor */}
        <R3FTerrain sim={sim} terrainLevel={debouncedTerrainLevel} />
        {/* Spec 136 — the ocean reaches the Dark City slab's waterline (0.72 × the world
            width, like legacy). The old cell-count size left a 4×-too-small puddle that cut
            through mid-island terrain and bared the void at the coasts. */}
        <R3FOcean size={terrainSize * 2.9} />

        {/* Stage 1 — the city arrives (spec 117) */}
        {bootStage >= 1 && (
          <>
            <R3FFoam sim={sim} />
            {/* SimCity Style Road Architecture — the smooth ribbon surface (spec 127) over
                the cell data; R3FRoadNetwork keeps only the cul-de-sac bulbs */}
            <R3FRoadBuilder sim={sim} runtime={runtime} />
            <R3FRoadRibbons sim={sim} runtime={runtime} />
            <R3FRoadNetwork sim={sim} runtime={runtime} />
            {/* Dynamic World Elements */}
            {perfExperiment().foliage && (
              <R3FFoliage sim={sim} runtime={runtime} />
            )}
            <R3FQuiverTrees runtime={runtime} />
            <ZoneManager sim={sim} runtime={runtime} terrainLevel={debouncedTerrainLevel} />
            <R3FPlayerCar sim={sim} />
            <R3FAvatars
              sim={sim}
              refs={avatarRefs}
              terrainLevel={debouncedTerrainLevel}
            />
            <R3FPedestrians sim={sim} terrainLevel={debouncedTerrainLevel} />
            <R3FBus sim={sim} runtime={runtime} />
            <R3FRace sim={sim} />
            <R3FTarentaal sim={sim} terrainLevel={debouncedTerrainLevel} />
            <R3FArtifacts sim={sim} terrainLevel={debouncedTerrainLevel} />
            <R3FPorters sim={sim} terrainLevel={debouncedTerrainLevel} />
            <R3FOperatorCar
              sim={sim}
              runtime={runtime}
              terrainLevel={debouncedTerrainLevel}
            />
            <R3FRemoteRacers
              sim={sim}
              runtime={runtime}
              terrainLevel={debouncedTerrainLevel}
            />
            <R3FRallyNameplates sim={sim} runtime={runtime} refs={avatarRefs} />
            <R3FCameraDirector sim={sim} runtime={runtime} />
            <R3FCommercialDistrict
              sim={sim}
              runtime={runtime}
              terrainLevel={debouncedTerrainLevel}
            />
            <R3FDrivableOverlay sim={sim} runtime={runtime} />
            <R3FHomeGpsBeacon
              sim={sim}
              runtime={runtime}
              terrainLevel={debouncedTerrainLevel}
            />
          </>
        )}

        {/* Stage 2 — the dressing lands (spec 117) */}
        {bootStage >= 2 && (
          <>
            <R3FDarkCity sim={sim} />
            <R3FCloud worldSize={terrainSize} />
            {/* Founders' Lighthouse and Rally Overlook static props */}
            {shoreProps && <primitive object={shoreProps.group} />}
            {venueProps && <primitive object={venueProps.group} />}
            {landingCamp && <primitive object={landingCamp.group} />}
            {ambient && <primitive object={ambient.group} />}
            <R3FIronworkPillar
              sim={sim}
              runtime={runtime}
              terrainLevel={debouncedTerrainLevel}
            />
          </>
        )}

        {/* Toggle between aerial view and first person */}
        {useRoadNetwork(
          (state) => state.builderActive || state.worldViewActive,
        ) ? (
          <AerialCameraController sim={sim} />
        ) : (
          <FirstPersonController
            sim={sim}
            runtime={runtime}
            startPosition={startPos}
            terrainLevel={debouncedTerrainLevel}
          />
        )}
      </Physics>

      {bootStage >= 2 && (
        <>
          <ContactShadows
            resolution={1024}
            frames={1}
            scale={200}
            blur={2}
            opacity={0.4}
            far={20}
            color="#000000"
          />
          {perfExperiment().postProcessing && (
            <EffectComposer>
              {/* Warm the colony a touch and add filmic depth (subtle). */}
              <HueSaturation saturation={0.06} hue={0} />
              <BrightnessContrast brightness={0.0} contrast={0.06} />
              <Bloom luminanceThreshold={1} mipmapBlur intensity={1.5} />
              <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
              {/* Crisper edges than the default MSAA-off canvas, cheap. */}
              <SMAA />
              {/* Draw the eye to the centre; barely-there darkened corners. */}
              <Vignette
                blendFunction={BlendFunction.NORMAL}
                offset={0.32}
                darkness={0.42}
              />
            </EffectComposer>
          )}
        </>
      )}
    </>
  );
}

export class PlanetRenderer {
  private root: Root;
  public onGroundClick?: (gx: number, gy: number) => void;
  /** Spec 120 — mutable refs bridging the runtime's imperative avatar hooks into the React
   *  tree without re-rendering it: R3FAvatars reads them in useFrame every frame. */
  private avatarRefs: AvatarRefs = {
    source: { current: null },
    fpCitizenId: { current: null },
    lastList: { current: null },
  };

  constructor(
    private container: HTMLElement,
    private sim: ColonySim,
    public runtime?: any,
  ) {
    container.style.width = "100vw";
    container.style.height = "100vh";
    container.style.position = "absolute";
    container.style.top = "0";
    container.style.left = "0";
    container.style.zIndex = "-1";

    this.root = createRoot(container);
    // Spec 136 — the far plane reaches the starfields (5-6.7k) and the gas giant (3.7k);
    // near raised to keep the depth ratio sane. The old far of 1000 culled the cosmos.
    this.root.render(
      <Canvas
        shadows
        camera={{ fov: 45, near: 0.5, far: 12000 }}
        gl={{
          preserveDrawingBuffer: true,
          antialias: true,
          powerPreference: "high-performance",
        }}
      >
        <R3FWorld
          sim={this.sim}
          runtime={this.runtime}
          avatarRefs={this.avatarRefs}
        />
      </Canvas>,
    );
  }

  // No-op compatibility surface. R3F owns the frame loop, camera and layers, so these runtime
  // hooks do nothing here — but they keep the signatures the legacy canvas renderer exposed
  // (deleted; see spec 128) because the runtime still calls them.
  // Legacy frame() takes no arguments, but the runtime passes the real dt (runtime.ts), so the
  // parameter is kept. The PNG captures return null (never a data URL) until R3F implements them.
  frame(_dt: number) {}
  resize() {}
  dispose() {
    this.root.unmount();
  }

  firstPersonPNG(
    _home: { x: number; y: number },
    _look: { x: number; y: number },
  ): string | null {
    return null;
  }
  /**
   * BUG.CAPTURE.1 — the live camera pose in ROOT/world space (the space three.js actually uses).
   * `up` is read off the camera quaternion rather than `camera.up`, so any roll is captured too, and
   * `target` prefers the MapControls target so an orbit capture replays around the same pivot.
   * Read-only: nothing here mutates the camera, the controls or the sim.
   */
  cameraPose(): {
    position: { x: number; y: number; z: number };
    target: { x: number; y: number; z: number };
    up: { x: number; y: number; z: number };
    fovDeg: number;
    near: number;
    far: number;
    aspect: number;
  } | null {
    const { camera, controls, gl } = r3fProbe;
    const perspective = camera as THREE.PerspectiveCamera | null;
    if (!perspective?.isPerspectiveCamera) return null;
    perspective.updateMatrixWorld();
    const position = perspective.getWorldPosition(new THREE.Vector3());
    const forward = perspective.getWorldDirection(new THREE.Vector3());
    const target =
      controls?.target && !controls.target.equals(position)
        ? controls.target.clone()
        : position.clone().add(forward.multiplyScalar(10));
    const up = new THREE.Vector3(0, 1, 0)
      .applyQuaternion(perspective.quaternion)
      .normalize();
    const size = gl?.getSize(new THREE.Vector2());
    const aspect =
      perspective.aspect > 0
        ? perspective.aspect
        : size && size.y > 0
          ? size.x / size.y
          : 1;
    return {
      position: { x: position.x, y: position.y, z: position.z },
      target: { x: target.x, y: target.y, z: target.z },
      up: { x: up.x, y: up.y, z: up.z },
      fovDeg: perspective.fov,
      near: perspective.near,
      far: perspective.far,
      aspect,
    };
  }

  /** BUG.CAPTURE.1 — drawing-buffer size the capture was framed at. Null before the canvas mounts. */
  viewport(): {
    width: number;
    height: number;
    devicePixelRatio: number;
  } | null {
    const gl = r3fProbe.gl;
    if (!gl) return null;
    const size = gl.getSize(new THREE.Vector2());
    const width = Math.max(1, Math.round(size.x));
    const height = Math.max(1, Math.round(size.y));
    const devicePixelRatio = gl.getPixelRatio();
    return {
      width,
      height,
      devicePixelRatio: devicePixelRatio > 0 ? devicePixelRatio : 1,
    };
  }

  capturePNG(): string | null {
    // Spec 131 — the HUD snapshot button & bug capture.
    // R3F does not preserve the drawing buffer by default, and mounted postprocessing (EffectComposer)
    // redirects rendering to offscreen WebGLRenderTargets. To ensure a pristine, non-black frame:
    // 1. Explicitly detach any active render target (gl.setRenderTarget(null)) so the render targets the default canvas framebuffer.
    // 2. Refresh the camera's world matrix.
    // 3. Re-apply ACESFilmicToneMapping for this direct frame pass.
    // 4. Render the scene directly to gl.domElement.
    // 5. In client environments, composite the frame onto an offscreen 2D canvas with the spatial
    //    coordinates (X, Elev, Z), heading, world seed, and build stamp permanently burned into the image.
    const { gl, scene, camera } = r3fProbe;
    if (!gl || !scene || !camera) return null;
    const prevToneMapping = gl.toneMapping;
    const prevRenderTarget =
      typeof gl.getRenderTarget === "function" ? gl.getRenderTarget() : null;
    try {
      if (typeof gl.setRenderTarget === "function") {
        gl.setRenderTarget(null);
      }
      gl.toneMapping = THREE.ACESFilmicToneMapping;
      if (typeof camera.updateMatrixWorld === "function") {
        camera.updateMatrixWorld(true);
      }
      gl.render(scene, camera);

      const dom = gl.domElement;
      if (!dom || dom.width === 0 || dom.height === 0) return null;

      // Extract spatial diagnostic coordinates
      const sim = this.sim;
      const rt = this.runtime;
      const t = sim?.state?.terrain;
      const seed = rt?.getSeed?.() ?? sim?.state?.seed ?? 4242;
      const drivePose = rt?.getOwnedDrivePose?.();
      const fpCell = rt?.fpCameraCell;
      const opCar = sim?.state?.operatorCar;
      const fpCitizenId = (rt as any)?.fpCitizenId;
      const citizen =
        fpCitizenId && typeof (rt as any)?.citizen === "function"
          ? (rt as any).citizen(fpCitizenId)
          : null;
      const citizenPos = citizen?.positionXY ?? citizen?.pos;

      const cellX =
        drivePose?.x ??
        fpCell?.x ??
        citizenPos?.x ??
        opCar?.cell?.x ??
        (t ? t.size / 2 : 0);
      const cellY =
        drivePose?.y ??
        fpCell?.y ??
        citizenPos?.y ??
        opCar?.cell?.y ??
        (t ? t.size / 2 : 0);
      const headingRad = drivePose
        ? drivePose.heading
        : fpCell
          ? (rt?.fpCameraYaw ?? 0)
          : opCar
            ? opCar.heading
            : 0;

      const worldX = t ? (cellX - t.size / 2) * 4 : 0;
      const worldZ = t ? (cellY - t.size / 2) * 4 : 0;
      const elev = t
        ? rt?.isRoadSurface?.(cellX, cellY)
          ? t.worldYAt(cellX, cellY) + 0.18
          : t.worldYAt(cellX, cellY)
        : 0;
      const headingDeg = Math.round(
        ((((headingRad * 180) / Math.PI) % 360) + 360) % 360,
      );

      const parts = buildStampParts();
      const stampText = formatBuildStamp(parts);
      const timeText = parts.builtAt ? ` · ${parts.builtAt}` : "";
      const leftBanner = `${stampText}${timeText}`;
      const rightBanner = `X: ${Math.round(worldX * 10) / 10}m  Elev: ${Math.round(elev * 100) / 100}m  Z: ${Math.round(worldZ * 10) / 10}m  Hdg: ${headingDeg}°  Seed: ${seed}`;

      // Composite onto 2D canvas with coordinates burn-in
      if (
        typeof document !== "undefined" &&
        typeof document.createElement === "function"
      ) {
        try {
          const canvas2d = document.createElement("canvas");
          canvas2d.width = dom.width;
          canvas2d.height = dom.height;
          const ctx = canvas2d.getContext("2d");
          if (ctx) {
            ctx.drawImage(dom, 0, 0);

            // Diagnostic HUD Banner at bottom
            const bannerHeight = Math.max(28, Math.round(dom.height * 0.04));
            const y = dom.height - bannerHeight;
            ctx.fillStyle = "rgba(10, 16, 26, 0.85)";
            ctx.fillRect(0, y, dom.width, bannerHeight);

            // Border line
            ctx.fillStyle = "rgba(111, 227, 255, 0.4)";
            ctx.fillRect(0, y, dom.width, 1);

            // Text formatting
            const fontSize = Math.max(11, Math.round(bannerHeight * 0.44));
            ctx.font = `600 ${fontSize}px monospace`;
            ctx.textBaseline = "middle";
            const textY = y + bannerHeight / 2;

            // Left text (Version & build stamp)
            ctx.fillStyle = "#6fe3ff";
            ctx.fillText(leftBanner, 12, textY);

            // Right text (Coordinates, Elevation, Heading, Seed)
            ctx.fillStyle = "#ffda79";
            const rightWidth = ctx.measureText(rightBanner).width;
            ctx.fillText(
              rightBanner,
              Math.max(dom.width - rightWidth - 12, 12),
              textY,
            );

            return canvas2d.toDataURL("image/png");
          }
        } catch {
          // If 2D context fails, fall back to domElement.toDataURL
        }
      }

      return dom.toDataURL("image/png");
    } catch {
      return null;
    } finally {
      gl.toneMapping = prevToneMapping;
      if (prevRenderTarget && typeof gl.setRenderTarget === "function") {
        gl.setRenderTarget(prevRenderTarget);
      }
    }
  }

  /** Spec 152 — target one authoritative survey cell while preserving the operator's current
   *  viewing direction and distance. This updates BOTH camera and MapControls target, so the next
   *  drag/zoom continues around the selected object instead of snapping back to the old district. */
  focusSurveyCell(cell: { x: number; y: number }): boolean {
    const { camera, controls } = r3fProbe;
    const terrain = this.sim.state.terrain;
    const x = Math.round(cell.x);
    const y = Math.round(cell.y);
    if (!camera || !controls || !terrain.inBounds(x, y)) return false;

    const target = new THREE.Vector3(
      (x - terrain.size / 2) * 4,
      Math.max(0, terrain.worldY(x, y)),
      (y - terrain.size / 2) * 4,
    );
    const offset = camera.position.clone().sub(controls.target);
    if (!Number.isFinite(offset.lengthSq()) || offset.lengthSq() < 100)
      offset.set(72, 96, 72);
    camera.position.copy(target).add(offset);
    controls.target.copy(target);
    controls.update();
    camera.updateMatrixWorld();
    return true;
  }

  setOperatorCar(spec: CarSpec | null, cell: { x: number; y: number } | null) {
    // Spec 131 — the raceState precedent: attach on sim.state, R3FOperatorCar renders it.
    this.sim.state.operatorCar = spec && cell ? { spec, cell } : null;
  }
  // Spec 120 — the first-person citizen is hidden from the avatar layer (the player IS
  // that citizen), matching the legacy renderer.
  enterFirstPerson(id: string) {
    this.avatarRefs.fpCitizenId.current = id;
  }
  exitFirstPerson() {
    this.avatarRefs.fpCitizenId.current = null;
  }
  setRaceState(_race: RaceState | null) {}

  setViewMode(_mode: ViewMode) {}
  setView(_mode: ViewMode) {}
  setCameraPreset(_preset: CameraPreset) {}
  applyPreset(_preset: CameraPreset) {}
  setCinematic(on: boolean) {
    // Spec 131 — R3FCameraDirector orbits the landing while true (the login backdrop).
    this.sim.state.cinematic = on;
  }
  setRallyPresentCitizens(citizens: { id: string; displayName: string }[]) {
    // Spec 131 — public-safe filter at the bridge (legacy behavior), then the raceState
    // precedent: attach on sim.state, R3FRallyNameplates renders the plates.
    this.sim.state.rallyPresence = (citizens ?? []).filter(
      (c) => isPublicSafe(c.id) && isPublicSafe(c.displayName),
    );
  }

  setAvatarView(_avatars: AvatarView[]) {}
  // Spec 120 — the runtime registers its live per-frame avatar feed here; R3FAvatars
  // pulls it in useFrame.
  setAvatarSource(source: () => AvatarView[]) {
    this.avatarRefs.source.current = source;
  }
  setBarState(_cells: unknown[], _occupants: unknown[], _by: unknown[]) {}

  syncTerrain(_t: Terrain) {}
  setZoningVisible(v: boolean) {
    this.setZonesVisible(v);
  }
  setZonesVisible(v: boolean) {
    // Spec 131 — the HUD zones toggle; ZoneManager hides the unbuilt-lot overlays.
    this.sim.state.zonesVisible = v;
  }

  setNeighborhood(_n: Neighborhood) {}
  setCommercialDistrict(_d: CommercialDistrict | null | undefined) {}
  setRoadWays(ways: RoadWay[] | null | undefined) {
    // Spec 127 — the ribbon centre-lines reach the React tree via sim.state (the raceState
    // precedent). The runtime attaches its array in the constructor; this keeps the legacy
    // call path working too.
    this.sim.state.roadWays = ways ?? [];
  }
  setBusRoute(_route: BusRoute | null | undefined) {}
}
