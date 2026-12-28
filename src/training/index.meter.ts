import { ALERT, BURST, Brush, GOLD, INK, SALT, SEA, SIDE, alpha } from "#/lettering/index.ts";
import { ST, isReacting, stageOf, stageTiming, type Fighter } from "#/sim/index.ts";
import { words } from "#/words.ts";

export type Phase = "free" | "start" | "active" | "end" | "land" | "hurt" | "safe" | "move";

const SHOWN = 4;
export const PHASES = words(
  {
    start: "出始め",
    active: "攻撃",
    end: "戻り",
    land: "着地",
    hurt: "のけぞり",
    safe: "無敵",
    move: "移動",
  },
  {
    start: "Startup",
    active: "Active",
    end: "Recovery",
    land: "Landing",
    hurt: "Hitstun",
    safe: "Invincible",
    move: "Moving",
  },
);
export const TINTS: Record<Phase, string> = {
  free: alpha(SALT, 0.14),
  start: GOLD,
  active: ALERT,
  end: SIDE[0],
  land: SALT,
  hurt: BURST[0],
  safe: SEA,
  move: alpha(SALT, 0.54),
};
const LEGEND = Object.entries(PHASES) as [Phase, string][];
const TALL = 26;
const GAP = 5;
const FOOT = 42;
const DIGIT = 11;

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

export const meterTall = (rows: number): number => rows * (TALL + GAP) - GAP + FOOT;

export interface Ruler {
  x: number;
  y: number;
  cells: number;
  wide: number;
  at?: number;
}

export function drawMeter(
  b: Brush,
  rows: readonly (readonly Phase[])[],
  { x, y, cells, wide, at }: Ruler,
): void {
  const long = cells * wide;
  const foot = y + rows.length * (TALL + GAP) - GAP;
  b.slab(x - 22, y - 10, long + 34, meterTall(rows.length), alpha(INK, 0.88));
  rows.forEach((row, i) => {
    const top = y + i * (TALL + GAP);
    row.forEach((p, k) => {
      b.g.fillStyle = TINTS[p];
      b.g.fillRect(x + k * wide, top, wide - Math.min(1, wide / 8), TALL);
    });
    let from = 0;
    row.forEach((p, k) => {
      if (row[k + 1] === p) return;
      const n = String(k + 1 - from);
      if (p !== "free" && (k + 1 - from) * wide > n.length * DIGIT + 8)
        b.figure(n, x + (k + 1) * wide - 4, top + 22, 26, INK, { align: "right" });
      from = k + 1;
    });
  });
  if (at !== undefined && at >= 0) {
    const mid = x + (at + 0.5) * wide - 0.5;
    b.g.fillStyle = INK;
    b.g.fillRect(mid - 4, y - 7, 8, foot - y + 14);
    b.g.fillStyle = SALT;
    b.g.fillRect(mid - 2, y - 7, 4, foot - y + 14);
  }
  const each = long / LEGEND.length;
  LEGEND.forEach(([p, name], k) => {
    const left = x + k * each;
    b.slab(left, foot + 9, 11, 13, TINTS[p]);
    b.say(name, left + 20, foot + 22, 18, SALT, { room: each - 24 });
  });
}
