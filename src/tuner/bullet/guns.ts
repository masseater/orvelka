import { MACHINES, type ActionDef, type MachineSpec, type ShotSpec } from "#/tuning/index.ts";

type Loose<T> = { -readonly [K in keyof T]: T[K] };
interface Gun {
  machine: Loose<MachineSpec>;
  lock: number;
  rounds: readonly { shot: Loose<ShotSpec>; was: ShotSpec }[];
  triggers: readonly { def: Loose<ActionDef>; was: ActionDef }[];
}

function gunOf(machine: MachineSpec): Gun | null {
  const defs = new Set([...machine.actions.main, machine.morph?.arms.main].filter((d) => !!d));
  const shots = new Set([...defs].flatMap((d) => d.spawns!.map((s) => s.shot)));
  if (machine.draft || [...shots].some((s) => s.kind !== "shot")) return null;
  return {
    machine,
    lock: machine.lock,
    rounds: [...shots].map((shot) => ({ shot, was: { ...shot } })),
    triggers: [...defs].map((def) => ({ def, was: structuredClone(def) })),
  };
}

const GUNS = MACHINES.map(gunOf);
export const ARMED: readonly number[] = GUNS.flatMap((g, i) => (g ? [i] : []));
const usual = (i: number): ShotSpec => GUNS[i]!.rounds[0]!.was;
export const flat = (i: number): boolean => !usual(i).home;

export const mean = (ns: readonly number[]): number => ns.reduce((a, b) => a + b, 0) / ns.length;
const BENT = ARMED.filter((i) => !flat(i)).map(usual);
const grip = (s: ShotSpec): number => s.home * s.speed;
const COMMON = { speed: mean(BENT.map((s) => s.speed)), grip: mean(BENT.map(grip)) };

export const every = { common: COMMON.speed, spread: 1, home: 1, lock: 1 };
type Own = Record<"ratio" | "home" | "reach" | "start" | "radius", number>;
export const own: (Own | undefined)[] = GUNS.map((g, i) =>
  g
    ? {
        ratio: usual(i).speed / COMMON.speed,
        home: grip(usual(i)) / COMMON.grip,
        reach: (usual(i).speed * usual(i).life) / g.lock,
        start: g.triggers[0]!.was.start,
        radius: usual(i).radius,
      }
    : undefined,
);
const SHIPPED = structuredClone(own);
const SLOWEST = 1;
const tidy = (v: number): number => Number(v.toFixed(12));

export function lay(i: number): void {
  const { machine, lock, rounds, triggers } = GUNS[i]!;
  const [now, was, first] = [own[i]!, SHIPPED[i]!, usual(i)];
  const apart = 1 + (now.ratio - 1) * (flat(i) ? 1 : every.spread);
  const pace = tidy(Math.max(SLOWEST, every.common * apart) / first.speed);
  const reach = (now.reach / was.reach) * every.lock;
  const bend = was.home ? (now.home / was.home) * every.home : 0;
  machine.lock = lock * every.lock;
  for (const { shot, was: base } of rounds) {
    shot.speed = base.speed * pace;
    shot.life = base.life * (reach / pace);
    shot.home = base.home * (bend / pace);
    shot.radius = base.radius + (now.radius - was.radius);
  }
  const late = now.start - was.start;
  for (const { def, was: base } of triggers) {
    def.start = base.start + late;
    def.total = base.total + late;
    def.spawns!.forEach((s, k) => void (s.at = base.spawns![k]!.at + late));
    if (base.loop)
      def.loop = { ...base.loop, from: base.loop.from + late, to: base.loop.to + late };
  }
}

export const gun = (i: number): { lock: number; shot: ShotSpec; def: ActionDef } => {
  const { machine, rounds, triggers } = GUNS[i]!;
  return { lock: machine.lock, shot: rounds[0]!.shot, def: triggers[0]!.def };
};
export const raw = (): object =>
  Object.fromEntries(
    ARMED.map((i) => {
      const { machine, rounds, triggers } = GUNS[i]!;
      return [
        machine.id,
        {
          lock: machine.lock,
          shots: rounds.map(({ shot: { speed, life, home, radius } }) => ({
            speed,
            life,
            home,
            radius,
          })),
          actions: triggers.map(({ def: { start, total, spawns, loop } }) => ({
            start,
            total,
            at: spawns!.map((s) => s.at),
            ...(loop ? { loop: { ...loop } } : {}),
          })),
        },
      ];
    }),
  );
