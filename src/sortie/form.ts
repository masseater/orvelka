import { DEVICES, type DeviceId } from "#/controls/index.ts";
import { ROSTER } from "#/mech/index.ts";
import { ANY } from "#/net/index.ts";
import type { Slot } from "#/sim/index.ts";
import { BURSTS, CPU, STAGES, type BurstId } from "#/tuning/index.ts";
import type { Kind, MatchConfig } from "./config.ts";
import { COURSES } from "./course.ts";

export interface Cast extends Form {
  lots: boolean;
}

export const PLAYERS = ["me", "mate", "foeA", "foeB"] as const;
export const WATCHED = ["oneA", "oneB", "twoA", "twoB"] as const;
export const SQUADS: readonly [string, string] = ["1組", "2組"];
export const SPREADS = ["tag", "solo", "pair"] as const satisfies readonly Kind[];
export type Player = (typeof PLAYERS)[number];
export type Seat = Player | (typeof WATCHED)[number];
export type Form = Record<
  Seat | `${Player}Burst` | `${Seat}Level` | "spread" | "stage" | "site" | "two" | "devA" | "devB",
  number
>;

const FIRST: Form = {
  me: 0,
  meBurst: 0,
  meLevel: 2,
  mate: 6,
  mateBurst: 1,
  mateLevel: 2,
  foeA: 7,
  foeABurst: 2,
  foeALevel: 2,
  foeB: 4,
  foeBBurst: 1,
  foeBLevel: 2,
  oneA: ANY,
  oneALevel: 4,
  oneB: ANY,
  oneBLevel: 4,
  twoA: ANY,
  twoALevel: 4,
  twoB: ANY,
  twoBLevel: 4,
  spread: 0,
  stage: 0,
  site: ANY,
  two: 0,
  devA: 0,
  devB: 1,
};

export function formOf(raw: Readonly<Record<string, unknown>>): Form {
  const f = { ...FIRST };
  const from = (list: readonly number[], k: keyof Form): void => {
    if (list.includes(raw[k] as number)) f[k] = raw[k] as number;
  };
  const upTo = (n: number): number[] => Array.from({ length: n }, (_, i) => i);
  for (const k of [...PLAYERS, ...WATCHED]) {
    from([...ROSTER, ANY], k);
    from(upTo(CPU.levels.length), `${k}Level`);
  }
  for (const k of PLAYERS) from(upTo(BURSTS.length), `${k}Burst`);
  for (const k of ["stage", "site"] as const) from([...upTo(STAGES.length), ANY], k);
  from(upTo(SPREADS.length), "spread");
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

const BATTLE_STAGES = STAGES.map((s, i) => (s.training ? -1 : i)).filter((i) => i >= 0);

const anywhere = (seed: number): number =>
  BATTLE_STAGES[
    ((Math.imul(seed ^ (seed >>> 15), 0x2c1b3c6d) ^ 0x297a2d39) >>> 8) % BATTLE_STAGES.length
  ]!;

export function sortie(kind: Exclude<Kind, "endless">, f: Cast, o: Order): MatchConfig {
  const lots = f.lots ? { lots: true } : {};
  const alone = kind === "solo" || kind === "training";
  const place = kind === "watch" ? f.site : f.stage;
  const stage = place === ANY ? anywhere(o.seed | 0 || 1) : place;
  if (kind === "watch") {
    const slots = WATCHED.map((k, i) => slot(f[k], (o.seed >>> (i * 2)) % BURSTS.length));
    return {
      setup: { stage, seed: o.seed, slots },
      humans: [],
      levels: WATCHED.map((k) => f[`${k}Level`]),
      mode: "battle",
      kind,
      ...lots,
    };
  }
  const [me, ally, foeA, foeB] = PLAYERS.map((k) => slot(f[k], f[`${k}Burst`])) as [
    Slot,
    Slot,
    Slot,
    Slot,
  ];
  const levels = PLAYERS.map((k) => f[`${k}Level`]);
  if (kind === "course") {
    const { id, leg } = o.course!;
    const to = COURSES.find((c) => c.id === id)!.legs[leg]!;
    return {
      setup: {
        stage: to.stage,
        seed: o.seed,
        slots: [me, ally, slot(to.foes[0], 0), slot(to.foes[1], 1)],
      },
      humans: [{ slot: 0, devices: EVERY }],
      levels: [2, Math.max(3, to.level), to.level, to.level],
      mode: "course",
      title: COURSES.find((c) => c.id === id)!.name,
      course: o.course!,
      ...lots,
    };
  }
  if (kind === "pair") {
    const versus = f.two === 1;
    const slots = versus ? [me, foeA, ally, foeB] : [me, ally, foeA, foeB];
    return {
      setup: { stage, seed: o.seed, slots },
      humans: [
        { slot: 0, devices: [DEVICES[f.devA]!] },
        { slot: versus ? 2 : 1, devices: [DEVICES[f.devB]!] },
      ],
      levels: versus ? [0, 2, 1, 3].map((i) => levels[i]!) : levels,
      mode: "battle",
      kind,
      ...lots,
    };
  }
  const slots = alone ? [me, null, foeA, null] : [me, ally, foeA, foeB];
  return {
    setup: { stage, seed: o.seed, slots, training: kind === "training" },
    humans: o.cpu ? [] : [{ slot: 0, devices: EVERY }],
    levels,
    mode: kind === "training" ? "training" : "battle",
    kind,
    ...lots,
  };
}
