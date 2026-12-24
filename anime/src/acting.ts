import { EYES } from "./cast/hero.ts";
import type { DollPose, Reach, V3 } from "./doll.ts";
import { clamp, ease, lerp, ramp, wob } from "./kit.ts";
import { type Face, type Pose, blend, over } from "./rig.ts";

const rest: Pose = {
  hips: [0, 0, 0], hipsTurn: [0, 0, 0], chest: [0, 0, 0], head: [0, 0, 0], knees: 14, hatch: 0,
  footL: { at: [0, 0, 0], yaw: 8, pitch: 0, toe: 0, roll: 0 }, footR: { at: [0, 0, 0], yaw: -8, pitch: 0, toe: 0, roll: 0 },
  L: { a: [0, 0, 10], b: [-14, 0, 0], c: [0, 0, 0], grip: 0.35 }, R: { a: [0, 0, 10], b: [-14, 0, 0], c: [0, 0, 0], grip: 0.35 },
};
export const pose = (p: Pose): Pose => over(rest, p);

export const P: Record<string, Pose> = {
  stand: pose({}),
  ready: pose({ hips: [0, -1.1, -0.2], hipsTurn: [8, 0, 0], chest: [6, 0, 0], head: [-12, 0, 0], knees: 24, footL: { at: [0.7, 0, 0.8], yaw: 18 }, footR: { at: [-0.7, 0, -0.6], yaw: -26 }, L: { a: [-24, 0, 26], b: [-56, 0, 0], grip: 0.85 }, R: { a: [-10, 0, 30], b: [-62, 0, 0], grip: 0.85 } }),
  sit: pose({ hips: [0, -3.4, -1.6], hipsTurn: [6, 0, 0], chest: [6, 0, 0], head: [6, 0, 0], knees: 20, footL: { at: [0.6, 0, 1.6], yaw: 14 }, footR: { at: [-0.6, 0, 1.6], yaw: -14 }, L: { a: [-26, 0, 14], b: [-66, 0, 0], grip: 0.4 }, R: { a: [-26, 0, 14], b: [-66, 0, 0], grip: 0.4 } }),
  crouch: pose({ hips: [0, -3.5, -1.0], hipsTurn: [18, 0, 0], chest: [10, 0, 0], head: [-14, 0, 0], knees: 30, footL: { at: [0.8, 0, 0.8], yaw: 22 }, footR: { at: [-0.8, 0, 0.8], yaw: -22 }, L: { a: [-20, 0, 24], b: [-60, 0, 0], grip: 0.5 }, R: { a: [-20, 0, 24], b: [-60, 0, 0], grip: 0.5 } }),
  coil: pose({ hips: [0, -2.5, -0.7], hipsTurn: [16, 0, 0], chest: [12, 0, 0], head: [-16, 0, 0], knees: 22, footL: { at: [0.5, 0, 0.4], yaw: 14 }, footR: { at: [-0.5, 0, 0.4], yaw: -14 }, L: { a: [38, 0, 26], b: [-34, 0, 0], grip: 0.8 }, R: { a: [38, 0, 26], b: [-34, 0, 0], grip: 0.8 } }),
  leap: pose({ hips: [0, 0.2, 0], hipsTurn: [-6, 0, 0], chest: [-6, 0, 0], head: [-14, 0, 0], knees: 10, footL: { at: [0.1, -0.2, -0.7], yaw: 6, pitch: 44, toe: 20 }, footR: { at: [-0.1, 0.2, -0.1], yaw: -6, pitch: 36, toe: 20 }, L: { a: [-28, 0, 34], b: [-24, 0, 0], grip: 0.8 }, R: { a: [-20, 0, 34], b: [-24, 0, 0], grip: 0.8 } }),
  hang: pose({ hips: [0, 0, 0], hipsTurn: [10, 0, 0], chest: [6, 0, 0], head: [6, 0, 0], knees: 24, footL: { at: [0.5, 1.7, -0.5], yaw: 14, pitch: 26, toe: 8 }, footR: { at: [-0.5, 2.5, 0.8], yaw: -14, pitch: 14, toe: 6 }, L: { a: [-14, 0, 58], b: [-34, 0, 0], grip: 0.4 }, R: { a: [-14, 0, 58], b: [-34, 0, 0], grip: 0.4 } }),
  fall: pose({ hips: [0, 0, 0], hipsTurn: [6, 0, 0], chest: [4, 0, 0], head: [14, 0, 0], knees: 16, footL: { at: [0.5, 0.5, 0.3], yaw: 12, pitch: 14, toe: 0 }, footR: { at: [-0.5, 0.9, 0.5], yaw: -12, pitch: 14, toe: 0 }, L: { a: [-6, 0, 74], b: [-26, 0, 0], grip: 0.2 }, R: { a: [-6, 0, 74], b: [-26, 0, 0], grip: 0.2 } }),
  touch: pose({ hips: [0, -0.3, 0], hipsTurn: [4, 0, 0], chest: [4, 0, 0], head: [16, 0, 0], knees: 16, footL: { at: [0.5, 0, 0.2], yaw: 12, pitch: 18, toe: -16 }, footR: { at: [-0.5, 0.25, 0.4], yaw: -12, pitch: 18, toe: -16 }, L: { a: [-10, 0, 62], b: [-24, 0, 0], grip: 0.1 }, R: { a: [-10, 0, 62], b: [-24, 0, 0], grip: 0.1 } }),
  sink: pose({ hips: [0, -3.0, -0.7], hipsTurn: [10, 0, 0], chest: [4, 0, 0], head: [14, 0, 0], knees: 28, footL: { at: [0.6, 0, 0.3], yaw: 18 }, footR: { at: [-0.6, 0, 0.3], yaw: -18 }, L: { a: [-22, 0, 40], b: [-34, 0, 0], grip: 0.08 }, R: { a: [-22, 0, 40], b: [-34, 0, 0], grip: 0.08 } }),
  slam: pose({ hips: [0, -3.1, -0.8], hipsTurn: [24, 0, 0], chest: [16, 0, 0], head: [-6, 0, 0], knees: 26, footL: { at: [1.0, 0, 0.6], yaw: 24 }, footR: { at: [-1.0, 0, -0.3], yaw: -24 }, L: { a: [-6, 0, 50], b: [-30, 0, 0], grip: 0.9 }, R: { a: [-6, 0, 50], b: [-30, 0, 0], grip: 0.9 } }),
  dash: pose({ hips: [0, -0.8, 0], hipsTurn: [34, 0, 0], chest: [10, 0, 0], head: [-40, 0, 0], knees: 12, footL: { at: [0.2, 1.6, -3.4], yaw: 6, pitch: 62, toe: 10 }, footR: { at: [-0.2, 1.1, -2.2], yaw: -6, pitch: 50, toe: 10 }, L: { a: [36, 0, 26], b: [-40, 0, 0], grip: 0.85 }, R: { a: [30, 0, 26], b: [-46, 0, 0], grip: 0.85 } }),
  skate: pose({ hips: [0, -1.7, -0.3], hipsTurn: [18, 16, 0], chest: [10, 6, 0], head: [-22, -14, 0], knees: 20, footL: { at: [0.7, 0, 1.6], yaw: 16 }, footR: { at: [-0.7, 0, -1.8], yaw: -30, pitch: 0 }, L: { a: [-30, 0, 34], b: [-50, 0, 0], grip: 0.85 }, R: { a: [26, 0, 34], b: [-50, 0, 0], grip: 0.85 } }),
  cock: pose({ hips: [0, -1.4, -0.4], hipsTurn: [10, -38, 0], chest: [6, -26, 0], head: [-10, 50, 0], knees: 18, footL: { at: [0.5, 0, 1.9], yaw: 10 }, footR: { at: [-0.7, 0, -1.6], yaw: -46 }, L: { a: [-62, 30, 20], b: [-40, 0, 0], grip: 0.8 }, R: { a: [52, 0, 32], b: [-104, 0, 0], grip: 1 } }),
  punch: pose({ hips: [0, -1.3, 1.5], hipsTurn: [16, 34, 0], chest: [10, 30, 0], head: [-12, -46, 0], knees: 14, footL: { at: [0.5, 0, 2.6], yaw: 6 }, footR: { at: [-0.7, 0.3, -2.0], yaw: -40, pitch: 34, toe: -20 }, L: { a: [40, 0, 34], b: [-70, 0, 0], grip: 0.8 }, R: { a: [-92, 26, 4], b: [-4, 0, 0], grip: 1 } }),
  aimR: pose({ hips: [0, -1.0, -0.3], hipsTurn: [2, -8, 0], chest: [2, -10, 0], head: [-4, 14, 0], knees: 20, footL: { at: [0.7, 0, 1.0], yaw: 14 }, footR: { at: [-0.7, 0, -1.2], yaw: -30 }, L: { a: [-66, -34, 8], b: [-60, 0, 0], grip: 0.6 }, R: { a: [-84, 4, 6], b: [-4, 0, 0], grip: 1 } }),
  kneel: pose({ hips: [0, -3.9, -0.6], hipsTurn: [22, 0, 0], chest: [18, 0, 0], head: [6, 0, 0], knees: 12, footL: { at: [0.5, 0, 1.6], yaw: 12 }, footR: { at: [-0.4, 0.1, -2.4], yaw: -10, pitch: 48, toe: -40 }, L: { a: [-46, 0, 10], b: [-56, 0, 0], grip: 0.6 }, R: { a: [-30, 0, 18], b: [-10, 0, 0], grip: 0.9 } }),
  cringe: pose({ hips: [0, -2.0, -0.5], hipsTurn: [10, 0, 0], chest: [10, 0, 0], head: [14, 0, 0], knees: 6, footL: { at: [-0.1, 0, 0.3], yaw: -6 }, footR: { at: [0.1, 0, 0.3], yaw: 6 }, L: { a: [-34, 0, 32], b: [-92, 0, 0], grip: 0.75 }, R: { a: [-34, 0, 32], b: [-92, 0, 0], grip: 0.75 } }),
  hit: pose({ hips: [0, -0.8, -0.8], hipsTurn: [-22, 14, 6], chest: [-16, 12, 0], head: [-24, 10, 8], knees: 22, footL: { at: [0.6, 0.3, 1.2], yaw: 20, pitch: -16 }, footR: { at: [-0.6, 0, -0.8], yaw: -20 }, L: { a: [-60, 0, 64], b: [-30, 0, 0], grip: 0.1 }, R: { a: [-40, 0, 70], b: [-40, 0, 0], grip: 0.1 } }),
};

export const face = (name: keyof typeof EYES, f: Face = {}): Face => ({ ...EYES[name]!, ...f });

export const breathe = (p: Pose, t: number, k = 1): Pose => {
  const s = Math.sin(t * 1.7) * k;
  return { ...p, hips: [p.hips?.[0] ?? 0, (p.hips?.[1] ?? 0) + s * 0.05, p.hips?.[2] ?? 0], chest: [(p.chest?.[0] ?? 0) + s * 0.7, p.chest?.[1] ?? 0, p.chest?.[2] ?? 0], head: [(p.head?.[0] ?? 0) - s * 0.5, p.head?.[1] ?? 0, p.head?.[2] ?? 0] };
};

export interface Hop {
  up: number;
  down: number;
  high: number;
  soft: number;
  hang?: number;
  pre?: number;
}
export function hop(t: number, o: Hop): { y: number; pose: Pose; air: boolean; since: number; thrust: number } {
  const pre = o.pre ?? 0.28;
  const span = o.down - o.up;
  if (t < o.up) {
    const k = ease.io(ramp(t, o.up - pre, o.up - 0.06));
    return { y: 0, pose: blend(P.ready!, P.coil!, k), air: false, since: -1, thrust: ramp(t, o.up - 0.1, o.up) };
  }
  if (t < o.down) {
    const u = (t - o.up) / span;
    const h = o.hang ?? 0.35;
    const w = u < 0.5 - h / 2 ? ease.out((u / (0.5 - h / 2))) : u < 0.5 + h / 2 ? 1 : 1 - (o.soft > 0.5 ? ease.io((u - 0.5 - h / 2) / (0.5 - h / 2)) : ease.in((u - 0.5 - h / 2) / (0.5 - h / 2)));
    const p = u < 0.16 ? blend(P.coil!, P.leap!, ease.out3(u / 0.16)) : u < 0.5 ? blend(P.leap!, P.hang!, ease.io((u - 0.16) / 0.34)) : u < 0.8 ? blend(P.hang!, P.fall!, ease.io((u - 0.5) / 0.3)) : blend(P.fall!, P.touch!, ease.io((u - 0.8) / 0.2));
    return { y: o.high * w + Math.sin(t * 5) * 0.05 * w, pose: p, air: true, since: -1, thrust: u < 0.45 ? 1 : o.soft > 0.5 ? 0.25 + 0.5 * ramp(u, 0.75, 1) : 0 };
  }
  const s = t - o.down;
  let p: Pose;
  if (o.soft > 0.5) p = s < 0.95 ? blend(P.touch!, P.sink!, ease.io(ramp(s, 0, 0.95))) : blend(P.sink!, P.ready!, ease.io(ramp(s, 1.05, 1.9)));
  else {
    p = s < 0.09 ? blend(P.touch!, P.slam!, ease.out(s / 0.09)) : blend(P.slam!, P.ready!, ease.io(ramp(s, 0.55, 1.25)));
    const b = Math.exp(-s * 7) * Math.cos(s * 38) * 0.35;
    p = { ...p, hips: [p.hips![0], p.hips![1] + b, p.hips![2]] };
  }
  return { y: 0, pose: p, air: false, since: s, thrust: o.soft > 0.5 ? 0.6 * (1 - ramp(s, 0, 0.35)) : 0 };
}

export const tremble = (p: Pose, t: number, k: number): Pose => ({ ...p, hips: [(p.hips?.[0] ?? 0) + wob(t * 24, 1) * 0.07 * k, (p.hips?.[1] ?? 0) + wob(t * 26, 2) * 0.08 * k, p.hips?.[2] ?? 0] });

const mirror = (r: Reach): Reach => {
  const m = (v?: V3): V3 | undefined => v && [-v[0], v[1], v[2]];
  return { ...r, palm: m(r.palm), face: m(r.face), toward: m(r.toward), hint: m(r.hint) };
};
export const both = (l: Reach, r = l): { handL: Reach; handR: Reach } => ({ handL: l, handR: mirror(r) });
const FOLD: Reach = { palm: [0.014, 0.052, 0.205], face: [0, -1, -0.75], toward: [-1, -0.1, 0.22], hint: [1, -0.3, -0.5], on: "hips" };
export const LAP = both(FOLD, { ...FOLD, palm: [0.012, 0.088, 0.228] });
export const APART = both({ palm: [0.17, 0.05, 0.12], face: [0, -1, -0.1], toward: [-0.3, -0.2, 1], hint: [1, -0.1, -0.6], on: "hips" });
export const I: Record<string, DollPose> = {
  stand: { handL: { at: [0.11, 0.66, 0.13] }, handR: { at: [-0.11, 0.66, 0.13] } },
  sit: { hips: [0, 0.0, 0], hipsTurn: [-6, 0, 0], spine: [5, 0, 0], footL: { at: [0.02, 0.28, 0.36] }, footR: { at: [-0.02, 0.28, 0.36] }, ...LAP },
};

export function walk(t: number, o: { hz?: number; stride?: number; lift?: number; bob?: number } = {}): DollPose {
  const w = t * (o.hz ?? 1.7) * Math.PI * 2, s = o.stride ?? 0.17, l = o.lift ?? 0.07;
  const f = (p: number): { at: [number, number, number]; pitch: number } => ({ at: [0, Math.max(0, Math.sin(w + p)) * l, Math.cos(w + p) * -s], pitch: Math.sin(w + p) > 0 ? 18 * Math.sin(w + p) : 0 });
  return {
    hips: [0, -0.012 - Math.abs(Math.sin(w)) * (o.bob ?? 0.016) * -1 - 0.012, 0], hipsTurn: [3, Math.cos(w) * -7, Math.sin(w) * 1.6], chest: [2, Math.cos(w) * 9, 0], head: [-3, Math.cos(w) * -3, 0],
    footL: f(0), footR: f(Math.PI),
    handL: { at: [0.27, 0.66, Math.cos(w) * 0.13] }, handR: { at: [-0.27, 0.66, Math.cos(w) * -0.13] },
  };
}
export const run = (t: number): DollPose => {
  const w = walk(t, { hz: 2.7, stride: 0.27, lift: 0.17, bob: 0.05 });
  return { ...w, spine: [12, 0, 0], head: [-10, 0, 0] };
};
export { blend, clamp, lerp, over, rest };
