import { Cpu } from "#/ai/index.ts";
import {
  BTN,
  NEUTRAL,
  ST,
  bySlot,
  createWorld,
  packPad,
  stepWorld,
  type Fighter,
  type World,
} from "#/sim/index.ts";
import { parse } from "#/trials/index.ts";
import type { BurstId } from "#/tuning/index.ts";
import { DRILLS, Drill, type DrillSpec } from "./drill.ts";

export type Player = (w: World, me: Fighter, t: number) => number;

const pad = (x: -1 | 0 | 1, y: -1 | 0 | 1, btn = 0): number => packPad({ x, y, btn });
export const cycle = (script: string, rest: number): Player => {
  const words = parse(script);
  return (_w, _me, t) => words[t % (words.length + rest)] ?? NEUTRAL;
};
const near = (w: World): number => {
  const me = bySlot(w, 0)!;
  return Math.min(
    999,
    ...w.shots
      .filter((s) => s.target === 0)
      .map(
        (s) =>
          Math.sqrt((s.x - me.x) ** 2 + (s.z - me.z) ** 2) /
          Math.max(0.1, Math.sqrt(s.vx ** 2 + s.vz ** 2)),
      ),
  );
};
const chaser = (): Player => {
  let at = -999;
  return (w, me, t) => {
    if (w.events.some((e) => e.t === "hit" && e.b === 0)) at = t;
    const k = t - at;
    if (k < 60)
      return k === 2 || k === 3 || k === 6 || k === 7
        ? pad(1, 0)
        : k === 14 || k === 15
          ? pad(0, 1, BTN.melee)
          : NEUTRAL;
    return me.state === ST.ground && t % 60 === 0 ? pad(0, 1, BTN.melee) : NEUTRAL;
  };
};
const holder = (): Player => {
  let at = -99;
  return (w, _me, t) => {
    if (near(w) < 14 && t - at > 70) at = t;
    const k = t - at;
    return k < 3 ? pad(0, -1) : k < 40 ? pad(0, 1) : NEUTRAL;
  };
};
const takeoff = cycle("C*3 8C*3 C*3 8C*3", 60);
export const flier: Player = (w, me, t) =>
  me.state !== ST.morph
    ? takeoff(w, me, t)
    : me.stateFrame < 40
      ? pad(0, 1, me.stateFrame % 24 < 2 ? BTN.shot : 0)
      : NEUTRAL;
export const awaken =
  (btn: number): Player =>
  (_w, me, t) =>
    t % 40 < 3 || (me.burstLeft > 0 && t % 40 > 20 && t % 40 < 24) ? pad(0, 0, btn) : NEUTRAL;
const sparrer = (): Player => {
  const mind = new Cpu(0, 5, 11);
  return (w) => mind.think(w);
};

const steady =
  (player: Player): (() => Player) =>
  () =>
    player;

export const PLAYERS: Readonly<Record<string, () => Player>> = {
  walk: steady(cycle("9*56 5*14 3*56 5*14 1*56 5*14 7*56", 14)),
  shoot: steady(cycle("A*2", 90)),
  slash: steady(cycle("B*2 5*20 B*2 5*20 B*2", 150)),
  hop: steady(cycle("6C*16 5*70 4C*16", 70)),
  aim: steady(cycle("D*2", 80)),
  dash: steady(cycle("8C*3 8*3 8C*20", 60)),
  land: steady(cycle("6C*3 6*3 6C*16", 90)),
  glide: steady(cycle("6C*3 6*3 6C*8 5 C*2 6C*12 6*30", 120)),
  punish: steady((w, me) => {
    const v = bySlot(w, 2)!;
    return me.state === ST.ground && v.state === ST.fall && v.y < 12
      ? pad(0, 0, BTN.shot)
      : NEUTRAL;
  }),
  step: steady((w, me, t) =>
    near(w) < 16 && me.state === ST.ground && t % 4 < 2 ? pad(1, 0) : NEUTRAL,
  ),
  guard: holder,
  ukemi: steady((_w, me) => (me.state === ST.knock ? pad(1, 0, BTN.jump) : NEUTRAL)),
  triple: steady(cycle("A*2 5*8 8C*3 8*3 8C*5 5*2 A*2 5*8 8C*3 8*3 8C*5 5*2 A*2", 330)),
  drop: steady(cycle("C*3 C*22 5*2 S*2 5*9 A*2", 110)),
  call: steady(cycle("C*3 C*22 5*2 6X*2 5*12 A*2", 110)),
  charge: steady(cycle("A*95 AS*3 A*14 5*2", 60)),
  muzzle: steady(cycle("B*2 5*20 A*2", 200)),
  rush: steady(cycle("B*2 5*20 8B*2", 300)),
  rainbow: chaser,
  turn: steady(cycle("6B*2 5*20 2B*2", 240)),
  burst: steady(awaken(BTN.shot | BTN.melee | BTN.jump)),
  morph: steady(flier),
  spar: sparrer,
};

export const worldOf = ({ slots }: Pick<DrillSpec, "slots">): World =>
  createWorld({
    stage: 0,
    seed: 11,
    training: true,
    slots: slots.map((machine, i) =>
      machine === null ? null : { machine, burst: (i % 2) as BurstId },
    ),
  });

const PAUSE = 24;
const REST = 50;

export class Showing {
  readonly world: World;
  rounds = 0;
  private readonly spec: DrillSpec;
  private drill!: Drill;
  private player!: Player;
  private clock = 0;
  private moved = true;

  constructor(id: string) {
    this.spec = DRILLS.find((d) => d.id === id)!;
    this.world = worldOf(this.spec);
    this.begin();
  }

  get lit(): number {
    return this.drill.lit;
  }

  private begin(): void {
    this.drill = new Drill(this.spec, () => "");
    this.player = PLAYERS[this.spec.id]!();
    this.drill.moved = () => {
      this.moved = true;
      this.clock = -PAUSE;
    };
    this.drill.place(this.world);
  }

  tick(): boolean {
    const { world: w } = this;
    if (this.drill.done > REST) {
      this.rounds++;
      this.begin();
    }
    const { drill } = this;
    const out = [NEUTRAL, NEUTRAL, NEUTRAL, NEUTRAL];
    out[0] = this.clock < 0 ? NEUTRAL : this.player(w, bySlot(w, 0)!, this.clock);
    this.clock++;
    drill.words(w, out);
    drill.before(w);
    stepWorld(w, out);
    drill.after(w);
    const { moved } = this;
    this.moved = false;
    return moved;
  }
}
