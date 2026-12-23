import { hasMech } from "../mech/index.ts";
import { ANY } from "../net/table.ts";
import { STAGES } from "../sim/stage.ts";
import type { Slot } from "../sim/state.ts";
import { BURSTS, CPU, MACHINES, type BurstId } from "../tuning.ts";
import { COURSES } from "./course.ts";
import { DEVICES, type DeviceId } from "./devices.ts";
import type { MatchConfig } from "./match.ts";

export type Kind = "tag" | "solo" | "pair" | "training" | "course";
export { ANY };
export const ROSTER: readonly number[] = MACHINES.map((m, i) => ({ m, i })).filter(({ m }) => hasMech(m.id)).sort((p, q) => q.m.cost - p.m.cost || p.i - q.i).map(({ i }) => i);
export const COSTS: readonly number[] = [...new Set(ROSTER.map((i) => MACHINES[i]!.cost))];

export type Seat = "me" | "mate" | "foeA" | "foeB";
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
}

const FIRST: Form = { me: 0, meBurst: 0, mate: 1, mateBurst: 1, foeA: 1, foeB: 0, stage: 0, level: 2, two: 0, devA: 0, devB: 1 };

export function formOf(raw: Readonly<Record<string, unknown>>): Form {
  const f = { ...FIRST };
  const from = (list: readonly number[], k: keyof Form): void => {
    if (list.includes(raw[k] as number)) f[k] = raw[k] as number;
  };
  const upTo = (n: number): number[] => Array.from({ length: n }, (_, i) => i);
  from(ROSTER, "me");
  for (const k of ["mate", "foeA", "foeB"] as const) from([...ROSTER, ANY], k);
  for (const k of ["meBurst", "mateBurst"] as const) from(upTo(BURSTS.length), k);
  from([...upTo(STAGES.length), ANY], "stage");
  from(upTo(CPU.levels.length), "level");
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

export function sortie(kind: Kind, f: Form, o: Order): MatchConfig {
  let s = o.seed | 0 || 1;
  const draw = (list: readonly number[], not: readonly number[] = []): number => {
    s = Math.imul(s ^ (s >>> 15), 0x2c1b3c6d) ^ 0x297a2d39;
    const rest = list.filter((i) => !not.includes(i));
    return rest[(s >>> 8) % rest.length]!;
  };
  const alone = kind === "solo" || kind === "training";
  const mate = f.mate === ANY ? draw(ROSTER, [f.me]) : f.mate;
  const foeA = f.foeA === ANY ? draw(ROSTER, alone ? [] : [f.foeB]) : f.foeA;
  const foeB = f.foeB === ANY ? draw(ROSTER, [foeA]) : f.foeB;
  const stage = f.stage === ANY ? draw(STAGES.map((_, i) => i)) : f.stage;
  const me = slot(f.me, f.meBurst);
  const ally = slot(mate, f.mateBurst);
  const helper = Math.max(2, f.level);
  if (kind === "course") {
    const { id, leg } = o.course!;
    const to = COURSES.find((c) => c.id === id)!.legs[leg]!;
    return { setup: { stage: to.stage, seed: o.seed, slots: [me, ally, slot(to.foes[0], 0), slot(to.foes[1], 1)] }, humans: [{ slot: 0, devices: EVERY }], levels: [2, 3, to.level, to.level], mode: "course", title: to.note, course: o.course! };
  }
  if (kind === "pair") {
    const versus = f.two === 1;
    const slots = versus ? [me, slot(foeA, 1), ally, slot(foeB, 1)] : [me, ally, slot(foeA, 0), slot(foeB, 1)];
    return { setup: { stage, seed: o.seed, slots }, humans: [{ slot: 0, devices: [DEVICES[f.devA]!] }, { slot: versus ? 2 : 1, devices: [DEVICES[f.devB]!] }], levels: [f.level, f.level, f.level, f.level], mode: "battle", kind };
  }
  const slots = alone ? [me, null, slot(foeA, 1), null] : [me, ally, slot(foeA, 0), slot(foeB, 1)];
  return { setup: { stage, seed: o.seed, slots, training: kind === "training" }, humans: o.cpu ? [] : [{ slot: 0, devices: EVERY }], levels: [o.cpu ? f.level : 2, helper, f.level, f.level], mode: kind === "training" ? "training" : "battle", kind };
}
