import { hasMech } from "../mech/index.ts";
import { ANY } from "../net/table.ts";
import { STAGES } from "../sim/stage.ts";
import type { Slot } from "../sim/state.ts";
import { BURSTS, CPU, MACHINES, type BurstId } from "../tuning.ts";
import { COURSES } from "./course.ts";
import { DEVICES, type DeviceId } from "./devices.ts";
import type { Cast } from "./lots.ts";
import type { MatchConfig } from "./match.ts";

export type Kind = "tag" | "solo" | "pair" | "training" | "course" | "watch" | "endless";
export { ANY };
export const ROSTER: readonly number[] = MACHINES.map((m, i) => ({ m, i })).filter(({ m }) => hasMech(m.id)).sort((p, q) => q.m.cost - p.m.cost || p.i - q.i).map(({ i }) => i);
export const COSTS: readonly number[] = [...new Set(ROSTER.map((i) => MACHINES[i]!.cost))];

export const PLAYERS = ["me", "mate", "foeA", "foeB"] as const;
export const WATCHED = ["oneA", "oneB", "twoA", "twoB"] as const;
export const SQUADS: readonly [string, string] = ["1組", "2組"];
export type Seat = (typeof PLAYERS)[number] | (typeof WATCHED)[number];
export interface Form {
  me: number;
  meBurst: number;
  mate: number;
  mateBurst: number;
  foeA: number;
  foeB: number;
  stage: number;
  level: number;
  two: number;
  devA: number;
  devB: number;
  oneA: number;
  oneB: number;
  mindA: number;
  twoA: number;
  twoB: number;
  mindB: number;
  site: number;
}

const FIRST: Form = { me: 0, meBurst: 0, mate: 2, mateBurst: 1, foeA: 1, foeB: 6, stage: 0, level: 2, two: 0, devA: 0, devB: 1, oneA: ANY, oneB: ANY, mindA: 4, twoA: ANY, twoB: ANY, mindB: 4, site: ANY };

export function formOf(raw: Readonly<Record<string, unknown>>): Form {
  const f = { ...FIRST };
  const from = (list: readonly number[], k: keyof Form): void => {
    if (list.includes(raw[k] as number)) f[k] = raw[k] as number;
  };
  const upTo = (n: number): number[] => Array.from({ length: n }, (_, i) => i);
  for (const k of [...PLAYERS, ...WATCHED]) from([...ROSTER, ANY], k);
  for (const k of ["meBurst", "mateBurst"] as const) from(upTo(BURSTS.length), k);
  for (const k of ["stage", "site"] as const) from([...upTo(STAGES.length), ANY], k);
  for (const k of ["level", "mindA", "mindB"] as const) from(upTo(CPU.levels.length), k);
  from([0, 1], "two");
  for (const k of ["devA", "devB"] as const) from(upTo(DEVICES.length), k);
  if (f.devA === f.devB) f.devB = f.devA === 0 ? 1 : 0;
  return f;
}

export function hand(f: Form, k: "devA" | "devB", to: number): void {
  const other = k === "devA" ? "devB" : "devA";
  if (f[other] === to) f[other] = f[k];
  f[k] = to;
}

export const EVERY: DeviceId[] = [...DEVICES];
const slot = (machine: number, burst: number): Slot => ({ machine, burst: burst as BurstId });

export interface Order {
  seed: number;
  cpu?: boolean;
  course?: { id: string; leg: number };
}

const anywhere = (seed: number): number => ((Math.imul(seed ^ (seed >>> 15), 0x2c1b3c6d) ^ 0x297a2d39) >>> 8) % STAGES.length;

export function sortie(kind: Exclude<Kind, "endless">, f: Cast, o: Order): MatchConfig {
  const lots = f.lots ? { lots: true } : {};
  const alone = kind === "solo" || kind === "training";
  const place = kind === "watch" ? f.site : f.stage;
  const stage = place === ANY ? anywhere(o.seed | 0 || 1) : place;
  if (kind === "watch") {
    const slots = WATCHED.map((k, i) => slot(f[k], (o.seed >>> (i * 2)) % BURSTS.length));
    return { setup: { stage, seed: o.seed, slots }, humans: [], levels: [f.mindA, f.mindA, f.mindB, f.mindB], mode: "battle", kind, ...lots };
  }
  const me = slot(f.me, f.meBurst);
  const ally = slot(f.mate, f.mateBurst);
  const [foeA, foeB] = [slot(f.foeA, alone ? 1 : 0), slot(f.foeB, 1)];
  const helper = Math.max(2, f.level);
  if (kind === "course") {
    const { id, leg } = o.course!;
    const to = COURSES.find((c) => c.id === id)!.legs[leg]!;
    return { setup: { stage: to.stage, seed: o.seed, slots: [me, ally, slot(to.foes[0], 0), slot(to.foes[1], 1)] }, humans: [{ slot: 0, devices: EVERY }], levels: [2, Math.max(3, to.level - 1), to.level, to.level], mode: "course", title: COURSES.find((c) => c.id === id)!.name, course: o.course!, ...lots };
  }
  if (kind === "pair") {
    const versus = f.two === 1;
    const slots = versus ? [me, slot(f.foeA, 1), ally, foeB] : [me, ally, foeA, foeB];
    return { setup: { stage, seed: o.seed, slots }, humans: [{ slot: 0, devices: [DEVICES[f.devA]!] }, { slot: versus ? 2 : 1, devices: [DEVICES[f.devB]!] }], levels: [f.level, f.level, f.level, f.level], mode: "battle", kind, ...lots };
  }
  const slots = alone ? [me, null, foeA, null] : [me, ally, foeA, foeB];
  return { setup: { stage, seed: o.seed, slots, training: kind === "training" }, humans: o.cpu ? [] : [{ slot: 0, devices: EVERY }], levels: [o.cpu ? f.level : 2, helper, f.level, f.level], mode: kind === "training" ? "training" : "battle", kind, ...lots };
}
