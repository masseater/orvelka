import { InstancedMesh, Matrix4, MeshBasicNodeMaterial, SphereGeometry } from "three/webgpu";
import type { BattleView } from "#/battle/index.ts";
import { restart } from "#/records/index.ts";
import {
  BTN,
  NEUTRAL,
  ST,
  bySlot,
  createWorld,
  groundAt,
  packPad,
  stepWorld,
  type Fighter,
} from "#/sim/index.ts";
import { parse } from "#/trials/index.ts";
import { SYSTEM } from "#/tuning/index.ts";
import { Booth } from "./booth.ts";
import { Field, type Spot } from "./field.ts";
import { LIVE, MARKS, SHEET, knobOf, raw, shown, stopOf } from "./knobs.ts";
import { WALL, type Site } from "./measure.ts";
import { $, Panel, type Said } from "./panel.ts";
import { studyOf } from "./plots.ts";
import { RIDERS, bodyOf, riderOf, type Rider } from "./riders.ts";
import type { Values } from "./sheet.ts";

interface Scene {
  id: string;
  name: string;
  group?: string;
  script?: string;
  at?: Site;
}

const HERE: Site = [120, 205, 120, 120];
const LONG: Site = [-236, 205, -236, 120];
const SCENES: readonly Scene[] = [
  { id: "hand", name: "自分で動かす" },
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
const SHOWN = RIDERS.flatMap((q, id) => (bodyOf(id).draft ? [] : [{ ...q, id }]));

const booth = await Booth.raise($("#view"));
const field = new Field($<SVGSVGElement>("#field"), roam, (rider) => panel.board(rider));
const panel = new Panel({
  store: "orvelka-tuner",
  form: 3,
  sheet: SHEET,
  theatre: booth.theatre,
  names: RIDERS.map((q) => q.name),
  offered: SHOWN.map((q) => q.id),
  scenes: SCENES,
  first: { tab: "dash", scene: "quick" },
  study: studyOf,
  raw,
  play(id) {
    script = parse(
      (SCENES.find((s) => s.id === id)!.script ?? "5").replace(
        "5S",
        `5${stopOf(panel.state.rider).key}`,
      ),
    );
    if (id !== "hand") place();
  },
  board(rider, was) {
    if (RIDERS[rider]!.machine === RIDERS[was]!.machine) place();
    else void open();
  },
  follow(mine, id, v) {
    if (id === "reach" && mine["far"]! < v) mine["far"] = v;
    if (id === "far" && mine["reach"]! > v) mine["reach"] = v;
  },
  drawn: spread,
});
let world = createWorld(setup());
let script: number[] = [];
let clock = 0;
let trail: { dots: InstancedMesh; n: number }[] = [];
let mark = { ...REST };

function setup() {
  return {
    stage: 0,
    seed: 7,
    training: true,
    slots: [
      { machine: RIDERS[panel.state.rider]!.machine, burst: 0 as const },
      null,
      { machine: 0, burst: 0 as const },
      null,
    ],
  };
}

function place(): void {
  restart(world);
  const { rider, scene } = panel.state;
  const [x, z, tx, tz] = SCENES.find((s) => s.id === scene)!.at ?? HERE;
  const [me, foe] = [bySlot(world, 0)!, bySlot(world, 2)!];
  const yaw = Math.atan2(tx - x, tz - z);
  Object.assign(me, { x, z, y: groundAt(world.stage, x, z, 0), yaw, mode: RIDERS[rider]!.mode });
  Object.assign(foe, { x: tx, z: tz, y: groundAt(world.stage, tx, tz, 0), yaw: yaw + Math.PI });
  clock = 0;
  wipe();
  booth.snap(world);
}

function wipe(): void {
  for (const t of trail) t.dots.count = t.n = 0;
  panel.meter([]);
  mark = { ...REST };
}

const spot = new Matrix4();
function dot(k: 0 | 1, x: number, y: number, z: number, flat = true): void {
  const t = trail[k];
  if (!t) return;
  spot.makeScale(1, flat ? 0.12 : 1, 1).setPosition(x, y, z);
  t.dots.setMatrixAt(t.n % DOTS, spot);
  t.n++;
  t.dots.count = Math.min(DOTS, t.n);
  t.dots.instanceMatrix.needsUpdate = true;
}

const LEAN: Record<string, [-1 | 0 | 1, -1 | 0 | 1]> = {
  "8": [0, 1],
  "2": [0, -1],
  "4": [-1, 0],
  "6": [1, 0],
};
function touched(): number {
  const press = booth.held.at(-1);
  if (!press) return NEUTRAL;
  const n = press.age++;
  const way = LEAN[press.go];
  if (way) return n === 1 ? NEUTRAL : packPad({ x: way[0], y: way[1], btn: 0 });
  if (press.go === "jump") return packPad({ x: 0, y: 0, btn: BTN.jump });
  return packPad({ x: 0, y: 1, btn: n === 1 ? 0 : BTN.jump });
}

function tick(): void {
  const me = bySlot(world, 0)!;
  const own = booth.read();
  if (panel.state.scene !== "hand" && (own !== NEUTRAL || booth.held.length)) panel.pick("hand");
  let word = booth.held.length ? touched() : own;
  if (panel.state.scene !== "hand") {
    if (clock >= script.length) place();
    word = script[clock++] ?? NEUTRAL;
  }
  const was = me.state;
  stepWorld(world, [word, NEUTRAL, NEUTRAL, NEUTRAL]);
  world.fighters.forEach((f) => (f.hp = f.hpMax));
  me.ammo = me.ammo.map((n) => Math.max(1, n));
  measure(was);
  booth.watch(world);
}

function measure(was: number): void {
  const me = bySlot(world, 0)!;
  const { tab } = panel.state;
  panel.meter(tab === "jump" ? soaring(me) : tab === "land" ? landing(me, was) : running(me, was));
}

function running(me: Fighter, was: number): Said {
  const sprint = panel.state.tab === "dash" || panel.state.tab === "turn";
  const main = sprint ? ST.dash : ST.step;
  const v = Math.hypot(me.vx, me.vz);
  const starts = world.events.some((e) => e.a === 0 && e.t === (sprint ? "dash" : "step"));
  const lets =
    panel.state.tab === "inertia" &&
    me.state !== was &&
    [ST.rise, ST.dashEnd, ST.act].includes(me.state as 1) &&
    v > 1;
  const y = groundAt(world.stage, me.x, me.z, me.y + 2) + 0.35;
  if ((starts && !(sprint && mark.on)) || (lets && mark.on !== "drift")) {
    wipe();
    mark = { ...REST, x: me.x - me.vx, z: me.z - me.vz, on: me.state === main ? "step" : "drift" };
  } else if (starts) mark.on = "step";
  if (mark.on) {
    const far = Math.hypot(me.x - mark.x, me.z - mark.z);
    if (mark.on === "step") {
      if (me.state === main || was === main) {
        mark.step = far;
        dot(0, me.x, y, me.z);
      } else mark.on = "drift";
    }
    if (mark.on === "drift") {
      mark.total = far;
      if (v > 0.08) dot(1, me.x, y, me.z);
      if (
        v < 0.05 ||
        (me.state === ST.dash && !sprint) ||
        (panel.state.tab === "inertia" && was === ST.land && me.state !== ST.land)
      )
        mark.on = "";
    }
  }
  const said: Said[number][] = [];
  if (mark.step)
    said.push([mark.step.toFixed(mark.step < 100 ? 1 : 0), "m", sprint ? "ダッシュ" : "ステップ"]);
  if (mark.total > mark.step + 0.4)
    said.push([
      (mark.total - mark.step).toFixed(mark.total < 100 ? 1 : 0),
      "m",
      mark.step ? "そのあとの慣性" : "勢いで進んだ距離",
    ]);
  return said;
}

function soaring(me: Fighter): Said {
  if (me.state === ST.rise && !mark.on) {
    wipe();
    mark = { ...REST, y: groundAt(world.stage, me.x, me.z, me.y + 2), on: "step" };
  }
  if (mark.on && me.grounded) mark.on = "";
  if (mark.on) {
    mark.high = Math.max(mark.high, me.y - mark.y);
    mark.air++;
    dot(me.state === ST.rise ? 0 : 1, me.x, me.y + 0.8, me.z, false);
  }
  return mark.air
    ? [
        [mark.high.toFixed(0), "m", "高さ"],
        [(mark.air / 60).toFixed(1), "秒", "空中"],
      ]
    : [];
}

function landing(me: Fighter, was: number): Said {
  if (me.state === ST.land && was !== ST.land)
    mark = { ...REST, boost: me.boost / SYSTEM.boostMax };
  if (me.state === ST.land) mark.down++;
  if (me.state === ST.rise) mark.down = 0;
  return mark.down
    ? [
        [String(mark.down), "コマ", "着地の硬直"],
        [`${Math.round(mark.boost * 100)}`, "%", "残っていたブースト"],
      ]
    : [];
}

const part = (id: string, v: Values, r: number): number => {
  const k = knobOf(id);
  return Math.min(1, Math.max(0, (shown(id, v, r) - k.min) / (k.max - k.min)));
};
function spread(): void {
  const { id, map } = panel.tab;
  $("#map").hidden = !map;
  if (!map) return;
  const spot = (v: Values, r: number): Spot => [
    part(map.x, v, r),
    part(map.y, v, r) ** (map.crowd ?? 1),
  ];
  const { machine } = RIDERS[panel.state.rider]!;
  const base = spot(panel.now, riderOf(machine));
  const apart = (q: { id: number } & Pick<Rider, "mode" | "machine">): boolean => {
    const at = spot(panel.now, q.id);
    return (
      q.id === panel.state.rider ||
      !q.mode ||
      (q.machine === machine && Math.hypot(at[0] - base[0], at[1] - base[1]) > 0.02)
    );
  };
  field.draw({
    ends: map.ends,
    dots: SHOWN.filter(apart).map((q) => ({ id: q.id, name: q.name, at: spot(panel.now, q.id) })),
    marks:
      id === "jump" ? MARKS.map((q) => ({ name: q.name, at: [q.light, q.float] as const })) : [],
    mine: panel.state.rider,
    was: spot(LIVE, panel.state.rider),
  });
}
function roam(to: Spot): void {
  const { x, y, crowd = 1 } = panel.tab.map!;
  panel.change(
    Object.fromEntries(
      (
        [
          [x, to[0]],
          [y, to[1] ** (1 / crowd)],
        ] as const
      ).map(([id, k]) => [id, knobOf(id).min + k * (knobOf(id).max - knobOf(id).min)]),
    ),
  );
}

function strew(view: BattleView): void {
  trail = [0xf2a900, 0x35d3e6].map((color, i) => {
    const dots = new InstancedMesh(
      new SphereGeometry(i ? 0.55 : 0.8, 14, 8),
      new MeshBasicNodeMaterial({ color, transparent: true, depthWrite: false, opacity: 0.95 }),
      DOTS,
    );
    dots.frustumCulled = false;
    dots.renderOrder = 2;
    dots.count = 0;
    view.arena.scene.add(dots);
    return { dots, n: 0 };
  });
}

const open = (): Promise<void> =>
  booth.enter([RIDERS[panel.state.rider]!.machine, 0], {
    world: () => (world = createWorld(setup())),
    dress: strew,
    place,
  });

panel.begin(() => booth.start(open(), tick));
