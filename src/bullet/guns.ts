import { len3 } from "#/math.ts";
import {
  type Fighter,
  NEUTRAL,
  type Shot,
  type SimEvent,
  radiusOf,
  segToBody,
} from "#/sim/index.ts";
import { parse, press, rig } from "#/trials/index.ts";
import {
  type ActionDef,
  MACHINES,
  type MachineSpec,
  type ShotSpec,
  SYSTEM,
  machineIndex,
} from "#/tuning/index.ts";

const FOE = machineIndex("halyard");
const LASER = "fresnel";
const SNIPER = "sextant";
const GAUGE = 0.05048888460169197;
const MODEL = { edge: 0.86, tall: 24, dash: 3 };
export const REACT = 15;
export const LEAD = 24;

type Loose<T> = { -readonly [K in keyof T]: T[K] };
interface Round {
  shot: Loose<ShotSpec>;
  speed: number;
  reach: number;
  home: number;
  radius: number;
}
interface Trigger {
  def: Loose<ActionDef>;
  start: number;
  total: number;
  at: number[];
  loop: ActionDef["loop"];
}
interface Gun {
  machine: Loose<MachineSpec>;
  lock: number;
  rounds: Round[];
  triggers: Trigger[];
}

const list = MACHINES.filter((m) => m.id !== LASER);
const guns = Object.fromEntries(
  list.map((machine): [string, Gun] => {
    const defs = [...new Set([...machine.actions.main, machine.morph?.arms.main])].filter(
      (d): d is ActionDef => Boolean(d),
    );
    const shots = [...new Set(defs.flatMap((d) => d.spawns!.map((s) => s.shot)))];
    return [
      machine.id,
      {
        machine,
        lock: machine.lock,
        rounds: shots.map((shot) => ({
          shot,
          speed: shot.speed,
          reach: shot.speed * shot.life,
          home: shot.home,
          radius: shot.radius,
        })),
        triggers: defs.map((def) => ({
          def,
          start: def.start,
          total: def.total,
          at: def.spawns!.map((s) => s.at),
          loop: def.loop,
        })),
      },
    ];
  }),
);
const mean = (ns: number[]): number => ns.reduce((a, b) => a + b, 0) / ns.length;
const usual = list.filter((m) => m.id !== SNIPER).map((m) => guns[m.id]!.rounds[0]!);
const grip = (r: Round): number => r.home * r.speed;
const middle = mean(usual.map(grip));

const all = { common: mean(usual.map((r) => r.speed)), spread: 1, home: 1, lock: 1 };
type Own = Record<"ratio" | "home" | "reach" | "start" | "radius", number>;
const own = Object.fromEntries(
  list.map(({ id }): [string, Own] => {
    const {
      lock,
      rounds: [first],
      triggers: [trigger],
    } = guns[id]!;
    return [
      id,
      {
        ratio: first!.speed / all.common,
        home: grip(first!) / GAUGE,
        reach: first!.reach / lock,
        start: trigger!.start,
        radius: first!.radius,
      },
    ];
  }),
);

function lay(id: string): void {
  const { machine, lock, rounds, triggers } = guns[id]!;
  const { ratio, home, reach, start, radius } = own[id]!;
  const first = rounds[0]!;
  const speed = Math.max(1, all.common * (1 + (ratio - 1) * (id === SNIPER ? 1 : all.spread)));
  machine.lock = lock * all.lock;
  for (const r of rounds) {
    r.shot.speed = (r.speed / first.speed) * speed;
    r.shot.life = Number(
      (((r.reach / first.reach) * reach * machine.lock) / r.shot.speed).toFixed(6),
    );
    r.shot.home = first.home
      ? ((r.home * r.speed) / r.shot.speed) * ((home * GAUGE) / grip(first)) * all.home
      : 0;
    r.shot.radius = r.radius + radius - first.radius;
  }
  const late = start - triggers[0]!.start;
  for (const t of triggers) {
    t.def.start = t.start + late;
    t.def.total = t.total + late;
    t.def.spawns!.forEach((s, i) => void ((s as Loose<typeof s>).at = t.at[i]! + late));
    if (t.loop) t.def.loop = { ...t.loop, from: t.loop.from + late, to: t.loop.to + late };
  }
}

interface Struck {
  fly: number;
  press: number;
}
function fire(id: string, dist: number, foe = "", before = 0, drift = 0): Struck | undefined {
  const r = rig([machineIndex(id), null, FOE, null], { dist });
  const [mine, theirs] = [
    parse(before ? `5*${before} ${press("main")}` : press("main")),
    parse(foe || "5"),
  ];
  const last = before + Math.max(...guns[id]!.triggers[0]!.def.spawns!.map((s) => s.at)) + 2;
  let born: (SimEvent & { pace: number; f: number }) | undefined;
  for (let f = 1; f < 900; f++) {
    r.w.fighters[1]!.x += drift;
    r.step([mine[f - 1] ?? NEUTRAL, NEUTRAL, theirs[f - 1] ?? NEUTRAL, NEUTRAL]);
    for (const e of r.w.events) {
      const shot = e.t === "shoot" && !born ? r.w.shots.find((s) => s.id === e.b) : undefined;
      if (shot) born = { ...e, pace: len3(shot.vx, shot.vy, shot.vz), f };
      if (e.t !== "hit" || e.a !== 2 || !born) continue;
      const fly = len3(e.x - born.x, e.y - born.y, e.z - born.z) / born.pace;
      return { fly, press: born.f - before + fly };
    }
    if (f > last && !r.w.shots.length) return undefined;
  }
  return undefined;
}

function dodgedFrom(id: string): number {
  const seen = guns[id]!.triggers[0]!.def.start + REACT;
  let [hit, clear] = [16, 520];
  if (fire(id, clear, `5*${seen} 6 5 6 5*60`)) return NaN;
  while (clear - hit > 1) {
    const mid = (hit + clear) / 2;
    if (fire(id, mid, `5*${seen} 6 5 6 5*60`)) hit = mid;
    else clear = mid;
  }
  return clear;
}

const walk = ((): number => {
  const r = rig([FOE, null, FOE, null], { dist: 200 });
  const foe = r.w.fighters[1]!;
  r.play([undefined, undefined, "6*60"]);
  const [x, z] = [foe.x, foe.z];
  r.play([undefined, undefined, "6*60"]);
  return len3(foe.x - x, 0, foe.z - z) / 60;
})();

function chased(id: string): number {
  const dist = guns[id]!.machine.lock * 0.6;
  let [hit, miss] = [0, 4];
  while (miss - hit > 0.01) {
    const pace = (hit + miss) / 2;
    if (fire(id, dist, "", 0, pace)) hit = pace;
    else miss = pace;
  }
  return hit / walk;
}

export const BOOST = (way: string): string => `${way}C ${way} ${way}C ${way}*200`;
export const startOf = (id: string): number => guns[id]!.triggers[0]!.def.start;
export const gapOf = (s: Shot, v: Fighter): number =>
  segToBody(s.prevX, s.prevY, s.prevZ, s.x, s.y, s.z, v).d - radiusOf(s) - SYSTEM.body.hurt;

interface Spot {
  x: number;
  z: number;
}
export function runUp(me: Spot, end: Spot, way: number, dist: number): Spot {
  const turn = 2 * way - Math.atan2(end.x - me.x, end.z - me.z);
  const far = Math.max(40, 2 * dist - Math.hypot(end.x - me.x, end.z - me.z));
  return { x: me.x + Math.sin(turn) * far, z: me.z + Math.cos(turn) * far };
}

function passed(id: string): number {
  const i = machineIndex(id);
  const dist = guns[id]!.machine.lock * 0.6;
  const [mine, theirs] = [parse(`5*${LEAD} ${press("main")}`), parse(BOOST("6"))];
  const trial = rig([i, null, i, null], { dist });
  for (const word of theirs.slice(0, LEAD + startOf(id)))
    trial.step([NEUTRAL, NEUTRAL, word, NEUTRAL]);
  const r = rig([i, null, i, null], { dist });
  const [me, foe] = r.w.fighters as [Fighter, Fighter];
  Object.assign(foe, runUp(me, trial.w.fighters[1]!, Math.PI, dist));
  foe.yaw = Math.atan2(me.x - foe.x, me.z - foe.z);
  let gap = Infinity;
  let shot: Shot | undefined;
  for (let f = 0; f < 600; f++) {
    r.step([mine[f] ?? NEUTRAL, NEUTRAL, theirs[f] ?? NEUTRAL, NEUTRAL]);
    shot ??= r.w.shots[0];
    if (!shot) continue;
    if (r.w.events.some((e) => e.t === "hit")) return 0;
    if (!r.w.shots.includes(shot)) break;
    gap = Math.min(gap, gapOf(shot, foe));
  }
  return Math.max(0, gap);
}

const dash = ((): number => {
  const r = rig([FOE, null, FOE, null], { dist: 800 });
  const from = r.w.fighters[0]!.z;
  r.play(["8C 8 8C 8*59"]);
  return (from - r.w.fighters[0]!.z) / 62;
})();

function flight(id: string) {
  const {
    machine: { lock },
    rounds,
  } = guns[id]!;
  const { speed, life } = rounds[0]!.shot;
  const reach = speed * life;
  const near = Math.min(lock, reach * 0.9);
  const { fly, press: after } = fire(id, near)!;
  const gap = near - fly * speed;
  return {
    lock,
    speed,
    reach,
    gap,
    delay: after - fly,
    seconds: (d: number): number => Math.max(0, d - gap) / speed / 60,
  };
}

function measure(id: string) {
  const { machine } = guns[id]!;
  const { lock, speed, reach, gap, delay, seconds } = flight(id);
  const end = Math.min(100, ((reach + gap) / lock) * 100);
  const at = (x: number): [number, number] => [x, seconds((x / 100) * lock)];
  const dodged = dodgedFrom(id);
  const dodgeAt = (dodged / lock) * 100;
  const steps = Array.from({ length: 21 }, (_, i) => i * 5);
  return {
    rows: [
      ["赤ロックの端まで届く（手本 0.86）", end < 100 ? NaN : seconds(lock), "秒", 2],
      ["1秒に進む（手本 24）", (speed * 60) / SYSTEM.body.height, "機分", 1],
      ["ダッシュの何倍で飛ぶ（手本 3.0）", speed / dash, "倍", 1],
      ["見てからステップで避けられる距離", dodged, "m", 0],
      [
        "ブースト切れの着地に当たる距離",
        gap + Math.min(reach, (SYSTEM.landing.overheat - delay) * speed),
        "m",
        0,
      ],
      ["横へ逃げる敵を追える速さ（歩き 1.0）", chased(id), "倍", 2],
      ["横へブーストする敵をそれる幅", passed(id), "m", 0],
      ["弾が消える距離", reach, "m", 0],
    ],
    plot: {
      x: "%",
      y: "秒",
      note: "横は、赤ロックの端を100とした敵までの距離。縦は、弾が届くまで",
      lines: [
        ...(dodgeAt < end
          ? [
              {
                name: "避けられる",
                kind: "dash",
                points: steps.map((x) => [dodgeAt, (Math.max(MODEL.edge, at(end)[1]) * x) / 100]),
              },
            ]
          : []),
        { name: machine.name, points: [...steps.filter((x) => x < end), end].map(at) },
        { name: "手本", kind: "sub", points: steps.map((x) => [x, (MODEL.edge * x) / 100]) },
      ],
      grips: [
        { knob: "ratio", at: at(end / 2), way: "y" },
        { knob: "common", at: at(end), way: "y" },
      ],
    },
  };
}

const slower =
  MODEL.edge /
  mean(list.filter((m) => m.kind === "allround").map((m) => flight(m.id).seconds(m.lock)));
const pace = (k: number): number => Math.round((all.common * 60) / k);
const share = (k: number): number => Math.round(k * 100);

const sniper = (id: string): boolean => id === SNIPER;
const percent = { to: (v: number) => v * 100, from: (v: number) => v / 100 };
const every = (key: keyof typeof all) => ({
  get: () => all[key],
  set: (v: number) => {
    all[key] = v;
    for (const { id } of list) lay(id);
  },
});
const each = (key: keyof Own) => ({
  own: true,
  get: (id: string) => own[id]![key],
  set: (v: number, id: string) => {
    own[id]![key] = v;
    lay(id);
  },
});

export const lockOf = (id: string): number => guns[id]!.machine.lock;
export const volley = (id: string): string => {
  const { start, inRow = 1 } = guns[id]!.triggers[0]!.def;
  return `${press("main")} 5*${start} `.repeat(inRow).trim();
};

export const panel = {
  title: "メインの弾速の調整",
  theme: { back: "#2b1a2e", text: "#f1e9da", main: "#f2a900", sub: "#35d3e6" },
  everyone: "全機",
  keys: [
    ["KeyW", "前"],
    ["KeyA", "左"],
    ["KeyS", "後"],
    ["KeyD", "右"],
    ["KeyJ", "射撃"],
    ["Space", "跳ぶ"],
    ["KeyK", "格闘"],
  ],
  targets: list.map((m) => ({ id: m.id, name: m.name })),
  groups: [
    {
      id: "main",
      name: "メイン",
      measure,
      scenes: [
        { id: "edge", name: "赤ロックの端から" },
        { id: "boost", name: "ブーストする敵へ" },
        { id: "stand", name: "止まった敵へ" },
        { id: "walk", name: "横へ歩く敵へ" },
        { id: "land", name: "着地する敵へ" },
        { id: "dodge", name: "撃たれて避ける" },
      ],
      presets: [
        { name: "赤ロックを1.5倍に", at: { lock: 150 } },
        { name: "赤ロックを手本に", at: { lock: share(slower) } },
        { name: "弾を2割遅く", at: { common: pace(1.25) } },
        { name: "弾を手本に", at: { common: pace(slower) } },
        {
          name: "両方を半分ずつ",
          at: { common: pace(Math.sqrt(slower)), lock: share(Math.sqrt(slower)) },
        },
        { name: "機体差を倍に", at: { spread: 200 } },
      ],
      knobs: [
        {
          id: "ratio",
          name: "弾速",
          unit: "%",
          help: "全機の真ん中を100とする",
          min: 40,
          max: 300,
          step: 1,
          ...percent,
          ...each("ratio"),
        },
        {
          id: "turn",
          name: "誘導",
          unit: "%",
          help: "全機の真ん中を100とする",
          min: 0,
          max: 300,
          step: 1,
          idle: sniper,
          to: (v: number) => ((v * GAUGE) / middle) * 100,
          from: (v: number) => (v * middle) / GAUGE / 100,
          ...each("home"),
        },
        {
          id: "reach",
          name: "射程",
          unit: "%",
          help: "赤ロックの端を100とする",
          min: 40,
          max: 500,
          step: 1,
          ...percent,
          ...each("reach"),
        },
        {
          id: "common",
          name: "弾速の真ん中",
          unit: "m/秒",
          help: "全機をまとめて動かす",
          min: 120,
          max: 800,
          step: 1,
          to: (v: number) => v * 60,
          from: (v: number) => v / 60,
          ...every("common"),
        },
        {
          id: "lock",
          name: "赤ロックの長さ",
          unit: "%",
          help: "いまを100とする",
          min: 50,
          max: 250,
          step: 1,
          ...percent,
          ...every("lock"),
        },
        {
          id: "spread",
          name: "弾速の機体差",
          unit: "%",
          help: "0 で全機が同じ弾速",
          min: 0,
          max: 200,
          step: 5,
          idle: sniper,
          ...percent,
          ...every("spread"),
        },
        {
          id: "home",
          name: "誘導の強さ",
          unit: "%",
          help: "いまを100とする",
          min: 0,
          max: 300,
          step: 1,
          idle: sniper,
          ...percent,
          ...every("home"),
        },
        {
          id: "start",
          name: "発生",
          unit: "コマ",
          help: "押してから弾が出るまで",
          fine: true,
          min: 4,
          max: 40,
          step: 1,
          ...each("start"),
        },
        {
          id: "radius",
          name: "弾の太さ",
          unit: "m",
          fine: true,
          min: 0.4,
          max: 5,
          step: 0.1,
          ...each("radius"),
        },
      ],
    },
  ],
  omit: ["mp3", "json", "jpg"],
};
