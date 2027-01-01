import { ALERT, BURST, Brush, GOLD, INK, ROSE, SALT, SEA, SIDE, alpha } from "#/lettering/index.ts";
import {
  ST,
  isReacting,
  stageOf,
  stageTiming,
  armsOf,
  type Arms,
  type Fighter,
} from "#/sim/index.ts";
import { words } from "#/words.ts";

export type Phase = "free" | "start" | "active" | "end" | "land" | "hurt" | "safe" | "move";

export interface Cell {
  phase: Phase;
  arms: Arms;
}

const SHOWN = 4;
const NAMES = words(
  {
    start: "出始め",
    active: "攻撃",
    end: "戻り",
    land: "着地",
    hurt: "のけぞり",
    safe: "無敵",
    move: "移動",
    none: "武装不可",
    some: "キャンセル可",
  },
  {
    start: "Startup",
    active: "Active",
    end: "Recovery",
    land: "Landing",
    hurt: "Hitstun",
    safe: "Invincible",
    move: "Moving",
    none: "No weapons",
    some: "Cancels",
  },
);
const COLOR: Record<Phase | Arms, string> = {
  free: alpha(SALT, 0.14),
  start: GOLD,
  active: ALERT,
  end: SIDE[0],
  land: SALT,
  hurt: BURST[0],
  safe: SEA,
  move: alpha(SALT, 0.54),
  none: ROSE,
  some: alpha(ROSE, 0.45),
  any: alpha(SALT, 0.14),
};
const LEGEND = Object.entries(NAMES) as [keyof typeof NAMES, string][];
const TALL = 26;
const LANE = 20;
const SEAM = 2;
const ROW = TALL + SEAM + LANE;
const GAP = 7;
const FOOT = 42;
const DIGIT = 11;
const MARK = 20;
const LEAST = 8;

export function phaseOf(f: Fighter): Phase {
  if (f.invincibleLeft > 0 || f.yellowLock > 0) return "safe";
  if (f.state === ST.land || f.state === ST.stepEnd || f.state === ST.dashEnd) return "land";
  if (isReacting(f) || f.state === ST.recoil) return "hurt";
  if (f.state === ST.act) {
    const s = f.action?.blow ?? stageOf(f);
    const from = s ? (f.meleeKey ? stageTiming(f).at : s.start) : (f.action?.start ?? Infinity);
    return f.moveFrame < from
      ? "start"
      : f.moveFrame < from + (s?.active ?? SHOWN)
        ? "active"
        : "end";
  }
  if (f.state === ST.dash || f.state === ST.step || f.state === ST.rise || f.state === ST.morph)
    return "move";
  return "free";
}

export const cellOf = (f: Fighter): Cell => ({ phase: phaseOf(f), arms: armsOf(f) });
export const idle = ({ phase, arms }: Cell): boolean => phase === "free" && arms === "any";

export const meterTall = (rows: number): number => rows * (ROW + GAP) - GAP + FOOT;

export interface Ruler {
  x: number;
  y: number;
  cells: number;
  wide: number;
  at?: number;
}

function drawRuns<K extends string>(
  b: Brush,
  row: readonly K[],
  { x, y, wide }: Ruler,
  { tall, ink, bare, color }: { tall: number; ink: string; bare: K; color: (k: K) => string },
): void {
  let from = 0;
  row.forEach((k, i) => {
    b.g.fillStyle = color(k);
    b.g.fillRect(x + i * wide, y, wide - Math.min(1, wide / 8), tall);
    if (row[i + 1] === k) return;
    const long = i + 1 - from;
    const n = String(long);
    if (k !== bare && long * wide > n.length * DIGIT + 8)
      b.figure(n, x + (i + 1) * wide - 4, y + (tall + 18) / 2, 26, ink, { align: "right" });
    from = i + 1;
  });
}

export function drawMeter(b: Brush, rows: readonly (readonly Cell[])[], ruler: Ruler): void {
  const { x, y, cells, wide, at } = ruler;
  const long = cells * wide;
  const foot = y + rows.length * (ROW + GAP) - GAP;
  b.slab(x - 22, y - 10, long + 34, meterTall(rows.length), alpha(INK, 0.88));
  rows.forEach((row, i) => {
    const top = y + i * (ROW + GAP);
    drawRuns(
      b,
      row.map((c) => c.phase),
      { ...ruler, y: top },
      { tall: TALL, ink: INK, bare: "free", color: (k) => COLOR[k] },
    );
    drawRuns(
      b,
      row.map((c) => c.arms),
      { ...ruler, y: top + TALL + SEAM },
      { tall: LANE, ink: SALT, bare: "any", color: (k) => COLOR[k] },
    );
  });
  if (at !== undefined && at >= 0) {
    const mid = x + (at + 0.5) * wide - 0.5;
    b.g.fillStyle = INK;
    b.g.fillRect(mid - 4, y - 7, 8, foot - y + 14);
    b.g.fillStyle = SALT;
    b.g.fillRect(mid - 2, y - 7, 4, foot - y + 14);
  }
  const said = LEGEND.map(([, name]) => b.sayLong(name, 18));
  const bare = long - LEGEND.length * MARK;
  const pinch = Math.min(1, bare / (said.reduce((a, n) => a + n, 0) + LEGEND.length * LEAST));
  const apart = (bare - said.reduce((a, n) => a + n * pinch, 0)) / LEGEND.length;
  let left = x;
  LEGEND.forEach(([p, name], k) => {
    const room = said[k]! * pinch;
    b.slab(left, foot + 9, 11, 13, COLOR[p]);
    b.say(name, left + MARK, foot + 22, 18, SALT, { room });
    left += MARK + room + apart;
  });
}
