import {
  InstancedMesh,
  Matrix4,
  MeshBasicNodeMaterial,
  SphereGeometry,
  type Material,
} from "three/webgpu";
import type { BattleView } from "#/battle/index.ts";
import { NEUTRAL, ST, groundAt, type Fighter } from "#/sim/index.ts";
import { parse } from "#/trials/index.ts";
import { SYSTEM } from "#/tuning/index.ts";
import { Player, type Said } from "../player.ts";
import type { Scene } from "../screen.ts";
import { stopOf } from "./knobs.ts";
import { WALL, type Site } from "./measure.ts";
import { RIDERS } from "./riders.ts";

interface Act extends Scene {
  script: string;
  at?: Site;
}

const HERE: Site = [120, 205, 120, 120];
const LONG: Site = [-236, 205, -236, 120];
export const SCENES: readonly Act[] = [
  { id: "tap", name: "離す", group: "step", script: "5*14 6 5 6 5*74 4 5 4 5*60" },
  { id: "hold", name: "入れっぱなし", group: "step", script: "5*14 6 5 6*46 5*44 4 5 4*46 5*30" },
  {
    id: "chain",
    name: "左右に続ける",
    group: "step",
    script: "5*14 6 5 6*9 4 5 4*9 6 5 6*9 4 5 4*9 5*50",
  },
  { id: "air", name: "空中で", group: "step", script: "5*14 5C*40 5*3 6 5 6 5*90 5*30" },
  { id: "hop", name: "ステップから跳ぶ", group: "step", script: "5*14 6 5 6 5*6 5C*22 5*80 5*20" },
  {
    id: "soar",
    name: "ダッシュから跳ぶ",
    group: "inertia",
    script: "5*14 6C 6 6C 6*12 5C*20 5*76 5*24",
  },
  {
    id: "turn",
    name: "跳んで曲がる",
    group: "inertia",
    script: "5*14 6C 6 6C 6*12 5C*4 8C*16 8*60 5*30",
  },
  {
    id: "shot",
    name: "ダッシュから撃つ",
    group: "inertia",
    script: "5*14 5C*34 5 6C 6 6C 6*14 5S 5*96 5*20",
  },
  {
    id: "wall",
    name: "壁にぶつかる",
    group: "inertia",
    script: "5*14 6C 6 6C 6*10 5C*46 5*70 5*20",
    at: WALL,
  },
  {
    id: "quick",
    name: "小刻みに出す",
    group: "dash",
    script: "5*14 6C 6 6C 6*13 6C 6 6C 6*13 6C 6 6C 6*13 5*80",
    at: LONG,
  },
  { id: "long", name: "出し続ける", group: "dash", script: "5*14 6C 6 6C 6*150 5*70", at: LONG },
  { id: "away", name: "後ろへ出す", group: "dash", script: "5*14 2C 2 2C 2*30 5*70" },
  { id: "round", name: "曲がる", group: "turn", script: "5*14 6C 6 6C 6*12 9*20 8*40 5*70" },
  {
    id: "back",
    name: "切り返す",
    group: "turn",
    script: "5*14 6C 6 6C 6*18 9*4 8*5 7*5 4*46 5*60",
  },
  { id: "stop", name: "離して止まる", group: "turn", script: "5*14 6C 6 6C 6*16 5*66" },
  { id: "drop", name: "空中で離す", group: "turn", script: "5*14 5C*34 5 6C 6 6C 6*16 5*76 5*20" },
  { id: "walk", name: "歩く", group: "turn", script: "5*14 6*80 4*80 5*20" },
  { id: "short", name: "20コマ押す", group: "jump", script: "5*14 5C*20 5*96" },
  { id: "tapped", name: "ちょんと押す", group: "jump", script: "5*14 5C*3 5*70 5C*3 5*70" },
  { id: "full", name: "押し続ける", group: "jump", script: "5*14 5C*260 5*90" },
  {
    id: "free",
    name: "ダッシュから離して跳ぶ",
    group: "jump",
    script: "5*14 6C 6 6C 6*12 5C*20 5*96",
  },
  {
    id: "flat",
    name: "ダッシュから入れて跳ぶ",
    group: "jump",
    script: "5*14 6C 6 6C 6*12 6C*20 6*30 5*70",
  },
  {
    id: "again",
    name: "落ちる途中でまた跳ぶ",
    group: "jump",
    script: "5*14 5C*40 5*34 5C*24 5*30 5C*20 5*90",
  },
  { id: "soft", name: "余らせて着地", group: "land", script: "5*14 5C*24 5*110" },
  { id: "tired", name: "残り3割で着地", group: "land", script: "5*14 5C*105 5*160" },
  { id: "empty", name: "使い切って着地", group: "land", script: "5*14 5C*170 5*180" },
];
const DOTS = 220;
const PAINTS = [
  { color: 0xf2a900, size: 0.8 },
  { color: 0x35d3e6, size: 0.55 },
];
const REST = {
  x: 0,
  y: 0,
  z: 0,
  step: 0,
  total: 0,
  high: 0,
  air: 0,
  down: 0,
  boost: 1,
  on: "" as "step" | "drift" | "",
};

export class Walk extends Player {
  private rider: number;
  private script: number[] = [];
  private trail: { dots: InstancedMesh; n: number }[] = [];
  private mark = { ...REST };
  private said: Said = [];
  private was: number = ST.ground;
  private readonly spot = new Matrix4();

  constructor(rider: number) {
    super(RIDERS[rider]!.machine);
    this.rider = rider;
  }

  protected get over(): boolean {
    return this.clock >= this.script.length;
  }

  override suits(rider: number): boolean {
    const same = RIDERS[rider]!.machine === RIDERS[this.rider]!.machine;
    if (same) this.rider = rider;
    return same;
  }

  override meter(): Said {
    return this.said;
  }

  override dress(view: BattleView): void {
    this.trail = PAINTS.map(({ color, size }) => {
      const paint: Material = new MeshBasicNodeMaterial({
        color,
        transparent: true,
        depthWrite: false,
        opacity: 0.95,
      });
      const dots = new InstancedMesh(new SphereGeometry(size, 14, 8), paint, DOTS);
      dots.frustumCulled = false;
      dots.renderOrder = 2;
      dots.count = 0;
      view.arena.scene.add(dots);
      return { dots, n: 0 };
    });
  }

  protected place(): void {
    const { script, at = HERE } = SCENES.find((s) => s.id === this.scene)!;
    this.script = parse(script.replace("5S", `5${stopOf(this.rider).key}`));
    const [x, z, tx, tz] = at;
    this.put([x, z], [tx, tz]);
    this.me.mode = RIDERS[this.rider]!.mode;
    this.was = this.me.state;
    this.wipe();
  }

  protected words(own: number): readonly [number, number] {
    return [this.byHand ? own : (this.script[this.clock] ?? NEUTRAL), NEUTRAL];
  }

  protected override watch(): void {
    const { me, tab } = this;
    this.said =
      tab === "jump" ? this.soaring(me) : tab === "land" ? this.landing(me) : this.running(me);
    this.was = me.state;
  }

  private wipe(): void {
    for (const t of this.trail) t.dots.count = t.n = 0;
    this.said = [];
    this.mark = { ...REST };
  }

  private dot(k: 0 | 1, x: number, y: number, z: number, flat = true): void {
    const t = this.trail[k];
    if (!t) return;
    this.spot.makeScale(1, flat ? 0.12 : 1, 1).setPosition(x, y, z);
    t.dots.setMatrixAt(t.n % DOTS, this.spot);
    t.n++;
    t.dots.count = Math.min(DOTS, t.n);
    t.dots.instanceMatrix.needsUpdate = true;
  }

  private running(me: Fighter): Said {
    const { tab, world, was } = this;
    const sprint = tab === "dash" || tab === "turn";
    const main = sprint ? ST.dash : ST.step;
    const v = Math.hypot(me.vx, me.vz);
    const starts = world.events.some((e) => e.a === 0 && e.t === (sprint ? "dash" : "step"));
    const lets =
      tab === "inertia" &&
      me.state !== was &&
      [ST.rise, ST.dashEnd, ST.act].includes(me.state as 1) &&
      v > 1;
    const y = groundAt(world.stage, me.x, me.z, me.y + 2) + 0.35;
    if ((starts && !(sprint && this.mark.on)) || (lets && this.mark.on !== "drift")) {
      this.wipe();
      Object.assign(this.mark, {
        x: me.x - me.vx,
        z: me.z - me.vz,
        on: me.state === main ? "step" : "drift",
      });
    } else if (starts) this.mark.on = "step";
    const { mark } = this;
    const far = Math.hypot(me.x - mark.x, me.z - mark.z);
    if (mark.on === "step") {
      if (me.state === main || was === main) {
        mark.step = far;
        this.dot(0, me.x, y, me.z);
      } else mark.on = "drift";
    }
    if (mark.on === "drift") {
      mark.total = far;
      if (v > 0.08) this.dot(1, me.x, y, me.z);
      if (
        v < 0.05 ||
        (me.state === ST.dash && !sprint) ||
        (tab === "inertia" && was === ST.land && me.state !== ST.land)
      )
        mark.on = "";
    }
    const said: Said[number][] = [];
    const { step, total } = mark;
    if (step) said.push([step.toFixed(step < 100 ? 1 : 0), "m", sprint ? "ダッシュ" : "ステップ"]);
    if (total > step + 0.4)
      said.push([
        (total - step).toFixed(total < 100 ? 1 : 0),
        "m",
        step ? "そのあとの慣性" : "勢いで進んだ距離",
      ]);
    return said;
  }

  private soaring(me: Fighter): Said {
    if (me.state === ST.rise && !this.mark.on) {
      this.wipe();
      const y = groundAt(this.world.stage, me.x, me.z, me.y + 2);
      Object.assign(this.mark, { y, on: "step" });
    }
    const { mark } = this;
    if (mark.on && me.grounded) mark.on = "";
    if (mark.on) {
      mark.high = Math.max(mark.high, me.y - mark.y);
      mark.air++;
      this.dot(me.state === ST.rise ? 0 : 1, me.x, me.y + 0.8, me.z, false);
    }
    return mark.air
      ? [
          [mark.high.toFixed(0), "m", "高さ"],
          [(mark.air / 60).toFixed(1), "秒", "空中"],
        ]
      : [];
  }

  private landing(me: Fighter): Said {
    if (me.state === ST.land && this.was !== ST.land)
      this.mark = { ...REST, boost: me.boost / SYSTEM.boostMax };
    const { mark } = this;
    if (me.state === ST.land) mark.down++;
    if (me.state === ST.rise) mark.down = 0;
    return mark.down
      ? [
          [String(mark.down), "コマ", "着地の硬直"],
          [`${Math.round(mark.boost * 100)}`, "%", "残っていたブースト"],
        ]
      : [];
  }
}
