import { uniform } from "three/tsl";
import { Color } from "three/webgpu";

export interface Team {
  readonly shot: number;
  readonly edge: number;
  readonly veil: number;
  readonly trim: number;
}
type Pair = readonly [own: Team, foe: Team];

const PAIRS: readonly Pair[] = [
  [
    { shot: 0x12c2ea, edge: 0x23c4ea, veil: 0x7fdcf2, trim: 0x8f8f80 },
    { shot: 0xff2347, edge: 0xff2f52, veil: 0xff6a92, trim: 0x7c2c42 },
  ],
  [
    { shot: 0x2a72ff, edge: 0x4a8dff, veil: 0x9cc0ff, trim: 0x8f8f80 },
    { shot: 0xff8a12, edge: 0xff9a1f, veil: 0xffc684, trim: 0x86501c },
  ],
  [
    { shot: 0x10d8c6, edge: 0x19e0d0, veil: 0x8cf0e6, trim: 0x8f8f80 },
    { shot: 0xff38c4, edge: 0xff4fd0, veil: 0xff9ae6, trim: 0x7c2c6c },
  ],
];

export const TEAM: [own: Team, foe: Team] = [...PAIRS[0]!];
export const GHOST = uniform(new Color(TEAM[1].veil));

export function dye(pair: number): void {
  TEAM.splice(0, 2, ...PAIRS[pair]!);
  GHOST.value.set(TEAM[1].veil);
}
