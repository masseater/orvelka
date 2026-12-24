import { type BufferGeometry, NeutralToneMapping, Mesh, PCFShadowMap, Scene, type Vector3, WebGPURenderer } from "three/webgpu";
import { type Stage } from "../sim/stage.ts";
import { Air } from "./air.ts";
import { Daylight } from "./daylight.ts";
import { Glass } from "./glass.ts";
import { propMaterial, soilMaterial } from "./ground.ts";
import { Lamps } from "./lamps.ts";
import { loam } from "./loam.ts";
import { environment, fill, skyDome } from "./sky.ts";
import { release } from "./release.ts";
import { rockOf } from "./quarry.ts";
import { LOOKS, linear } from "./stagebuild.ts";
import { MOVES, STANDS, Sun } from "./sun.ts";

export async function createRenderer(antialias = false, forceWebGL = false): Promise<WebGPURenderer> {
  const r = new WebGPURenderer({ antialias, forceWebGL, powerPreference: "high-performance" });
  r.toneMapping = NeutralToneMapping;
  r.toneMappingExposure = 0.92;
  r.shadowMap.enabled = true;
  r.shadowMap.type = PCFShadowMap;
  await r.init();
  return r;
}

const AMBIENCE = 0.62;

export interface Arena {
  scene: Scene;
  lamps: Lamps;
  stand(shape: BufferGeometry): Mesh;
  glass: Glass;
  focus(i: number, eye: Vector3, at: Vector3 | null): void;
  shade(size: number): void;
  tighten(x: number, z: number, r: number): void;
  aim(x: number, y: number, z: number, r: number): void;
  dispose(): void;
}

export function createArena(renderer: WebGPURenderer, stage: Stage, shadow = 4096): Arena {
  const look = LOOKS[stage.id]!;
  const scene = new Scene();
  scene.add(skyDome(renderer, look.sky, 3200, true));
  const env = environment(renderer, look.sky);
  scene.environment = env.texture;
  scene.environmentIntensity = AMBIENCE;
  (scene as unknown as { fogNode: unknown }).fogNode = new Air(look.sky).fog();
  const rock = rockOf(stage);
  const lamps = new Lamps();
  const sun = new Sun(look.sky, stage.half * 1.12, shadow);
  const { shade } = look;
  const day = new Daylight(look.sky, env.texture, AMBIENCE, sun, lamps.flashes, shade);
  const { solid, glass: pane, focus, melt, hosts } = propMaterial(linear(look.dust), shade, day, stage.solids.length);
  const props = new Mesh(rock.near, solid);
  const distant = new Mesh(rock.far, solid);
  const glass = new Glass(stage, rock.near, rock.hosts, pane, hosts);
  props.castShadow = props.receiveShadow = true;
  props.layers.enable(STANDS);
  const { soil } = look;
  const paint = { ...soil, low: linear(soil.low), high: linear(soil.high), patch: linear(soil.patch), pool: linear(soil.pool) };
  const ground = new Mesh(rock.ground, soilMaterial(loam(renderer, soil.kind), paint, day));
  ground.receiveShadow = true;
  scene.add(props, distant, ground, ...glass.meshes);
  const kept = new Set<BufferGeometry>([rock.near, rock.far, rock.ground, ...glass.meshes.map((m) => m.geometry)]);
  scene.add(...sun.parts, ...lamps.flashes, fill(look.sky));
  return {
    scene,
    lamps,
    stand(shape) {
      const m = new Mesh(shape, solid);
      m.castShadow = m.receiveShadow = true;
      m.layers.enable(MOVES);
      scene.add(m);
      return m;
    },
    glass,
    focus(i, eye, at) {
      if (at) focus.value.set(at.x, at.y + 9, at.z);
      melt.value = at ? 1 : 0;
      glass.show(i, eye, at);
    },
    shade: (size) => sun.size(size),
    tighten: (x, z, r) => sun.aim(x, 8, z, r),
    aim: (x, y, z, r) => sun.aim(x, y, z, r),
    dispose() {
      release(scene, (x) => kept.has(x) || x.hasAttribute("skinIndex"));
      sun.dispose();
      env.dispose();
    },
  };
}
