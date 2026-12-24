import { type BufferGeometry, NeutralToneMapping, Mesh, PCFShadowMap, Scene, type Vector3, WebGPURenderer } from "three/webgpu";
import { isStock } from "../mech/munition.ts";
import { type Stage } from "../sim/stage.ts";
import { Air } from "./air.ts";
import { Daylight } from "./daylight.ts";
import { Glass, HEART } from "./glass.ts";
import { propMaterial, soilMaterial } from "./ground.ts";
import { Lamps } from "./lamps.ts";
import { loam } from "./loam.ts";
import { environment, fill, skyDome } from "./sky.ts";
import { lean, nearby } from "./plots.ts";
import { Quilt } from "./quilt.ts";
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

const EMULATED = /swiftshader|warp|llvmpipe|softpipe|basic render/i;

export function isEmulated({ backend }: WebGPURenderer): boolean {
  const { device, gl } = backend as { device?: { adapterInfo?: GPUAdapterInfo }; gl?: WebGL2RenderingContext };
  if (device) return !!device.adapterInfo?.isFallbackAdapter || EMULATED.test(device.adapterInfo?.architecture ?? "");
  const names = gl!.getExtension("WEBGL_debug_renderer_info");
  return EMULATED.test(String(gl!.getParameter(names?.UNMASKED_RENDERER_WEBGL ?? gl!.RENDERER)));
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
  const props = new Quilt(rock.shape, solid, rock.plots.near.length + rock.plots.far.length, nearby(rock.plots));
  const cast = new Mesh(rock.near, solid);
  cast.castShadow = true;
  cast.layers.set(STANDS);
  const glass = new Glass(stage, rock.shape, rock.hosts, pane, hosts);
  const { soil } = look;
  const paint = { ...soil, low: linear(soil.low), high: linear(soil.high), patch: linear(soil.patch), pool: linear(soil.pool) };
  const ground = new Mesh(rock.ground, soilMaterial(loam(renderer, soil.kind), paint, day));
  ground.receiveShadow = true;
  ground.renderOrder = 0.5;
  scene.add(props, cast, glass.mesh, ground);
  const kept = new Set([rock.shape, rock.near, rock.ground]);
  scene.add(...sun.parts, ...lamps.flashes, fill(look.sky));
  return {
    scene,
    lamps,
    stand(shape) {
      const m = new Mesh(lean(shape), solid);
      m.castShadow = m.receiveShadow = true;
      m.layers.enable(MOVES);
      scene.add(m);
      return m;
    },
    glass,
    focus(i, eye, at) {
      if (at) focus.value.set(at.x, at.y + HEART, at.z);
      melt.value = at ? 1 : 0;
      glass.show(i, eye, at);
    },
    shade: (size) => sun.size(size),
    tighten: (x, z, r) => sun.aim(x, 8, z, r),
    aim: (x, y, z, r) => sun.aim(x, y, z, r),
    dispose() {
      release(scene, (x) => kept.has(x) || isStock(x) || x.hasAttribute("skinIndex"));
      sun.dispose();
      env.dispose();
    },
  };
}
