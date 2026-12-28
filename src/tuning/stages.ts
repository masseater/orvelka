import { PI, atan2, len2 } from "#/math.ts";

export type Solid =
  | {
      t: "box";
      x: number;
      z: number;
      hx: number;
      hz: number;
      yaw: number;
      y0: number;
      y1: number;
      tag: string;
      hp?: number;
    }
  | { t: "cyl"; x: number; z: number; r: number; y0: number; y1: number; tag: string; hp?: number }
  | {
      t: "ramp";
      x: number;
      z: number;
      hx: number;
      hz: number;
      yaw: number;
      h0: number;
      h1: number;
      tag: string;
    }
  | { t: "hill"; x: number; z: number; r: number; h: number; tag: string };

export interface Stage {
  id: string;
  name: string;
  kana: string;
  half: number;
  solids: Solid[];
  spawns: [number, number, number][];
  training?: boolean;
}

export const FIELD = { half: 440, apart: 26, back: 170 };

const BREAKS_AT: Readonly<Record<string, number>> = {
  saltstack: 180,
  container: 260,
  rib: 110,
  reef: 150,
  windpump: 90,
  salthouse: 150,
  scaffold: 100,
  floodlight: 90,
  coral: 60,
};
const strength = (tag: string): { hp?: number } =>
  tag in BREAKS_AT ? { hp: BREAKS_AT[tag]! } : {};
const box = (
  tag: string,
  x: number,
  z: number,
  hx: number,
  hz: number,
  y1: number,
  yaw = 0,
  y0 = 0,
): Solid => ({ t: "box", tag, x, z, hx, hz, y1, yaw, y0, ...strength(tag) });
const cyl = (tag: string, x: number, z: number, r: number, y1: number, y0 = 0): Solid => ({
  t: "cyl",
  tag,
  x,
  z,
  r,
  y1,
  y0,
  ...strength(tag),
});
const ramp = (
  tag: string,
  x: number,
  z: number,
  hx: number,
  hz: number,
  h0: number,
  h1: number,
  yaw = 0,
): Solid => ({ t: "ramp", tag, x, z, hx, hz, h0, h1, yaw });
const hill = (tag: string, x: number, z: number, r: number, h: number): Solid => ({
  t: "hill",
  tag,
  x,
  z,
  r,
  h,
});

const mirrored = (s: Solid): Solid =>
  "yaw" in s ? { ...s, z: -s.z, yaw: PI - s.yaw } : { ...s, z: -s.z };
const turned = (s: Solid): Solid =>
  "yaw" in s ? { ...s, x: -s.x, z: -s.z, yaw: s.yaw + PI } : { ...s, x: -s.x, z: -s.z };
const both = (other: (s: Solid) => Solid, list: Solid[]): Solid[] =>
  list.flatMap((s) => [s, other(s)]);

const field = (id: string, name: string, kana: string, solids: Solid[]): Stage => ({
  id,
  name,
  kana,
  solids,
  half: FIELD.half,
  spawns: [
    [-FIELD.apart, FIELD.back, PI],
    [FIELD.apart, FIELD.back, PI],
    [-FIELD.apart, -FIELD.back, 0],
    [FIELD.apart, -FIELD.back, 0],
  ],
});

const SHIP = { deck: 45.3, saloon: 52.9, cabins: 61.6, bridge: 80 };
const ship = (x: number, z: number): Solid[] => [
  box("ship.stern", x, z - 84, 24, 66, SHIP.deck),
  box("ship.house", x, z - 136.75, 11, 9.75, 58.2, 0, SHIP.deck),
  box("ship.funnel", x, z - 138.2, 4.8, 6.8, 92.2, 0, SHIP.cabins),
  box("ship.house", x, z - 106, 22, 24.2, SHIP.saloon, 0, SHIP.deck),
  box("ship.house", x, z - 106, 20, 20.2, SHIP.cabins, 0, SHIP.saloon),
  box("ship.house", x, z - 106, 16.2, 12.9, SHIP.bridge, 0, SHIP.cabins),
  box("ship.house", x, z - 77.8, 12, 4, 49, 0, SHIP.deck),
  box("ship.bow", x, z + 52, 24, 26, 46),
  box("ship.bow", x, z + 90, 20, 12, 48.8),
  box("ship.bow", x, z + 115, 13, 13, 51.9),
  box("ship.bow", x, z + 137, 6, 9, 55),
];

const beam = (x: number, z: number, y: number): Solid =>
  box("beam", 0, 0, 3, len2(x, z) + 30, y + 7, atan2(x, z), y);

export const STAGES: readonly Stage[] = [
  field("saltpan", "SALTPAN", "塩の原", [
    ...ship(222, -4),
    box("deck", 0, 0, 22, 10, 7.5, 0.18),
    box("deck", 156, 0, 12, 20, 7.5),
    box("deck", 322, 0, 16, 12, 7.5),
    cyl("saltstack", -164, 0, 12, 32),
    cyl("saltstack", -376, 0, 14, 38),
    ...both(mirrored, [
      box("hull", -98, 104, 13, 40, 24, 0.5),
      box("hull", -290, 62, 12, 34, 20, -0.3),
      box("hull", -150, 334, 11, 30, 18, -0.9),
      cyl("saltstack", 74, 90, 9, 22),
      cyl("saltstack", -214, 154, 10, 28),
      cyl("saltstack", 62, 264, 10, 28),
      cyl("saltstack", 304, 236, 12, 34),
      cyl("saltstack", 338, 86, 10, 30),
      cyl("windpump", -30, 92, 3.4, 42),
      cyl("windpump", 134, 168, 3.4, 42),
      cyl("windpump", -226, 38, 3.4, 42),
      box("salthouse", 34, 52, 10, 7, 13, 0.4),
      box("salthouse", -152, 226, 10, 7, 13, -0.5),
      hill("dune", -350, 220, 96, 16),
      hill("dune", -56, 304, 100, 15),
      hill("dune", 176, 336, 92, 14),
    ]),
  ]),
  field("drydock", "DRYDOCK", "空の船渠", [
    box("block", 0, 0, 6, 6, 6.5, 0.78),
    beam(78, 16, 58),
    ...both(turned, [
      box("quay", -236, 56, 104, 150, 15),
      ramp("ramp", -236, -124, 36, 30, 0, 15),
      ramp("ramp", -106, 120, 26, 26, 15, 0, PI / 2),
      box("gantry", -78, -16, 4.5, 4.5, 58),
      box("block", -26, 62, 7, 13, 11),
      box("block", 34, 126, 7, 13, 11),
      box("block", -36, 210, 7, 13, 11),
      box("container", -272, 132, 18, 8, 29, 0.2, 15),
      box("container", -178, 18, 8, 18, 28, 0.1, 15),
      box("container", -300, -18, 16, 7, 43, -0.15, 15),
      cyl("bollard", -143, -62, 5, 21, 15),
      cyl("bollard", -143, 44, 5, 21, 15),
      cyl("bollard", -143, 172, 5, 21, 15),
      box("container", 98, 262, 20, 8, 13, 0.3),
      box("container", -72, 306, 9, 20, 26, 0.12),
      box("container", -204, 292, 20, 9, 26, 0.4),
      box("container", 32, 386, 24, 8, 13, -0.06),
      box("container", 190, 340, 22, 9, 13, -0.24),
      box("container", 318, 262, 9, 22, 26, -0.1),
      box("container", -394, 44, 8, 20, 26, 0.06),
      box("scaffold", -98, -84, 3.5, 10, 27, 0.12),
      box("scaffold", 66, 198, 10, 3.5, 27, 0.35),
      box("scaffold", 46, 52, 3.5, 10, 27, -0.5),
      cyl("floodlight", -58, 116, 2.6, 54),
      cyl("floodlight", -198, 98, 2.6, 66, 15),
    ]),
  ]),
  field("whalefall", "WHALEFALL", "鯨の丘", [
    hill("mound", 0, 0, 160, 22),
    hill("mound", 344, 0, 104, 20),
    hill("mound", -356, 0, 100, 18),
    box("skull", 140, 0, 20, 25, 31, -PI / 2),
    box("vertebra", -108, 0, 9, 11, 19, PI / 2),
    box("vertebra", -143, 0, 8, 10, 14, PI / 2),
    box("vertebra", -175, 0, 7, 9, 11.5, PI / 2),
    box("vertebra", -204, 0, 6, 8, 9.5, PI / 2),
    ...both(mirrored, [
      ...[-72, -48, -24, 0, 24, 48, 72].map((x) =>
        cyl("rib", x, 34 - Math.abs(x) * 0.06, 3.9 - Math.abs(x) * 0.005, 66 - Math.abs(x) * 0.14),
      ),
      hill("mound", 178, 176, 122, 28),
      hill("mound", -196, 170, 112, 24),
      hill("mound", 12, 304, 112, 15),
      hill("mound", 332, 300, 92, 16),
      hill("mound", -338, 312, 100, 17),
      box("vertebra", -92, 126, 10, 13, 16, 0.6),
      box("vertebra", 92, 108, 9, 12, 15, -0.5),
      box("vertebra", -28, 232, 9, 12, 15, 1.2),
      box("skull", -300, 112, 14, 18, 19, 0.7),
      cyl("reef", 72, 196, 8, 22),
      cyl("reef", -156, 276, 10, 26),
      cyl("reef", 262, 74, 9, 28),
      cyl("reef", 236, 262, 11, 32),
      cyl("reef", -388, 176, 10, 28),
      cyl("coral", -120, 60, 2.8, 32),
      cyl("coral", -136, 72, 3.2, 38),
      cyl("coral", -118, 82, 2.6, 28),
      cyl("coral", 128, 62, 3, 36),
      cyl("coral", 142, 76, 3.4, 42),
      cyl("coral", 124, 84, 2.8, 34),
    ]),
  ]),
  { ...field("grid", "TEST ARENA", "テストアリーナ", []), training: true },
];

export const BATTLE_STAGES = STAGES.map((s, i) => (s.training ? -1 : i)).filter((i) => i >= 0);
