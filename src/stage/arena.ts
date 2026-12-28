import {
  Color,
  CylinderGeometry,
  Mesh,
  MeshStandardNodeMaterial,
  NeutralToneMapping,
  PCFShadowMap,
  Scene,
  WebGPURenderer,
  type BufferGeometry,
  type Material,
  type Texture,
  type Vector3,
} from "three/webgpu";
import { isStock } from "#/mech/index.ts";
import { Air, Mirror, held, hidden, inkLines } from "#/render/index.ts";
import type { Stage } from "#/tuning/index.ts";
import { Chart } from "./chart.ts";
import { Daylight } from "./daylight.ts";
import { Glass, share } from "./glass.ts";
import { assembleArena, createGridArena } from "./grid-arena.ts";
import { castMaterial, opening, propMaterial, unmelted, type Prop } from "./ground.ts";
import { Lamps } from "./lamps.ts";
import { loam } from "./loam.ts";
import { LOOKS, linear } from "./looks.ts";
import { lean, nearby } from "./plots.ts";
import { Poses } from "./poses.ts";
import { rockOf } from "./quarry.ts";
import { Quilt, patchOf } from "./quilt.ts";
import { release } from "./release.ts";
import { Ruins } from "./ruins.ts";
import { buildDecks } from "./scenery.ts";
import { wetness, type Wet } from "./shore.ts";
import { raze } from "./site.ts";
import { STUDIO, environment, fill, skyDome, sunLight } from "./sky.ts";
import { soilMaterial } from "./soil.ts";
import { MOVES, STANDS, Sun } from "./sun.ts";
import { Water, raisedFirst } from "./water.ts";
import { weatherOf } from "./weather.ts";

export async function createRenderer(
  antialias = false,
  forceWebGL = false,
): Promise<WebGPURenderer> {
  const r = new WebGPURenderer({ antialias, forceWebGL, powerPreference: "high-performance" });
  r.toneMapping = NeutralToneMapping;
  r.toneMappingExposure = 0.92;
  r.shadowMap.enabled = true;
  r.shadowMap.type = PCFShadowMap;
  await r.init();
  return r;
}

const EMULATED = /swiftshader|warp|llvmpipe|softpipe|basic render/i;

export function isEmulated({ backend }: WebGPURenderer): boolean {
  const { device, gl } = backend as {
    device?: { adapterInfo?: GPUAdapterInfo };
    gl?: WebGL2RenderingContext;
  };
  if (device)
    return (
      !!device.adapterInfo?.isFallbackAdapter ||
      EMULATED.test(device.adapterInfo?.architecture ?? "")
    );
  const names = gl!.getExtension("WEBGL_debug_renderer_info");
  return EMULATED.test(String(gl!.getParameter(names?.UNMASKED_RENDERER_WEBGL ?? gl!.RENDERER)));
}

const AMBIENCE = 0.62;
const FLUNG = 2.2;
const GLIMPSE = 3;

export interface Arena {
  field: Stage;
  scene: Scene;
  mirror: Mirror;
  lamps: Lamps;
  wet: Wet;
  stand(shape: BufferGeometry): Mesh;
  glass: Glass;
  ruins: Ruins;
  focus(i: number, eye: Vector3, at: Vector3 | null): void;
  shade(size: number): void;
  drift(seconds: number): void;
  tighten(x: number, z: number, r: number): void;
  aim(x: number, y: number, z: number, r: number): void;
  dispose(): void;
}

export function createArena(renderer: WebGPURenderer, stage: Stage, shadow = 4096): Arena {
  if (stage.training) return createGridArena(renderer, stage, shadow);
  const look = LOOKS[stage.id]!;
  const scene = new Scene();
  const weather = weatherOf(stage.id);
  const sky = skyDome(look.sky, weather, 3200, true);
  scene.add(sky.mesh);
  const env = environment(renderer, look.sky, weather);
  scene.environment = env.texture;
  scene.environmentIntensity = AMBIENCE;
  const air = new Air(look.sky);
  (scene as unknown as { fogNode: unknown }).fogNode = air.fog();
  const ink = inkLines(air);
  const rock = rockOf(stage);
  const lamps = new Lamps();
  const sun = new Sun(look.sky, stage.half * 1.12, shadow);
  const { shade } = look;
  const day = new Daylight(look.sky, env.texture, AMBIENCE, sun, lamps.flashes, shade);
  const { brittle } = rock;
  const poses = new Poses(brittle.chunks.map((c) => c.host));
  const open = opening(stage.solids.length);
  const [fixed, posed] = [undefined, poses].map((p) =>
    propMaterial(linear(look.dust), shade, day, open, p),
  ) as [Prop, Prop];
  const props = new Quilt(
    rock.shape,
    fixed.solid,
    rock.plots.near.length + rock.plots.far.length,
    nearby(rock.plots),
  );
  const ranges = brittle.plots.map((p) => patchOf({ ...p, r: p.r * FLUNG }));
  const walls = new Quilt(brittle.shape, posed.solid, ranges.length, () => ranges);
  const caster = (shape: BufferGeometry, material: Material, layer: number): Mesh => {
    const m = new Mesh(shape, material);
    m.castShadow = true;
    m.layers.set(layer);
    return m;
  };
  const falling = caster(share(brittle.shape, 0, GLIMPSE), castMaterial(poses, true), MOVES);
  falling.visible = falling.frustumCulled = false;
  const casts = [
    caster(rock.near, fixed.solid, STANDS),
    caster(brittle.shape, castMaterial(poses, false), STANDS),
    falling,
  ];
  const glass = new Glass(
    stage,
    [
      { shape: rock.shape, hosts: rock.hosts, material: fixed.glass },
      { shape: brittle.shape, hosts: brittle.hosts, material: posed.glass },
    ],
    open.hosts,
  );
  const { soil } = look;
  const site = rock.site.slice();
  const maps = { loam: loam(renderer, soil.kind), chart: new Chart(site) };
  const ruins = new Ruins(stage, brittle.chunks, poses, open.hosts, (loose, fallen) => {
    const spans = brittle.plots.filter((p) => loose.includes(p.host));
    const from = Math.min(...spans.map((p) => p.start));
    falling.visible = spans.length > 0;
    if (spans.length)
      falling.geometry.setDrawRange(from, Math.max(...spans.map((p) => p.start + p.count)) - from);
    sun.renew();
    for (const { host } of brittle.plots)
      raze(site, rock.site, stage.solids[host - 1]!, fallen.includes(host));
    maps.chart.resend();
  });
  const water = new Water(maps, soil.kind, site);
  const { mirror } = water;
  const decks = buildDecks(stage);
  const floors = [
    new Mesh(rock.ground, soilMaterial(maps, soil, day, water)),
    ...(decks ? [new Mesh(decks, soilMaterial(maps, soil, day, water, unmelted(open)))] : []),
  ];
  mirror.asides.push(
    ...[...floors.slice(1), ...glass.meshes, ink].map(hidden),
    held(open.melt, "value", 0),
    held(rock.ground, "drawRange", { start: 0, count: raisedFirst(rock.ground) }),
  );
  for (const floor of floors) {
    floor.receiveShadow = true;
    floor.renderOrder = 0.5;
  }
  scene.add(props, walls, ...casts, ...glass.meshes, ...floors, ink);
  const kept = new Set([rock.shape, rock.near, rock.ground, brittle.shape, falling.geometry]);
  scene.add(...sun.parts, ...lamps.flashes, fill(look.sky));
  return assembleArena({
    field: stage,
    scene,
    mirror,
    lamps,
    wet: wetness(rock.site, soil.kind),
    glass,
    ruins,
    sun,
    sky,
    env,
    open,
    stand(shape) {
      const m = new Mesh(lean(shape), fixed.solid);
      m.castShadow = m.receiveShadow = true;
      m.layers.enable(MOVES);
      scene.add(m);
      return m;
    },
    drift: (seconds) => water.drift(seconds),
    keep: (x) => kept.has(x),
    extraDispose() {
      maps.chart.dispose();
      poses.map.dispose();
    },
  });
}

export type StudioArena = Pick<Arena, "field" | "scene" | "mirror" | "lamps" | "wet" | "dispose">;

export function createStudioArena(
  renderer: WebGPURenderer,
  stage: Stage,
  shadow = 1024,
  envTexture?: Texture,
  background = 0x141923,
): { arena: StudioArena; flat: Stage; floor: Mesh } {
  const flat: Stage = { ...stage, solids: [] };
  const scene = new Scene();
  scene.background = new Color(background);
  const ownedEnv = envTexture ? null : environment(renderer, STUDIO);
  scene.environment = envTexture ?? ownedEnv!.texture;
  scene.environmentIntensity = AMBIENCE;
  const sun = sunLight(STUDIO, 90, shadow);
  sun.position.set(...STUDIO.sunDir).multiplyScalar(180);
  const lamps = new Lamps();
  scene.add(sun, sun.target, ...lamps.flashes, fill(STUDIO), inkLines());
  const floor = new Mesh(
    new CylinderGeometry(400, 400, 0.4, 48),
    new MeshStandardNodeMaterial({ color: 0x1d2432, roughness: 0.94 }),
  );
  floor.position.y = -0.2;
  floor.receiveShadow = true;
  scene.add(floor);
  const mirror = new Mirror([]);
  const wet: Wet = () => 0;
  return {
    flat,
    floor,
    arena: {
      field: flat,
      scene,
      mirror,
      lamps,
      wet,
      dispose() {
        release(scene, (x) => isStock(x) || x.hasAttribute("skinIndex"));
        sun.shadow.map?.dispose();
        mirror.dispose();
        ownedEnv?.dispose();
      },
    },
  };
}
