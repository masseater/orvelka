import { Vector3 } from "three/webgpu";
import { type Fighter, meleeOf } from "../sim/state.ts";
import { type ActionDef, HEAVY, SYSTEM } from "../tuning.ts";
import { type Act, BRACES, actOf } from "./act.ts";
import type { Footing } from "./foot.ts";
import { type Key, clamp, ease, mix, play } from "./keys.ts";
import { type Channel, type Hold, type HoldName, KEEL, type Part, type Pose, type Style } from "./pose.ts";
import { add, over, put } from "./stance.ts";
import { type Arc, MIGHT, STRIKES, type Strike, type Tool } from "./strike.ts";

export interface Grip {
  h: Vector3;
  d: Vector3;
  e: Vector3;
}
export interface Hands {
  R: Grip | null;
  L: Grip | null;
  two: number;
  firm: boolean;
}
export interface Deed {
  key: string;
  foot: Footing | null;
  stiff: number;
  arms: number;
  aim: Act["aim"];
  aimK: number;
  point: boolean;
  loose: boolean;
  trail: Tool | null;
  armed: boolean;
  step: number;
  look: number;
  sunk: number;
}
export interface Setting {
  f: Fighter;
  s: Style;
  id: string;
  t: number;
  scale: number;
  aimY: number;
  aimP: number;
  jolt: number;
  speed: number;
}

const TAU = Math.PI * 2;
const LEAD: Partial<Record<Channel, number>> = {
  yaw: 1.7, pitch: 1.4, roll: 1.2, px: 1.4, pz: 1.7, py: 1.3, waistX: 1.1, waistY: 1.1, waistZ: 1.1, chestX: 0.5, chestY: 0.5, chestZ: 0.4, headX: 1.4, headY: 1.4,
  re: -0.7, rw: -1.2, rwy: -1.2, le: -0.7, lw: -1.2, lx: -0.6, ly: -0.6, lz: -0.6, sail: -2.4, sailUp: -2.4, sailBack: -2,
  Lx: 1.6, Lz: 1.6, Rx: 1.6, Rz: 1.6, Lp: 1.2, Rp: 1.2, Lh: 1.4, Lb: 1, La: 0.4, Rh: 1.4, Rb: 1, Ra: 0.4,
};
const HEEL: Partial<Record<Channel, number>> = { Rh: 0.6, Rb: -0.6, Lh: 0.6, Lb: -0.6 };
const FEET: readonly Channel[] = ["Lx", "Lz", "Rx", "Rz"];

const short = (o: Part, k: number, ground: boolean): Part => {
  const out: Part = { ...o };
  for (const c of FEET) if (out[c] !== undefined) out[c]! *= k;
  if (out.pz !== undefined) out.pz *= k * (ground ? 1 : 0.5);
  if (out.py !== undefined) out.py *= ground ? (out.py < 0 ? k : 1) : 0.25;
  return out;
};

const turnX = (v: Vector3, a: number): Vector3 => v.set(v.x, v.y * Math.cos(a) + v.z * Math.sin(a), v.z * Math.cos(a) - v.y * Math.sin(a));

const ray = (a: number, tilt: number): Vector3 => new Vector3(Math.sin(a) * Math.cos(tilt), -Math.sin(a) * Math.sin(tilt), Math.cos(a));

const held = (o: Hold): Grip => ({ h: new Vector3(...o.h), d: new Vector3(...o.d).normalize(), e: new Vector3(...o.e).normalize() });
const mixGrip = (a: Grip, b: Grip, k: number): Grip => ({ h: a.h.clone().lerp(b.h, k), d: a.d.clone().lerp(b.d, k).normalize(), e: a.e.clone().lerp(b.e, k).normalize() });
const mirror = (g: Grip): Grip => {
  g.h.x *= -1;
  g.d.x *= -1;
  g.e.x *= -1;
  return g;
};

function along(arc: Arc, reach: number, two: boolean, hand: number, edge: number, pitch: number): Grip {
  const way = Math.sign(arc.edge[1] - arc.edge[0]);
  const r = ray(hand, arc.tilt).multiplyScalar(arc.reach ?? reach);
  const d = ray(edge, arc.tilt);
  const e = new Vector3(Math.cos(edge) * Math.cos(arc.tilt) * way, -Math.cos(edge) * Math.sin(arc.tilt) * way, -Math.sin(edge) * way);
  const h = new Vector3(two ? -1.1 : -2.4, 1.3 + (arc.lift ?? 0), 0.7).add(r);
  if (two) {
    h.x = Math.max(h.x, -4.6);
    h.z = Math.max(h.z, -1.6);
  }
  for (const v of [h, d, e]) turnX(v, pitch * 0.6);
  return { h, d, e };
}

interface Beat {
  start: number;
  active: number;
  total: number;
}

function strike(p: Pose, hands: Hands, S: Strike, t: number, T: Beat, o: Setting, out: Deed, from: Part = {}, gripped = false): void {
  const g = o.f.grounded === 1;
  const long = T.active > 8;
  const pierce = !S.arc && !S.arcL;
  const s0 = Math.max(1.6, T.start - (S.swing ?? (pierce ? 6 : 5)));
  const s1 = long && !S.drill ? T.start + T.active : T.start + (pierce ? 1.2 : 4.4);
  const tw = Math.max(1, s0 * 0.62);
  const kick = S.tool === "legR" || S.tool === "legL";
  const wind = short(S.wind, o.scale, g);
  const hit = short(S.hit, o.scale, g);
  const after = S.after ? short(S.after, o.scale, g) : over(hit, 0.82);
  const hold = Math.max(s1 + 3, Math.min(s1 + 11, T.total - 12));
  const keys: Key[] = [[0, from], [tw, wind], [s0, over(wind, 1.08)], [s1, hit], [s1 + 2.6, over(hit, 1.06)], [hold, after], [Math.max(hold + 6, T.total - 1), {}]];
  const lead = (c: Channel): number => (kick && HEEL[c] !== undefined ? HEEL[c]! : (LEAD[c] ?? 0));
  play(p, keys, t, lead);
  const aim = clamp(o.aimP, -0.7, 0.7) * ease(t / 6) * (1 - ease((t - s1 - 6) / 10));
  p.pitch -= aim * 0.3;
  p.chestX -= aim * 0.18;
  if (kick) p.Rh += aim * 0.6;

  let whirl = false;
  if (S.turns && (long || T.start >= 9)) {
    const [a, b] = long ? [T.start - 5, T.start + T.active + 3] : [Math.min(1, s0 * 0.2), T.start - 0.5];
    const u = clamp((t - a) / (b - a), 0, 1);
    whirl = u > 0 && t < b + 3;
    p.spin += TAU * S.turns * (long ? mix(ease(u), u, 0.6) : ease(u));
    if (long) {
      const lean = Math.sin(clamp((t - a) / (b - a), 0, 1) * Math.PI);
      p.cart += 0.12 * lean * Math.sin(p.spin);
    }
  }
  if (S.flip) {
    const [a, b] = S.flip > 0 ? [0.5, T.start] : [s0 + 1, Math.min(T.total - 6, s1 + 17)];
    const u = clamp((t - a) / (b - a), 0, 1);
    p.tumble -= TAU * S.flip * ease(u);
    if (g) p.py += 3.2 * Math.sin(u * Math.PI);
  }
  if (S.drill && t > T.start - 1 && t < T.start + T.active + 1) {
    const beat = ((t - T.start) % 4) / 4;
    p.pz += 0.7 * Math.exp(-beat * 3) - 0.2;
    p.chestX += 0.05 * Math.sin(t * 2.6);
    p.roll += 0.03 * Math.sin(t * 3.1);
  }

  const reach = o.s.wield?.reach ?? 6;
  const swingAt = (arc: Arc): Grip => {
    const drift = ease(t / Math.max(1, s0));
    const u = clamp((t - s0) / (s1 - s0), 0, 1);
    const past = clamp((t - s1) / 7, 0, 1);
    const [h0, h1] = arc.hand;
    const [e0, e1] = arc.edge;
    const hand = h0 * (0.92 + 0.08 * drift) + (h1 - h0) * ease(u * 1.1) + (h1 - h0) * 0.05 * Math.sin(past * Math.PI * 0.5);
    const edge = e0 * (0.88 + 0.12 * drift) + (e1 - e0) * ease(u * 1.04 - 0.04) + (e1 - e0) * 0.07 * Math.sin(past * Math.PI * 0.5);
    return along(arc, reach, !!S.two, hand, edge, o.aimP * ease(t / 6));
  };
  const home = held({ ...KEEL.guard, ...o.s.wield?.keel?.guard });
  const calm = ease((t - s1 - 6) / Math.max(6, T.total - s1 - 8));
  if (S.arc) hands.R = mixGrip(swingAt(S.arc), home, calm);
  if (S.arcL) hands.L = mirror(mixGrip(swingAt(S.arcL), home, calm));
  if (S.lance) {
    const u = ease((t - s0) / (T.start + 0.8 - s0));
    const back = ease((t - Math.max(T.start + T.active + 2, s1 + 3)) / 9);
    const dir = S.lance.dir ?? [0.05, 0, 1];
    const w: Grip = { h: new Vector3(...S.lance.wind), d: new Vector3(dir[0] + 0.1, dir[1], dir[2]).normalize(), e: new Vector3(0, -1, 0) };
    const x: Grip = { h: new Vector3(...S.lance.hit), d: new Vector3(...dir).normalize(), e: new Vector3(0, -1, 0) };
    const now = mixGrip(w, x, u);
    if (S.drill && t > T.start) now.h.z += 0.5 * Math.sin(t * 2.2);
    for (const v of [now.h, now.d, now.e]) turnX(v, o.aimP * 0.8 * ease(t / 6));
    hands.R = mixGrip(now, home, back);
  }
  hands.two = S.two ? (gripped ? 1 : ease(t / 5)) * (1 - ease((t - s1 - 8) / 8)) : 0;
  hands.firm = t > s0 - 1 && t < s1 + 7;
  p.rg = p.rg || 1;
  if (S.two) p.lg = 1.1;

  out.stiff = t < s0 ? 27 : 32;
  out.arms = t < s0 ? 25 : 32;
  out.look = 1;
  const flips = !!S.flip && Math.abs(p.tumble) > 0.05;
  const stand: Footing = o.speed > 0.55 || whirl ? "ride" : "plant";
  out.foot = g && !flips && (t > s0 + 1 || t > T.start - 4) && !(kick && t < s1 + 4) ? stand : "free";
  if (g && kick && S.tool === "legR" && !flips && t > 3) out.foot = stand;
  out.step = kick && t < s1 + 6 ? (S.tool === "legR" ? 2 : 1) : 0;
  out.trail = t >= (long ? T.start - 3 : s0) && t <= s1 + 1.5 ? S.tool : null;
  out.armed = S.tool === "blade" || S.tool === "pole";
  p.sailBack += 0.5;
  p.sail *= 0.4;
}

const READY = ["waistY", "chestY", "rx", "ry", "rz", "re", "lx", "ly", "lz", "le"] as const;
const approach = (s: Style, S: Strike, k: number): Part => {
  const base: Part = { ...s.poses.dash, pitch: 0.86, headX: -0.6, chestX: -0.12 };
  for (const c of READY) if (S.wind[c] !== undefined) base[c] = mix(base[c] ?? s.carry[c] ?? 0, S.wind[c]!, 0.62 * k);
  return base;
};

const muzzleTime = (a: ActionDef): number => (a.spawns ?? []).reduce((m, s) => Math.max(m, s.at), a.start);

function arm(p: Pose, hands: Hands, A: Act, t: number, a: ActionDef, o: Setting, out: Deed): void {
  const { f, s } = o;
  const g = f.grounded === 1;
  const start = Math.max(3, a.start);
  const last = Math.max(muzzleTime(a), a.glide ? a.glide.to : 0, a.barrier ? a.barrier.to : 0);
  const long = (a.spawns ?? []).find((x) => x.shot.kind === "laser");
  const tail = long ? last + Math.min(40, a.total - last - 14) : last + (A.settle ?? 8);
  const end = Math.max(start + 4, a.total - 1);
  const release = clamp(tail, start + 5, Math.max(start + 5.5, end - 9));
  const free = a.move === "free" && !f.actTurned;
  const on = ease(t / (start * 0.75)) * (1 - ease((t - release) / (end - release)));
  const brace = BRACES[free ? "none" : A.legs === "none" ? "stand" : A.legs];
  if (!free) put(p, short(g ? brace.ground : brace.air, o.scale, g), on);
  if (!free) put(p, { yaw: 0, waistY: 0, chestY: 0, waistX: 0, chestX: 0, chestZ: 0, headX: 0 }, on);
  else if (A.aim) put(p, { waistY: 0, chestY: 0 }, on);
  const ready = A.ready;
  const fire = A.fire ? { ...ready, ...A.fire } : ready;
  const keys: Key[] = A.fire
    ? [[0, {}], [start * 0.62, over(ready, 1.06)], [Math.max(start * 0.7, start - 2.6), over(ready, 1.1)], [start + 2, over(fire, 1.1, ready)], [start + 7, fire], [release, over(fire, 0.95, ready)], [end, {}]]
    : [[0, {}], [start * 0.62, over(ready, 1.05)], [start, ready], [release, ready], [end, {}]];
  play(p, keys, t, (c) => (A.fire ? (LEAD[c] ?? 0) * 0.7 : 0));
  if (A.aim) {
    const lead = A.aim === "both" || A.aim === "body" ? 0 : (A.lead ?? (A.two ? 0.5 : -0.1)) * (A.aim === "R" ? 1 : -1);
    const lean = f.actTurned || a.move === "stop" ? 1.75 : 1.5;
    const body = clamp(o.aimY - lead, -lean, lean);
    p.waistY += body * 0.42 * on;
    p.chestY += body * 0.5 * on;
    if (!free) p.yaw += body * 0.1 * on;
    const rest = clamp(o.aimY - body, -0.9, 0.9);
    const lift = -o.aimP - (p.pitch + p.chestX + p.waistX) * 0.9;
    if (A.aim === "R" || A.aim === "both") put(p, { rx: -1.54 + lift, ry: rest, rz: 0.02, re: -0.05, rw: A.aim === "both" ? 0 : s.aimWrist, rwy: 0 }, on);
    if (A.aim === "L" || A.aim === "both") put(p, { lx: -1.54 + lift, ly: rest, lz: 0.02, le: -0.05, lw: -1.35, lg: -0.3 }, on);
    p.aimP = o.aimP * on;
    if (A.two) p.hold = on;
    out.aim = A.aim;
    out.aimK = on;
  }
  if (A.shake && t > start && t < release) {
    const k = A.shake * (long ? 1 : 0.6);
    add(p, { chestX: 0.012 * Math.sin(t * 2.7), chestY: 0.01 * Math.sin(t * 3.3), py: 0.05 * Math.sin(t * 2.1), pz: -0.25 + 0.06 * Math.sin(t * 2.9) }, k);
  }
  if (A.spin) p.spin += TAU * A.spin * ease((t - 1) / (last - 1));
  if (a.glide && t > 1 && t < a.glide.to + 2) p.heat = 1;
  if (a.move === "stop" && !g) p.heat = Math.max(p.heat, 0.5);
  out.stiff = 26;
  out.arms = t < start ? 27 : 24;
  if (!free) out.foot = g ? (o.speed > 0.5 || (a.glide && t < a.glide.to) ? "ride" : "plant") : "free";
  if (A.point) {
    const y = clamp(o.aimY, -1.9, 1.9);
    const d = new Vector3(Math.sin(y) * Math.cos(o.aimP), Math.sin(o.aimP), Math.cos(y) * Math.cos(o.aimP));
    const far = 4.8 - o.jolt * 6;
    hands.R = { h: new Vector3(-1.9 * Math.cos(y) + d.x * far, 1.4 + d.y * 4.6, 1.9 * Math.sin(y) + d.z * far), d, e: new Vector3(0, -1, 0) };
    out.point = on > 0.05;
    if (t > release) hands.R = null;
  }
  out.loose = !!A.loose;
}

function strikesOf(id: string, key: string, stages: number): readonly Strike[] {
  const own = STRIKES[`${id}.${key}`];
  if (own) return own;
  const plain = STRIKES[`${id}.n`]!;
  const turns = Math.max(1, plain.length - 1);
  return Array.from({ length: stages }, (_, i) => (i === stages - 1 ? plain.at(-1)! : plain[i % turns]!));
}

export function perform(p: Pose, hands: Hands, o: Setting): Deed | null {
  const { f, s, id } = o;
  const out: Deed = { key: "", foot: null, stiff: 24, arms: 22, aim: undefined, aimK: 0, point: false, loose: false, trail: null, armed: false, step: 0, look: 1, sunk: 0 };
  if (f.mk) {
    const { stages } = meleeOf(f)!;
    const list = strikesOf(id, f.mk, stages.length);
    const S = list[Math.min(f.mStage, list.length - 1)]!;
    const T = stages[Math.min(f.mStage, stages.length - 1)]!;
    out.key = `${f.mk}${f.mStage}.${f.mPhase}`;
    if (f.mPhase === 0) {
      put(p, approach(s, S, ease(o.t / 8)));
      if (S.arc) hands.R = along(S.arc, s.wield?.reach ?? 6, !!S.two, S.arc.hand[0] * 0.8, S.arc.edge[0] * 0.92, 0);
      else if (S.lance) hands.R = { h: new Vector3(...S.lance.wind), d: new Vector3(0.12, 0.05, 1).normalize(), e: new Vector3(0, -1, 0) };
      if (S.arcL) hands.L = mirror(along(S.arcL, s.wield?.reach ?? 6, false, S.arcL.hand[0] * 0.8, S.arcL.edge[0] * 0.92, 0));
      hands.two = S.two ? ease(o.t / 6) : 0;
      p.heat = 1;
      p.sailBack = 0.7;
      out.stiff = 27;
      out.arms = 22;
      out.foot = "free";
      out.armed = S.tool === "blade" || S.tool === "pole";
      return out;
    }
    const before = f.mStage > 0 ? list[Math.min(f.mStage - 1, list.length - 1)]! : null;
    strike(p, hands, S, o.t / (f.burstLeft > 0 ? SYSTEM.melee.tempo : 1), T, o, out, before ? short(before.hit, o.scale, f.grounded === 1) : approach(s, S, 1), before ? !!before.two : !!S.two);
    return out;
  }
  const a = f.act;
  if (!a) return null;
  const might = MIGHT[a.id] ?? MIGHT[a.id.slice(0, a.id.lastIndexOf("."))];
  const heavy = HEAVY[a.id];
  out.key = a.id;
  if (might && (might.strike || heavy)) {
    const start = heavy?.start ?? a.start;
    const active = heavy?.active ?? 6;
    if (might.flurry && o.t >= start - 5) {
      const every = might.every ?? 10;
      const n = Math.floor((o.t - start + 5) / every);
      if (n < might.flurry.length) {
        out.key = `${a.id}#${n}`;
        strike(p, hands, might.flurry[n]!, o.t - (start - 5 + n * every), { start: 5, active: 4, total: 40 }, o, out, n ? short(might.flurry[n - 1]!.hit, o.scale, false) : {}, n > 0 && !!might.flurry[n - 1]!.two);
        out.foot = "free";
        p.heat = 0.9;
        return out;
      }
      if (might.last) {
        out.key = `${a.id}#z`;
        const from = start - 5 + might.flurry.length * every;
        strike(p, hands, might.last, o.t - from, { start: 16, active: 5, total: a.total - from }, o, out, short(might.flurry.at(-1)!.hit, o.scale, false), !!might.flurry.at(-1)!.two);
        return out;
      }
    }
    const S = might.strike ?? might.flurry![0]!;
    strike(p, hands, S, o.t, { start, active: Math.min(active, 8), total: a.total }, o, out);
    if (a.glide && o.t < start - 5) {
      out.foot = "free";
      p.heat = 1;
    }
    return out;
  }
  arm(p, hands, actOf(a.id, a.weapon), o.t, a, o, out);
  return out;
}

export const carryHold = (s: Style, name: HoldName): Grip => held({ ...KEEL[name], ...s.wield?.keel?.[name] });
