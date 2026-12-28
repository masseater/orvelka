import {
  PI,
  acos,
  clamp,
  dot,
  float,
  length,
  mix,
  modelViewProjection,
  normalize,
  positionLocal,
  pow,
  smoothstep,
  texture,
  uniform,
  vec2,
  vec3,
} from "three/tsl";
import {
  BackSide,
  Color,
  DirectionalLight,
  HemisphereLight,
  Mesh,
  MeshBasicNodeMaterial,
  PMREMGenerator,
  Scene,
  SphereGeometry,
  Vector2,
  Vector3,
  type CubeRenderTarget,
  type Node,
  type Texture,
  type WebGPURenderer,
} from "three/webgpu";
import {
  cutAt,
  drawAhead,
  f1,
  f2,
  f3,
  f4,
  sunward,
  type F1,
  type F2,
  type F3,
  type SkyLook,
} from "#/render/index.ts";
import { release } from "./release.ts";

const rgb = (hex: number): Node<"vec3"> => {
  const c = new Color(hex);
  return vec3(c.r, c.g, c.b) as unknown as Node<"vec3">;
};

const GLARE = [1, 0.82, 0.55] as const;
const DRIFT = { most: 0.245, pace: 0.0036 };

export interface Dome {
  mesh: Mesh;
  drift(seconds: number): void;
}

function clouded(
  sky: F3,
  look: SkyLook,
  sheet: Texture,
  d: F3,
  near: F1,
  blown: F2,
): { sky: F3; open: F1 } {
  const { lit, shade, under } = look.clouds!;
  const from = f1(acos(clamp(d.y, 0, 1)).div(PI));
  const way = d.xz.div(length(d.xz).max(1e-4));
  const turned = vec2(
    way.x.mul(blown.x).sub(way.y.mul(blown.y)),
    way.x.mul(blown.y).add(way.y.mul(blown.x)),
  );
  const at = turned.mul(from).add(0.5);
  const seen = texture(sheet, at).rg.toVar();
  const light = f1(seen.x.div(seen.y.max(0.004)).toVar());
  const dim = mix(rgb(under), rgb(shade), cutAt(light, 0.16).mul(0.55).add(0.45));
  const bright = rgb(lit).mul(pow(near, float(5)).mul(0.5).add(1));
  const tone = mix(dim, bright, cutAt(light, 0.46).mul(0.62).add(cutAt(light, 0.68).mul(0.38)));
  const cover = cutAt(f1(seen.y), 0.42);
  return { sky: f3(mix(sky, tone, cover)), open: f1(cover.oneMinus()) };
}

export function skyDome(
  look: SkyLook,
  sheet: Texture | undefined,
  radius: number,
  sunDisc: boolean,
): Dome {
  const m = new MeshBasicNodeMaterial({ side: BackSide, depthWrite: false, fog: false });
  const d = f3(normalize(positionLocal));
  const s = uniform(new Vector3(...look.sunDir).normalize());
  const blown = uniform(new Vector2(1, 0));
  const h = d.y;
  const near = f1(clamp(dot(d, s), 0, 1));
  const low = mix(rgb(look.lee ?? look.haze), rgb(look.haze), sunward(f1(dot(d, s))));
  const deep = mix(low, rgb(look.mid), smoothstep(0.0, 0.22, h));
  const bare = f3(mix(deep, rgb(look.zenith), smoothstep(0.16, 0.85, h)));
  const { sky, open } =
    sheet && look.clouds
      ? clouded(bare, look, sheet, d, near, f2(blown))
      : { sky: bare, open: f1(float(1)) };
  const glow = pow(near, float(7))
    .mul(0.28)
    .add(pow(near, float(90)).mul(0.6));
  const [from, to] = sunDisc ? [0.9994, 0.9997] : [0.996, 0.999];
  const disc = smoothstep(from, to, near).mul(sunDisc ? open.mul(6) : 24);
  m.colorNode = mix(sky, rgb(look.ground), smoothstep(0.0, -0.12, h))
    .add(
      vec3(...GLARE)
        .mul(glow)
        .mul(open.mul(0.6).add(0.4)),
    )
    .add(vec3(1, 0.93, 0.8).mul(disc));
  m.vertexNode = f4(modelViewProjection).xyww;
  const mesh = new Mesh(new SphereGeometry(radius, 48, 24), m);
  mesh.frustumCulled = false;
  mesh.renderOrder = 10;
  return {
    mesh,
    drift(seconds) {
      const turn = DRIFT.most * Math.sin(seconds * DRIFT.pace);
      blown.value.set(Math.cos(turn), Math.sin(turn));
    },
  };
}

export function environment(
  renderer: WebGPURenderer,
  look: SkyLook,
  sheet?: Texture,
): { texture: Texture; dispose(): void } {
  const s = new Scene();
  s.add(skyDome(look, sheet, 50, false).mesh);
  const g = new PMREMGenerator(renderer);
  const target = drawAhead<CubeRenderTarget>(
    renderer,
    (renderTarget) => g.fromScene(s, 0.02, 0.1, 100, { renderTarget }),
    () => release(s),
  );
  return {
    texture: target.texture,
    dispose: () => {
      target.dispose();
      g.dispose();
    },
  };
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

export const fill = (look: SkyLook): HemisphereLight =>
  new HemisphereLight(look.mid, look.ground, look.ambient);

export const STUDIO: SkyLook = {
  zenith: 0x8fa7a4,
  mid: 0xcfc8ae,
  haze: 0xe8dcbb,
  ground: 0x8d7a5e,
  sun: 0xfff0d2,
  sunPower: 4.2,
  sunDir: [-0.55, 0.62, 0.6],
  ambient: 0.25,
  half: 650,
};
