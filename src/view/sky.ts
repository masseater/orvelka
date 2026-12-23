import { BackSide, Color, DirectionalLight, HemisphereLight, Mesh, MeshBasicNodeMaterial, type Node, PMREMGenerator, Scene, SphereGeometry, type Texture, Vector3, type WebGPURenderer } from "three/webgpu";
import { clamp, dot, float, mix, mx_fractal_noise_float, normalize, positionLocal, pow, smoothstep, uniform, vec3 } from "three/tsl";
import { release } from "./release.ts";

export interface SkyLook {
  zenith: number;
  mid: number;
  haze: number;
  ground: number;
  sun: number;
  sunPower: number;
  sunDir: [number, number, number];
  ambient: number;
  fogNear: number;
  fogFar: number;
  cloud: number;
}

const rgb = (hex: number): Node<"vec3"> => {
  const c = new Color(hex);
  return vec3(c.r, c.g, c.b) as unknown as Node<"vec3">;
};

export function skyDome(look: SkyLook, radius: number, sunDisc: boolean): Mesh {
  const m = new MeshBasicNodeMaterial({ side: BackSide, depthWrite: false, fog: false });
  const d = normalize(positionLocal);
  const s = uniform(new Vector3(...look.sunDir).normalize());
  const h = d.y;
  let c = mix(rgb(look.haze), rgb(look.mid), smoothstep(0.0, 0.22, h));
  c = mix(c, rgb(look.zenith), smoothstep(0.16, 0.85, h));
  const far = h.max(0).add(0.42);
  const wisp = mx_fractal_noise_float(vec3(d.x.div(far).mul(2.1), d.z.div(far).mul(4.4), 0.3), 4, 2.1, 0.55);
  c = mix(c, vec3(1, 0.96, 0.88), smoothstep(0.05, 0.75, wisp).mul(smoothstep(0.03, 0.3, h)).mul(look.cloud));
  c = mix(c, rgb(look.ground), smoothstep(0.0, -0.12, h));
  const a = clamp(dot(d, s), 0, 1);
  c = c.add(vec3(1, 0.82, 0.55).mul(pow(a, float(7)).mul(0.28).add(pow(a, float(90)).mul(0.6))));
  c = c.add(vec3(1, 0.93, 0.8).mul(smoothstep(sunDisc ? 0.9994 : 0.996, sunDisc ? 0.9997 : 0.999, a)).mul(sunDisc ? 6 : 24));
  m.colorNode = c;
  const mesh = new Mesh(new SphereGeometry(radius, 48, 24), m);
  mesh.frustumCulled = false;
  mesh.renderOrder = -10;
  return mesh;
}

export function environment(renderer: WebGPURenderer, look: SkyLook): { texture: Texture; dispose(): void } {
  const s = new Scene();
  s.add(skyDome(look, 50, false));
  const g = new PMREMGenerator(renderer);
  const target = g.fromScene(s, 0.02, 0.1, 100);
  release(s);
  return { texture: target.texture, dispose: () => { target.dispose(); g.dispose(); } };
}

export function sunLight(look: SkyLook, size: number, map: number): DirectionalLight {
  const l = new DirectionalLight(look.sun, look.sunPower);
  l.castShadow = true;
  l.shadow.camera.layers.enable(1);
  l.shadow.mapSize.set(map, map);
  const c = l.shadow.camera;
  c.left = -size;
  c.right = size;
  c.top = size;
  c.bottom = -size;
  c.near = 1;
  c.far = size * 6;
  l.shadow.bias = -0.0004;
  l.shadow.normalBias = 0.12;
  l.shadow.radius = 2.4;
  return l;
}

export const fill = (look: SkyLook): HemisphereLight => new HemisphereLight(look.mid, look.ground, look.ambient);

export const STUDIO: SkyLook = {
  zenith: 0x8fa7a4, mid: 0xcfc8ae, haze: 0xe8dcbb, ground: 0x8d7a5e, sun: 0xfff0d2, sunPower: 4.2, sunDir: [-0.55, 0.62, 0.6], ambient: 0.25, fogNear: 200, fogFar: 900, cloud: 0.3,
};
