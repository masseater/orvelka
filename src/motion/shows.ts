import { Vector3 } from "three/webgpu";
import { CUT } from "#/lettering/index.ts";
import { ease, play } from "./keyframes.ts";
import { MOTIONS } from "./motions.ts";
import type { Deed, Grip, Hands } from "./perform.ts";
import { armL, armR, type Channel, type Hold, type Part, type Pose, type Style } from "./pose.ts";
import { put } from "./posing.ts";
import {
  FISTS,
  FOREVER,
  at,
  both,
  type Holds,
  type Poses,
  type Rousing,
  type Show,
  type ShowName,
} from "./show-kit.ts";
import { breathe, ready } from "./state-poses.ts";
import { reelAt } from "./winch.ts";

export interface Playing {
  name: ShowName;
  t: number;
}

const LAG: Partial<Record<Channel, number>> = {
  px: 2,
  py: 2,
  pz: 2,
  pitch: 1.6,
  roll: 1.4,
  yaw: 1.6,
  waistX: 1,
  waistY: 1,
  waistZ: 1,
  headX: -1.5,
  headY: 2,
  headZ: -1.5,
  rx: -0.6,
  ry: -0.6,
  rz: -0.6,
  re: -2,
  rw: -3,
  lx: -1,
  ly: -1,
  lz: -1,
  le: -2.6,
  lw: -3.4,
  sail: -3,
  sailUp: -4,
  sailBack: -3,
  pack: 0,
  twirl: 0,
  aimP: -2,
};

export const clickOf = (id: string): number => MOTIONS[id]!.click;

const topple = (p: Poses): Show => {
  const low = p.kneel.py ?? -4;
  return {
    keys: [
      at(0, { py: low * 0.3, pitch: -0.1, chestX: -0.2, headX: -0.24, ...both(0.2, 0.5, -0.5) }),
      at(10, { py: low * 0.42, pitch: 0.08, chestX: 0.2, headX: 0.3, ...both(0.05, 0.4, -0.35) }),
      at(24, p.kneel, {
        py: low * 1.02,
        pitch: 0.16,
        chestX: 0.42,
        headX: 0.5,
        chestZ: 0.06,
        ...both(-0.2, 0.3, -0.3),
      }),
      at(40, p.kneel, {
        py: low * 0.98,
        pitch: 0.12,
        chestX: 0.3,
        headX: 0.34,
        chestZ: 0.1,
        ...armR([-0.3, 0.3, -0.7]),
        ...armL([-0.16, 0.36, -0.3]),
      }),
      at(52, p.kneel, {
        py: low * 1.06,
        pitch: 0.3,
        chestX: 0.56,
        headX: 0.6,
        chestZ: 0.12,
        ...both(-0.3, 0.3, -0.3),
      }),
      at(66, p.kneel, {
        py: low * 1.3,
        pitch: 0.86,
        chestX: 0.66,
        headX: 0.5,
        chestZ: 0.16,
        ...both(-0.5, 0.5, -0.3),
      }),
    ],
    sunk: 4,
  };
};

const ROUSED = CUT.click;

const rouse = (p: Poses, { curl = {}, fling = {}, R, L }: Rousing = {}): Show => {
  const curled: Part = {
    py: -1.1,
    pitch: 0.06,
    waistX: 0.2,
    chestX: 0.42,
    headX: 0.42,
    ...both(-1.05, -0.1, -2.1, 0.45),
    ...FISTS,
    sail: 0.06,
    sailUp: -0.4,
    sailBack: -0.9,
    ...curl,
  };
  const flung: Part = {
    py: -0.5,
    pitch: -0.02,
    waistX: -0.08,
    chestX: -0.24,
    headX: 0.26,
    ...both(0.42, 0.95, -0.75, -0.2),
    ...FISTS,
    sail: 1.15,
    sailUp: 0.7,
    sailBack: 0,
    ...fling,
  };
  const bent = (part: Part, k: number): Part => ({
    ...part,
    py: part.py! - 0.4 * k,
    chestX: part.chestX! + 0.12 * k,
    headX: part.headX! + 0.1 * k,
  });
  const drawn = ([a, b]: readonly [Hold, Hold]): Holds => [
    [0, a],
    [ROUSED - 3, a],
    [ROUSED + 2, b],
  ];
  return {
    brisk: 58,
    firm: [ROUSED - 4, ROUSED + 6],
    keys: [
      at(0, p.stand, curled),
      at(ROUSED - 3, p.stand, bent(curled, 1)),
      at(ROUSED, p.stand, bent(flung, -1), { sail: 1.3 }),
      at(ROUSED + 8, p.stand, flung),
      at(ROUSED + 40, p.stand, bent(flung, 0.6), { py: flung.py! + 0.2 }),
    ],
    ...(R && { armed: [0, FOREVER], R: drawn(R) }),
    ...(L && { L: drawn(L) }),
  };
};

const made = new Map<string, Record<ShowName, Show>>();
const showOf = (id: string, s: Style, name: ShowName): Show => {
  let set = made.get(id);
  if (!set)
    made.set(
      id,
      (set = {
        ...MOTIONS[id]!.shows(s.poses),
        fall: topple(s.poses),
        burst: rouse(s.poses, MOTIONS[id]!.rouse),
      }),
    );
  return set[name];
};

function graspAt(list: Holds, t: number): Grip | null {
  let i = 0;
  while (i < list.length - 1 && t >= list[i + 1]![0]) i++;
  const a = list[i]![1];
  const next = list[i + 1];
  const b = next?.[1] ?? a;
  if (!a || !b) return null;
  const k = next ? ease((t - list[i]![0]) / (next[0] - list[i]![0])) : 0;
  const v = (n: "h" | "d" | "e"): Vector3 => new Vector3(...a[n]).lerp(new Vector3(...b[n]), k);
  return { h: v("h"), d: v("d").normalize(), e: v("e").normalize() };
}

const within = (r: readonly [number, number] | undefined, t: number): boolean =>
  !!r && t >= r[0] && t < r[1];

export function present(p: Pose, hands: Hands, s: Style, id: string, { name, t }: Playing): Deed {
  const show = showOf(id, s, name);
  ready(p, s);
  put(p, s.poses.stand);
  play(p, show.keys, t, (c) => LAG[c] ?? 0);
  breathe(p, t / 60, name === "lose" ? 1.6 : name === "fall" ? 0 : 1);
  show.live?.(p, t);
  if (show.R) hands.R = graspAt(show.R, t);
  if (show.L) hands.L = graspAt(show.L, t);
  if (show.two) hands.two = ease((t - show.two[0]) / 8) * (1 - ease((t - show.two[1]) / 8));
  hands.firm = within(show.firm, t);
  const reel = show.reel && reelAt(show.reel, t);
  return {
    key: `show.${name}`,
    foot: "plant",
    stiff: show.brisk ?? 24,
    arms: show.brisk ?? 24,
    aim: undefined,
    aimK: 0,
    point: false,
    loose: false,
    trail: null,
    armed: within(show.armed, t),
    step: show.step?.find(([, a, b]) => t >= a && t < b)?.[0] ?? 0,
    look: 0,
    sunk: show.sunk ?? 0,
    ...(reel ? { reel } : {}),
  };
}
