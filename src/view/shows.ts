import { Vector3 } from "three/webgpu";
import { CUT } from "./band.ts";
import type { Deed, Grip, Hands } from "./deed.ts";
import { type Key, ease, play } from "./keys.ts";
import { type Channel, type Hold, type Part, type Pose, type Scene, type Style, armL, armR, feet, legs } from "./pose.ts";
import { put } from "./parts.ts";
import { breathe, ready } from "./stance.ts";
import { type Reeling, reelAt } from "./winch.ts";

export type ShowName = "enter" | "win" | "lose" | "fall" | "burst";
export interface Playing {
  name: ShowName;
  t: number;
}

type Grasp = readonly (readonly [at: number, hold: Hold | null])[];
type Poses = Record<Scene, Part>;

interface Show {
  keys: readonly Key[];
  R?: Grasp;
  L?: Grasp;
  two?: readonly [from: number, to: number];
  step?: readonly (readonly [foot: 1 | 2, from: number, to: number])[];
  armed?: readonly [from: number, to: number];
  firm?: readonly [from: number, to: number];
  sunk?: number;
  brisk?: number;
  live?: (p: Pose, t: number) => void;
  reel?: Reeling;
}

const FOREVER = 1e9;
const at = (t: number, ...parts: Part[]): Key => [t, Object.assign({}, ...parts) as Part];
const hold = (h: Hold["h"], d: Hold["d"], e: Hold["e"] = [0, -1, 0]): Hold => ({ h, d, e });
const mirror = (o: Hold): Hold => ({ h: [-o.h[0], o.h[1], o.h[2]], d: [-o.d[0], o.d[1], o.d[2]], e: [-o.e[0], o.e[1], o.e[2]] });
const both = (x: number, z: number, e: number, y = 0): Part => ({ ...armR([x, z, e, y]), ...armL([x, z, e, -y]) });
const FISTS: Part = { rg: 1.15, lg: 1.15 };
const HIP: Part = { ...armL([0.3, 0.95, -1.65]), lt: -1.25, lg: 1.1 };
const FLEX = both(-1.55, 1.4, -1.75);

const LAG: Partial<Record<Channel, number>> = {
  px: 2, py: 2, pz: 2, pitch: 1.6, roll: 1.4, yaw: 1.6, waistX: 1, waistY: 1, waistZ: 1, headX: -1.5, headY: 2, headZ: -1.5,
  rx: -0.6, ry: -0.6, rz: -0.6, re: -2, rw: -3, lx: -1, ly: -1, lz: -1, le: -2.6, lw: -3.4, sail: -3, sailUp: -4, sailBack: -3, pack: 0, twirl: 0, aimP: -2,
};

type Set = (p: Poses) => Record<Exclude<ShowName, "fall" | "burst">, Show>;

export const CLICK: Record<string, number> = { halyard: 38, cutwater: 36, bollard: 32, kedge: 38, fresnel: 32, fid: 41, sextant: 28, harpoon: 40, fender: 38, foghorn: 48, limpet: 32, semaphore: 42, ballast: 36, skipjack: 40, outrigger: 34, capstan: 40, davit: 38 };

const topple = (p: Poses): Show => {
  const low = p.kneel.py ?? -4;
  return {
    keys: [
      at(0, { py: low * 0.3, pitch: -0.1, chestX: -0.2, headX: -0.24, ...both(0.2, 0.5, -0.5) }),
      at(10, { py: low * 0.42, pitch: 0.08, chestX: 0.2, headX: 0.3, ...both(0.05, 0.4, -0.35) }),
      at(24, p.kneel, { py: low * 1.02, pitch: 0.16, chestX: 0.42, headX: 0.5, chestZ: 0.06, ...both(-0.2, 0.3, -0.3) }),
      at(40, p.kneel, { py: low * 0.98, pitch: 0.12, chestX: 0.3, headX: 0.34, chestZ: 0.1, ...armR([-0.3, 0.3, -0.7]), ...armL([-0.16, 0.36, -0.3]) }),
      at(52, p.kneel, { py: low * 1.06, pitch: 0.3, chestX: 0.56, headX: 0.6, chestZ: 0.12, ...both(-0.3, 0.3, -0.3) }),
      at(66, p.kneel, { py: low * 1.3, pitch: 0.86, chestX: 0.66, headX: 0.5, chestZ: 0.16, ...both(-0.5, 0.5, -0.3) }),
    ],
    sunk: 4,
  };
};

const ROUSED = CUT.click;
interface Rousing {
  curl?: Part;
  fling?: Part;
  R?: readonly [curl: Hold, fling: Hold];
  L?: readonly [curl: Hold, fling: Hold];
}
const flag = hold([-4.2, 1.6, 1.4], [-0.2, 0.97, 0.1], [-0.97, -0.2, 0]);
const furled = hold([-1.7, -2, 4.2], [0.7, -0.62, 0.36], [0, -0.5, -0.86]);
const ROUSE: Record<string, Rousing> = {
  cutwater: { fling: { waistX: 0, chestX: -0.12, headX: 0, ...armL([-0.3, 1.0, -0.7, 0.2]) }, R: [hold([-1.6, -0.6, 4.6], [0.5, -0.8, 0.3], [0, -0.3, -0.9]), hold([-4.3, 0.2, 2.6], [-0.06, 0.98, 0.2], [0, -0.2, 0.98])] },
  harpoon: { fling: { waistX: -0.06, chestX: -0.16, headX: 0.08, ...armL([0.3, 1.0, -1.1, 0.2]) }, R: [hold([-1.8, -1, 4.6], [0.5, -0.8, 0.3], [0, -0.3, -0.9]), hold([-3.9, 1.6, 2.4], [0.1, 0.99, 0.1], [0, 0.1, -0.99])] },
  semaphore: { R: [furled, flag], L: [mirror(furled), mirror(flag)] },
  ballast: { fling: { waistX: 0.04, chestX: -0.04, headX: 0.06, ...both(-1.4, 1.4, -1.6) } },
  outrigger: { fling: { waistX: 0, chestX: -0.04, headX: 0.12, ...both(-0.5, 0.9, -1.5) } },
  fender: { curl: { ...both(-1.2, 0.05, -1.75, 0.6) }, fling: { waistX: 0, chestX: -0.04, headX: 0, ...both(-0.9, 0.85, -1.85) } },
};
const rouse = (p: Poses, { curl = {}, fling = {}, R, L }: Rousing = {}): Show => {
  const curled: Part = { py: -1.1, pitch: 0.06, waistX: 0.2, chestX: 0.42, headX: 0.42, ...both(-1.05, -0.1, -2.1, 0.45), ...FISTS, sail: 0.06, sailUp: -0.4, sailBack: -0.9, ...curl };
  const flung: Part = { py: -0.5, pitch: -0.02, waistX: -0.08, chestX: -0.24, headX: 0.26, ...both(0.42, 0.95, -0.75, -0.2), ...FISTS, sail: 1.15, sailUp: 0.7, sailBack: 0, ...fling };
  const bent = (part: Part, k: number): Part => ({ ...part, py: part.py! - 0.4 * k, chestX: part.chestX! + 0.12 * k, headX: part.headX! + 0.1 * k });
  const drawn = ([a, b]: readonly [Hold, Hold]): Grasp => [[0, a], [ROUSED - 3, a], [ROUSED + 2, b]];
  return {
    brisk: 58,
    firm: [ROUSED - 4, ROUSED + 6],
    keys: [at(0, p.stand, curled), at(ROUSED - 3, p.stand, bent(curled, 1)), at(ROUSED, p.stand, bent(flung, -1), { sail: 1.3 }), at(ROUSED + 8, p.stand, flung), at(ROUSED + 40, p.stand, bent(flung, 0.6), { py: flung.py! + 0.2 })],
    ...(R && { armed: [0, FOREVER], R: drawn(R) }),
    ...(L && { L: drawn(L) }),
  };
};

const SHOWS: Record<string, Set> = {
  halyard: (p) => ({
    enter: {
      keys: [
        at(0, p.kneel), at(9, p.kneel, { py: -4.7, chestX: 0.56 }),
        at(24, { py: -1.2, pitch: 0.04, waistX: 0.02, chestX: 0.08, chestY: 0.1, headX: -0.3, sail: 0.3, sailUp: -0.3, ...feet(0.85, 2, 0.95, -1.6, 0.1, 0.7), ...armR([-0.6, 0.45, -1.8]), ...armL([0.35, 0.5, -0.8]) }),
        at(37, { py: -0.35, pitch: -0.06, waistX: -0.08, chestX: -0.24, chestY: 0.2, headX: -0.14, sail: 1.15, sailUp: 0.75, sailBack: -0.2, ...armR([-1.02, 0.34, -2.2]), ...armL([0.3, 0.7, -0.35]) }),
        at(52, { py: -0.55, pitch: -0.02, waistX: -0.04, chestX: -0.14, chestY: 0.18, headX: -0.06, sail: 0.8, sailUp: 0.4, sailBack: 0, ...armR([-0.98, 0.32, -2.14]), ...armL([0.22, 0.56, -0.45]) }),
      ],
    },
    win: {
      armed: [4, FOREVER],
      R: [[0, hold([-4.4, -1.6, 3], [-0.3, -0.5, 0.8])], [14, hold([-1.5, 1.5, 4.5], [0.03, 1, 0.12], [0, -0.1, 1])], [34, hold([-1.5, 1.5, 4.5], [0.03, 1, 0.12], [0, -0.1, 1])], [40, hold([-3.6, 1.4, 4.4], [-0.6, 0.5, 0.65], [-0.7, -0.7, 0])], [46, hold([-5.5, -1.3, 1.4], [-0.8, -0.44, 0.42], [-0.4, -0.9, -0.2])]],
      keys: [
        at(0, { py: -1.4, chestX: 0.14, chestY: 0.1, headX: -0.1, ...armL([-0.2, 0.3, -1]) }),
        at(14, { py: -0.3, yaw: -0.2, chestX: -0.06, chestY: 0.12, headX: 0.12, sail: 0.2, ...armL([0.2, 0.32, -0.6]) }), at(34, { py: -0.45, yaw: -0.2, chestX: -0.04, chestY: 0.14, headX: 0.14, sail: 0.14, ...armL([0.2, 0.32, -0.6]) }),
        at(47, { py: -0.9, yaw: -0.5, waistY: 0.1, chestX: -0.24, chestY: -0.02, headX: -0.14, headY: 0.34, sail: 1.25, sailUp: 0.8, sailBack: -0.2, ...feet(0.9, 2.2, 1, -1.7, 0.05, 0.8), ...armL([0.55, 0.75, -0.3]) }),
        at(62, { py: -0.8, yaw: -0.46, waistY: 0.1, chestX: -0.2, chestY: 0.02, headX: -0.1, headY: 0.3, sail: 1.05, sailUp: 0.55, sailBack: -0.1, ...feet(0.9, 2.2, 1, -1.7, 0.05, 0.8), ...armL([0.45, 0.7, -0.35]) }),
      ],
    },
    lose: {
      keys: [
        at(0, { py: -1.4, chestX: 0.3, headX: 0.1, ...both(-0.1, 0.24, -0.5) }),
        at(24, p.kneel, { py: -4.6, chestX: 0.66, headX: 0.25, sail: 0.3, sailUp: -0.3, sailBack: -0.5 }),
        at(42, p.kneel, { py: -4.4, chestX: 0.56, chestY: 0.1, headX: 0.52, sail: 0.06, sailUp: -0.5, sailBack: -1.35, ...armR([-0.3, 0.32, -0.35]), ...armL([-1.05, 0.12, -0.75]) }),
      ],
    },
  }),
  cutwater: (p) => ({
    enter: {
      R: [[0, hold([-5.1, -1.6, 0.6], [-0.86, -0.2, -0.46], [-0.2, -0.94, 0.2])], [14, hold([-4.8, -1.6, 3.4], [-0.45, -0.3, 0.84])], [27, hold([-3.8, 3, 4.2], [-0.1, 0.94, 0.32], [0, -0.32, 0.94])], [36, hold([-3.7, 0.7, 3.7], [-0.2, 0.46, -0.86], [0, 0.86, 0.46])]],
      keys: [
        at(0, p.kneel), at(12, p.kneel, { py: -4.4, chestX: 0.56, chestY: -0.2 }),
        at(27, { py: -1.4, yaw: -0.3, waistX: 0, chestX: -0.1, chestY: 0.1, headX: -0.3, ...feet(1.5, 2.2, 1.6, -1.9, 0.1, 0.8), ...armL([-0.3, 0.8, -0.9]) }),
        at(37, { py: -2.9, yaw: -0.4, waistX: 0.14, chestX: 0.26, chestY: 0.16, headX: -0.34, headY: 0.2, ...feet(1.6, 2.3, 1.7, -1.9, 0.1, 0.8), ...HIP }),
        at(52, { py: -2, yaw: -0.4, waistX: 0.08, chestX: 0.12, chestY: 0.14, headX: -0.22, headY: 0.24, ...feet(1.6, 2.3, 1.7, -1.9, 0.1, 0.8), ...HIP }),
      ],
    },
    win: {
      sunk: 4, two: [10, FOREVER],
      R: [[0, hold([-4.6, 0.6, 3.2], [-0.62, -0.3, 0.72])], [14, hold([-1.6, 3.6, 4.3], [-0.2, -0.62, 0.76], [0, -0.7, -0.6])], [22, hold([-0.8, -0.2, 4.9], [0.02, -1, 0.05], [0, 0, -1])]],
      keys: [
        at(0, { py: -1.6, chestX: 0.1, ...armL([-0.6, 0.6, -1]) }), at(14, { py: -0.5, yaw: 0, chestX: -0.24, chestY: 0, headX: -0.1, ...feet(1.5, 1.2, 1.5, 0.2, 0.3, 0.3) }),
        at(24, { py: -2.6, yaw: 0, waistX: 0.1, chestX: 0.3, chestY: 0, headX: -0.3, ...feet(1.9, 0.5, 1.9, 0.1, 0.4, 0.4) }),
        at(42, { py: -1.2, yaw: 0, waistX: 0, waistY: 0, chestX: 0.02, chestY: 0, headX: -0.16, headY: 0.12, ...feet(1.9, 0.5, 1.9, 0.1, 0.4, 0.4) }),
      ],
    },
    lose: {
      sunk: 4,
      R: [[0, hold([-4.4, 0.4, 3.4], [-0.3, -0.8, 0.5])], [20, hold([-2.6, 0.9, 4.6], [-0.04, -1, 0.06], [0, 0, -1])], [40, hold([-2.6, 1.2, 4.6], [-0.04, -1, 0.1], [0, 0, -1])]],
      keys: [
        at(0, { py: -2, chestX: 0.3, ...armL([-0.2, 0.3, -0.5]) }), at(24, p.kneel, { py: -4.6, chestX: 0.62, chestY: -0.1, headX: 0.2, ...armL([-0.35, 0.3, -0.3]) }),
        at(44, p.kneel, { py: -4.4, chestX: 0.5, chestY: -0.14, headX: 0.5, headZ: 0.12, ...armL([-0.3, 0.26, -0.24]), lg: 0.2 }),
      ],
    },
  }),
  bollard: (p) => ({
    enter: {
      step: [[2, 13, 30]],
      keys: [
        at(0, p.kneel), at(8, p.kneel, { py: -3.6 }),
        at(22, { py: -1.2, px: 1.6, roll: -0.26, chestZ: 0.12, pitch: 0.04, headX: -0.2, headZ: 0.1, ...feet(1.9, 0.6, 2.6, 0.4, 0.4, 0.5), ...legs([0.4, 0.8], [0.7, 1.3, 0.3, 0.95, 0.3]), ...both(-0.35, 0.75, -0.8) }),
        at(32, { py: -3.7, px: 0, roll: 0, chestZ: 0, pitch: 0.26, chestX: 0.3, headX: -0.62, ...feet(2.6, 0.7, 2.6, 0.5, 0.5, 0.5), ...both(-0.85, 0.5, -0.6) }),
        at(48, { py: -2.7, px: 0, roll: 0, chestZ: 0, pitch: 0.14, chestX: 0.16, headX: -0.4, aimP: 0.25, ...feet(2.6, 0.7, 2.6, 0.5, 0.5, 0.5), ...both(-0.7, 0.62, -0.9) }),
      ],
    },
    win: {
      keys: [
        at(0, { py: -2.4, pitch: 0.2, headX: -0.4, ...feet(2.4, 0.6, 2.4, 0.4, 0.5, 0.5), ...both(-0.9, 0.1, -1.2) }),
        at(16, { py: -2.2, pitch: 0.04, chestX: 0, headX: -0.1, ...feet(2.4, 0.6, 2.4, 0.4, 0.5, 0.5), ...both(-0.3, 1.42, -0.12), aimP: 0 }), at(30, { py: -2.3, pitch: 0.04, headX: -0.1, ...feet(2.4, 0.6, 2.4, 0.4, 0.5, 0.5), ...both(-0.3, 1.42, -0.12), aimP: 0 }),
        at(44, { py: -2.9, pitch: 0.06, chestX: 0.06, headX: -0.2, aimP: 0.68, ...feet(2.4, 0.6, 2.4, 0.4, 0.5, 0.5), ...FLEX, ...FISTS }),
        at(58, { py: -2.4, pitch: 0.02, chestX: 0, headX: -0.14, aimP: 0.62, ...feet(2.4, 0.6, 2.4, 0.4, 0.5, 0.5), ...FLEX, ...FISTS }),
      ],
    },
    lose: {
      keys: [
        at(0, { py: -1.6, chestX: 0.2, ...both(-0.2, 0.4, -0.5) }), at(22, p.kneel, { py: -4, pitch: 0.34, headX: 0.1, aimP: -0.3 }),
        at(40, p.kneel, { py: -3.7, pitch: 0.3, chestX: 0.36, headX: 0.5, aimP: -0.7, ...both(-0.5, 0.26, -0.12), rg: 0.2, lg: 0.2 }),
      ],
    },
  }),
  kedge: (p) => ({
    enter: {
      keys: [
        at(0, p.kneel), at(8, p.kneel, { py: -4.2 }),
        at(22, { py: -1.6, yaw: 0.26, chestX: 0.2, waistX: 0.1, headX: -0.2, hold: 1, ...feet(0.85, -0.9, 0.8, 1.2, 0.5, 0.1), ...armR([-0.7, 0.14, -1.3, 0, 0.3]) }),
        at(32, { py: -0.7, yaw: 0.2, chestX: 0, waistX: 0, headX: 0.08, headZ: -0.12, hold: 1, ...feet(0.85, -0.9, 0.8, 1.2, 0.5, 0.1), ...armR([-1.2, 0.1, -1.55]) }),
        at(38, { py: -1.2, yaw: 0.2, chestX: 0.1, chestY: -0.14, headX: 0.1, hold: 1, ...feet(0.85, -0.9, 0.8, 1.2, 0.5, 0.1), ...armR([-1.05, 0.12, -1.7]) }),
        at(52, { py: -0.8, yaw: 0.2, chestX: 0.02, waistX: 0.04, headX: -0.16, hold: 0, ...feet(0.85, -0.9, 0.8, 1.2, 0.5, 0.1), ...armR([-0.86, 0.36, -2.28]), ...armL([0.2, 0.55, -0.5]) }),
      ],
    },
    win: {
      keys: [
        at(0, { py: -1.6, chestX: 0.2, hold: 0, ...armR([-0.86, 0.36, -2.28]), ...armL([-0.6, 0.4, -1.2]) }),
        at(14, { py: -0.4, yaw: 0.14, chestX: -0.1, waistX: 0, chestZ: 0.12, headX: -0.2, headZ: 0.16, hold: 0, ...feet(0.8, -0.4, 0.8, 0.6, 0.4, 0.2), ...armR([-0.86, 0.36, -2.28]), ...armL([-2.95, 0.32, -0.3]), lg: -0.3 }),
        at(30, { py: -0.6, yaw: 0.14, chestX: -0.06, waistX: 0, chestZ: 0.1, headX: -0.16, headZ: 0.14, hold: 0, ...feet(0.8, -0.4, 0.8, 0.6, 0.4, 0.2), ...armR([-0.86, 0.36, -2.28]), ...armL([-2.95, 0.32, -0.3]), lg: -0.3 }),
      ],
      live: (q, t) => {
        const k = ease((t - 12) / 8);
        const wave = Math.sin(t * 0.2);
        q.lz += 0.3 * wave * k;
        q.le -= 0.14 * wave * k;
        q.lw += 0.2 * Math.sin(t * 0.2 - 0.8) * k;
        q.py += 0.14 * Math.abs(Math.sin(t * 0.1)) * k;
      },
    },
    lose: {
      keys: [
        at(0, { py: -1.6, chestX: 0.3, hold: 0 }), at(22, { py: -4.6, yaw: 0, pitch: 0.1, waistX: 0.3, chestX: 0.5, headX: 0.2, hold: 0, ...feet(1, 1.4, 0.9, 1, 0.3, 0.3, 0.5, 0.5), ...armR([-0.9, 0.16, -0.5]), ...armL([-0.9, 0.16, -0.7]) }),
        at(40, { py: -4.5, yaw: 0, pitch: 0.08, waistX: 0.3, chestX: 0.46, headX: 0.55, hold: 0, ...feet(1, 1.4, 0.9, 1, 0.3, 0.3, 0.5, 0.5), ...armR([-0.72, 0.18, -0.3]), ...armL([-1.05, 0.1, -1.1]), lg: 0.3 }),
      ],
    },
  }),
  fresnel: (p) => ({
    enter: {
      keys: [
        at(0, p.land), at(14, { py: -0.4, chestX: -0.04, headX: -0.1, ...feet(0.55, 1, 0.6, -0.8, 0.1, 0.5), ...armR([-0.4, 0.3, -1.4]), ...armL([0.1, 0.4, -0.6]) }),
        at(32, { py: -0.2, yaw: -0.24, chestX: -0.2, chestY: 0.3, headX: -0.12, headY: -0.1, ...feet(0.55, 1.2, 0.6, -1, 0.1, 0.5), ...armR([0.1, 0.4, -0.9]), ...armL([-1.35, 0.5, -0.2]), lw: 0.5, lg: -0.35 }),
        at(48, { py: -0.3, yaw: -0.24, chestX: -0.16, chestY: 0.26, headX: -0.08, headY: -0.08, ...feet(0.55, 1.2, 0.6, -1, 0.1, 0.5), ...armR([0.06, 0.36, -0.9]), ...armL([-1.22, 0.5, -0.28]), lw: 0.5, lg: -0.35 }),
      ],
    },
    win: {
      keys: [
        at(0, { py: -1, chestX: 0.14, headX: 0.14, ...feet(0.4, 0.5, 0.4, -0.3, 0.2, 0.3), ...armR([-0.7, 0.1, -1.5]), ...armL([-0.8, 0.1, -1.6]) }),
        at(26, { py: 0, yaw: 0, waistY: 0, chestX: -0.32, chestY: 0, headX: -0.24, ...feet(0.4, 0.5, 0.4, -0.3, 0.2, 0.3), ...armR([-0.5, 1.15, -0.16]), ...armL([-0.5, 1.3, -0.12]), lw: 0.35, lg: -0.4 }),
        at(46, { py: -0.15, yaw: 0, waistY: 0, chestX: -0.24, chestY: 0, headX: -0.18, ...feet(0.4, 0.5, 0.4, -0.3, 0.2, 0.3), ...armR([-0.45, 1.05, -0.2]), ...armL([-0.45, 1.2, -0.16]), lw: 0.35, lg: -0.4 }),
      ],
    },
    lose: {
      keys: [
        at(0, { py: -1, chestX: 0.24, headX: 0.1 }), at(26, p.kneel, { py: -4.4, chestX: 0.42, headX: 0.1 }),
        at(46, p.kneel, { py: -4.2, chestX: 0.36, chestY: 0.06, headX: 0.5, ...armR([-0.5, 0.28, -0.4]), ...armL([-0.75, 0, -1.9]), lt: -0.4, lg: 0.4 }),
      ],
    },
  }),
  fid: (p) => ({
    enter: {
      firm: [12, 34],
      R: [[0, hold([-4.4, 0.8, -0.6], [-0.42, 0.7, -0.6])], [14, hold([-4.2, 0.6, 3.2], [0, 1, 0], [1, 0, 0])], [32, hold([-4, 0.9, 3.4], [0, 1, 0], [1, 0, 0])], [41, hold([-4.7, 2.2, -0.6], [-0.56, 0.62, -0.55], [-0.4, -0.76, -0.5])]],
      keys: [
        at(0, p.kneel, { twirl: 0 }), at(10, p.kneel, { py: -4.6, twirl: 0 }),
        at(24, { py: -1.6, yaw: -0.4, chestY: 0.2, chestX: 0.06, headX: -0.1, twirl: Math.PI * 2, ...feet(1, 2.4, 1, -2, 0.05, 0.9), ...armL([0.6, 0.6, -0.5]) }), at(33, { twirl: Math.PI * 4, py: -1.8, yaw: -0.5, chestY: 0.24, headX: -0.1, ...feet(1, 2.8, 1, -2.3, 0.05, 0.9), ...armL([0.4, 0.5, -0.8]) }),
        at(42, { py: -3, yaw: -0.66, waistX: 0.1, chestX: 0.16, chestY: 0.36, headX: -0.2, headY: 0.1, twirl: Math.PI * 4, ...feet(1, 3, 1, -2.4, 0.05, 0.95), ...armL([-1.35, 0.16, -0.35]), lg: 0.1 }),
        at(54, { py: -2.6, yaw: -0.64, waistX: 0.08, chestX: 0.12, chestY: 0.34, headX: -0.16, headY: 0.1, twirl: Math.PI * 4, ...feet(1, 3, 1, -2.4, 0.05, 0.95), ...armL([-1.25, 0.16, -0.5]), lg: 0.1 }),
      ],
    },
    win: {
      firm: [0, 30],
      R: [[0, hold([-3.8, 1.2, 3.4], [0, 1, 0], [1, 0, 0])], [28, hold([-4, 1.4, 3.2], [0, 1, 0], [1, 0, 0])], [36, hold([-4.8, 0.6, -0.4], [-0.3, 0.7, -0.64], [0, -0.7, -0.7])], [42, hold([-3.6, -0.6, -3], [0.5, 0.82, -0.2], [0, 0.2, -1])]],
      keys: [
        at(0, { py: -1.6, yaw: -0.3, twirl: 0, ...feet(0.9, 1.6, 0.9, -1.4, 0.05, 0.8), ...armL([0.3, 0.5, -0.8]) }), at(28, { py: -1.1, yaw: -0.3, twirl: Math.PI * 6, chestX: 0, ...feet(0.8, 1.3, 0.8, -1.2, 0.05, 0.8), ...armL([0.2, 0.5, -0.8]) }),
        at(42, { py: -1.9, yaw: -0.74, waistX: 0.06, chestX: 0.12, chestY: 0.1, headX: -0.06, headY: 0.55, twirl: Math.PI * 6, ...feet(0.75, 1.3, 0.75, -1.3, 0.05, 0.9), ...armL([-1.15, -0.02, -1.85]), lt: -0.3, lg: 0.1 }),
        at(56, { py: -1.4, yaw: -0.72, waistX: 0.04, chestX: 0.08, chestY: 0.1, headX: -0.06, headY: 0.52, twirl: Math.PI * 6, ...feet(0.75, 1.3, 0.75, -1.3, 0.05, 0.9), ...armL([-1.12, -0.02, -1.8]), lt: -0.3, lg: 0.1 }),
      ],
    },
    lose: {
      sunk: 3,
      R: [[0, hold([-4.2, 0.2, 2.6], [-0.3, -0.6, 0.7])], [20, hold([-2.6, 0.6, 4.2], [-0.05, -1, 0.1], [0, 0, -1])]],
      keys: [
        at(0, { py: -2, chestX: 0.3 }), at(24, p.kneel, { py: -4.7, chestX: 0.5, chestY: 0.1, headX: 0.2 }),
        at(42, p.kneel, { py: -4.4, chestX: 0.44, chestY: 0.12, headX: 0.52, headZ: -0.14, ...armL([-0.25, 0.26, -0.2]), lg: 0.2 }),
      ],
    },
  }),
  sextant: (p) => ({
    enter: {
      keys: [
        at(0, p.land), at(14, { py: -0.8, yaw: 0.3, chestX: 0.02, headX: -0.1, ...feet(0.6, -0.8, 0.7, 1.2, 0.6, 0.05), ...armR([-0.7, 0.3, -1.5]), ...armL([0.4, 0.4, -1]) }),
        at(28, { py: -0.1, yaw: 0.4, chestX: -0.16, chestY: -0.14, headX: 0, headY: -0.12, ...feet(0.55, -0.7, 0.65, 1.1, 0.7, 0.02), ...armR([-1.02, 0.36, -2.12]), ...armL([0.7, 0.3, -1.45]), lt: -1.1, lg: 0.9 }),
        at(44, { py: -0.25, yaw: 0.4, chestX: -0.12, chestY: -0.14, headX: 0, headY: -0.12, ...feet(0.55, -0.7, 0.65, 1.1, 0.7, 0.02), ...armR([-1, 0.34, -2.1]), ...armL([0.68, 0.3, -1.45]), lt: -1.1, lg: 0.9 }),
      ],
    },
    win: {
      keys: [
        at(0, { py: -0.4, yaw: 0.1, ...feet(0.55, 0.8, 0.6, -0.6, 0.1, 0.5), ...armR([-1.08, 0.14, -2.16]), ...armL([0.7, 0.3, -1.45]), lt: -1.1 }), at(8, { py: -0.1, yaw: 0.1, chestX: -0.12, headX: -0.1, ...feet(0.55, 0.8, 0.6, -0.6, 0.1, 0.5), ...armR([-1.2, 0.3, -1.9]), ...armL([0.2, 0.8, -0.9]), lt: 0 }),
        at(26, { py: -1.2, yaw: 0.1, pitch: 0.3, waistX: 0.3, chestX: 0.34, headX: 0.3, ...feet(0.6, 1.9, 0.7, -2, 0.1, 0.6), ...armR([0.45, 0.95, -0.25]), ...armL([-0.7, 0.04, -1.75]), lt: -0.7, lg: 0 }), at(52, { py: -1.15, yaw: 0.1, pitch: 0.28, waistX: 0.3, chestX: 0.34, headX: 0.28, ...feet(0.6, 1.9, 0.7, -2, 0.1, 0.6), ...armR([0.45, 0.95, -0.25]), ...armL([-0.7, 0.04, -1.75]), lt: -0.7, lg: 0 }),
        at(74, { py: -0.2, yaw: 0.36, pitch: 0, waistX: 0, chestX: -0.14, chestY: -0.12, headX: -0.02, headY: -0.12, ...feet(0.55, -0.7, 0.65, 1.1, 0.7, 0.02), ...armR([-1, 0.34, -2.1]), ...armL([0.68, 0.3, -1.45]), lt: -1.1, lg: 0.9 }),
      ],
    },
    lose: {
      keys: [
        at(0, { py: -1, chestX: 0.24 }), at(24, p.kneel, { py: -4.5, chestX: 0.46, headX: 0.14, ...armR([-0.55, 0.26, -0.3]) }),
        at(44, p.kneel, { py: -4.3, chestX: 0.4, headX: 0.5, ...armR([-0.52, 0.24, -0.16]), ...armL([-1, 0.1, -0.85]), lt: -0.3, lg: 0.5 }),
      ],
    },
  }),
  harpoon: (p) => ({
    enter: {
      firm: [8, 34], step: [[2, 30, 40]],
      R: [[0, hold([-4.6, 0.2, 2.4], [0.1, 0.5, 0.86])], [12, hold([-4.4, 1.2, 3.4], [0, 1, 0], [1, 0, 0])], [32, hold([-4.4, 1.9, 3.2], [0, 1, 0], [1, 0, 0])], [40, hold([-4.8, -0.4, 3], [-0.08, 0.98, 0.14], [0, 0.14, -0.98])]],
      keys: [
        at(0, p.kneel, { twirl: 0 }), at(8, p.kneel, { py: -4.4, twirl: 0 }), at(22, { py: -1.2, twirl: Math.PI * 2.4, yaw: -0.1, chestY: -0.1, chestX: 0, headX: -0.2, ...feet(1.3, 1.4, 1.3, -1.2, 0.2, 0.6), ...armL([0.3, 0.8, -0.7]) }),
        at(33, { py: -0.4, twirl: Math.PI * 4, chestX: -0.2, chestY: -0.1, headX: -0.1, ...feet(1.4, 1.2, 1.5, -1, 0.3, 0.6), ...legs([0.3, 0.5], [1.15, 1.5, 0.3, 0.3]), ...armL([0.4, 0.9, -0.6]) }),
        at(41, { py: -2.7, twirl: Math.PI * 4, waistX: 0.1, chestX: 0.24, chestY: 0.06, headX: -0.44, ...feet(1.6, 1.3, 1.7, -0.9, 0.3, 0.6), ...HIP }), at(56, { py: -1.5, twirl: Math.PI * 4, waistX: 0.02, chestX: 0, chestY: 0.1, headX: -0.2, ...feet(1.6, 1.3, 1.7, -0.9, 0.3, 0.6), ...HIP }),
      ],
    },
    win: {
      R: [[0, hold([-4.6, -0.8, 2.6], [0.1, 0.6, 0.8])], [12, hold([-4.6, -0.4, 1.6], [0, 0.95, 0.3], [0, 0.3, -0.95])], [21, hold([-3.4, 6.2, 1.4], [0.14, 0.98, 0.1], [0, 0.1, -0.98])], [34, hold([-3.8, 3.2, 1.8], [0.06, 0.98, 0.18], [0, 0.18, -0.98])], [43, hold([-3.3, 6.4, 1.3], [0.16, 0.98, 0.1], [0, 0.1, -0.98])]],
      keys: [
        at(0, { py: -2, chestX: 0.2, ...HIP }), at(12, { py: -2.3, waistX: 0.08, chestX: 0.2, headX: -0.4, ...feet(1.5, 1.8, 1.5, -1.4, 0.2, 0.7), ...HIP }), at(21, { py: -0.4, waistX: -0.08, chestX: -0.3, chestZ: -0.1, headX: -0.44, ...feet(1.5, 1.8, 1.5, -1.4, 0.2, 0.7), ...HIP }),
        at(34, { py: -1.8, waistX: 0.02, chestX: 0.04, chestZ: -0.04, headX: -0.4, ...feet(1.5, 1.8, 1.5, -1.4, 0.2, 0.7), ...HIP }), at(43, { py: -0.3, waistX: -0.1, chestX: -0.32, chestZ: -0.12, headX: -0.46, ...feet(1.5, 1.8, 1.5, -1.4, 0.2, 0.7), ...HIP }),
        at(60, { py: -0.7, waistX: -0.06, chestX: -0.24, chestZ: -0.1, headX: -0.36, ...feet(1.5, 1.8, 1.5, -1.4, 0.2, 0.7), ...HIP }),
      ],
    },
    lose: {
      two: [14, FOREVER], sunk: 1,
      R: [[0, hold([-4.6, -0.2, 3], [0, 0.94, 0.3], [0, 0.3, -0.94])], [22, hold([-1.6, 1.8, 4.4], [0.04, 0.99, -0.06], [0, -0.06, -0.99])]],
      keys: [
        at(0, { py: -1.8, chestX: 0.2, headX: 0 }), at(24, p.kneel, { py: -4.7, chestX: 0.52, headX: 0.14 }),
        at(44, p.kneel, { py: -4.4, chestX: 0.48, chestY: -0.06, headX: 0.52, headZ: 0.14 }),
      ],
    },
  }),
  davit: (p) => ({
    enter: {
      keys: [
        at(0, p.kneel), at(10, p.kneel, { py: -4.4, chestX: 0.46 }), at(24, { py: -2, chestX: 0.3, headX: 0.1, ...feet(1.4, 1.4, 1.4, -1, 0.3, 0.5), ...both(-0.6, 0.3, -1.4), ...FISTS }),
        at(38, { py: -0.5, chestX: -0.24, headX: -0.3, ...feet(1.4, 1.4, 1.4, -1, 0.3, 0.5), ...both(0.2, 1.0, -0.9), ...FISTS }), at(54, { py: -1, yaw: -0.24, chestX: 0.06, headX: -0.16, ...feet(1.4, 1.6, 1.4, -1.2, 0.2, 0.6), ...both(-0.35, 0.6, -1.3), ...FISTS }),
      ],
    },
    win: {
      keys: [
        at(0, { py: -1.8, chestX: 0.24, ...both(-0.4, 0.4, -1.2) }), at(14, { py: -1.6, chestX: 0.3, headX: 0.1, ...feet(1.5, 0.7, 1.5, -0.3, 0.4, 0.4), ...both(-1.2, 0.05, -1.8, 0.5), ...FISTS }),
        at(28, { py: -0.6, chestX: -0.24, headX: -0.32, ...feet(1.5, 0.7, 1.5, -0.3, 0.4, 0.4), ...FLEX, ...FISTS }), at(58, { py: -0.9, chestX: -0.16, headX: -0.26, ...feet(1.5, 0.7, 1.5, -0.3, 0.4, 0.4), ...FLEX, ...FISTS }),
      ],
    },
    lose: {
      keys: [
        at(0, { py: -1.4, chestX: 0.24, ...both(-0.2, 0.4, -0.6) }), at(22, p.kneel, { py: -4.2, chestX: 0.5, headX: 0.1, ...both(-0.7, 0.3, -0.3) }),
        at(44, p.kneel, { py: -4, chestX: 0.44, headX: 0.5, chestY: 0.1, ...both(-0.7, 0.24, -0.2) }),
      ],
    },
  }),
  fender: (p) => ({
    enter: {
      keys: [
        at(0, p.kneel), at(8, p.kneel, { py: -3.9 }), at(18, { py: -0.3, chestX: 0, headX: -0.1, ...both(-0.7, 0.6, -1.2), ...FISTS }),
        at(25, { py: -1.2, chestX: 0.08, headX: -0.2, ...both(-1.15, 0.72, -1.15), ...FISTS }), at(29, { py: -0.8, chestX: 0.2, headX: -0.24, ...both(-1.2, 0.16, -1.42, 0.5), ...FISTS }), at(34, { py: -1.1, chestX: 0.06, headX: -0.2, ...both(-1.15, 0.7, -1.15), ...FISTS }), at(38, { py: -1.4, chestX: 0.26, headX: -0.3, ...both(-1.2, 0.16, -1.42, 0.5), ...FISTS }),
        at(52, { py: -0.9, yaw: -0.3, chestX: 0.12, headX: -0.14, ...feet(1.1, 1.7, 1.1, -1.2, 0.1, 0.6), ...armR([-0.85, 0.42, -1.75]), ...armL([-1.2, 0.3, -1.4]), ...FISTS }),
      ],
      live: (q, t) => {
        q.py += 0.34 * Math.abs(Math.sin(t * 0.17)) * ease((t - 48) / 12);
      },
    },
    win: {
      keys: [
        at(0, { py: -2, chestX: 0.24, ...both(-0.5, 0.5, -1.3), ...FISTS }), at(9, { py: -2.6, chestX: 0.3, headX: -0.3, ...both(-0.4, 0.5, -1.6), ...FISTS }),
        at(18, { py: 0.1, chestX: -0.24, headX: -0.36, ...both(-3, 0.42, -0.2), ...FISTS }), at(40, { py: -0.4, chestX: -0.18, headX: -0.3, ...both(-3, 0.46, -0.3), ...FISTS }),
        at(54, { py: -1.5, chestX: 0, headX: -0.2, ...feet(1.5, 0.7, 1.5, -0.3, 0.4, 0.4), ...FLEX, ...FISTS }), at(68, { py: -1.1, chestX: -0.08, headX: -0.16, ...feet(1.5, 0.7, 1.5, -0.3, 0.4, 0.4), ...FLEX, ...FISTS }),
      ],
      live: (q, t) => {
        const k = ease((t - 16) / 6) * (1 - ease((t - 40) / 8));
        q.py += 0.5 * Math.abs(Math.sin((t - 16) * 0.26)) * k;
        q.rx += 0.16 * Math.sin((t - 16) * 0.52) * k;
        q.lx += 0.16 * Math.sin((t - 16) * 0.52) * k;
      },
    },
    lose: {
      keys: [
        at(0, { py: -1.6, chestX: 0.3, ...both(-0.3, 0.4, -0.7) }), at(22, p.kneel, { py: -4, chestX: 0.56, headX: 0 }),
        at(40, p.kneel, { py: -3.8, chestX: 0.5, headX: 0.4, ...both(-0.7, 0.24, -0.14), rg: 1, lg: 1 }),
      ],
    },
  }),
  foghorn: (p) => ({
    enter: {
      keys: [
        at(0, p.kneel), at(10, p.kneel, { py: -3.6 }), at(26, { py: -1, pitch: 0.06, chestX: 0.14, headX: -0.2, ...feet(1.2, 1.2, 1.2, -0.8, 0.3, 0.4), ...armR([-0.1, 0.44, -1]), ...armL([-0.4, 0.5, -1.3]) }),
        at(38, { py: -1.5, pitch: 0.12, chestX: 0.24, headX: -0.1, aimP: 0, ...feet(1.2, 1.2, 1.2, -0.8, 0.3, 0.4), ...armR([-0.1, 0.44, -1]), ...armL([-1.5, 0.3, -1.9]) }),
        at(48, { py: -0.5, pitch: -0.14, waistX: -0.1, chestX: -0.2, headX: -0.3, aimP: 0.5, ...feet(1.2, 1.2, 1.2, -0.8, 0.3, 0.4), ...armR([0.3, 0.6, -0.7]), ...armL([-1.7, 0.35, -2]) }),
        at(62, { py: -0.7, pitch: -0.1, waistX: -0.08, chestX: -0.14, headX: -0.24, aimP: 0.42, ...feet(1.2, 1.2, 1.2, -0.8, 0.3, 0.4), ...armR([0.24, 0.56, -0.74]), ...armL([-1.66, 0.35, -2]) }),
      ],
    },
    win: {
      keys: [
        at(0, { py: -1.4, chestX: 0.14 }), at(18, { py: -1.5, pitch: 0.04, waistX: 0.04, chestX: 0.12, chestZ: 0, headX: -0.1, aimP: 0, ...feet(1.3, 1, 1.3, -0.5, 0.4, 0.4), ...armR([-0.7, 0.4, -1.7]), ...HIP }),
        at(34, { py: -0.5, pitch: -0.1, waistX: -0.1, chestX: -0.24, chestZ: 0.05, headX: -0.3, aimP: 0.5, ...feet(1.3, 1, 1.3, -0.5, 0.4, 0.4), ...armR([-0.94, 0.66, -2.05]), ...HIP }),
        at(56, { py: -0.75, pitch: -0.06, waistX: -0.08, chestX: -0.18, chestZ: 0.04, headX: -0.24, aimP: 0.42, ...feet(1.3, 1, 1.3, -0.5, 0.4, 0.4), ...armR([-0.9, 0.64, -2]), ...HIP }),
      ],
    },
    lose: {
      keys: [
        at(0, { py: -1.2, chestX: 0.2 }), at(26, p.kneel, { py: -3.9, chestX: 0.5, headX: 0.1, aimP: -0.3 }),
        at(46, p.kneel, { py: -3.6, chestX: 0.46, headX: 0.42, chestZ: 0.08, aimP: -0.6, ...armR([-0.4, 0.3, -0.3]), ...armL([-0.45, 0.3, -0.3]), lg: 0.3 }),
      ],
    },
  }),
  limpet: (p) => ({
    enter: {
      keys: [
        at(0, p.kneel, { pack: -0.2 }), at(12, p.kneel, { pack: -0.2, py: -2.7 }), at(18, { py: -0.4, pack: 1.1, chestX: 0.04, headX: -0.3, ...both(-0.9, 0.9, -0.6) }), at(27, { py: -1.4, pack: 0.9, chestX: 0.1, headX: -0.3, ...both(-0.8, 0.8, -0.8) }),
        at(32, { py: -2, pack: 0, chestX: 0.3, headX: -0.3, ...both(-0.6, 0.4, -1.1) }), at(39, { py: -0.5, pack: 1.05, chestX: 0.04, headX: -0.34, ...both(-0.9, 0.9, -0.6) }), at(54, { py: -0.9, pack: 0.5, chestX: 0.14, headX: -0.3, ...both(-0.6, 0.6, -0.9) }),
      ],
    },
    win: {
      keys: [
        at(0, { py: -2.2, pack: 0, chestX: 0.3, ...both(-0.6, 0.3, -1.1) }), at(12, { py: -0.2, pack: 1.1, chestX: -0.04, headX: -0.36, ...both(-2.4, 0.8, -0.5) }), at(30, { py: -0.7, pack: 1.05, chestX: 0, headX: -0.3, ...both(-2.3, 0.8, -0.5) }),
      ],
      live: (q, t) => {
        const k = ease((t - 14) / 8);
        const beat = (t - 14) * 0.105;
        q.px += 0.9 * Math.sin(beat) * k;
        q.roll -= 0.1 * Math.sin(beat) * k;
        q.py += 0.45 * Math.abs(Math.sin(beat * 2)) * k;
        q.pack += 0.1 * Math.sin(beat * 2) * k;
      },
    },
    lose: {
      keys: [
        at(0, { py: -1.4, pack: 0.6, chestX: 0.2 }), at(16, { py: -2, pack: 0.3, chestX: 0.4, headX: 0.1, ...both(-0.6, 0.2, -1.2) }), at(26, { py: -3.6, pitch: 0.06, waistX: 0.3, chestX: 0.5, headX: 0.5, pack: -0.3, ...feet(1.1, 0.6, 1.1, -0.2, 0.5, 0.5), ...both(-0.8, 0.05, -1.7) }),
        at(40, { py: -3.4, pitch: 0.05, waistX: 0.3, chestX: 0.5, headX: 0.5, pack: -0.25, ...feet(1.1, 0.6, 1.1, -0.2, 0.5, 0.5), ...both(-0.8, 0.05, -1.7) }),
      ],
    },
  }),
  semaphore: (p) => {
    const cross = hold([-1.7, -2, 4.2], [0.7, -0.62, 0.36], [0, -0.5, -0.86]);
    const wide = hold([-5.9, 1.7, 0.4], [-1, 0.06, 0.06], [0, -1, 0]);
    const high = hold([-3.8, 5.2, 0.8], [-0.5, 0.86, 0.06], [-0.86, -0.5, 0]);
    const down = hold([-4.4, -2, 1.4], [-0.62, -0.76, 0.18], [0.76, -0.62, 0]);
    const over2 = hold([-1.7, 5.4, 1.2], [0.56, 0.82, 0.12], [0.82, -0.56, 0]);
    const over3 = hold([-1.9, 5.4, 0.5], [0.56, 0.82, -0.02], [0.82, -0.56, 0]);
    const low = hold([-2.2, -1.6, 3.8], [0.42, -0.86, 0.3], [0, -0.33, -0.94]);
    return {
      enter: {
        R: [[0, down], [14, cross], [20, cross], [27, wide], [35, wide], [42, high]],
        L: [[0, mirror(down)], [14, mirror(cross)], [20, mirror(cross)], [27, mirror(wide)], [35, mirror(wide)], [42, mirror(down)]],
        keys: [
          at(0, p.land), at(14, { py: -0.7, chestX: 0.06, headX: 0, ...feet(0.35, 0.25, 0.35, -0.25, 0.25, 0.25) }), at(27, { py: -0.1, chestX: -0.2, headX: -0.1, ...feet(0.35, 0.25, 0.35, -0.25, 0.25, 0.25) }),
          at(42, { py: -0.2, chestX: -0.14, chestZ: 0.06, headX: -0.1, headY: -0.3, ...feet(0.35, 0.25, 0.35, -0.25, 0.25, 0.25) }),
        ],
      },
      win: {
        R: [[0, cross], [12, cross], [22, over2], [38, over2], [46, high]], L: [[0, mirror(cross)], [12, mirror(cross)], [22, mirror(over3)], [38, mirror(over3)], [46, mirror(high)]],
        keys: [
          at(0, { py: -0.8, chestX: 0.12, headX: 0.1 }), at(12, { py: -1, chestX: 0.14, headX: 0.1 }), at(22, { py: 0, chestX: -0.18, headX: -0.16, ...feet(0.35, 0.25, 0.35, -0.25, 0.25, 0.25) }), at(38, { py: -0.1, chestX: -0.14, headX: -0.12 }),
          at(48, { py: -0.4, chestX: -0.24, headX: -0.24, ...feet(1, 0.9, 1, -0.7, 0.3, 0.4) }), at(62, { py: -0.4, chestX: -0.18, headX: -0.18, ...feet(1, 0.9, 1, -0.7, 0.3, 0.4) }),
        ],
      },
      lose: {
        R: [[0, down], [24, low]], L: [[0, mirror(down)], [24, mirror(hold([-2.2, -1.6, 3.4], [0.42, -0.88, 0.14], [0, -0.33, -0.94]))]],
        keys: [at(0, { py: -0.8, chestX: 0.16 }), at(24, p.kneel, { py: -4.2, chestX: 0.36, headX: 0.1 }), at(44, p.kneel, { py: -4, chestX: 0.34, headX: 0.5 })],
      },
    };
  },
  ballast: (p) => ({
    enter: {
      keys: [
        at(0, p.kneel), at(9, p.kneel, { py: -3.9, chestX: 0.44 }),
        at(20, { py: -2.4, yaw: 0.1, waistX: 0.1, chestX: 0.24, headX: -0.3, ...feet(1.5, 1.4, 1.5, -1.3, 0.25, 0.45), ...both(-0.1, 0.9, -1.5) }),
        at(30, { py: -0.7, yaw: 0.1, waistX: 0, chestX: -0.06, headX: -0.1, ...feet(1.5, 1.4, 1.5, -1.3, 0.25, 0.45), ...both(-0.3, 1.1, -2.1) }),
        at(37, { py: -1.9, yaw: 0.16, waistX: 0.14, chestX: 0.24, headX: -0.32, ...feet(1.5, 1.5, 1.4, -1.4, 0.2, 0.5), ...both(-0.62, 0.3, -0.94) }),
        at(52, { py: -1.4, yaw: 0.16, waistX: 0.12, chestX: 0.18, headX: -0.28, ...feet(1.5, 1.5, 1.4, -1.4, 0.2, 0.5), ...both(-0.56, 0.32, -0.98) }),
      ],
    },
    win: {
      keys: [
        at(0, { py: -1.8, chestX: 0.2, ...both(-0.6, 0.3, -1) }), at(12, { py: -2.3, waistX: 0.1, chestX: 0.26, headX: -0.2, ...feet(1.5, 0.8, 1.5, -0.5, 0.35, 0.4), ...both(-0.2, 0.6, -1.4) }),
        at(24, { py: -0.4, waistX: -0.06, chestX: -0.16, headX: -0.2, ...feet(1.5, 0.8, 1.5, -0.5, 0.35, 0.4), ...both(-2.7, 0.5, -0.5) }), at(40, { py: -0.7, waistX: -0.04, chestX: -0.12, headX: -0.16, ...feet(1.5, 0.8, 1.5, -0.5, 0.35, 0.4), ...both(-2.6, 0.5, -0.6) }),
        at(54, { py: -1.2, waistX: 0, chestX: -0.04, headX: -0.12, ...feet(1.5, 0.8, 1.5, -0.5, 0.35, 0.4), ...both(-0.7, 0.66, -2.05) }),
      ],
    },
    lose: {
      keys: [
        at(0, { py: -1.6, chestX: 0.24, ...both(-0.3, 0.4, -0.7) }), at(22, p.kneel, { py: -4, chestX: 0.5, headX: 0.05 }),
        at(42, p.kneel, { py: -3.8, chestX: 0.44, headX: 0.46, ...both(-0.55, 0.36, -0.2), rg: 0.3, lg: 0.3 }),
      ],
    },
  }),
  skipjack: (p) => ({
    enter: {
      armed: [26, FOREVER],
      R: [[0, null], [26, hold([-3.2, 3.4, -1.6], [0.1, 0.4, -0.9], [0, 0.9, 0.4])], [33, hold([-4.4, 3.6, 1.6], [-0.2, 0.9, 0.36], [0, -0.36, 0.9])], [40, hold([-4.6, -0.2, 2.8], [-0.5, -0.36, 0.78])]],
      keys: [
        at(0, p.kneel), at(8, p.kneel, { py: -4.7 }), at(15, { py: 0.3, chestX: 0, headX: -0.2, ...feet(0.7, -0.6, 0.7, 0.8, 0.8, 0.7), ...both(0.3, 0.9, -0.6) }), at(21, { py: -2.9, waistX: 0.2, chestX: 0.3, headX: -0.4, ...feet(0.85, -1.1, 0.8, 1.4, 0.6, 0.3), ...armR([0.5, 0.7, -0.6]), ...armL([-0.6, 0.4, -0.8]) }),
        at(33, { py: -0.4, yaw: 0.3, chestX: -0.04, chestY: 0.2, headX: -0.1, ...feet(0.8, -1.3, 0.75, 1.7, 0.75, 0.05), ...armL([-0.5, 0.5, -0.9]) }),
        at(41, { py: -2.6, yaw: 0.44, waistX: 0.16, chestX: 0.24, chestY: -0.26, headX: -0.34, ...feet(0.85, -1.7, 0.8, 2.1, 0.75, 0.05, 0, 0.3), ...armL([-1.3, 0.2, -0.3]) }),
        at(54, { py: -2.1, yaw: 0.44, waistX: 0.14, chestX: 0.2, chestY: -0.24, headX: -0.3, ...feet(0.85, -1.7, 0.8, 2.1, 0.75, 0.05, 0, 0.3), ...armL([-1.15, 0.2, -0.45]) }),
      ],
    },
    win: {
      keys: [
        at(0, { py: -1.8, chestX: 0.2, ...both(-0.2, 0.5, -0.8) }), at(12, { py: -2.6, yaw: 0.7, waistY: 0.2, chestX: 0.3, chestY: 0.4, headX: -0.3, headY: -0.7, ...feet(1, -1.6, 0.9, 1.8, 0.7, 0.1), ...armR([0.9, 0.8, -0.7]), ...armL([-0.6, 0.6, -0.6]) }),
        at(20, { py: -2.4, yaw: -0.2, waistY: -0.2, chestX: 0.24, chestY: -0.5, headX: -0.2, headY: 0.4, ...feet(1, -1.6, 0.9, 1.8, 0.7, 0.1), ...armR([-1.1, 0.7, -0.1]), ...armL([0.5, 0.7, -0.6]) }),
        at(36, { py: -0.6, yaw: 0.1, waistY: 0, chestX: -0.08, chestY: -0.1, headX: -0.1, headY: 0, ...feet(0.7, -0.6, 0.7, 0.8, 0.5, 0.2), ...armR([-2.75, 0.4, -0.35]), ...HIP }), at(56, { py: -0.8, yaw: 0.1, waistY: 0, chestX: -0.06, chestY: -0.1, headX: -0.08, headY: 0, ...feet(0.7, -0.6, 0.7, 0.8, 0.5, 0.2), ...armR([-2.7, 0.4, -0.4]), ...HIP }),
      ],
      live: (q, t) => {
        q.py += 0.5 * Math.abs(Math.sin((t - 36) * 0.16)) * ease((t - 34) / 10);
      },
    },
    lose: {
      keys: [
        at(0, { py: -1.8, chestX: 0.3, ...both(-0.2, 0.4, -0.6) }), at(22, p.kneel, { py: -4.8, chestX: 0.5, headX: 0.1 }),
        at(42, p.kneel, { py: -4.6, chestX: 0.46, chestY: 0.1, headX: 0.52, headZ: 0.14, ...armR([-0.3, 0.3, -0.3]), ...armL([-0.8, 0.16, -0.7]) }),
      ],
    },
  }),
  outrigger: (p) => ({
    enter: {
      keys: [
        at(0, p.kneel), at(10, p.kneel, { py: -3.7, ...both(-0.7, 0.2, -1.5) }), at(24, { py: -1.4, chestX: 0.1, headX: -0.2, ...feet(1.4, 0.9, 1.4, -0.8, 0.3, 0.4), ...both(-0.6, 0.5, -1.4) }),
        at(35, { py: -0.7, waistX: -0.04, chestX: -0.14, headX: -0.1, ...feet(1.4, 0.9, 1.4, -0.8, 0.3, 0.4), ...both(-0.2, 1.36, -0.3) }),
        at(48, { py: -1.2, waistX: 0.06, chestX: 0.06, headX: -0.16, ...feet(1.4, 0.9, 1.4, -0.8, 0.3, 0.4), ...both(-0.42, 0.56, -1.08) }),
      ],
      live: (q, t) => {
        q.chestZ += 0.05 * Math.sin(t * 0.09) * ease((t - 40) / 12);
      },
    },
    win: {
      keys: [
        at(0, { py: -1.6, chestX: 0.14, ...both(-0.4, 0.5, -1.1) }), at(14, { py: -2.4, waistX: 0.1, chestX: 0.24, headX: -0.2, ...feet(1.7, 0.6, 1.7, -0.4, 0.4, 0.4), ...both(-0.5, 0.3, -1.6) }),
        at(28, { py: -0.4, waistX: -0.08, chestX: -0.2, headX: -0.26, ...feet(1.7, 0.6, 1.7, -0.4, 0.4, 0.4), ...both(-2.2, 1.0, -0.5) }), at(50, { py: -0.7, waistX: -0.06, chestX: -0.16, headX: -0.2, ...feet(1.7, 0.6, 1.7, -0.4, 0.4, 0.4), ...both(-2.1, 1.0, -0.6) }),
      ],
    },
    lose: {
      keys: [
        at(0, { py: -1.4, chestX: 0.2, ...both(-0.3, 0.5, -0.8) }), at(24, p.kneel, { py: -3.7, chestX: 0.44, headX: 0.05 }),
        at(44, p.kneel, { py: -3.5, chestX: 0.4, headX: 0.44, ...both(-0.5, 0.62, -0.16), rg: 0.3, lg: 0.3 }),
      ],
    },
  }),
  capstan: (p) => ({
    enter: {
      keys: [
        at(0, p.kneel), at(9, p.kneel, { py: -4.4 }), at(24, { py: -1.6, yaw: 0.3, chestX: 0.16, headX: -0.2, ...feet(1.1, -1.3, 1.1, 1.7, 0.6, 0.1), ...armR([-0.3, 0.36, -1.7]), ...armL([-0.8, 0.5, -1.2]) }),
        at(34, { py: -0.5, yaw: 0.34, waistX: -0.04, chestX: -0.12, headX: -0.06, ...feet(1.1, -1.3, 1.1, 1.7, 0.6, 0.1), ...armR([-0.7, 0.34, -2.1]), ...armL([-0.3, 0.8, -1.0]) }),
        at(41, { py: -1.5, yaw: 0.36, waistX: 0.08, chestX: 0.12, headX: -0.18, ...feet(1.1, -1.5, 1.1, 1.9, 0.6, 0.1), ...armR([-0.36, 0.28, -1.2]), ...armL([-0.6, 0.46, -1.3]) }),
        at(56, { py: -1.1, yaw: 0.36, waistX: 0.05, chestX: 0.06, headX: -0.12, ...feet(1.1, -1.5, 1.1, 1.9, 0.6, 0.1), ...armR([-0.32, 0.28, -1.22]), ...armL([-0.56, 0.48, -1.32]) }),
      ],
    },
    win: {
      keys: [
        at(0, { py: -1.6, chestX: 0.16 }), at(16, { py: -1.9, yaw: 0.2, chestX: 0.2, headX: -0.1, ...feet(1.2, -0.9, 1.2, 1.2, 0.5, 0.2), ...armR([-0.5, 0.4, -1.6]), ...armL([-0.8, 0.4, -1.3]) }),
        at(32, { py: -0.4, yaw: 0.2, waistX: -0.06, chestX: -0.16, headX: -0.18, ...feet(1.2, -0.9, 1.2, 1.2, 0.5, 0.2), ...armR([-0.95, 0.36, -2.2]), ...HIP }), at(52, { py: -0.6, yaw: 0.2, waistX: -0.04, chestX: -0.12, headX: -0.14, ...feet(1.2, -0.9, 1.2, 1.2, 0.5, 0.2), ...armR([-0.92, 0.36, -2.14]), ...HIP }),
      ],
    },
    lose: {
      keys: [
        at(0, { py: -1.4, chestX: 0.22 }), at(24, p.kneel, { py: -4.4, chestX: 0.46, headX: 0.1 }),
        at(44, p.kneel, { py: -4.2, chestX: 0.42, headX: 0.5, ...armR([-0.5, 0.36, -0.5]), ...armL([-0.8, 0.2, -0.9]) }),
      ],
    },
  }),
};

const made = new Map<string, Record<ShowName, Show>>();
const showOf = (id: string, s: Style, name: ShowName): Show => {
  let set = made.get(id);
  if (!set) made.set(id, (set = { ...SHOWS[id]!(s.poses), fall: topple(s.poses), burst: rouse(s.poses, ROUSE[id]) }));
  return set[name];
};

function graspAt(list: Grasp, t: number): Grip | null {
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

const within = (r: readonly [number, number] | undefined, t: number): boolean => !!r && t >= r[0] && t < r[1];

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
    key: `show.${name}`, foot: "plant", stiff: show.brisk ?? 24, arms: show.brisk ?? 24, aim: undefined, aimK: 0, point: false, loose: false, trail: null,
    armed: within(show.armed, t), step: show.step?.find(([, a, b]) => t >= a && t < b)?.[0] ?? 0, look: 0, sunk: show.sunk ?? 0, ...(reel ? { reel } : {}),
  };
}
