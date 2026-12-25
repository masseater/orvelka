import { MAT, type Palette } from "../mech/build.ts";
import type { Stage } from "../sim/stage.ts";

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

export const coat = (ship: number, band: Band): number => FIRST + ship * BANDS.length + BANDS.indexOf(band);

export const LIVERIES: Palette = Object.fromEntries(SHIPS.flatMap((c, ship) => BANDS.map((band) => [coat(ship, band), { color: c[band], rough: 0.8, metal: 0, rust: 1 }])));

export const shipOf = (coat: number): number => Math.floor((coat - FIRST) / BANDS.length);

const BY_TAG: Record<string, number> = { saltstack: MAT.trim, reef: MAT.trim, gantry: MAT.accent, bollard: MAT.second };

export function coatsOf(stage: Stage): number[] {
  const ships = stage.solids.filter((s) => s.tag === "hull");
  return stage.solids.map((s, i) => {
    const ship = s.tag === "hull" ? ships.indexOf(s) : s.tag === "container" ? i * 5 + (i >> 1) : -1;
    return ship < 0 ? BY_TAG[s.tag] ?? MAT.main : coat(ship % SHIPS.length, "side");
  });
}
