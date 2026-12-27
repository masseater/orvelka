import {
  BackSide,
  Color,
  DirectionalLight,
  HemisphereLight,
  Mesh,
  MeshBasicNodeMaterial,
  PMREMGenerator,
  PlaneGeometry,
  Scene,
  SphereGeometry,
  Vector3,
  type Camera,
  type Texture,
  type WebGPURenderer,
} from "three/webgpu";
import { createCutout, type Cutout } from "#/render/index.ts";
import { spread } from "./darkroom.ts";

const RAD = Math.PI / 180;
const HEART = 9;
const REACH = 24;
const FAR = 80;
const WALL = 40;

const LAMPS = [
  { color: 0xfff1de, power: 5, turn: -34, rise: 44, soft: 4, map: 2048 },
  { color: 0xb9dcff, power: 3.4, turn: -150, rise: 34, soft: 3, map: 1024 },
  { color: 0xe6f0ff, power: 6, turn: 136, rise: 28, soft: 3, map: 1024 },
  { color: 0xcfe0ff, power: 0.8, turn: 50, rise: 6, soft: 2, map: 1024 },
];
const PANELS = [
  { color: 0xfff4e4, power: 7, turn: -40, rise: 40, wide: 50, tall: 34 },
  { color: 0xcfe4ff, power: 9, turn: -128, rise: 12, wide: 14, tall: 80 },
  { color: 0xe8f2ff, power: 11, turn: 122, rise: 14, wide: 16, tall: 90 },
  { color: 0xbcd0ee, power: 2.4, turn: 40, rise: 20, wide: 30, tall: 40 },
];
const BOOTH = { wall: 0x141822, share: 0.6 };
const AIR = { above: 0x9fb8d8, below: 0x2a2430, power: 0.3 };

const toward = (turn: number, rise: number, far: number): Vector3 =>
  new Vector3().setFromSphericalCoords(far, (90 - rise) * RAD, turn * RAD);

function mirrored(renderer: WebGPURenderer): Texture {
  const booth = new Scene();
  const wall = new MeshBasicNodeMaterial({ color: BOOTH.wall, side: BackSide });
  booth.add(new Mesh(new SphereGeometry(1.5 * WALL), wall));
  for (const { color, power, turn, rise, ...size } of PANELS) {
    const [wide, tall] = [size.wide, size.tall].map((deg) => 2 * WALL * Math.tan((deg / 2) * RAD));
    const lit = new MeshBasicNodeMaterial({ color: new Color(color).multiplyScalar(power) });
    const panel = new Mesh(new PlaneGeometry(wide, tall), lit);
    panel.position.copy(toward(turn, rise, WALL));
    panel.lookAt(0, 0, 0);
    booth.add(panel);
  }
  return new PMREMGenerator(renderer).fromScene(booth, 0.02).texture;
}

function light(renderer: WebGPURenderer, scene: Scene): (i: number) => void {
  scene.environment = mirrored(renderer);
  scene.environmentIntensity = BOOTH.share;
  scene.add(new HemisphereLight(AIR.above, AIR.below, AIR.power));
  const lamps = LAMPS.map(({ color, power, map, ...way }) => {
    const lamp = new DirectionalLight(color, power);
    const { shadow, target } = lamp;
    target.position.y = HEART;
    lamp.castShadow = true;
    shadow.mapSize.set(map, map);
    shadow.bias = -0.0004;
    shadow.normalBias = 0.08;
    shadow.radius = 1.5;
    shadow.camera.layers.enable(1);
    Object.assign(shadow.camera, { left: -REACH, right: REACH, top: REACH, bottom: -REACH });
    Object.assign(shadow.camera, { near: FAR - 1.5 * REACH, far: FAR + 1.5 * REACH });
    scene.add(lamp, target);
    return { lamp, ...way };
  });
  return (i) => {
    for (const { lamp, turn, rise, soft } of lamps) {
      const [far, way] = [Math.sqrt(spread(i, 5)) * soft, spread(i, 7) * 2 * Math.PI];
      lamp.position
        .copy(toward(turn + Math.cos(way) * far, rise + Math.sin(way) * far, FAR))
        .add(lamp.target.position);
    }
  };
}

export interface Booth {
  scene: Scene;
  cutout: Cutout;
  glimmer: (i: number) => void;
}

export function openBooth(renderer: WebGPURenderer, camera: Camera): Booth {
  const scene = new Scene();
  const glimmer = light(renderer, scene);
  return { scene, glimmer, cutout: createCutout(renderer, scene, camera) };
}
