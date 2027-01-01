import { len3 } from "#/math.ts";
import {
  NEUTRAL,
  radiusOf,
  segToBody,
  type Fighter,
  type Shot,
  type SimEvent,
} from "#/sim/index.ts";
import { parse, press, rig } from "#/trials/index.ts";
import { SYSTEM, machineIndex } from "#/tuning/index.ts";
import type { Grip } from "../curve.ts";
import type { Study } from "../screen.ts";
import { flat, gun } from "./guns.ts";

const FOE = machineIndex("halyard");
export const MODEL = { edge: 0.86, tall: 24, dash: 3 };
export const REACT = 15;
export const LEAD = 24;
export const MAIN = press("main");
export const boosting = (way: string): string => `${way}C ${way} ${way}C ${way}*200`;
export const gapOf = (s: Shot, v: Fighter): number =>
  segToBody(s.prevX, s.prevY, s.prevZ, s.x, s.y, s.z, v).d - radiusOf(s) - SYSTEM.body.hurt;

interface Struck {
  far: number;
  after: number;
}
interface Prey {
  words?: string;
  drift?: number;
}
function fire(i: number, dist: number, { words = "5", drift = 0 }: Prey = {}): Struck | null {
  const r = rig([i, null, FOE, null], { dist });
  const [mine, theirs] = [parse(MAIN), parse(words)];
  const last = Math.max(...gun(i).def.spawns!.map((s) => s.at)) + 2;
  let born: (SimEvent & { pace: number; f: number }) | undefined;
  for (let f = 1; f < 900; f++) {
    r.w.fighters[1]!.x += drift;
    r.step([mine[f - 1] ?? NEUTRAL, NEUTRAL, theirs[f - 1] ?? NEUTRAL, NEUTRAL]);
    for (const e of r.w.events) {
      const shot = e.t === "shoot" && !born ? r.w.shots.find((s) => s.id === e.b) : undefined;
      if (shot) born = { ...e, pace: len3(shot.vx, shot.vy, shot.vz), f };
      if (e.t !== "hit" || e.a !== 2 || !born) continue;
      const far = len3(e.x - born.x, e.y - born.y, e.z - born.z);
      return { far, after: born.f + far / born.pace };
    }
    if (f > last && !r.w.shots.length) return null;
  }
  return null;
}

function border(holds: (v: number) => boolean, from: number, to: number, by: number) {
  let [yes, no] = [from, to];
  while (no - yes > by) {
    const mid = (yes + no) / 2;
    if (holds(mid)) yes = mid;
    else no = mid;
  }
  return { yes, no };
}

const SIGHT = { near: 16, far: 520 };
function dodgedFrom(i: number): number {
  const words = `5*${gun(i).def.start + REACT} 6 5 6 5*60`;
  const caught = (dist: number): boolean => !!fire(i, dist, { words });
  return caught(SIGHT.far) ? Infinity : border(caught, SIGHT.near, SIGHT.far, 1).no;
}

const walk = ((): number => {
  const r = rig([FOE, null, FOE, null], { dist: 200 });
  const foe = r.w.fighters[1]!;
  r.play([undefined, undefined, "6*60"]);
  const [x, z] = [foe.x, foe.z];
  r.play([undefined, undefined, "6*60"]);
  return len3(foe.x - x, 0, foe.z - z) / 60;
})();
const dash = ((): number => {
  const r = rig([FOE, null, FOE, null], { dist: 800 });
  const from = r.w.fighters[0]!.z;
  r.play(["8C 8 8C 8*59"]);
  return (from - r.w.fighters[0]!.z) / 62;
})();

export const MIDDLE = 0.6;
const chased = (i: number): number =>
  border((drift) => !!fire(i, gun(i).lock * MIDDLE, { drift }), 0, 4, 0.01).yes / walk;

interface Spot {
  x: number;
  z: number;
}
export function runUp(me: Spot, end: Spot, way: number, dist: number): Spot {
  const turn = 2 * way - Math.atan2(end.x - me.x, end.z - me.z);
  const far = Math.max(40, 2 * dist - Math.hypot(end.x - me.x, end.z - me.z));
  return { x: me.x + Math.sin(turn) * far, z: me.z + Math.cos(turn) * far };
}

function passed(i: number): number {
  const { lock, def } = gun(i);
  const dist = lock * MIDDLE;
  const [mine, theirs] = [parse(`5*${LEAD} ${MAIN}`), parse(boosting("6"))];
  const trial = rig([i, null, i, null], { dist });
  for (const word of theirs.slice(0, LEAD + def.start))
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

function flight(i: number) {
  const {
    lock,
    shot: { speed, life },
  } = gun(i);
  const reach = speed * life;
  const near = Math.min(lock, reach * 0.9);
  const { far, after } = fire(i, near)!;
  const gap = near - far;
  return {
    lock,
    speed,
    reach,
    gap,
    delay: after - far / speed,
    seconds: (d: number): number => Math.max(0, d - gap) / speed / 60,
  };
}
export function edgeTime(i: number): number {
  const { seconds, lock } = flight(i);
  return seconds(lock);
}

const XS = [0, 25, 50, 75, 100];
const LINES_ACROSS = 6;
const heights = (tallest: number): number[] => {
  const by = [0.2, 0.25, 0.5, 1].find((v) => tallest / v <= LINES_ACROSS) ?? 2;
  return Array.from({ length: Math.ceil(tallest / by) }, (_, k) =>
    Number(((k + 1) * by).toFixed(2)),
  );
};

export function studyOf(i: number, shown: (id: string) => number): Study {
  const { lock, speed, reach, gap, delay, seconds } = flight(i);
  const at = (x: number): [number, number] => [x, seconds((x / 100) * lock)];
  const end = Math.min(100, ((reach + gap) / lock) * 100);
  const dodged = dodgedFrom(i);
  const dodge = (dodged / lock) * 100;
  const line = XS.map((x) => at((x / 100) * end));
  const tall = Math.max(MODEL.edge, at(end)[1]);
  const lines = {
    line,
    dodge: dodge < end ? XS.map((x): [number, number] => [dodge, (x / 100) * tall]) : [],
  };
  const needed = (x: number, s: number): number =>
    Math.max(0, (x / 100) * lock - gap) / Math.max(s, 0.01);
  const spread = flat(i) ? 1 : shown("spread") / 100;
  const grips: Grip[] = [
    {
      id: "ratio",
      name: "弾速",
      at: at(end / 2),
      way: "y",
      tag: [0, -14, "middle"],
      pull: (y) => 100 * (1 + (needed(end / 2, y) / shown("common") - 1) / spread),
    },
    {
      id: "common",
      name: "弾速の真ん中",
      at: at(end),
      way: "y",
      tag: [-12, -8, "end"],
      pull: (y) => needed(end, y) / (1 + (shown("ratio") / 100 - 1) * spread),
    },
  ];
  return {
    lines,
    rows: [
      ["赤ロックの端まで届く（手本 0.86）", end < 100 ? NaN : seconds(lock), "秒", 2],
      ["1秒に進む（手本 24）", (speed * 60) / SYSTEM.body.height, "機分", 1],
      ["ダッシュの何倍で飛ぶ（手本 3.0）", speed / dash, "倍", 1],
      ["見てからステップで避けられる距離", dodged, "m"],
      [
        "ブースト切れの着地に当たる距離",
        gap + Math.min(reach, (SYSTEM.landing.overheat - delay) * speed),
        "m",
      ],
      ["横へ逃げる敵を追える速さ（歩き 1.0）", chased(i), "倍", 2],
      ["横へブーストする敵をそれる幅", passed(i), "m"],
      ["弾が消える距離", reach, "m"],
    ],
    plot: (was) => {
      const ys = heights(1.5 * Math.max(MODEL.edge, was.lines["line"]!.at(-1)![1]));
      return {
        span: 104,
        top: ys.at(-1)!,
        xs: XS.map((x) => [x, `${x}%`]),
        ys,
        note: "縦は弾が届くまで（秒）、横は敵までの距離。赤ロックの端が100%",
        lines: [
          {
            kind: "mark",
            points: XS.map((x) => [x, (MODEL.edge * x) / 100]),
            name: { text: "手本", at: 1, tag: [-6, -6, "end"] },
          },
          { kind: "was dash", points: was.lines["dodge"]! },
          { kind: "was", points: was.lines["line"]! },
          {
            kind: "drift",
            points: lines.dodge,
            name: {
              text: "この先は避けられる",
              at: 4,
              tag: [0, -8, dodge > 50 ? "end" : "start"],
            },
          },
          { kind: "main", points: line, fill: true },
        ],
        grips,
      };
    },
  };
}
