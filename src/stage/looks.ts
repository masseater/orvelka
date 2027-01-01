import { Color } from "three/webgpu";
import { COATS, MAT, coatsOf, type Palette } from "#/mech/index.ts";
import type { SkyLook } from "#/render/index.ts";
import type { Stage } from "#/tuning/index.ts";
import { accent, brass, deep, frame, main, mark, rubber, second, steel, trim } from "./props.ts";
import type { SoilLook } from "./lay.ts";

export interface StageLook {
  sky: SkyLook;
  soil: SoilLook;
  shade: [number, number, number];
  palette: Palette;
  dust: number;
}

const paint = (c: Record<string, number>): Palette => ({
  ...COATS,
  [main]: { color: c["main"]!, rough: 0.86, metal: 0, rust: c["rust"]! },
  [second]: { color: c["second"]!, rough: 0.84, metal: 0, rust: c["rust"]! },
  [accent]: { color: c["accent"]!, rough: 0.7, metal: 0, rust: c["rust"]! * 0.8 },
  [frame]: { color: c["frame"]!, rough: 0.8, metal: 0.2 },
  [steel]: { color: 0x7c756c, rough: 0.55, metal: 0.6 },
  [rubber]: { color: 0x25211f, rough: 0.9, metal: 0 },
  [trim]: { color: c["trim"]!, rough: 0.8, metal: 0 },
  [brass]: { color: 0xa9864a, rough: 0.5, metal: 0.6 },
  [mark]: { color: 0xe6dfcd, rough: 0.8, metal: 0 },
  [deep]: { color: 0x5b4c45, rough: 0.95, metal: 0 },
  [MAT.gun]: { color: 0x4a4642, rough: 0.7, metal: 0.4 },
  [MAT.edge]: { color: 0x5d4c43, rough: 0.8, metal: 0.2, rust: c["rust"]! },
  [MAT.eye]: { color: 0xffc060, rough: 0.4, metal: 0, glow: 1 },
  [MAT.heat]: { color: 0x2a2320, rough: 0.6, metal: 0.4, glow: 0 },
});

export const LOOKS: Record<string, StageLook> = {
  saltpan: {
    sky: {
      zenith: 0x1f74a8,
      mid: 0x7cc4d8,
      haze: 0xf6efdf,
      lee: 0xd2e3ea,
      ground: 0xc9c0b4,
      sun: 0xfff6e6,
      sunPower: 4.2,
      sunDir: [-0.52, 0.74, 0.4],
      ambient: 0.4,
      half: 560,
      clouds: { lit: 0xffffff, shade: 0xb4d4e4, under: 0x7298be },
    },
    soil: {
      kind: "crust",
      low: 0xa59c93,
      high: 0xc9c2b8,
      patch: 0xb39a8a,
      relief: 1.05,
      brine: [0x1f949c, 0xcc9a52, 0xeec0e0],
      salt: 0xe4dcd0,
      road: 0x8f8274,
      rust: 0xb0664a,
    },
    shade: [0.34, 0.4, 0.5],
    dust: 0xe5dfd4,
    palette: {
      ...paint({
        main: 0xb0664a,
        second: 0x5c8f92,
        accent: 0xd9a648,
        frame: 0x6d5a50,
        trim: 0xe8ddd0,
        rust: 1,
      }),
      [trim]: { color: 0xd3d2cc, rough: 0.2, metal: 0, clear: 1 },
      [MAT.heat]: { color: 0xd8c6a8, rough: 0.16, metal: 0, clear: 1 },
    },
  },
  drydock: {
    sky: {
      zenith: 0x3f74a6,
      mid: 0x9db2cc,
      haze: 0xffd6a6,
      lee: 0xb2c3dc,
      ground: 0x8f8c96,
      sun: 0xffd6a8,
      sunPower: 8,
      sunDir: [0.8, 0.35, 0.45],
      ambient: 0.8,
      half: 600,
      clouds: { lit: 0xffe9c6, shade: 0xc4afae, under: 0x73849f },
    },
    soil: {
      kind: "slab",
      low: 0x7d8a9c,
      high: 0xa9b7c8,
      patch: 0x8e8c8c,
      hull: 0xeee8da,
      older: 0x3f7273,
      sand: 0xcfbfa4,
      algae: 0x8b9378,
      water: 0x7d9498,
      line: 0xe0b045,
      walk: 0x5f8f88,
      rust: 0xb0664a,
      relief: 0.6,
    },
    shade: [0.32, 0.4, 0.58],
    dust: 0xc9bfb0,
    palette: paint({
      main: 0xbdb9b0,
      second: 0x55898a,
      accent: 0xd0702a,
      frame: 0x6e6a6b,
      trim: 0xe0b95a,
      rust: 1,
    }),
  },
  whalefall: {
    sky: {
      zenith: 0x12586e,
      mid: 0x5aa3ab,
      haze: 0xd8e6cc,
      lee: 0x8ec0c6,
      ground: 0x6f8280,
      sun: 0xffe4b6,
      sunPower: 6.6,
      sunDir: [-0.62, 0.5, -0.5],
      ambient: 0.7,
      half: 480,
      clouds: { lit: 0xf2fbec, shade: 0x86bcc0, under: 0x3f7f8e },
    },
    soil: {
      kind: "silt",
      low: 0x7f8482,
      high: 0xb3b4ad,
      clay: 0x7b7468,
      beds: [
        [2.6, 0.7, 0x5c6460],
        [5.2, 0.35, 0xc9c0aa],
        [7.6, 1.2, 0x99826d],
        [10.8, 0.4, 0x5c6460],
        [13.4, 1.3, 0x93897a],
        [16.6, 0.8, 0x99826d],
        [19.4, 0.4, 0xc9c0aa],
      ],
      drift: 0xbdb9a4,
      foul: 0x50534c,
      mould: 0xd9d8c6,
      creek: 0x5a6660,
      pool: 0x5f8583,
      relief: 0.6,
    },
    shade: [0.34, 0.42, 0.46],
    dust: 0xdcd3bd,
    palette: {
      ...paint({
        main: 0xf6efdf,
        second: 0xdfd3bd,
        accent: 0xc08a72,
        frame: 0x9c8d76,
        trim: 0xb0826e,
        rust: 0,
      }),
      [MAT.heat]: { color: 0xa66048, rough: 0.8, metal: 0.1 },
    },
  },
  grid: {
    sky: {
      zenith: 0x242c38,
      mid: 0x3b4657,
      haze: 0x505d70,
      lee: 0x434f62,
      ground: 0x242a34,
      sun: 0xfff5e4,
      sunPower: 4.8,
      sunDir: [-0.52, 0.72, 0.45],
      ambient: 0.46,
      half: 600,
    },
    soil: {
      kind: "slab",
      low: 0x2e3541,
      high: 0x353d4b,
      patch: 0x303744,
      hull: 0x454f60,
      older: 0x353d4b,
      sand: 0x353d4b,
      algae: 0x353d4b,
      water: 0x353d4b,
      line: 0xffd21f,
      walk: 0x3b4454,
      rust: 0x4a5466,
      relief: 0,
    },
    shade: [0.34, 0.39, 0.48],
    dust: 0xc8cfd8,
    palette: paint({
      main: 0x7c8796,
      second: 0x4a5565,
      accent: 0xffd21f,
      frame: 0x333b48,
      trim: 0xd8dde4,
      rust: 0,
    }),
  },
};

export const huesOf = (stage: Stage): number[] =>
  coatsOf(stage).map((coat) => LOOKS[stage.id]!.palette[coat]!.color);

export const linear = (hex: number): [number, number, number] => {
  const c = new Color(hex);
  return [c.r, c.g, c.b];
};
