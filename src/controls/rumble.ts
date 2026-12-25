import { bySlot, isStray, shotsOf, spec, weigh, type SimEvent, type World } from "#/sim/index.ts";
import { CARDS } from "#/tuning/index.ts";

export interface Knock {
  strong: number;
  weak: number;
  ms: number;
}

type Kind = SimEvent["t"];
type Felt = Partial<Record<Kind, (v: number) => Knock | null>>;

const FULL = 130;
const KICK = 85;
const TREMBLE = 30;
const HARD = 110;
const PASSING = 0.7;
const knock = (strong: number, weak: number, ms: number): Knock => ({ strong, weak, ms });
const share = (dmg: number): number => Math.min(1, dmg / FULL);

const TAKEN: Felt = {
  hit: (v) => knock(0.2 + share(v) * 0.8, 0.3 + share(v) * 0.4, 90 + share(v) * 240),
  guard: (v) => (v ? knock(0.7, 0.5, 200) : knock(0.3, 0.5, 110)),
  deflect: () => knock(0.2, 0.45, 90),
  counter: () => knock(0.5, 0.8, 160),
  clash: () => knock(0.7, 0.8, 180),
  forced: () => knock(0.75, 0.3, 260),
  down: () => knock(0.5, 0.2, 150),
  kill: () => knock(1, 1, 650),
  land: (v) => (v ? knock(0.4, 0.2, 110) : null),
  burst: () => knock(0.55, 0.9, 420),
  super: () => knock(0.35, 0.7, 240),
};

const DEALT: Felt = {
  hit: (v) => knock(share(v) * 0.35, 0.25 + share(v) * 0.5, 70 + share(v) * 90),
  guard: () => knock(0, 0.4, 75),
  deflect: () => knock(0, 0.35, 70),
  counter: () => knock(0.6, 0.6, 220),
  clash: () => knock(0.7, 0.8, 180),
  kill: () => knock(0.5, 0.8, 260),
};

export const SAMPLE = knock(0.6, 0.5, 180);
const RECOIL = knock(0.45, 0.25, 100);
const RAZED = knock(0.6, 0.3, 240);
const BEAM = knock(0.25, 0.35, 130);
const READY = knock(0, 0.5, 80);
const HEAVY: ReadonlySet<string> = new Set(
  [...CARDS.values()]
    .filter(({ key, def }) =>
      shotsOf(def).some((s) => s.dmg >= KICK || (key === "chargeShot" && s.kind !== "laser")),
    )
    .map(({ id }) => id),
);

export const heft = (k: Knock): number => k.strong + k.weak * 0.5;

export function knockOf(e: SimEvent, slot: number, v = e.v): Knock | null {
  if (e.t === "crumble") return e.b === slot ? RAZED : null;
  if (e.t === "shoot") return e.a === slot && !e.v && HEAVY.has(e.s.split("|")[0]!) ? RECOIL : null;
  return (e.a === slot ? TAKEN[e.t]?.(v) : e.b === slot ? DEALT[e.t]?.(v) : null) ?? null;
}

export function thump(w: World, e: SimEvent): number {
  if (e.t !== "hit") return e.v;
  const { might, heft: size } = weigh(w, e);
  return size === "heavy" ? Math.max(might, HARD) : size === "light" ? might * PASSING : might;
}

export class Rumble {
  private readonly slot: number;
  private until = 0;
  private last = knock(0, 0, 1);
  private full = false;

  constructor(slot: number) {
    this.slot = slot;
  }

  feel(w: World, at: number): Knock | null {
    const f = bySlot(w, this.slot)!;
    const { charge, actions } = spec(f);
    const { shotHold, meleeHold } = f.input;
    const all = w.events
      .filter((e) => e.a === this.slot || !isStray(w, e))
      .map((e) => knockOf(e, this.slot, thump(w, e)))
      .filter((k) => k !== null);
    const full = shotHold >= charge.shot || (!!actions.chargeMelee && meleeHold >= charge.melee);
    if (full && !this.full) all.push(READY);
    this.full = full;
    if (
      this.until - at < TREMBLE &&
      w.shots.some((s) => s.owner === this.slot && s.spec.kind === "laser" && !s.dead)
    )
      all.push(BEAM);
    const best = all.reduce<Knock | null>((a, b) => (a && heft(a) >= heft(b) ? a : b), null);
    const left = Math.max(0, this.until - at) / this.last.ms;
    if (!best || heft(best) < heft(this.last) * left) return null;
    this.last = best;
    this.until = at + best.ms;
    return best;
  }
}
