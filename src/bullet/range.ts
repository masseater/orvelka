import {
  type Fighter,
  NEUTRAL,
  ST,
  type World,
  bySlot,
  createWorld,
  groundAt,
  stepWorld,
} from "#/sim/index.ts";
import { parse, press } from "#/trials/index.ts";
import { machineIndex } from "#/tuning/index.ts";
import { BOOST, LEAD, REACT, gapOf, lockOf, runUp, startOf, volley } from "./guns.ts";

export const LANE = { stage: 0, x: 170, z: 120, way: (282 * Math.PI) / 180, far: 430 };
const MAIN = press("main");
const DASH = "6C 6 6C 6*50 5*60";

interface Part {
  cue: () => boolean;
  words: string[];
}
interface Scene {
  share: number;
  me: Part;
  foe: Part;
  loop: () => string;
}
interface Flight {
  by: number;
  id: number;
  born: number;
  gap: number;
}

export class Range {
  readonly machine: string;
  readonly world: World;
  scene = "edge";
  private before = "edge";
  private clock = 0;
  private rest = 0;
  private round = 0;
  private said = { me: [] as number[], foe: [] as number[] };
  private first: Flight | null = null;
  private flying: Flight[] = [];
  private result: { by: number; fly: number; gap: number; hit: boolean } | null = null;
  private readonly scenes: Record<string, Scene>;

  constructor(machine: string) {
    this.machine = machine;
    const i = machineIndex(machine);
    this.world = createWorld({
      stage: LANE.stage,
      seed: 7,
      training: true,
      slots: [{ machine: i, burst: 0 }, null, { machine: i, burst: 0 }, null],
    });
    const after = (n: number) => (): boolean => this.clock >= n;
    const [stand, shoot] = [
      { cue: after(0), words: ["5"] },
      { cue: after(LEAD), words: [MAIN] },
    ];
    this.scenes = {
      edge: { share: 0.98, me: shoot, foe: stand, loop: () => "5" },
      stand: { share: 0.6, me: shoot, foe: stand, loop: () => "5" },
      walk: {
        share: 0.6,
        me: shoot,
        foe: { cue: after(0), words: ["6*400"] },
        loop: () => "6*110 4*110",
      },
      boost: {
        share: 0.6,
        me: shoot,
        foe: { cue: after(0), words: ["6", "2"].map(BOOST) },
        loop: () => this.weave(),
      },
      land: {
        share: 0.6,
        me: { cue: () => this.foe.state === ST.land, words: [MAIN] },
        foe: { cue: () => this.foe.grounded === 1 && this.foe.state !== ST.land, words: [DASH] },
        loop: () => "5C*26 5*84",
      },
      dodge: {
        share: 0.6,
        me: {
          cue: () => this.first?.by === 2 && this.clock - this.first.born >= REACT,
          words: ["6 5 6 5*60"],
        },
        foe: shoot,
        loop: () => `${MAIN} 5*104`,
      },
    };
    this.place();
  }

  get me(): Fighter {
    return bySlot(this.world, 0)!;
  }

  get foe(): Fighter {
    return bySlot(this.world, 2)!;
  }

  play(id: string): void {
    if (id !== "hand") this.before = id;
    this.scene = id;
    this.clock = this.round = 0;
    if (id === "hand") this.said.foe = [];
    else this.place();
  }

  replay(): void {
    if (this.scene === "hand") this.scene = this.before;
    this.place();
  }

  tick(keys: number): boolean {
    const again = this.scene !== "hand" && this.rest > 48;
    if (again) this.place();
    const { world } = this;
    const words = this.scene === "hand" ? [keys, this.roam()] : [this.word("me"), this.word("foe")];
    this.clock++;
    stepWorld(world, [words[0]!, NEUTRAL, words[1]!, NEUTRAL]);
    for (const f of world.fighters) {
      f.hp = f.hpMax;
      f.ammo = f.ammo.map((n) => Math.max(1, n));
    }
    this.watch();
    if (this.scene !== "hand" && (this.result || this.clock > 400)) this.rest++;
    return again;
  }

  meter(): [string, string, string][] {
    const { me, foe, result } = this;
    const dist = Math.hypot(foe.x - me.x, foe.y - me.y, foe.z - me.z);
    const now: [string, string, string] = [
      dist.toFixed(0),
      "m",
      dist <= lockOf(this.machine) ? "敵まで、赤ロック" : "敵まで、緑ロック",
    ];
    if (!result) return [now];
    return [
      now,
      result.hit
        ? [result.fly.toFixed(2), "秒", "で当たった"]
        : [Math.max(1, result.gap).toFixed(0), "m", result.by === 2 ? "差で避けた" : "差で外れた"],
    ];
  }

  private roam(): number {
    if (!this.said.foe.length) this.said.foe = parse(this.scenes[this.before]!.loop());
    return this.said.foe.shift()!;
  }

  private weave(): string {
    const far = Math.hypot(this.foe.x - this.me.x, this.foe.z - this.me.z) / lockOf(this.machine);
    const side = this.round++ % 4 < 2 ? "6" : "4";
    const way = far > 0.85 ? "8" : far < 0.35 ? "2" : side;
    return `${way}C ${way} ${way}C ${way}*36`;
  }

  private place(): void {
    const { share, foe } = this.scenes[this.scene]!;
    const dist = Math.min(LANE.far, share * lockOf(this.machine));
    const [x, z] = [LANE.x + Math.sin(LANE.way) * dist, LANE.z + Math.cos(LANE.way) * dist];
    this.put(x, z);
    if (this.scene === "boost") {
      const words = parse(foe.words[this.round % foe.words.length]!);
      for (let i = 0; i < LEAD + startOf(this.machine); i++)
        stepWorld(this.world, [NEUTRAL, NEUTRAL, words[i]!, NEUTRAL]);
      const from = runUp(this.me, this.foe, LANE.way, dist);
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
    this.round++;
    [this.first, this.flying, this.result] = [null, [], null];
  }

  private put(x: number, z: number): void {
    const { world } = this;
    const { fighters, ...fresh } = createWorld(world.setup);
    Object.assign(world, fresh);
    for (const f of fighters) {
      const now = bySlot(world, f.slot)!;
      Object.assign(now, f, { input: now.input });
    }
    Object.assign(this.me, {
      x: LANE.x,
      z: LANE.z,
      y: groundAt(world.stage, LANE.x, LANE.z, 0),
      yaw: LANE.way,
    });
    Object.assign(this.foe, {
      x,
      z,
      y: groundAt(world.stage, x, z, 0),
      yaw: Math.atan2(LANE.x - x, LANE.z - z),
    });
  }

  private word(who: "me" | "foe"): number {
    const { cue, words } = this.scenes[this.scene]![who];
    const { said } = this;
    const line = words[(this.round - 1) % words.length]!;
    if (!said[who].length && cue())
      said[who] = [...parse(who === "me" && line === MAIN ? volley(this.machine) : line), NEUTRAL];
    return said[who].length > 1 ? said[who].shift()! : NEUTRAL;
  }

  private watch(): void {
    const { events, shots } = this.world;
    for (const e of events) {
      if (e.t !== "shoot" || !e.s.includes("main")) continue;
      this.flying.push({ by: e.a, id: e.b, born: this.clock, gap: Infinity });
      this.first ??= this.flying.at(-1)!;
    }
    const still: Flight[] = [];
    for (const f of this.flying) {
      const shot = shots.find((s) => s.id === f.id && !s.dead);
      if (shot) {
        f.gap = Math.min(f.gap, gapOf(shot, f.by === 2 ? this.me : this.foe));
        still.push(f);
      } else if (this.scene === "hand" || !this.result)
        this.result = {
          by: f.by,
          fly: (this.clock - f.born) / 60,
          gap: f.gap,
          hit: events.some((e) => e.t === "hit" && e.b === f.by),
        };
    }
    this.flying = still;
  }
}
