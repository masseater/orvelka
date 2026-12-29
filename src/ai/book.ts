import { BTN, firesAt, firesOnRelease } from "#/sim/index.ts";
import {
  CARDS,
  MACHINES,
  SYSTEM,
  beamOf,
  fallsOf,
  isMelee,
  leapFrames,
  swarms,
  namesOf,
  type ActionDef,
  type Aim,
  type Button,
  type Lever,
  type MeleeDef,
  type MeleeKey,
  type MoveCard,
  type MoveKey,
  type ShotSpec,
  type Weapon,
} from "#/tuning/index.ts";
import { afterHits, bestValue, strokeOf } from "./combo.ts";

export interface Travel {
  framesToFire: number;
  speed: number;
  startsAhead: number;
}

export interface Play extends Travel {
  id: string;
  key: MoveKey;
  weapon: Weapon | "branch" | "melee";
  def: ActionDef;
  aim: Aim;
  near: number;
  far: number;
  weight: number;
  btn: number;
  lever: Lever | undefined;
  slot: number;
  charged: boolean;
  atHelplessFoe: Travel;
  doneAt: number;
  power: number;
  fallCancels: string[];
  cancelsInto: string[];
  passesOverWalls: boolean;
  staysOut: boolean;
  gunArc: number;
  triggersPlaced: boolean;
  recallsPlaced: boolean;
  onlyTriggersPlaced: boolean;
  wornAs: ShotSpec["kind"] | undefined;
  tows: boolean;
  lobSpeed: number;
  hitsAllAround: boolean;
  armoredUntilHit: boolean;
  escortRange: number;
  cancelsEarlyBy: number;
}

export interface MeleeStart {
  key: MeleeKey | "fly";
  x: 0 | 1;
  y: -1 | 0 | 1;
  def: MeleeDef;
  power: number;
}

export const BUTTONS: Record<Weapon | Button, number> = {
  main: BTN.shot,
  sub: BTN.sub,
  spShot: BTN.spShot,
  spMelee: BTN.spMelee,
  chargeShot: BTN.shot,
  chargeMelee: BTN.melee,
  super: BTN.burst,
  melee: BTN.melee,
};
const INSTANT = 1e6;
const HOVER_HEIGHT = 20;
const AUTOFIRE_SHOTS = 6;
const ALL_AROUND_ARC = 3;
const STILL_BELOW_SPEED = 0.1;

export const spreads = (s: ShotSpec): boolean =>
  s.speed < STILL_BELOW_SPEED && s.grow !== undefined;
export const widest = (s: ShotSpec): number => s.radius + (s.grow ?? 0) * s.life;

function travelOf(a: ActionDef, limp = false): Travel {
  const skip = 4;
  const q = a.assist?.[0];
  if (q) {
    const lead = a.start + SYSTEM.assist.come;
    const first = q.spawns?.[0];
    if (first) return { framesToFire: lead + first.at, speed: first.shot.speed, startsAhead: skip };
    return q.blow
      ? { framesToFire: lead + q.blow.start, speed: q.speed!, startsAhead: skip }
      : { framesToFire: lead, speed: INSTANT, startsAhead: skip };
  }
  if (a.dive)
    return {
      framesToFire: leapFrames(a, SYSTEM.melee.bladeTall, a.glide ? 0 : HOVER_HEIGHT),
      speed: INSTANT,
      startsAhead: skip,
    };
  if (a.blow)
    return limp && a.glide?.toward === "enemy"
      ? {
          framesToFire: a.blow.start,
          speed: a.glide.speed,
          startsAhead: a.blow.reach + a.glide.speed * (a.blow.start - a.glide.from),
        }
      : { framesToFire: a.blow.start, speed: INSTANT, startsAhead: skip };
  const s = a.spawns?.[0];
  if (!s) return { framesToFire: a.start, speed: INSTANT, startsAhead: skip };
  if (s.over)
    return {
      framesToFire: s.at + (s.over - SYSTEM.body.center) / s.shot.speed,
      speed: INSTANT,
      startsAhead: skip,
    };
  const { kind, phases, child, relay, seek = 0, delay = 0, speed, grow } = s.shot;
  if (kind === "lob")
    return { framesToFire: s.at + SYSTEM.shot.lobFrames, speed: INSTANT, startsAhead: skip };
  if (phases?.some((p) => p.seek))
    return {
      framesToFire: s.at + (limp ? 0 : phases.at(-1)!.from),
      speed: phases.at(-1)!.speed,
      startsAhead: skip,
    };
  if (kind === "drone" && child?.dmg && !relay) {
    const due = limp ? Math.min(delay, SYSTEM.shot.drone.limpDelay) : delay;
    return {
      framesToFire: s.at + due + seek / child.speed,
      speed: child.speed,
      startsAhead: seek + speed * due,
    };
  }
  return {
    framesToFire: s.at,
    speed: Math.max(STILL_BELOW_SPEED, spreads(s.shot) ? grow! : speed),
    startsAhead: skip,
  };
}

function doneAtOf(a: ActionDef): number {
  const beam = beamOf(a);
  if (beam) return a.move === "free" ? beam.at + beam.shot.life + 1 : a.total;
  if (a.dive) return a.dive.from + 1;
  if (a.barrier) return Math.min(a.total, a.barrier.to);
  const shots = (a.spawns ?? []).reduce((n, s) => Math.max(n, s.at), a.start);
  return Math.max(shots, a.blow ? a.blow.start + a.blow.active : 0, a.glide ? a.glide.to : 0) + 1;
}

function powerOf(a: ActionDef): number {
  const s = a.spawns ?? [];
  const beam = beamOf(a);
  if (beam) return beam.shot.dmg * 5;
  if (a.loop)
    return s[0]!.shot.dmg * s.length * Math.min(a.loop.max ?? AUTOFIRE_SHOTS, AUTOFIRE_SHOTS) * 0.6;
  return Math.max(
    a.blow?.dmg ?? 0,
    a.assist?.[0]?.blow?.dmg ?? 0,
    s.reduce((n, q) => n + q.shot.dmg, 0) * (s.length > 2 ? 0.6 : 1),
  );
}

const placedMovesTriggeredBy = (s: ShotSpec): readonly string[] => [
  ...(s.relay ?? []),
  ...(s.leave ? placedMovesTriggeredBy(s.leave) : []),
];
const TRIGGERS_PLACED = new Set(
  [...CARDS.values()].flatMap((c) =>
    isMelee(c.def) ? [] : (c.def.spawns ?? []).flatMap((s) => placedMovesTriggeredBy(s.shot)),
  ),
);

const doesNothingItself = (a: ActionDef): boolean =>
  !(a.spawns ?? a.blow ?? a.glide ?? a.dive ?? a.assist ?? a.mode ?? a.barrier);

const wornOf = ({ spawns }: ActionDef): ShotSpec["kind"] | undefined =>
  spawns?.find((s) => s.shot.cling === "owner")?.shot.kind;

const lobSpeedOf = ({ spawns }: ActionDef): number =>
  spawns?.[0]?.shot.kind === "lob" ? spawns[0].shot.speed * 2 : 0;

const passesOverWalls = (a: ActionDef): boolean =>
  a.spawns?.some(
    (s) =>
      s.over !== undefined || s.shot.kind === "lob" || swarms(s.shot) || s.shot.kind === "drone",
  ) ?? false;

const staysOut = (a: ActionDef): boolean =>
  a.spawns?.some((s) => ["drone", "fog", "wall", "pool"].includes(s.shot.kind)) ||
  a.assist?.some((q) => q.style === "follow" || q.style === "guard") ||
  false;

const escortRangeOf = ({ glide: g }: ActionDef): number =>
  g?.toward === "ally" ? (g.to - g.from) * g.speed : INSTANT;

const cancelsEarlyBy = (a: ActionDef): number =>
  !a.loop && firesOnRelease(a) && doneAtOf(a) === firesAt(a) + 1
    ? SYSTEM.input.firesAnywayWithin
    : 0;

const hitsAllAround = (a: ActionDef): boolean =>
  a.counter !== undefined ||
  a.barrier?.around === true ||
  (a.blow?.arc ?? 0) >= ALL_AROUND_ARC ||
  a.spawns?.some((s) => s.shot.speed < STILL_BELOW_SPEED) === true;

const armoredUntilHit = (a: ActionDef): boolean =>
  a.armor !== undefined && a.armor.to >= travelOf(a).framesToFire;

export const PLAYS: ReadonlyMap<string, Play> = new Map(
  [...CARDS.values()].flatMap((c): [string, Play][] => {
    const { def } = c;
    if (isMelee(def) || c.weapon === "counter") return [];
    const rows = MACHINES[c.machine]!.routes.filter(([from]) => namesOf(c.key).includes(from));
    const reaching = (shut: boolean): ReadonlySet<string> =>
      new Set(rows.flatMap(([, when, to]) => ((when === "never") === shut ? to : [])));
    const [next, barred] = [reaching(false), reaching(true)];
    const links = [...CARDS.values()]
      .filter(
        (q) =>
          q.machine === c.machine &&
          !["counter", "super", "branch"].includes(q.weapon) &&
          (next.has(q.key) || (q.weapon !== "melee" && next.has(q.weapon))) &&
          !namesOf(q.key).some((k) => barred.has(k)),
      )
      .map((q) => q.id);
    if (next.has("melee")) links.push("melee");
    const drops = MACHINES[c.machine]!.modes.flatMap((_, mode) =>
      c.mode < 0 || c.mode === mode ? fallsOf(c.machine, mode) : [],
    )
      .filter(([from]) => from.id === c.id)
      .map(([, to]) => to.id);
    return [
      [
        c.id,
        {
          id: c.id,
          key: c.key as MoveKey,
          weapon: c.weapon,
          def,
          aim: def.use?.for ?? "punish",
          near: def.use?.at[0] ?? 0,
          far: def.use?.at[1] ?? 999,
          weight: def.use?.weight ?? 0,
          btn: BUTTONS[c.weapon === "branch" ? c.forks[0]!.press : c.weapon],
          lever:
            c.lever ?? c.forks[0]?.lever ?? (c.weapon === "melee" && !c.fly ? "back" : undefined),
          slot: c.slot,
          charged: c.weapon === "chargeShot" || c.weapon === "chargeMelee",
          ...travelOf(def),
          atHelplessFoe: travelOf(def, true),
          doneAt: doneAtOf(def),
          power: powerOf(def),
          fallCancels: [...new Set(drops)],
          cancelsInto: links,
          passesOverWalls: passesOverWalls(def),
          staysOut: staysOut(def),
          gunArc: def.spawns?.[0]?.nose ?? Math.PI,
          triggersPlaced: TRIGGERS_PLACED.has(c.id),
          recallsPlaced:
            TRIGGERS_PLACED.has(c.id) &&
            (def.use?.for === "setup" || def.use?.for === "power") &&
            !powerOf(def),
          wornAs: wornOf(def),
          tows: def.spawns?.some((s) => s.shot.rope) === true,
          onlyTriggersPlaced: TRIGGERS_PLACED.has(c.id) && doesNothingItself(def),
          lobSpeed: lobSpeedOf(def),
          hitsAllAround: hitsAllAround(def),
          armoredUntilHit: armoredUntilHit(def),
          escortRange: escortRangeOf(def),
          cancelsEarlyBy: cancelsEarlyBy(def),
        },
      ],
    ];
  }),
);

const isListed = (c: MoveCard): boolean =>
  !["counter", "super", "branch"].includes(c.weapon) && PLAYS.has(c.id);
export const BOOK: readonly (readonly (readonly Play[])[])[] = MACHINES.map((m, machine) =>
  m.modes.map((_, mode) =>
    [...CARDS.values()]
      .filter(
        (c) => c.machine === machine && !c.fly && isListed(c) && (c.mode < 0 || c.mode === mode),
      )
      .map((c) => PLAYS.get(c.id)!),
  ),
);
export const FLYING_BOOK: readonly (readonly Play[])[] = MACHINES.map((_, machine) =>
  [...CARDS.values()]
    .filter((c) => c.machine === machine && c.fly && isListed(c))
    .map((c) => PLAYS.get(c.id)!),
);

export const LEVER: Record<MeleeKey, [0 | 1, -1 | 0 | 1]> = {
  n: [0, 0],
  f: [0, 1],
  s: [1, 0],
  b: [0, -1],
  d: [0, 1],
};
const UNDISTURBED = 1e6;
const UNHURT = { corr: 0, down: 0, taken: 0, hp: UNDISTURBED, at: 0, gain: 0 };
export const MELEE_STARTS: readonly (readonly MeleeStart[])[] = MACHINES.map((m, machine) =>
  (
    [...Object.entries(m.melee), ["fly", m.morph?.arms.melee]] as [
      MeleeStart["key"],
      ActionDef | MeleeDef | undefined,
    ][]
  ).flatMap(([key, d]) => {
    if (!d || !isMelee(d)) return [];
    const [x, y] = key === "fly" ? LEVER.n : LEVER[key];
    return [
      {
        key,
        x,
        y,
        def: d,
        power: bestValue(
          machine,
          0,
          false,
          `melee.${key}`,
          0,
          afterHits(strokeOf(d), UNHURT, UNDISTURBED),
          UNDISTURBED,
          SYSTEM.boostMax,
        ),
      },
    ];
  }),
);
