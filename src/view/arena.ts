import { NeutralToneMapping, FogExp2, Color, Mesh, PCFShadowMap, Scene, type Vector3, WebGPURenderer } from "three/webgpu";
import { type Stage } from "../sim/stage.ts";
import { propMaterial, soilMaterial } from "./ground.ts";
import { environment, fill, skyDome, sunLight } from "./sky.ts";
import { release } from "./release.ts";
import { rockOf } from "./quarry.ts";
import { LOOKS, linear } from "./stagebuild.ts";

export async function createRenderer(antialias = false, forceWebGL = false): Promise<WebGPURenderer> {
  const r = new WebGPURenderer({ antialias, forceWebGL, powerPreference: "high-performance" });
  r.toneMapping = NeutralToneMapping;
  r.toneMappingExposure = 0.92;
  r.shadowMap.enabled = true;
  r.shadowMap.type = PCFShadowMap;
  await r.init();
  return r;
}

export interface Arena {
  scene: Scene;
  focus(at: Vector3): void;
  refreshShadow(on: boolean): void;
  shade(size: number): void;
  tighten(x: number, z: number, r: number): void;
  dispose(): void;
}

export function createArena(renderer: WebGPURenderer, stage: Stage, shadow = 4096): Arena {
  const look = LOOKS[stage.id]!;
  const scene = new Scene();
  scene.add(skyDome(look.sky, 3200, true));
  const env = environment(renderer, look.sky);
  scene.environment = env.texture;
  scene.environmentIntensity = 0.62;
  scene.fog = new FogExp2(new Color(look.sky.haze).lerp(new Color(look.sky.mid), 0.35), 1.15 / look.sky.fogFar);
  const rock = rockOf(stage);
  const veil = propMaterial(linear(look.dust));
  const props = new Mesh(rock.near, veil.material);
  const distant = new Mesh(rock.far, veil.material);
  props.castShadow = true;
  props.receiveShadow = true;
  const soil = soilMaterial({ soil: look.soil.map(linear), crack: look.crack, crackScale: look.crackScale, ripple: look.ripple, pool: look.pool, poolTint: linear(look.poolTint), pave: look.pave ?? 0, strand: look.strand ?? 0 });
  const ground = new Mesh(rock.ground, soil);
  ground.receiveShadow = true;
  scene.add(props, distant, ground);
  const sun = sunLight(look.sky, stage.half * 1.12, shadow);
  sun.position.set(...look.sky.sunDir).normalize().multiplyScalar(stage.half * 2.4);
  sun.shadow.camera.far = stage.half * 5;
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.2;
  scene.add(sun, sun.target, fill(look.sky));
  return {
    scene,
    focus: (at) => {
      veil.focus.value.set(at.x, at.y + 9, at.z);
    },
    refreshShadow(on) {
      sun.shadow.autoUpdate = on;
    },
    shade(size) {
      sun.shadow.mapSize.set(size, size);
    },
    tighten(x, z, r) {
      sun.target.position.set(x, 0, z);
      sun.target.updateMatrixWorld();
      sun.position.set(...look.sky.sunDir).normalize().multiplyScalar(stage.half * 2.4);
      sun.position.x += x;
      sun.position.z += z;
      const c = sun.shadow.camera;
      c.left = c.bottom = -r;
      c.right = c.top = r;
      c.updateProjectionMatrix();
    },
    dispose() {
      release(scene, (x) => x === rock.ground || x === rock.near || x === rock.far || x.hasAttribute("skinIndex"));
      env.dispose();
    },
  };
}
