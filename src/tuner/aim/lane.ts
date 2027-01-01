import { DEG } from "#/math.ts";
import { NEUTRAL, ST, bySlot, type Shot } from "#/sim/index.ts";
import { lift } from "#/gunnery/index.routes.ts";
import { aimTurnOf } from "#/tuning/index.ts";
import { enter, parse } from "#/trials/index.ts";
import { gapOf } from "../bullet/measure.ts";
import { Player, type Said } from "../player.ts";
import type { Study } from "../screen.ts";
import { ARMS } from "./arms.ts";

const LEAD = 16;
const FAR = 90;
const STEEP = 45;
const LINGER = 40;
const LONGEST = 260;
const REACTS = 6;
const BACK = "4C 4 4C 4*200";

const MOVES = {
  dash: "6C 6 6C 6*200",
  walk: "6*200",
  step: "6 5 6 5*200",
  jump: "5C*30 5*200",
  turn: "6C 6 6C 6*200",
  stand: "5",
  over: "5",
  under: "5",
} as const;
type Move = keyof typeof MOVES;
export const SCENES: readonly { id: Move; name: string }[] = [
  { id: "dash", name: "横へダッシュする敵へ" },
  { id: "walk", name: "横へ歩く敵へ" },
  { id: "step", name: "ステップする敵へ" },
  { id: "turn", name: "撃つと切り返す敵へ" },
  { id: "jump", name: "跳ぶ敵へ" },
  { id: "stand", name: "止まった敵へ" },
  { id: "over", name: "高く浮いた敵へ" },
  { id: "under", name: "高く浮いて、下の敵へ" },
];

export class Lane extends Player {
  private readonly arm: number;
  private readonly far: number;
  private mine: number[] = [];
  private theirs: number[] = [];
  private begun = false;
  private shots: Shot[] = [];
  private rest = 0;
  private fired = 0;
  private lag = 0;
  gap = Infinity;

  constructor(arm: number, far = FAR) {
    super(ARMS[arm]!.card.machine);
    this.arm = arm;
    this.far = far;
  }

  protected place(): void {
    const far = this.scene === "over" || this.scene === "under" ? STEEP : this.far;
    this.put([120, 205], [120, 205 - far]);
    [this.mine, this.theirs, this.begun, this.shots] = [[], [], false, []];
    [this.rest, this.fired, this.lag, this.gap] = [0, 0, 0, Infinity];
  }

  protected override take(): void {
    this.place();
  }

  protected words(own: number): readonly [number, number] {
    const { me, scene, clock } = this;
    if (this.byHand) return [own, this.roam()];
    if (scene === "over") lift(this.foe);
    if (scene === "under" && !this.fired) lift(me);
    if (clock === LEAD) this.mine = parse(enter(me, ARMS[this.arm]!.card));
    if (!this.begun && me.action && me.moveFrame >= REACTS) {
      this.begun = true;
      this.theirs = parse(MOVES[scene as Move]);
    }
    return [this.mine.shift() ?? NEUTRAL, this.theirs.shift() ?? NEUTRAL];
  }

  override meter(): Said {
    const { fired, lag, gap, rest } = this;
    if (!fired) return [];
    const frames: Said[number] = [String(fired), "コマ", "押してから撃つまで"];
    const late: Said[number] = [lag.toFixed(1), "度", "撃った時の狙いの遅れ"];
    if (!rest) return [frames, late];
    return [frames, late, gap > 0 ? [gap.toFixed(0), "m", "差で外れた"] : ["0", "m", "当たった"]];
  }

  protected override watch(): void {
    const { me, foe, world } = this;
    for (const e of world.events) {
      if (e.t === "hit" && e.a === foe.slot && e.b === me.slot) this.gap = 0;
      if (e.t !== "shoot" || e.a !== me.slot) continue;
      const shot = world.shots.find((s) => s.id === e.b);
      if (shot) this.shots.push(shot);
      if (this.fired) continue;
      this.fired = me.moveFrame;
      if (this.scene === "turn") this.theirs = parse(BACK);
      this.lag =
        Math.abs(
          angle(me.aimX - me.x, me.aimZ - me.z, foe.x - foe.vx - me.x, foe.z - foe.vz - me.z),
        ) / DEG;
      if (!me.action || aimTurnOf(me.action) === Infinity) this.lag = 0;
    }
    this.shots = this.shots.filter((s) => world.shots.includes(s) && !s.dead);
    for (const s of this.shots)
      if (s.spec.kind !== "laser") this.gap = Math.min(this.gap, Math.max(0, gapOf(s, foe)));
    if (this.gap === 0 || (this.fired && !this.shots.length)) this.rest++;
  }

  protected get over(): boolean {
    return this.rest > LINGER || this.clock > LONGEST;
  }

  private roam(): number {
    if (!this.theirs.length)
      this.theirs = parse("6C 6 6C 6*40 5*30 4C 4 4C 4*40 5*30 6*60 5C*20 5*60 4*60");
    return bySlot(this.world, 2)!.state === ST.down ? NEUTRAL : this.theirs.shift()!;
  }
}

const angle = (ax: number, az: number, bx: number, bz: number): number =>
  Math.atan2(ax * bz - az * bx, ax * bx + az * bz);

const FARS = [30, 50, 70, 90, 110, 130, 150, 170, 190];
const kept = new Map<string, readonly number[]>();
function gaps(arm: number, move: Move): readonly number[] {
  const { def, shots } = ARMS[arm]!;
  const key = [def.id, move, def.start, def.aimTurn, shots[0]!.leads].join();
  const had =
    kept.get(key) ??
    FARS.map((far) => {
      const lane = new Lane(arm, far);
      lane.play(move, "");
      let gap = Infinity;
      while (gap && !lane.tick(NEUTRAL)) gap = lane.gap;
      return gap;
    });
  kept.set(key, had);
  return had;
}
const share = (arm: number, move: Move): number =>
  (100 * gaps(arm, move).filter((g) => g === 0).length) / FARS.length;

const TOP = 40;
const curve = (arm: number, move: Move): (readonly [number, number])[] =>
  gaps(arm, move).map((g, i) => [FARS[i]!, Math.min(TOP, g)] as const);

export function reachOf(arm: number): Study {
  const { def } = ARMS[arm]!;
  const lines = { dash: curve(arm, "dash"), walk: curve(arm, "walk") };
  return {
    lines,
    rows: [
      ["発生", def.start, "コマ"],
      ["横へ歩く敵に当たる距離", share(arm, "walk"), "%"],
      ["横へダッシュする敵に当たる距離", share(arm, "dash"), "%"],
      ["撃つと切り返す敵に当たる距離", share(arm, "turn"), "%"],
      ["ステップする敵に当たる距離", share(arm, "step"), "%"],
    ],
    plot: (was) => ({
      span: 200,
      top: TOP + 4,
      xs: [50, 100, 150].map((x) => [x, `${x}m`]),
      ys: [10, 20, 30, 40],
      note: "縦は弾が敵から外れる幅（m）で、0なら当たる。横は敵までの距離",
      lines: [
        { kind: "was", points: was.lines["dash"]! },
        {
          kind: "main",
          points: lines.dash,
          name: { text: "横へダッシュする敵", at: 1, tag: [0, -10, "middle"] },
        },
        {
          kind: "drift",
          points: lines.walk,
          name: { text: "横へ歩く敵", at: 7, tag: [0, -10, "middle"] },
        },
      ],
      grips: [],
    }),
  };
}
