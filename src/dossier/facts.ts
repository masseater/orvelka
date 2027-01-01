import { strikesAt } from "#/links.ts";
import { DEG } from "#/math.ts";
import { dashSpeed, legsOf, shotsOf } from "#/sim/index.ts";
import {
  MACHINES,
  SYSTEM,
  actionsOf,
  formAfter,
  isMelee,
  machineIndex,
  windup,
  type ActionDef,
  type Magazine,
  type MeleeDef,
  type MoveCard,
  type ReactionKind,
  type ShotSpec,
} from "#/tuning/index.ts";

export type Trait =
  | "armor"
  | "barrier"
  | "counter"
  | "unblockable"
  | "pierce"
  | "mobile"
  | "repeat"
  | "evade"
  | "decoy"
  | "blinds"
  | "partner"
  | "tow"
  | "aid";

export interface Facts {
  ammo: Magazine | null;
  regain: readonly (readonly [string, number])[];
  charge: number;
  fire: number;
  far: number;
  fates: readonly ReactionKind[];
  lasts: number;
  slow: number;
  shell: number;
  form: number;
  units: readonly number[];
  along: readonly string[];
  traits: readonly Trait[];
}

const LINGERS: ReadonlySet<ShotSpec["kind"]> = new Set(["wall", "mine", "drone", "fog", "pool"]);
const LONG = 2 * SYSTEM.hz;

const whole = (s: ShotSpec): ShotSpec[] => [s, ...(s.leave ? whole(s.leave) : [])];
const kin = (s: ShotSpec): ShotSpec[] => [
  ...whole(s),
  ...(s.child ? kin(s.child) : []),
  ...(s.last ? kin(s.last) : []),
];

export const fateOf = ({ down, hit }: Pick<ShotSpec, "down" | "hit">, times = 1): ReactionKind =>
  down * times < SYSTEM.damage.downLimit ? hit : "forced";

function fatesOf(def: ActionDef | MeleeDef, felled: boolean): ReactionKind[] {
  if (isMelee(def)) {
    const last = def.stages.at(-1)!;
    return [felled ? "forced" : (last.end?.hit ?? last.hit)];
  }
  const blow = def.blow ?? def.assist?.find((a) => a.blow)?.blow;
  if (blow) return [fateOf({ ...blow, ...blow.end })];
  const all = shotsOf(def).flatMap((s) =>
    s.dmg > 0 ? [fateOf(s, s.kind === "laser" ? s.life / s.every! : 1)] : [],
  );
  return [...new Set(all)];
}

function lastsOf(def: ActionDef, own: readonly ShotSpec[]): number {
  const stays = (def.assist ?? []).flatMap((a) =>
    a.style === "guard" || a.style === "follow" ? [a.stay] : [],
  );
  const left = own
    .flatMap(whole)
    .flatMap((s, _, all) =>
      LINGERS.has(s.kind) || all.some((q) => q.leave === s) ? [s.life] : [],
    );
  const most = def.mode?.frames ?? Math.max(0, ...stays, ...left);
  return most >= LONG ? most : 0;
}

function formOf({ mode }: MoveCard, def: ActionDef): number {
  if (!def.mode || def.blow?.hit === "slam") return -1;
  const from = def.mode.release ? 0 : Math.max(0, mode);
  const to = formAfter(def, from);
  return to === from ? -1 : to;
}

function traitsOf(c: MoveCard, def: ActionDef, own: readonly ShotSpec[]): Trait[] {
  const all = own.flatMap(whole);
  const spawns = def.spawns ?? [];
  const out: [Trait, boolean][] = [
    ["armor", def.armor !== undefined],
    ["barrier", def.barrier !== undefined],
    ["counter", def.counter !== undefined],
    ["unblockable", all.some((s) => s.unblockable)],
    ["pierce", own.some((s) => s.pierce === true && s.kind === "shot")],
    ["mobile", def.move === "free" && c.weapon !== "main" && !c.fly],
    ["repeat", def.loop !== undefined],
    ["evade", def.evade !== undefined],
    ["decoy", all.some((s) => s.lure)],
    ["blinds", all.some((s) => s.kind === "fog")],
    ["partner", def.glide?.toward === "ally" || spawns.some((s) => s.place === "ally")],
    ["tow", def.tow === true],
    ["aid", def.aid !== undefined],
  ];
  return out.flatMap(([k, on]) => (on ? [k] : []));
}

const known = new Map<string, Facts>();
export function factsOf(c: MoveCard, felled = false): Facts {
  const id = `${c.id} ${felled}`;
  const had = known.get(id);
  if (had) return had;
  const { def } = c;
  const m = MACHINES[c.machine]!;
  const held = c.weapon === "chargeShot" ? "shot" : c.weapon === "chargeMelee" ? "melee" : null;
  const action = isMelee(def) ? null : def;
  const own = [
    ...(action?.spawns ?? []).map((s) => s.shot),
    ...(action?.assist ?? []).flatMap((a) => (a.shot ? [a.shot] : [])),
  ];
  const ammo = (c.slot < 0 ? null : actionsOf(m)[c.slot]?.ammo) ?? null;
  const made: Facts = {
    ammo,
    regain: Object.entries(ammo?.regain ?? {}).flatMap(([k, n]) => (n ? [[k, n]] : [])),
    charge: held ? m.charge[held] : 0,
    fire: strikesAt(def),
    far: isMelee(def) && !c.forks.length ? Math.max(windup(def), def.stretch) : 0,
    fates: fatesOf(def, felled),
    lasts: action ? lastsOf(action, own) : 0,
    slow: Math.max(0, ...own.flatMap(kin).map((s) => s.slow ?? 0)),
    shell: Math.max(0, ...own.map((s) => (s.kind === "wall" ? (s.hp ?? 0) : 0))),
    form: action ? formOf(c, action) : -1,
    units: [...new Set((action?.assist ?? []).map((a) => machineIndex(a.unit)))].filter(
      (unit) => unit >= 0,
    ),
    along: [
      ...new Set([
        ...own.flatMap(kin).flatMap((s) => s.relay ?? []),
        ...(action?.assist ?? []).flatMap((a) => a.with ?? []),
      ]),
    ],
    traits: isMelee(def)
      ? [...(def.armor ? (["armor"] as const) : []), ...(def.barrier ? (["barrier"] as const) : [])]
      : traitsOf(c, def, own),
  };
  known.set(id, made);
  return made;
}

export interface Stats {
  hp: number;
  speed: number;
  dashes: number;
  turn: number;
  near: number;
  far: number;
  lock: number;
}

export function aheadOf(machine: number, mode: number): number {
  const m = MACHINES[machine]!;
  const legs = legsOf(m, mode);
  return (
    m.modes[mode]!.speed *
    Array.from({ length: SYSTEM.hz }, (_, n) => dashSpeed(legs, n + 1)).reduce((n, v) => n + v, 0)
  );
}

export function statsOf(machine: number): Stats {
  const m = MACHINES[machine]!;
  const [near, far] = m.character.range;
  return {
    hp: m.hp,
    speed: aheadOf(machine, 0),
    dashes: m.dashes,
    turn: (legsOf(m, 0).veer / DEG) * SYSTEM.hz,
    near,
    far,
    lock: m.lock,
  };
}
