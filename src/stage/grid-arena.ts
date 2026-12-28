import {
  abs,
  float,
  floor,
  fract,
  fwidth,
  length,
  max,
  mix,
  normalWorldGeometry,
  positionWorld,
  smoothstep,
  step,
  vec2,
} from "three/tsl";
import {
  Mesh,
  MeshStandardNodeMaterial,
  PlaneGeometry,
  Scene,
  type WebGPURenderer,
} from "three/webgpu";
import { isStock } from "#/mech/index.ts";
import { Air, Mirror, f1, f2, f3, inkLines, type F1, type F3 } from "#/render/index.ts";
import type { Stage } from "#/tuning/index.ts";
import type { Arena } from "./arena.ts";
import { Glass, HEART } from "./glass.ts";
import { opening, type Opening } from "./ground.ts";
import { Lamps } from "./lamps.ts";
import { beat, stripe, tint } from "./lay.ts";
import { LOOKS } from "./looks.ts";
import { Poses } from "./poses.ts";
import { release } from "./release.ts";
import { Ruins } from "./ruins.ts";
import type { Wet } from "./shore.ts";
import { environment, fill, skyDome, type Dome } from "./sky.ts";
import { MOVES, Sun } from "./sun.ts";

export function assembleArena(o: {
  field: Stage;
  scene: Scene;
  mirror: Mirror;
  lamps: Lamps;
  wet: Wet;
  glass: Glass;
  ruins: Ruins;
  sun: Sun;
  sky: Dome;
  env: { dispose(): void };
  open: Opening;
  stand: Arena["stand"];
  drift?: (seconds: number) => void;
  keep?: (g: import("three/webgpu").BufferGeometry) => boolean;
  extraDispose?: () => void;
}): Arena {
  return {
    field: o.field,
    scene: o.scene,
    mirror: o.mirror,
    lamps: o.lamps,
    wet: o.wet,
    stand: o.stand,
    glass: o.glass,
    ruins: o.ruins,
    focus(i, eye, at) {
      if (at) o.open.focus.value.set(at.x, at.y + HEART, at.z);
      o.open.melt.value = at ? 1 : 0;
      o.glass.show(i, eye, at);
    },
    shade: (size) => o.sun.size(size),
    drift(seconds) {
      o.sky.drift(seconds);
      o.drift?.(seconds);
    },
    tighten: (x, z, r) => o.sun.aim(x, 8, z, r),
    aim: (x, y, z, r) => o.sun.aim(x, y, z, r),
    dispose() {
      release(o.scene, (x) => !!o.keep?.(x) || isStock(x) || x.hasAttribute("skinIndex"));
      o.extraDispose?.();
      o.sun.dispose();
      o.env.dispose();
      o.mirror.dispose();
    },
  };
}

const AMBIENCE = 0.62;
const WALL_H = 220;

const checker = (a: F1, b: F1, pitch: number): F1 =>
  f1(
    step(
      0.5,
      fract(
        floor(a.div(pitch))
          .add(floor(b.div(pitch)))
          .mul(0.5),
      ),
    ),
  );

const blend = (base: F3, color: F3, alpha: F1): F3 => f3(mix(base, color, alpha));

function floorMaterial(half: number): MeshStandardNodeMaterial {
  const mat = new MeshStandardNodeMaterial({ roughness: 0.88, metalness: 0.05 });
  const p = f2(positionWorld.xz);
  const fw = f2(max(fwidth(p), vec2(0.04, 0.04)));
  const fx = f1(fw.x);
  const fy = f1(fw.y);
  const dark = tint(0x2d3440);
  const light = tint(0x343c4a);
  const blockTint = tint(0x3a4353);
  let col = blend(dark, light, checker(p.x, p.y, 20));
  col = blend(col, blockTint, checker(p.x, p.y, 100).mul(0.45));

  const fine = f1(max(stripe(beat(p.x, 10), 0.14, fx), stripe(beat(p.y, 10), 0.14, fy)));
  const med = f1(max(stripe(beat(p.x, 50), 0.3, fx), stripe(beat(p.y, 50), 0.3, fy)));
  const ticks50 = f1(
    max(
      stripe(beat(p.x, 50), 2.4, fx).mul(stripe(beat(p.y, 10), 0.24, fy)),
      stripe(beat(p.y, 50), 2.4, fy).mul(stripe(beat(p.x, 10), 0.24, fx)),
    ),
  );
  const major = f1(max(stripe(beat(p.x, 100), 0.48, fx), stripe(beat(p.y, 100), 0.48, fy)));
  const axis = f1(max(stripe(abs(p.x), 0.55, fx), stripe(abs(p.y), 0.55, fy)));
  const axisTicks = f1(
    max(
      stripe(abs(p.x), 3.6, fx).mul(stripe(beat(p.y, 10), 0.3, fy)),
      stripe(abs(p.y), 3.6, fy).mul(stripe(beat(p.x, 10), 0.3, fx)),
    ),
  );

  const r = f1(length(p));
  const fr = f1(max(fwidth(r), float(0.05)));
  const rings = f1(
    max(
      max(stripe(abs(r.sub(50)), 0.34, fr), stripe(abs(r.sub(100)), 0.34, fr)),
      max(stripe(abs(r.sub(150)), 0.34, fr), stripe(abs(r.sub(200)), 0.34, fr)),
    ),
  );

  const edge = f1(max(abs(p.x), abs(p.y)));
  const band = f1(step(half - 4.5, edge).mul(step(edge, half)));
  const hazard = f1(step(0.5, fract(p.x.add(p.y).div(8))));

  col = blend(col, tint(0x5a677c), fine.mul(0.8));
  col = blend(col, tint(0x9aa8be), med.mul(0.9));
  col = blend(col, tint(0xcfd8e6), ticks50.mul(0.85));
  col = blend(col, tint(0xdbe2ee), major);
  col = blend(col, tint(0x1fc7ff), rings.mul(0.42));
  col = blend(col, tint(0xffd21f), max(axis, axisTicks).mul(0.95));
  col = blend(col, mix(tint(0x181c24), tint(0xffd21f), hazard), band.mul(0.88));
  mat.colorNode = col;
  return mat;
}

function wallMaterial(): MeshStandardNodeMaterial {
  const mat = new MeshStandardNodeMaterial({ roughness: 0.9, metalness: 0.04 });
  const u = f1(mix(positionWorld.x, positionWorld.z, step(0.5, abs(normalWorldGeometry.x))));
  const y = f1(positionWorld.y);
  const fu = f1(max(fwidth(u), float(0.04)));
  const fy = f1(max(fwidth(y), float(0.04)));
  const lift = f1(smoothstep(0, WALL_H, y));
  let col = blend(tint(0x252b36), tint(0x2c3442), checker(u, y.mul(2), 50));
  col = blend(col, tint(0x3a4352), lift.mul(0.35));

  const fine = f1(max(stripe(beat(u, 10), 0.14, fu), stripe(beat(y, 10), 0.14, fy)));
  const med = f1(max(stripe(beat(u, 50), 0.28, fu), stripe(beat(y, 20), 0.26, fy)));
  const major = f1(max(stripe(beat(u, 100), 0.44, fu), stripe(beat(y, 50), 0.42, fy)));
  const cyanBand = f1(max(stripe(abs(y.sub(50)), 0.48, fy), stripe(abs(y.sub(100)), 0.48, fy)));

  const ticks5 = f1(stripe(beat(u, 100), 3.2, fu).mul(stripe(beat(y, 5), 0.22, fy)));
  const ticks10 = f1(stripe(beat(u, 100), 6.5, fu).mul(stripe(beat(y, 10), 0.34, fy)));
  const ticks50 = f1(stripe(beat(u, 100), 12.0, fu).mul(stripe(beat(y, 50), 0.56, fy)));

  const baseTrim = f1(step(y, 1.6));
  const baseNotch = f1(stripe(beat(u, 10), 0.45, fu));
  const coping = f1(step(WALL_H - 4, y));

  col = blend(col, tint(0x4c586d), fine.mul(0.75));
  col = blend(col, tint(0x8795ac), med.mul(0.85));
  col = blend(col, tint(0xdde4f0), major.mul(0.95));
  col = blend(col, tint(0x1fc7ff), cyanBand.mul(0.6));
  col = blend(col, tint(0x9fb0c8), ticks5.mul(0.85));
  col = blend(col, tint(0xeef2f8), ticks10.mul(0.95));
  col = blend(col, tint(0xffd21f), ticks50);
  col = blend(col, mix(tint(0xffd21f), tint(0x181c24), baseNotch), baseTrim.mul(0.92));
  col = blend(col, tint(0x191f28), coping);
  mat.colorNode = col;
  return mat;
}

export function createGridArena(renderer: WebGPURenderer, stage: Stage, shadow: number): Arena {
  const look = LOOKS[stage.id]!;
  const scene = new Scene();
  const sky = skyDome(look.sky, undefined, 3200, false);
  scene.add(sky.mesh);
  const env = environment(renderer, look.sky);
  scene.environment = env.texture;
  scene.environmentIntensity = AMBIENCE;
  const air = new Air(look.sky);
  (scene as unknown as { fogNode: unknown }).fogNode = air.fog();

  const lamps = new Lamps();
  const sun = new Sun(look.sky, stage.half * 1.12, shadow);
  const open = opening(0);
  const mirror = new Mirror([]);
  const glass = new Glass(stage, [], open.hosts);
  const ruins = new Ruins(stage, [], new Poses([]), open.hosts, () => {});
  const propMat = new MeshStandardNodeMaterial({ color: 0x3b4454, roughness: 0.8 });

  const span = stage.half * 2 + 4;
  const floorGeo = new PlaneGeometry(span, span);
  floorGeo.rotateX(-Math.PI / 2);
  const floor = new Mesh(floorGeo, floorMaterial(stage.half));
  floor.receiveShadow = true;
  floor.renderOrder = 0.5;

  const apronGeo = new PlaneGeometry(5400, 5400);
  apronGeo.rotateX(-Math.PI / 2);
  const apron = new Mesh(
    apronGeo,
    new MeshStandardNodeMaterial({ color: 0x1d232c, roughness: 0.96 }),
  );
  apron.position.y = -1;

  const wallGeo = new PlaneGeometry(span, WALL_H);
  const wallMat = wallMaterial();
  const placements: readonly [number, number, number][] = [
    [0, -stage.half, 0],
    [0, stage.half, Math.PI],
    [-stage.half, 0, Math.PI / 2],
    [stage.half, 0, -Math.PI / 2],
  ];
  const walls = placements.map(([x, z, yaw]) => {
    const m = new Mesh(wallGeo, wallMat);
    m.position.set(x, WALL_H / 2, z);
    m.rotation.y = yaw;
    m.receiveShadow = true;
    return m;
  });

  scene.add(floor, apron, ...walls, ...sun.parts, ...lamps.flashes, fill(look.sky), inkLines(air));

  return assembleArena({
    field: stage,
    scene,
    mirror,
    lamps,
    wet: () => 0,
    glass,
    ruins,
    sun,
    sky,
    env,
    open,
    stand(shape) {
      const m = new Mesh(shape, propMat);
      m.castShadow = m.receiveShadow = true;
      m.layers.enable(MOVES);
      scene.add(m);
      return m;
    },
  });
}
