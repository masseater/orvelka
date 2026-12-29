import type { ActionDef, Look } from "#/tuning/index.ts";
import type { Brush } from "./brush.ts";
import { MARKS, type Mark, type Stroke } from "./marks.ts";
import { INK, alpha } from "./palette.ts";

export type Sign =
  | Look
  | "assist"
  | "swap"
  | "wind"
  | "unwind"
  | "shield"
  | "counter"
  | "aid"
  | "tow"
  | "slash"
  | "ram"
  | "leap"
  | "dodge";

const line = (d: string, w = 3.6): Stroke => ({ d, line: w });
const solid = (d: string): Stroke => ({ d, line: 0, fill: true });
const ring = (x: number, y: number, r: number): string =>
  `M${x + r} ${y}A${r} ${r} 0 1 1 ${x - r} ${y}A${r} ${r} 0 1 1 ${x + r} ${y}`;

export const SIGNS: Record<Sign, readonly Stroke[]> = {
  beam: [line("M-14 9L6 -4", 5), solid("M3 -12L15 -10L9 1Z")],
  bolt: [solid("M-3 -2L6 -11L14 -12L13 -4L4 5Z"), line("M-5 4L-13 12M-1 8L-6 13M-9 0L-14 5", 3)],
  lance: [line("M-15 10L15 -10", 6.4), line("M-12 1L-3 -5M3 6L12 0", 2.6)],
  ray: [line("M-15 15L15 -15", 2.8), line("M-9 -3Q-10 -11 -2 -12M10 2Q10 10 3 11", 2.4)],
  shell: [solid("M-5 13V-3Q-5 -11 0 -15Q5 -11 5 -3V13Z"), line("M-9 13H9", 3)],
  tracer: [line("M-14 2L-4 -5M-5 9L5 2M4 -4L14 -11", 4.2)],
  missile: MARKS.missile,
  lob: [line("M-14 10Q-4 -16 8 -3", 3.2), solid(ring(10, 4, 6))],
  mine: MARKS.mine,
  hook: [line("M0 -14V8M-11 1Q-10 12 0 12Q10 12 11 1", 3.8), solid(ring(0, -12, 3.6))],
  blade: [solid("M-14 11Q0 6 13 -14Q10 4 -5 13Z"), line("M-13 2Q-4 0 3 -8", 2.6)],
  fin: [solid("M-14 12Q-6 -8 10 -13Q5 0 12 12Z")],
  wall: [line("M-13 -10H13M-13 0H13M-13 10H13M-5 -10V0M5 0V10", 3.4)],
  drone: [solid("M0 -8L8 0L0 8L-8 0Z"), line("M-15 -6V6M15 -6V6", 3.4)],
  laser: MARKS.laser,
  lens: [line("M0 -14Q11 0 0 14Q-11 0 0 -14Z", 3.4), line("M-15 0H-9M9 0H15", 3)],
  float: [
    solid("M-17 -7L-7 0L-17 7Z"),
    solid("M17 -7L7 0L17 7Z"),
    solid(ring(0, 0, 3.8)),
    line("M0 -14V-9M0 9V14", 3),
  ],
  dart: [
    solid("M-12 -9L-1 -7L-7 -2Z"),
    solid("M1 1L13 2L6 9Z"),
    solid("M2 -14L13 -12L7 -6Z"),
    line("M-13 12L-4 5", 3),
  ],
  needle: [line("M-13 13L13 -13", 2.8), line("M-14 3L-3 -8M3 8L14 -3", 2.2)],
  spear: [line("M-14 14L4 -4", 3.8), solid("M14 -14L9 2L-2 -9Z")],
  buoy: [line(ring(0, 0, 10), 6)],
  wave: [line("M-10 -5Q-4 0 -10 5M-3 -9Q6 0 -3 9M5 -13Q17 0 5 13", 3.4)],
  pulse: [solid(ring(0, 0, 3.6)), line(ring(0, 0, 8.4), 3), line(ring(0, 0, 14), 2.6)],
  surf: [
    solid("M-15 12Q-9 9 -7 0Q-3 -14 13 -13Q5 -10 5 -3Q6 8 15 12Z"),
    line("M-14 -4Q-13 -9 -9 -12", 3),
  ],
  blaze: [solid("M0 -15Q3 -6 9 -1Q14 6 7 13H-7Q-14 6 -8 -2Q-6 3 -3 3Q-5 -7 0 -15Z")],
  boat: [
    solid("M-15 5H15L9 13H-9Z"),
    solid("M0 -15Q8 -6 4 2H-5Q-8 -5 -3 -8Q-2 -5 -1 -5Q-2 -10 0 -15Z"),
  ],
  star: [
    solid("M0 -15L4 -4L15 0L4 4L0 15L-4 4L-15 0L-4 -4Z"),
    line("M-13 -13L-8 -8M13 -13L8 -8", 2.8),
  ],
  net: [
    line("M-11 -13Q0 -7 11 -13L14 9Q0 16 -14 9Z", 3.2),
    line("M-13 -2Q0 5 13 -2M-4 -10L-5 12M4 -10L5 12", 2.4),
  ],
  lamp: [line(ring(0, 3, 10), 3.4), solid(ring(0, 3, 4.6)), line("M-4 -13H4M0 -13V-8", 3.2)],
  fog: [line("M-14 -7Q-7 -13 0 -7T14 -7M-14 1Q-7 -5 0 1T14 1M-14 9Q-7 3 0 9T14 9", 3.2)],
  barnacle: [solid("M-13 11L-6 -8H6L13 11Z"), line("M-3 -13H3", 3.4)],
  stone: [
    solid("M-15 -3Q-13 -10 0 -10Q13 -10 15 -3Q13 4 0 4Q-13 4 -15 -3Z"),
    line("M-13 12Q-7 7 -1 12T11 12", 3),
  ],
  flare: [
    line("M-14 13Q-10 -2 4 -6", 3),
    solid("M7 -15L9 -9L15 -8L10 -4L12 3L6 -1L0 2L2 -4L-3 -8L4 -9Z"),
  ],
  pool: [
    line("M-15 1Q-15 -8 0 -8Q15 -8 15 1Q15 10 0 10Q-15 10 -15 1Z", 3.2),
    line("M-8 1Q-8 -3 0 -3Q8 -3 8 1", 3),
  ],
  torpedo: [
    solid("M-9 -4Q-9 -8 -4 -8H7Q14 -6 14 0Q14 6 7 8H-4Q-9 8 -9 4Z"),
    line("M-14 -8V8", 3.8),
  ],
  claw: [
    solid("M-15 9L-9 14L1 5L-5 -1Z"),
    solid("M-3 -4Q-3 -13 6 -14Q15 -13 14 -4Q13 4 4 5Q-3 4 -3 -4Z"),
    line("M-15 -2L-9 -8M-7 -12L-4 -15", 3),
  ],
  assist: [line("M-10 14V-13", 3.4), solid("M-8 -13L14 -8L-8 0Z"), line("M-3 9H11M4 2V14", 3.4)],
  swap: [line("M-12 -5H8M12 6H-8", 3.8), solid("M6 -13L15 -5L6 2Z"), solid("M-6 -2L-15 6L-6 13Z")],
  wind: [line("M-13 9Q0 17 13 9M-13 1Q0 9 13 1", 3.8), solid("M0 -17L10 -5H-10Z")],
  unwind: [line("M-13 -9Q0 -17 13 -9M-13 -1Q0 -9 13 -1", 3.8), solid("M0 17L-10 5H10Z")],
  shield: [line("M0 -13L11 -9V1Q10 10 0 14Q-10 10 -11 1V-9Z", 3.8)],
  counter: [line("M0 -13L11 -9V1Q10 10 0 14Q-10 10 -11 1V-9Z", 3.2), solid("M-5 -5L6 0L-5 6Z")],
  aid: [line("M0 -12V12M-12 0H12", 6.4)],
  tow: [line("M-14 10Q-2 14 2 2Q6 -10 14 -8", 3.6), solid(ring(-13, 9, 4)), solid(ring(13, -8, 4))],
  slash: MARKS.melee,
  ram: [solid("M-3 -13L15 0L-3 13L2 0Z"), line("M-14 -8L-7 -4M-15 0H-6M-14 8L-7 4", 3.2)],
  dodge: [
    line("M-13 13Q-14 -7 5 -8", 4),
    solid("M4 -15L15 -8L4 -1Z"),
    line("M2 5L11 14M11 5L2 14", 3),
  ],
  leap: [line("M-12 4L0 -8L12 4M-12 13L0 1L12 13", 4)],
};

export const JET: readonly Stroke[] = [
  solid("M-7 -17H7L13 -3H-13Z"),
  solid("M-11 3H11L5 9L7 14L0 21L-7 14L-5 9Z"),
];

export const RELOAD: readonly Stroke[] = [
  line("M11.6 -5.4A12.8 12.8 0 1 0 12.4 3.2", 4.6),
  solid("M2.6 -8.2L16.4 -14.6L15.4 0.4Z"),
];

export type State =
  | "safe"
  | "mired"
  | "might"
  | "stand"
  | "spare"
  | "guard"
  | "worn"
  | "decoy"
  | "hidden";

export const STATES: Record<State, readonly Stroke[]> = {
  spare: RELOAD,
  safe: SIGNS.star,
  mired: SIGNS.hook,
  might: SIGNS.blade,
  stand: SIGNS.leap,
  guard: SIGNS.shield,
  worn: [...SIGNS.shield, line("M-15 -13L15 13", 3.8)],
  decoy: [
    solid(ring(5, -7, 5)),
    solid("M-4 14Q-4 1 5 1Q14 1 14 14Z"),
    line("M-4 -12A4.6 4.6 0 0 0 -6 -3.6M-13 11Q-13 1 -6 0", 3),
  ],
  hidden: SIGNS.wall,
};

export function signOf(a: ActionDef): Sign {
  if (a.assist) return "assist";
  if (a.counter) return "counter";
  if (a.aid) return "aid";
  if (a.tow) return "tow";
  if (a.barrier && !a.spawns) return "shield";
  if (a.spawns?.length) return a.spawns[0]!.shot.look;
  if (a.mode) return a.mode.wind ? "wind" : a.mode.release ? "unwind" : "swap";
  if (a.blow) return a.glide || a.armor ? "ram" : "slash";
  if (a.evade) return "dodge";
  return a.glide ? "leap" : "beam";
}

export const SKIP: readonly Stroke[] = [solid("M-15 -12L0 0L-15 12Z"), solid("M1 -12L16 0L1 12Z")];

const PATHS = new Map<string, Path2D>();
export function trace(
  g: CanvasRenderingContext2D,
  list: readonly Stroke[],
  x: number,
  y: number,
  k: number,
  color: string,
  turn = 0,
  bare = false,
): void {
  g.save();
  g.translate(x, y);
  g.rotate(turn);
  g.scale(k, k);
  const each = (run: (path: Path2D, s: Stroke) => void): void => {
    for (const s of list) {
      let path = PATHS.get(s.d);
      if (!path) PATHS.set(s.d, (path = new Path2D(s.d)));
      if (!s.at) {
        run(path, s);
        continue;
      }
      const [dx, dy, size] = s.at;
      g.save();
      g.translate(dx, dy);
      g.scale(size, size);
      run(path, s);
      g.restore();
    }
  };
  if (bare) {
    g.lineJoin = "round";
    g.strokeStyle = alpha(INK, 0.86);
    each((path, s) => {
      g.lineWidth = s.line + 7;
      g.stroke(path);
    });
    g.lineJoin = "miter";
  }
  g.fillStyle = color;
  g.strokeStyle = color;
  each((path, s) => {
    if (s.fill) g.fill(path);
    g.lineWidth = s.line;
    if (s.line) g.stroke(path);
  });
  g.restore();
}

export function badge(
  { g }: Brush,
  kind: Mark,
  x: number,
  y: number,
  k: number,
  color: string,
): void {
  g.beginPath();
  g.arc(x, y, 25 * k, 0, 7);
  g.fillStyle = alpha(INK, 0.9);
  g.fill();
  trace(g, MARKS[kind], x, y, k, color);
}
