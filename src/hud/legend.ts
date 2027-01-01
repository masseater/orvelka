import { INK, SALT, alpha, type Brush } from "#/lettering/index.ts";
import { alive, type Fighter, type World } from "#/sim/index.ts";
import { words } from "#/words.ts";
import { charging, gauge } from "./boost.ts";
import { ROUND } from "./chart.ts";
import { MATE, berth, hoist, roster } from "./forces.ts";
import { FLAG, FOOT, LEFT } from "./hull.ts";
import type { Seen, Sight } from "./sights.ts";
import type { Box } from "./slate.ts";

const NAMES = words(
  {
    life: "耐久",
    burst: "覚醒",
    boost: "ブースト",
    dashes: "ダッシュ",
    charge: "溜め",
    arms: "武装",
    mate: "相方",
    force: "戦力",
    foes: "敵",
    chart: "レーダー",
    red: "弾が追う",
    far: "弾が追わない",
    free: "当たらない",
    aimed: "狙われている",
    coming: "攻撃が来る",
  },
  {
    life: "HP",
    burst: "BURST",
    boost: "BOOST",
    dashes: "DASHES",
    charge: "CHARGE",
    arms: "WEAPONS",
    mate: "PARTNER",
    force: "FORCE",
    foes: "ENEMIES",
    chart: "RADAR",
    red: "SHOTS HOME IN",
    far: "SHOTS GO STRAIGHT",
    free: "CAN'T BE HIT",
    aimed: "AIMED AT YOU",
    coming: "INCOMING",
  },
);
const NOTES: Partial<Record<keyof typeof NAMES, string>> = words(
  {
    burst: "50で使える",
    boost: "着地で戻る",
    dashes: "残り",
    force: "撃墜でコスト分減り、0で負け",
  },
  {
    burst: "ready at 50",
    boost: "refills on landing",
    dashes: "left",
    force: "each loss takes its cost, lose at 0",
  },
);

const TALL = 32;
const PAD = 14;
const GAP = 10;
const AWAY = 7;
const RIM = 12;
const NAME = 24;
const NOTE = 18;
const COUNTED = 90;
const CHARGED = 112;

export interface Tag {
  key: keyof typeof NAMES;
  x: number;
  y: number;
  align?: Sight["align"];
  color?: string;
}

const longOf = (b: Brush, key: Tag["key"]): number => {
  const note = NOTES[key];
  return b.sayLong(NAMES[key], NAME) + PAD * 2 + (note ? GAP + b.sayLong(note, NOTE) : 0);
};

export function boxOf(b: Brush, { key, x, y, align }: Tag, vw: number): Box {
  const wide = longOf(b, key);
  const from = align === "right" ? x - wide : align === "center" ? x - wide / 2 : x;
  const left = Math.max(RIM, Math.min(vw - RIM - wide, from));
  return [left, y, left + wide, y + TALL];
}

export function fixed(
  w: World,
  me: Fighter,
  arms: Box,
  seated: boolean,
  vw: number,
  vh: number,
): Tag[] {
  const under = vh - FOOT + AWAY;
  const foes = w.fighters.filter((f) => f.team !== me.team).length;
  const mate = w.fighters.some((f) => f.team === me.team && f !== me);
  const chart = berth(vw);
  const [, , right, foot] = roster(vw, foes, seated);
  return [
    { key: "force", x: hoist(vw), y: AWAY + 51 },
    { key: "chart", x: chart.x, y: chart.y + ROUND + AWAY, align: "center" },
    ...(foes ? [{ key: "foes", x: right - 20, y: foot, align: "right" } as const] : []),
    ...(mate
      ? [{ key: "mate", x: MATE.x, y: vh - MATE.foot - MATE.tall - TALL - AWAY } as const]
      : []),
    ...(alive(me)
      ? [
          { key: "life", x: LEFT, y: under } as const,
          { key: "burst", x: FLAG.x, y: under } as const,
          { key: "boost", x: gauge(vw).x, y: under } as const,
          { key: "dashes", x: gauge(vw).x - 12, y: under - COUNTED, align: "right" } as const,
          ...(charging(me) ? [{ key: "charge", x: gauge(vw).x, y: under - CHARGED } as const] : []),
        ]
      : []),
    { key: "arms", x: arms[0] + 6, y: under },
  ];
}

export function told({ ring, alarm }: Seen, vw: number): Tag[] {
  const by = (key: Tag["key"], { x, y, color, align }: Sight): Tag => ({
    key,
    x,
    y: y - TALL / 2,
    color,
    align,
  });
  return [
    ...(ring && ring.x > 0 && ring.x < vw ? [by(ring.hold, ring)] : []),
    ...(alarm ? [by(alarm.coming ? "coming" : "aimed", alarm)] : []),
  ];
}

export function tag(b: Brush, t: Tag, vw: number): void {
  const [left, top, right] = boxOf(b, t, vw);
  const note = NOTES[t.key];
  b.slab(left, top, right - left, TALL, t.color ?? SALT);
  const long = b.say(NAMES[t.key], left + PAD + 4, top + 25, NAME, INK);
  if (note) b.say(note, left + PAD + 4 + long + GAP, top + 24, NOTE, alpha(INK, 0.72));
}
