import {
  ST,
  createWorld,
  isReacting,
  meleeOf,
  setState,
  stepWorld,
  type Fighter,
  type World,
} from "#/sim/index.ts";
import { enter, parse, press } from "#/trials/index.ts";
import {
  MACHINES,
  actionsOf,
  type ActionDef,
  type MoveCard,
  type MoveKey,
} from "#/tuning/index.ts";
import type { Rule } from "./change.ts";
import { cardsOf } from "./pairs.ts";

export type Dodge = "stand" | "walk" | "step" | "dash" | "flee" | "guard" | "shoot";
export interface Beat {
  do: MoveKey | "dash" | "jump";
  on?: "fire" | "hit" | "calm" | number;
  mash?: true;
}
export interface Scene {
  machine: number;
  far: number;
  beats: readonly Beat[];
  air?: true;
  long?: number;
  dodge?: Dodge;
}
export interface Run {
  words: readonly number[];
  marks: { at: number; what: string }[];
  hits: { at: number; dmg: number; held: boolean }[];
  dmg: number;
  best: number;
  took: number;
  free: number;
  land: number;
  spent: number;
}

export const LONG = 260;
const HIGH = 40;
const HALF = 4200;
const SETTLE = 4;
const ALERT = 17;
const N = parse("5")[0]!;
const MOVES: Record<Dodge, [at: number, script: string]> = {
  stand: [0, "5"],
  walk: [0, `4*${LONG}`],
  step: [ALERT, "4 5 4*14 5*4 4 5 4*14 5*4 4 5 4*14"],
  dash: [ALERT - 4, "4C 4 4C 4*70"],
  flee: [0, "2C 2 2C 2*200"],
  guard: [ALERT, "2 8*120"],
  shoot: [12, "A 5*40 A"],
};
const BLADE = parse("5B")[0]!;
const MOTION = { dash: parse("8C 8 8C 8"), jump: parse("5C*24") };
const tapOf = (key: MoveKey): number => parse(press(key))[0]!;

export function under<T>(machine: number, rule: Rule | null, go: () => T): T {
  if (!rule) return go();
  const m = MACHINES[machine]!;
  const { routes, stands } = m;
  const back = rule.loads.map(([key, ammo]) => {
    const a = actionsOf(m)[cardsOf(machine).find((c) => c.key === key)!.slot]!;
    const had = a.ammo;
    a.ammo = ammo;
    return (): void => {
      if (had) a.ammo = had;
      else delete a.ammo;
    };
  });
  Object.assign(m, { routes: rule.routes, stands: rule.stands });
  try {
    return go();
  } finally {
    back.forEach((undo) => undo());
    Object.assign(m, { routes, stands });
  }
}

const calm = (f: Fighter): boolean =>
  !f.action &&
  !f.meleeKey &&
  (f.state <= ST.stepEnd || f.state === ST.slide || f.state === ST.ukemi || f.state === ST.morph) &&
  f.state !== ST.dash;
const firstAct = (a: ActionDef): number =>
  Math.min(a.spawns?.[0]?.at ?? a.start, a.glide?.from ?? 999, a.start);

export const openWorld = (machine: number): World =>
  createWorld({
    stage: 0,
    seed: 1,
    training: false,
    slots: [{ machine, burst: 0 }, null, { machine: 0, burst: 0 }, null],
  });

class Hand {
  private beat = 0;
  private queue: number[] = [];
  private fresh = true;
  private struck = false;
  private fired = false;
  private wait = 0;
  private mashing = false;
  readonly marks: Run["marks"] = [];
  private readonly s: Scene;

  constructor(s: Scene) {
    this.s = s;
  }

  get done(): boolean {
    const left = this.s.beats[this.beat];
    return !this.queue.length && (!left || left.on === "hit");
  }

  word(me: Fighter, i: number): number {
    const now = this.s.beats[this.beat];
    if (this.queue.length) return this.queue.shift()!;
    if (!now) return this.mashing && i % 6 === 0 && chains(me) ? BLADE : N;
    const on = now.on ?? (this.beat ? "fire" : 0);
    const ripe =
      typeof on === "number"
        ? this.wait++ >= on
        : { fire: this.fired, hit: this.struck, calm: calm(me) }[on];
    if (!ripe) return N;
    if (now.do === "dash" || now.do === "jump") {
      this.next();
      this.queue.push(...MOTION[now.do]);
      return this.queue.shift()!;
    }
    if (this.fresh) {
      this.fresh = false;
      const c = this.cardOf(now.do, me.mode);
      if (c && charged(c)) {
        this.queue = parse(enter(me, c));
        return this.queue.shift()!;
      }
    }
    return i % 2 ? tapOf(now.do) : N;
  }

  note(w: World, me: Fighter, i: number, had: string): void {
    const id = idOf(me);
    const now = this.s.beats[this.beat];
    if (now && now.do !== "dash" && now.do !== "jump" && id && id !== had) {
      const blade = now.do.startsWith("melee");
      const c = this.cardOf(now.do, me.mode) ?? this.cardOf(now.do, 0);
      if (blade ? me.meleeKey !== "" : me.action?.id === c?.def.id) {
        this.next();
      }
    }
    if (id && id !== had && !(me.meleeKey && had.startsWith(BLADES)))
      this.marks.push({ at: i, what: me.action?.label ?? "格闘" });
    this.fired ||= me.action ? me.moveFrame >= firstAct(me.action) : me.meleePhase > 0;
    this.struck ||= w.events.some((e) => e.t === "hit" && e.b === me.slot);
  }

  load(me: Fighter): void {
    const first = this.cardOf(this.s.beats[0]?.do ?? "", me.mode);
    if (first && charged(first)) enter(me, first);
  }

  private cardOf(key: string, mode: number): MoveCard | undefined {
    return cardsOf(this.s.machine).find((c) => c.key === key && (c.mode < 0 || c.mode === mode));
  }

  private next(): void {
    this.mashing = this.s.beats[this.beat]?.mash ?? false;
    this.beat++;
    this.fresh = true;
    this.fired = this.struck = false;
    this.wait = 0;
  }
}

const chains = (f: Fighter): boolean => {
  const d = meleeOf(f);
  return d !== undefined && f.meleeStage < d.stages.length - 1;
};
const BLADES = "melee.";
const idOf = (f: Fighter): string => f.action?.id ?? (f.meleeKey ? `${BLADES}${f.meleeKey}` : "");
const charged = (c: MoveCard | undefined): boolean => c?.weapon.startsWith("charge") ?? false;

export class Take {
  readonly world: World;
  readonly run: Run;
  private readonly scene: Scene;
  private readonly hand: Hand;
  private readonly given: readonly number[] | undefined;
  private readonly words: number[] = [];
  private readonly theirs: number[];
  private readonly from: number;
  private clock = 0;
  private begun = false;
  private chain = 0;

  constructor(world: World, scene: Scene, given?: readonly number[]) {
    this.world = world;
    this.scene = scene;
    this.given = given;
    this.hand = new Hand(scene);
    this.run = {
      words: this.words,
      marks: this.hand.marks,
      hits: [],
      dmg: 0,
      best: 0,
      took: 0,
      free: 0,
      land: 0,
      spent: 0,
    };
    const [from, script] = MOVES[scene.dodge ?? "stand"];
    this.from = from;
    this.theirs = parse(script);
    world.stage = { ...world.stage, solids: [], half: 900 };
    const [me, foe] = world.fighters as [Fighter, Fighter];
    Object.assign(me, { x: 0, y: 0, z: scene.far / 2, yaw: Math.PI, target: foe.slot });
    Object.assign(foe, { x: 0, y: 0, z: -scene.far / 2, yaw: 0, target: me.slot });
    Object.assign(foe, { hp: 99999, hpMax: 99999 });
    if (given) this.hand.load(me);
    if (!scene.air) return;
    Object.assign(me, { y: HIGH, grounded: 0, vy: 0, boost: HALF });
    setState(me, ST.fall);
  }

  get frame(): number {
    return this.clock;
  }

  tick(): void {
    const { world: w, run: t } = this;
    const [me, foe] = w.fighters as [Fighter, Fighter];
    const i = ++this.clock;
    const word = this.given ? (this.given[i - 1] ?? N) : this.hand.word(me, i);
    this.words.push(word);
    const [had, boost, held] = [idOf(me), me.boost, isReacting(foe) || foe.hitstop > 0];
    const reply = i > this.from ? (this.theirs[i - this.from - 1] ?? N) : N;
    stepWorld(w, [word, N, reply, N]);
    this.hand.note(w, me, i, had);
    t.spent += Math.max(0, boost - me.boost);
    this.begun ||= idOf(me) !== "";
    for (const e of w.events) {
      if (e.t === "land" && e.a === me.slot && this.begun) t.land ||= i;
      if (e.t === "hit" && e.a === me.slot) t.took += e.v;
      if (e.t !== "hit" || e.b !== me.slot || e.a !== foe.slot) continue;
      const linked = held && t.hits.length > 0;
      t.hits.push({ at: i, dmg: e.v, held: linked });
      this.chain = linked ? this.chain + e.v : e.v;
      t.best = Math.max(t.best, this.chain);
      t.dmg += e.v;
    }
    const down = !this.scene.air || (t.land > 0 && me.state !== ST.land);
    if (!t.free && this.begun && calm(me) && down && (this.given ?? this.hand.done)) t.free = i;
    if (t.free && !calm(me) && i < t.free + SETTLE) t.free = 0;
  }
}

export function playOut(
  scene: Scene,
  rule: Rule | null,
  given?: readonly number[],
  after: (world: World) => void = () => {},
): Run {
  return under(scene.machine, rule, () => {
    const take = new Take(openWorld(scene.machine), scene, given);
    while (take.frame < (scene.long ?? LONG)) {
      take.tick();
      after(take.world);
    }
    return take.run;
  });
}
