import {
  DirectionalLight,
  HemisphereLight,
  Scene,
  type Camera,
  type WebGPURenderer,
} from "three/webgpu";
import { createCutout, inkLines, type Cutout } from "#/render/index.ts";

const RAD = Math.PI / 180;
const HEART = 9;
const REACH = 24;
const FAR = 80;

const LAMP = { color: 0xfff4e6, power: 4.4, turn: -34, rise: 44, map: 4096 };
const AIR = { above: 0xb4c4e8, below: 0x6a5c78, power: 0.6 };

function lamp(): DirectionalLight {
  const l = new DirectionalLight(LAMP.color, LAMP.power);
  const { shadow, target } = l;
  target.position.y = HEART;
  l.position
    .setFromSphericalCoords(FAR, (90 - LAMP.rise) * RAD, LAMP.turn * RAD)
    .add(target.position);
  l.castShadow = true;
  shadow.mapSize.set(LAMP.map, LAMP.map);
  shadow.bias = -0.0004;
  shadow.normalBias = 0.08;
  shadow.radius = 1;
  shadow.camera.layers.enable(1);
  Object.assign(shadow.camera, { left: -REACH, right: REACH, top: REACH, bottom: -REACH });
  Object.assign(shadow.camera, { near: FAR - 1.5 * REACH, far: FAR + 1.5 * REACH });
  return l;
}

export interface Booth {
  scene: Scene;
  cutout: Cutout;
}

export function openBooth(renderer: WebGPURenderer, camera: Camera): Booth {
  const scene = new Scene();
  const key = lamp();
  scene.add(key, key.target, new HemisphereLight(AIR.above, AIR.below, AIR.power), inkLines());
  return { scene, cutout: createCutout(renderer, scene, camera) };
}
