import { DEG } from "#/math.ts";
import { restart } from "#/records/index.ts";
import {
  NEUTRAL,
  ST,
  bySlot,
  createWorld,
  groundAt,
  stepWorld,
  type Fighter,
  type World,
} from "#/sim/index.ts";
import { parse } from "#/trials/index.ts";
import type { Said } from "../panel.ts";
import { gun } from "./guns.ts";
import { LEAD, MAIN, MIDDLE, REACT, boosting, gapOf, runUp } from "./measure.ts";

const LANE = { x: 170, z: 120, way: 282 * DEG, far: 430 };
const LINGER = 48;
const LONGEST = 400;

export const SCENES = [
  { id: "hand", name: "自分で動かす" },
  { id: "edge", name: "赤ロックの端から" },
  { id: "boost", name: "ブーストする敵へ" },
  { id: "stand", name: "止まった敵へ" },
  { id: "walk", name: "横へ歩く敵へ" },
  { id: "land", name: "着地する敵へ" },
  { id: "dodge", name: "撃たれて避ける" },
] as const;

interface Part {
  cue: () => boolean;
  words: () => string;
}
interface Scene {
  far: number;
  me: Part;
  foe: Part;
  roam: () => string;
}
interface Flight {
  by: number;
  id: number;
  born: number;
  gap: number;
}
interface Outcome {
  by: number;
  seconds: number;
  gap: number;
  hit: boolean;
}

export class Range {
  readonly world: World;
  private readonly machine: number;
  private readonly scenes: Record<string, Scene>;
  private scene = "edge";
  private byHand = false;
  private clock = 0;
  private rest = 0;
  private round = 0;
  private said = { me: [] as number[], foe: [] as number[] };
  private first: Flight | null = null;
  private flying: Flight[] = [];
  private outcome: Outcome | null = null;

  constructor(machine: number) {
    this.machine = machine;
    this.world = createWorld({
      stage: 0,
      seed: 7,
      training: true,
      slots: [{ machine, burst: 0 }, null, { machine, burst: 0 }, null],
    });
    const always = (): boolean => true;
    const ready = (): boolean => this.clock >= LEAD;
    const stand: Part = { cue: always, words: () => "5" };
    const shoot: Part = { cue: ready, words: () => this.volley() };
    this.scenes = {
      edge: { far: 0.98, me: shoot, foe: stand, roam: () => "5" },
      stand: { far: MIDDLE, me: shoot, foe: stand, roam: () => "5" },
      walk: {
        far: MIDDLE,
        me: shoot,
        foe: { cue: always, words: () => "6*400" },
        roam: () => "6*110 4*110",
      },
      boost: {
        far: MIDDLE,
        me: shoot,
        foe: { cue: always, words: () => this.boost() },
        roam: () => this.weave(),
      },
      land: {
        far: MIDDLE,
        me: { cue: () => this.foe.state === ST.land, words: () => this.volley() },
        foe: {
          cue: () => this.foe.grounded === 1 && this.foe.state !== ST.land,
          words: () => "6C 6 6C 6*50 5*60",
        },
        roam: () => "5C*26 5*84",
      },
      dodge: {
        far: MIDDLE,
        me: {
          cue: () => this.first?.by === 2 && this.clock - this.first.born >= REACT,
          words: () => "6 5 6 5*60",
        },
        foe: { cue: ready, words: () => MAIN },
        roam: () => `${MAIN} 5*104`,
      },
    };
    this.place();
  }

  private get me(): Fighter {
    return bySlot(this.world, 0)!;
  }

  private get foe(): Fighter {
    return bySlot(this.world, 2)!;
  }

  play(scene: string): void {
    this.byHand = scene === "hand";
    this.said = { me: [], foe: [] };
    if (this.byHand) return;
    this.scene = scene;
    this.round = 0;
    this.place();
  }

  tick(own: number): boolean {
    const again = !this.byHand && this.rest > LINGER;
    if (again) this.place();
    const words = this.byHand ? [own, this.roam()] : [this.word("me"), this.word("foe")];
    this.clock++;
    stepWorld(this.world, [words[0]!, NEUTRAL, words[1]!, NEUTRAL]);
    for (const f of this.world.fighters) {
      f.hp = f.hpMax;
      f.ammo = f.ammo.map((n) => Math.max(1, n));
    }
    this.watch();
    if (this.outcome || this.clock > LONGEST) this.rest++;
    return again;
  }

  meter(): Said {
    const { me, foe, outcome } = this;
    const far = Math.hypot(foe.x - me.x, foe.y - me.y, foe.z - me.z);
    const lock = far <= gun(this.machine).lock ? "赤ロック" : "緑ロック";
    const now = [far.toFixed(0), "m", `敵まで、${lock}`] as const;
    if (!outcome) return [now];
    const { by, seconds, gap, hit } = outcome;
    return [
      now,
      hit
        ? [seconds.toFixed(2), "秒", "で当たった"]
        : [Math.max(1, gap).toFixed(0), "m", by === 2 ? "差で避けた" : "差で外れた"],
    ];
  }

  private volley(): string {
    const { start, inRow = 1 } = gun(this.machine).def;
    return `${MAIN} 5*${start} `.repeat(inRow).trim();
  }

  private boost(): string {
    return boosting(this.round % 2 ? "6" : "2");
  }

  private weave(): string {
    const { me, foe } = this;
    const far = Math.hypot(foe.x - me.x, foe.z - me.z) / gun(this.machine).lock;
    const side = this.round++ % 4 < 2 ? "6" : "4";
    const way = far > 0.85 ? "8" : far < 0.35 ? "2" : side;
    return `${way}C ${way} ${way}C ${way}*36`;
  }

  private roam(): number {
    if (!this.said.foe.length) this.said.foe = parse(this.scenes[this.scene]!.roam());
    return this.said.foe.shift()!;
  }

  private place(): void {
    this.round++;
    const { lock, def } = gun(this.machine);
    const far = Math.min(LANE.far, this.scenes[this.scene]!.far * lock);
    this.put(LANE.x + Math.sin(LANE.way) * far, LANE.z + Math.cos(LANE.way) * far);
    if (this.scene === "boost") {
      const words = parse(this.boost());
      for (let i = 0; i < LEAD + def.start; i++)
        stepWorld(this.world, [NEUTRAL, NEUTRAL, words[i]!, NEUTRAL]);
      const from = runUp(this.me, this.foe, LANE.way, far);
      this.put(from.x, from.z);
    }
    if (this.scene === "land")
      Object.assign(this.foe, {
        y: this.foe.y + 32,
        state: ST.fall,
        stateFrame: 0,
        grounded: 0,
        boost: 0,
      });
    this.said = { me: [], foe: [] };
    [this.clock, this.rest] = [0, 0];
    [this.first, this.flying, this.outcome] = [null, [], null];
  }

  private put(x: number, z: number): void {
    restart(this.world);
    const { stage } = this.world;
    const back = Math.atan2(LANE.x - x, LANE.z - z);
    Object.assign(this.me, {
      x: LANE.x,
      z: LANE.z,
      y: groundAt(stage, LANE.x, LANE.z, 0),
      yaw: LANE.way,
    });
    Object.assign(this.foe, { x, z, y: groundAt(stage, x, z, 0), yaw: back });
  }

  private word(who: "me" | "foe"): number {
    const { cue, words } = this.scenes[this.scene]![who];
    const { said } = this;
    if (!said[who].length && cue()) said[who] = [...parse(words()), NEUTRAL];
    return said[who].length > 1 ? said[who].shift()! : NEUTRAL;
  }

  private watch(): void {
    const { events, shots } = this.world;
    for (const e of events) {
      if (e.t !== "shoot" || !e.s.includes("main")) continue;
      this.flying.push({ by: e.a, id: e.b, born: this.clock, gap: Infinity });
      this.first ??= this.flying.at(-1)!;
    }
    this.flying = this.flying.filter((f) => {
      const shot = shots.find((s) => s.id === f.id && !s.dead);
      if (shot) {
        f.gap = Math.min(f.gap, gapOf(shot, f.by === 2 ? this.me : this.foe));
        return true;
      }
      if (this.byHand || !this.outcome)
        this.outcome = {
          by: f.by,
          seconds: (this.clock - f.born) / 60,
          gap: f.gap,
          hit: events.some((e) => e.t === "hit" && e.b === f.by),
        };
      return false;
    });
  }
}
