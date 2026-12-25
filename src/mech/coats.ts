import type { Stage } from "#/tuning/index.ts";
import { MAT, type Palette } from "./build.ts";

type Band = "side" | "sheer" | "boot" | "foot";

const BANDS: readonly Band[] = ["side", "sheer", "boot", "foot"];
const SHIPS: readonly Record<Band, number>[] = [
  { side: 0x3d5468, sheer: 0xd6cab2, boot: 0xd6cab2, foot: 0xa2563f },
  { side: 0xcfc3ab, sheer: 0x4b8482, boot: 0x4b8482, foot: 0x94503c },
  { side: 0xb05e42, sheer: 0x3a3335, boot: 0xd8ccb4, foot: 0x4a3f3c },
  { side: 0x568a85, sheer: 0xd6cab2, boot: 0x3a3335, foot: 0xa2563f },
  { side: 0xc8ab68, sheer: 0x3d5468, boot: 0xd8ccb4, foot: 0x6b4a40 },
  { side: 0x84939a, sheer: 0xa8543e, boot: 0xd6cab2, foot: 0x8f4d3b },
];
const FIRST = 20;

export const coat = (ship: number, band: Band): number =>
  FIRST + ship * BANDS.length + BANDS.indexOf(band);

const LIVERIES: Palette = Object.fromEntries(
  SHIPS.flatMap((c, ship) =>
    BANDS.map((band) => [coat(ship, band), { color: c[band], rough: 0.8, metal: 0, rust: 1 }]),
  ),
);

const CRATES = [0x465968, 0xc6bca8, 0x9a6450, 0x628c86, 0xbda674, 0x8a9598, 0x74705a, 0x6d4f45];
const STOWED = 60;
export const CRATE_COATS = CRATES.length;
export const crateCoat = (k: number): number => STOWED + (k % CRATES.length);
const STOWAGE: Palette = Object.fromEntries(
  CRATES.map((color, k) => [crateCoat(k), { color, rough: 0.78, metal: 0, rust: 0.4 }]),
);

export const REEF = {
  tube: 50,
  pale: 51,
  lip: 52,
  brain: 53,
  gloom: 54,
  stalk: 55,
  bud: 56,
  silt: 57,
  plume: 58,
  shell: 59,
} as const;

const CORALS: Palette = Object.fromEntries(
  (
    [
      ["tube", 0xb49a70],
      ["pale", 0xa4b09c],
      ["lip", 0xd8ccb2],
      ["brain", 0x83988e],
      ["gloom", 0x5a5347],
      ["stalk", 0xa5483c],
      ["bud", 0xe6c4b0],
      ["silt", 0xa0a899],
      ["plume", 0xb03a34],
      ["shell", 0xe4d8c6],
    ] as const
  ).map(([name, color]) => [REEF[name], { color, rough: 0.86, metal: 0 }]),
);

export const shipOf = (coat: number): number => Math.floor((coat - FIRST) / BANDS.length);

const PALE = 0x90;
export const isPale = (coat: number): boolean => ((STOWAGE[coat]!.color >> 8) & 255) > PALE;

export const YARD = {
  timber: 80,
  weathered: 81,
  tin: 82,
  net: 83,
  canvas: 84,
  warning: 85,
  glass: 86,
} as const;

const WORKS: Palette = {
  [YARD.timber]: { color: 0x9a8570, rough: 0.92, metal: 0 },
  [YARD.weathered]: { color: 0x75675a, rough: 0.94, metal: 0 },
  [YARD.tin]: { color: 0x6f9391, rough: 0.7, metal: 0.1, rust: 0.7 },
  [YARD.net]: { color: 0x6c8a80, rough: 0.95, metal: 0 },
  [YARD.canvas]: { color: 0xc2b69e, rough: 0.95, metal: 0 },
  [YARD.warning]: { color: 0xac6f56, rough: 0.7, metal: 0, rust: 0.5 },
  [YARD.glass]: { color: 0xf2ead2, rough: 0.2, metal: 0, glow: 0.25 },
};

export const DOCK = {
  wall: 90,
  tide: 91,
  toe: 92,
  coping: 93,
  timber: 94,
  number: 95,
  leak: 96,
  pit: 97,
  sand: 98,
  plinth: 99,
} as const;

const BERTHS: Palette = Object.fromEntries(
  (
    [
      ["wall", 0xb3a793],
      ["tide", 0x87897a],
      ["toe", 0x54554b],
      ["coping", 0xc9bfac],
      ["timber", 0x6d5a4a],
      ["number", 0xe9e2d0],
      ["leak", 0x74543f],
      ["pit", 0x2a2826],
      ["sand", 0xcbb999],
      ["plinth", 0x8d8f8a],
    ] as const
  ).map(([name, color]) => [DOCK[name], { color, rough: 0.9, metal: 0 }]),
);

export const COATS: Palette = { ...LIVERIES, ...STOWAGE, ...CORALS, ...WORKS, ...BERTHS };

const BY_TAG: Record<string, number> = {
  saltstack: MAT.trim,
  windpump: YARD.timber,
  salthouse: YARD.weathered,
  scaffold: YARD.net,
  floodlight: YARD.canvas,
  reef: REEF.tube,
  coral: REEF.stalk,
  gantry: MAT.accent,
  bollard: MAT.second,
  quay: DOCK.wall,
  ramp: DOCK.wall,
};

export function coatsOf(stage: Stage): number[] {
  const ships = stage.solids.filter((s) => s.tag === "hull");
  return stage.solids.map((s, i) => {
    if (s.tag === "container") return crateCoat(i * 5 + (i >> 1));
    return s.tag === "hull"
      ? coat(ships.indexOf(s) % SHIPS.length, "side")
      : (BY_TAG[s.tag] ?? MAT.main);
  });
}
