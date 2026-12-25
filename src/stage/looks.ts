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
  [MAT.edge]: { color: 0xbab2a4, rough: 0.6, metal: 0.4 },
  [MAT.eye]: { color: 0xffc060, rough: 0.4, metal: 0, glow: 1 },
  [MAT.heat]: { color: 0x2a2320, rough: 0.6, metal: 0.4, glow: 0 },
});

export const LOOKS: Record<string, StageLook> = {
  saltpan: {
    sky: {
      zenith: 0x2f7f9c,
      mid: 0x86c0c6,
      haze: 0xf4e6d0,
      ground: 0xc9bcad,
      sun: 0xfff1da,
      sunPower: 4.6,
      sunDir: [-0.62, 0.55, 0.5],
      ambient: 0.4,
      half: 480,
      clouds: { lit: 0xfff6e6, shade: 0x86b2c8, under: 0xa3a9b8 },
    },
    soil: {
      kind: "crust",
      low: 0xa59c93,
      high: 0xc9c2b8,
      patch: 0xb39a8a,
      relief: 0.75,
      brine: [0x1f949c, 0xcc9a52, 0xd97a90],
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
      zenith: 0x5b7fae,
      mid: 0xb7b3c4,
      haze: 0xf4dcc2,
      ground: 0x9a9490,
      sun: 0xffe6c6,
      sunPower: 5.2,
      sunDir: [0.72, 0.5, 0.38],
      ambient: 0.6,
      half: 480,
      clouds: { lit: 0xffe9cf, shade: 0xa9a3bf, under: 0x9c93ad },
    },
    soil: {
      kind: "slab",
      low: 0x878d94,
      high: 0xb4b9be,
      patch: 0x978d84,
      hull: 0x9a4a34,
      older: 0x3f7273,
      sand: 0xcfbfa4,
      algae: 0x8b9378,
      water: 0x7d9498,
      line: 0xe0b045,
      walk: 0x5f8f88,
      rust: 0xb0664a,
      relief: 0.6,
    },
    shade: [0.36, 0.4, 0.5],
    dust: 0xc9bfb0,
    palette: paint({
      main: 0xbdb9b0,
      second: 0x55898a,
      accent: 0xb0735a,
      frame: 0x6e6a6b,
      trim: 0xe0b95a,
      rust: 1,
    }),
  },
  whalefall: {
    sky: {
      zenith: 0x3f7480,
      mid: 0x9cc6c4,
      haze: 0xf0e7d3,
      ground: 0x8a8272,
      sun: 0xfff0d8,
      sunPower: 5.4,
      sunDir: [-0.55, 0.48, -0.5],
      ambient: 0.42,
      half: 480,
      clouds: { lit: 0xfff5e0, shade: 0x86b0b4, under: 0x7f9aa0 },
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
      foul: 0x3a3b36,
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
};

export const huesOf = (stage: Stage): number[] =>
  coatsOf(stage).map((coat) => LOOKS[stage.id]!.palette[coat]!.color);

export const linear = (hex: number): [number, number, number] => {
  const c = new Color(hex);
  return [c.r, c.g, c.b];
};
