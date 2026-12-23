import type { BufferGeometry } from "three/webgpu";
import { Builder, MAT, type Palette } from "./build.ts";
import { bell, merge, rod } from "./kit.ts";
import { type Poly, type V2, hull, lathe, slab, tube } from "./poly.ts";
import { FENDER_PAINT } from "./fender.ts";
import { FID_PAINT } from "./fid.ts";
import { FRESNEL_PAINT } from "./fresnel.ts";
import { HARPOON_PAINT, spear } from "./harpoon.ts";
import { read } from "./index.ts";
import { LIMPET_PAINT } from "./limpet.ts";
import { scatter } from "./pack.ts";
import { SEXTANT_PAINT, dart } from "./sextant.ts";

const { main, second, accent, frame, steel, rubber, trim, brass, mark, deep, eye, heat } = MAT;

const PAINT: Palette = {
  [main]: { color: 0x59605a, rough: 0.7, metal: 0 }, [second]: { color: 0xd9d2c0, rough: 0.7, metal: 0 }, [accent]: { color: 0xe39a1c, rough: 0.6, metal: 0 },
  [frame]: { color: 0x3a3634, rough: 0.6, metal: 0.5 }, [steel]: { color: 0x9a948b, rough: 0.42, metal: 0.8 }, [rubber]: { color: 0x211e1d, rough: 0.9, metal: 0 },
  [trim]: { color: 0x8c2f3c, rough: 0.7, metal: 0 }, [brass]: { color: 0xb8914e, rough: 0.38, metal: 0.85 }, [mark]: { color: 0xeee6d2, rough: 0.8, metal: 0 },
  [deep]: { color: 0x181414, rough: 0.9, metal: 0.2 }, [MAT.gun]: { color: 0x4c4a49, rough: 0.5, metal: 0.6 }, [MAT.edge]: { color: 0xcfc9bd, rough: 0.3, metal: 0.8 },
  [eye]: { color: 0xffb040, rough: 0.3, metal: 0, glow: 1 }, [heat]: { color: 0x2a2320, rough: 0.6, metal: 0.4, glow: 1.8 },
};

const HALYARD_PAINT: Palette = {
  ...PAINT, [main]: { color: 0xe6dfd0, rough: 0.33, metal: 0 }, [accent]: { color: 0xb9301d, rough: 0.26, metal: 0 }, [frame]: { color: 0x2f2e35, rough: 0.5, metal: 0.55 },
};

function make(name: string, seed: number, list: { p: Poly; b?: number }[], palette: Palette = PAINT): BufferGeometry {
  const b = new Builder(name, palette, seed);
  b.joint("root", null, [0, 0, 0]);
  for (const q of list) b.armor("root", q.p, { bevel: q.b ?? 0.03 });
  const g = b.geometry();
  g.deleteAttribute("skinIndex");
  g.deleteAttribute("skinWeight");
  return g;
}

const torus = (R: number, r: number, n: number, m: number): Poly => {
  const p = lathe(Array.from({ length: m + 1 }, (_, i): V2 => [R + Math.cos((i / m) * Math.PI * 2) * r, Math.sin((i / m) * Math.PI * 2) * r]), n, main, "y", [false, false]);
  p.faces.forEach((f, i) => {
    if (Math.floor(((i % n) + 1) / (n / 8)) % 2) f.mat = second;
  });
  return p;
};

const MAKERS: Record<string, () => BufferGeometry> = {
  shell: () => make("shell", 1, [
    { p: lathe([[0.42, -1.1], [0.46, -1.0], [0.46, 0.3], [0.4, 0.7], [0.24, 1.25], [0.06, 1.55]], 16, brass, "z").seam([0, 0, -0.5], [0, 0, 1], 0.14, accent), b: 0.01 },
  ]),
  bolt: () => make("bolt", 2, [
    { p: lathe([[0.6, -1.9], [0.72, -1.75], [0.72, 0.6], [0.6, 1.3], [0.34, 2.1], [0.08, 2.5]], 18, main, "z").seam([0, 0, -0.9], [0, 0, 1], 0.3, accent).seam([0, 0, 0.4], [0, 0, 1], 0.12, steel), b: 0.01 },
  ]),
  missile: () => make("missile", 3, [
    { p: lathe([[0.36, -1.7], [0.44, -1.6], [0.44, 0.9], [0.3, 1.5], [0.06, 1.95]], 14, second, "z").seam([0, 0, 0.6], [0, 0, 1], 0.24, trim), b: 0.01 },
    { p: merge(...[0, 1, 2, 3].map((i) => slab([[-1.7, 0.4], [-0.7, 0.4], [-1.3, 1.05], [-1.8, 1.05]], 0.09, main).turn(0, 0, (i * Math.PI) / 2 + 0.78))) },
    { p: bell(0.36, 0.5, frame, 14).turn(Math.PI / 2, 0, 0).move(0, 0, -1.5), b: 0.01 },
  ]),
  lob: () => make("lob", 4, [
    { p: lathe([[0.1, -1.5], [0.72, -1.2], [1.12, -0.5], [1.12, 0.5], [0.72, 1.2], [0.1, 1.5]], 14, main, "z").seam([0, 0, 0], [0, 0, 1], 0.36, accent), b: 0.02 },
    { p: merge(...[0, 1, 2].map((i) => tube([[0, 1.0, -1.0], [0, 1.45, 0], [0, 1.0, 1.0]], 0.1, steel, 8).turn(0, 0, (i * Math.PI * 2) / 3))) },
  ]),
  mine: () => {
    const body = lathe([[0.2, -1.5], [0.95, -1.25], [1.5, -0.55], [1.62, 0], [1.5, 0.55], [0.95, 1.25], [0.2, 1.5]], 16, trim, "y").seam([0, 0, 0], [0, 1, 0], 0.4, mark);
    const horns: Poly[] = [];
    for (let i = 0; i < 6; i++) horns.push(lathe([[0.26, 1.3], [0.26, 1.8], [0.14, 1.9], [0.14, 2.15]], 10, steel, "z").turn(-0.5 + (i % 2) * 1.0, (i * Math.PI) / 3, 0));
    return make("mine", 5, [{ p: body, b: 0.03 }, { p: merge(...horns), b: 0.015 }, { p: merge(rod([0, 1.4, 0], [0, 2.4, 0], 0.16, frame), lathe([[0.3, 2.4], [0.36, 2.5], [0.36, 2.8], [0.2, 2.95]], 12, eye, "y")), b: 0.015 }]);
  },
  hook: () => {
    const arm: V2[] = [[2.2, -0.2], [2.2, 0.3], [0.9, 0.55], [-0.2, 1.7], [-0.9, 1.9], [-0.35, 1.1], [0.2, 0.2], [0.5, -0.2]];
    return make("hook", 6, [
      { p: merge(...[0, 1, 2].map((i) => slab(arm, 0.42, steel, { inset: 0.12 }).turn(0, 0, (i * Math.PI * 2) / 3))) },
      { p: lathe([[0.34, -0.9], [0.44, -0.8], [0.44, 1.9], [0.3, 2.3], [0.08, 2.7]], 12, accent, "z"), b: 0.015 },
    ]);
  },
  fin: () => {
    const sail = slab([[-2.6, -0.4], [-1.6, 0.9], [1.4, 0.55], [3.4, 0], [1.0, -0.6], [-1.8, -1.3]], 0.3, main, { axis: "y", inset: 0.12 });
    sail.panel(sail.pick([0, 1, 0]), 0.2, 0.06, 0.04, accent);
    return make("fin", 8, [{ p: sail }, { p: hull([{ y: -0.28, w: 0.5, d: 2.6, c: 0.16 }, { y: 0.3, w: 0.34, d: 2.2, c: 0.12 }], frame) }, { p: bell(0.24, 0.4, frame, 12).turn(Math.PI / 2, 0, 0).move(0, 0, -1.4), b: 0.01 }], HALYARD_PAINT);
  },
  wall: () => {
    const plates: { p: Poly; b?: number }[] = [];
    for (let i = -2; i <= 2; i++) {
      const top = 19.5 - Math.abs(i) * 1.3;
      const q = slab([[-1.75, -1], [1.75, -1], [1.75, top - 1], [0.9, top], [-0.9, top], [-1.75, top - 1]], 1.1, i % 2 ? main : second, { axis: "z", inset: 0.3, shoulder: 0.25 });
      for (const f of [q.pick([0, 0, 1]), q.pick([0, 0, -1])]) for (const s of q.strips(f, [0, 1, 0], 4)) q.panel(s, 0.32, 0.12, 0.05);
      plates.push({ p: q.move(i * 3.62, 0, 0), b: 0.06 });
    }
    plates.push({ p: merge(...[4.2, 12.4].map((y) => hull([{ y: y - 0.55, w: 18.4, d: 2, c: 0.3 }, { y: y + 0.55, w: 18.4, d: 2, c: 0.3 }], frame).seam([0, y, 0], [0, 1, 0], 0.4, accent))), b: 0.05 });
    plates.push({ p: merge(...[-7.4, 7.4].flatMap((x) => [rod([x, 9, 0], [x * 0.94, 0, 5.4], 0.42, steel), rod([x, 9, 0], [x * 0.94, 0, -5.4], 0.42, steel)])) });
    return make("wall", 9, plates);
  },
  lens: () => {
    const hoop = lathe([[2.9, -0.2], [3.4, -0.2], [3.4, 0.2], [2.9, 0.2], [2.9, -0.2]], 40, main, "z", [false, false]);
    const glass = merge(...[2.8, 2.24, 1.68].map((r) => lathe([[r, -0.08], [r, 0.08], [r - 0.48, 0.28], [r - 0.5, 0.02], [r - 0.5, -0.08], [r, -0.08]], 36, MAT.edge, "z", [false, false])));
    return make("lens", 11, [
      { p: hoop }, { p: glass, b: 0.008 }, { p: lathe([[1.1, -0.1], [1.1, 0.1], [0.8, 0.34], [0.4, 0.46], [0.02, 0.5]], 28, eye, "z"), b: 0.008 },
      { p: merge(...[0, 2.094, 4.189].map((a) => hull([{ y: 3.3, w: 0.8, d: 0.7, c: 0.16 }, { y: 4.2, w: 0.5, d: 0.5, c: 0.12 }], accent).turn(0, 0, a))) },
      { p: bell(0.3, 0.6, frame, 12).move(0, -3.2, 0), b: 0.01 },
    ], FRESNEL_PAINT);
  },
  dart: () => make("dart", 12, [{ p: dart() }, { p: merge(rod([0, 0, 1.5], [0, 0, 2.7], 0.14, steel), lathe([[0.2, 2.4], [0.2, 2.8], [0.1, 2.84]], 10, MAT.gun, "z")), b: 0.01 }], SEXTANT_PAINT),
  needle: () => make("needle", 13, [
    { p: lathe([[0.05, -2.2], [0.2, -1.9], [0.22, -1.1], [0.13, -0.8], [0.13, 1.0], [0.02, 2.6]], 12, MAT.edge, "z"), b: 0.006 },
    { p: merge(lathe([[0.14, -1.7], [0.3, -1.64], [0.3, -1.3], [0.14, -1.24]], 12, accent, "z"), tube([[0, 0.2, -1.5], [0.2, 0.5, -2.6], [-0.2, 0.1, -3.6], [0.1, 0.3, -4.6]], 0.08, brass, 6)), b: 0.006 },
  ], FID_PAINT),
  spear: () => make("spear", 14, spear().map((p) => ({ p: p.move(0, 0, -4), b: 0.015 })), HARPOON_PAINT),
  buoy: () => make("buoy", 15, [
    { p: torus(1.36, 0.56, 32, 12), b: 0.01 },
    { p: merge(...[0.39, 1.96, 3.53, 5.1].map((a) => tube([0, 0.4, 1.1, 1.5].map((k, i): [number, number, number] => [Math.cos(a + k) * (i % 3 ? 2.12 : 1.9), 0, Math.sin(a + k) * (i % 3 ? 2.12 : 1.9)]), 0.07, brass, 6))), b: 0.008 },
  ], FENDER_PAINT),
  barnacle: () => {
    const cone = lathe([[1.9, 0], [2.0, 0.2], [1.6, 0.9], [1.0, 1.7], [0.5, 2.2]], 16, main, "y").seam([0, 0.5, 0], [0, 1, 0], 0.2, second);
    const legs = merge(...[0, 1, 2, 3, 4, 5].map((i) => hull([{ y: 0, w: 0.3, d: 0.8, z: 2.0, c: 0.08 }, { y: 0.5, w: 0.3, d: 1.1, z: 1.6, c: 0.08 }], accent).turn(0, (i * Math.PI) / 3 + 0.52, 0)));
    return make("barnacle", 16, [{ p: cone }, { p: legs }, { p: lathe([[0.5, 2.1], [0.56, 2.3], [0.4, 2.7], [0.02, 2.8]], 12, eye, "y"), b: 0.01 }, { p: rod([0, 1.4, 0.6], [0, 1.6, 2.6], 0.26, frame, 10), b: 0.01 }], LIMPET_PAINT);
  },
  drone: () => {
    const body = slab([[-2.2, -0.5], [-1.9, 0.6], [1.0, 0.7], [2.9, 0.1], [2.2, -0.6]], 1.9, second, { inset: 0.5, shoulder: 0.5 });
    body.panel(body.pick([0, 1, 0]), 0.24, 0.08, 0.04, accent);
    return make("drone", 10, [
      { p: body, b: 0.05 },
      { p: merge(...[1, -1].map((s) => slab([[-1.4, -0.2], [0.8, -0.1], [0.2, 0.2], [-1.4, 0.24]], 1.7, main, { inset: 0.2 }).turn(0, 0, s * 0.35).move(s * 1.7, 0.2, 0))) },
      { p: merge(rod([0, -0.8, -0.6], [0, -0.8, 3.6], 0.24, frame), lathe([[0.36, 3.2], [0.36, 3.9], [0.2, 3.95], [0.2, 3.5]], 12, steel, "z").move(0, -0.8, 0)) },
      { p: lathe([[0.01, 0], [0.34, 0.02], [0.3, 0.2], [0.1, 0.3]], 12, eye, "z").move(0, 0.2, 2.3), b: 0.01 },
      { p: merge(...[1, -1].map((s) => bell(0.4, 0.7, frame, 12).turn(0.5, 0, 0).move(s * 2.2, 0.1, -1.0))), b: 0.01 },
    ]);
  },
};

const done: Record<string, BufferGeometry> = {};
let coming: Promise<void> | null = null;
export const stock = (): Promise<void> => (coming ??= read("munition.bin").then(scatter).then((all) => void Object.assign(done, all)).catch((e: unknown) => {
  coming = null;
  throw e;
}));
export const munition = (name: string): BufferGeometry => (done[name] ??= MAKERS[name]!());
