import { callOf } from "#/dossier/index.ts";
import {
  BODY,
  Brush,
  GOLD,
  INK,
  ROSE,
  SALT,
  SEA,
  SIGNS,
  alpha,
  signOf,
  trace,
} from "#/lettering/index.ts";
import type { Move } from "#/sparring/index.ts";
import {
  CARDS,
  MACHINES,
  derived,
  isMelee,
  type ActionDef,
  type MachineSpec,
  type MoveCard,
} from "#/tuning/index.ts";
import type { Clip } from "./edit.ts";
import type { Cut } from "./script.ts";

export const WIDE = 1920;
export const TALL = 1080;
const SOLID = alpha(INK, 0.95);
export const FACE = `"Noto Sans JP Variable",${BODY}`;
const LEFT = 78;
const RIGHT = 1850;
const SLANT = 0.1;
const LABEL: Record<Clip["kind"], string> = {
  enter: "",
  face: "",
  arm: "",
  craft: "変形",
  branch: "派生",
  combo: "コンボ",
  super: "覚醒",
  win: "",
};
const MET = ["成立", SEA, INK] as const;
const TAGS: Partial<Record<Move["by"], readonly [string, string, string]>> = {
  fork: ["派生", SEA, INK],
  route: ["キャンセル", ROSE, SALT],
  cut: ["溜め撃ち", GOLD, INK],
  step: ["ステップ", SALT, INK],
  dash: ["ダッシュ", SALT, INK],
};

interface Chip {
  at: number;
  tag: readonly [string, string, string] | null;
  name: string;
  press: string;
  mark: Parameters<typeof trace>[1];
}

const AGAIN = callOf({ fork: null, key: "melee" });
const pressOf = (c: MoveCard): string =>
  c.weapon === "super"
    ? "A+B+C"
    : c.weapon === "counter"
      ? ""
      : callOf({
          fork: derived(c) ? c.forks[0]! : null,
          key: c.key === "melee.d" ? "melee" : c.key,
        });

export function chipsOf({ bout, press }: Cut): Chip[] {
  const out: (Chip & { id: string })[] = [];
  let tag: Chip["tag"] = null;
  for (const m of bout.moves) {
    if (m.at < press || m.auto) continue;
    const link = TAGS[m.by];
    if (!m.id.includes(".")) {
      tag = link ?? null;
      continue;
    }
    const c = CARDS.get(m.id)!;
    const last = out.at(-1);
    if (m.by === "chain" && last?.id === m.id) {
      last.press += AGAIN;
      continue;
    }
    out.push({
      id: m.id,
      at: m.at,
      tag:
        c.weapon === "counter" ? MET : c.weapon === "super" && link ? TAGS.route! : (link ?? tag),
      name: c.def.label,
      press: pressOf(c),
      mark: SIGNS[isMelee(c.def) ? "slash" : signOf(c.def as ActionDef)],
    });
    tag = null;
  }
  return out;
}

const clamp = (x: number): number => Math.min(1, Math.max(0, x));
export const out = (x: number): number => 1 - (1 - clamp(x)) ** 3;

export function plate(
  b: Brush,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
  cut = 1,
): void {
  if (cut > 0) b.plate(x + h * SLANT, y, w * cut, h, color, SLANT);
}

export function ribbon(
  b: Brush,
  s: string,
  x: number,
  y: number,
  size: number,
  h: number,
  pad: number,
  fg: string,
  bg: string,
  cut = 1,
  family = FACE,
): number {
  const { g } = b;
  const w = b.wide(s, size, family, 900) + pad * 2;
  plate(b, x, y, w, h, bg, cut);
  g.save();
  g.beginPath();
  g.rect(x - h, y, (w + h * 2) * cut, h);
  g.clip();
  const m = g.measureText(s);
  b.text(
    s,
    x + pad + h * SLANT,
    y + h / 2 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2,
    size,
    fg,
    "left",
    900,
    family,
  );
  g.restore();
  return w;
}

export class Plates {
  private readonly g: CanvasRenderingContext2D;
  private readonly machine: MachineSpec;
  private readonly b: Brush;

  constructor(g: CanvasRenderingContext2D, machine: MachineSpec) {
    this.g = g;
    this.machine = machine;
    this.b = new Brush(g);
  }

  paint(clip: Clip, t: number, order: number): void {
    const { g } = this;
    g.save();
    g.textBaseline = "alphabetic";
    if (clip.kind === "enter") this.name(t);
    if (clip.kind === "win") this.creed(t);
    const { cut } = clip;
    if (cut) {
      const now = clip.from + t;
      const title = `${LABEL[clip.kind]}${order ? ` ${order}` : ""}`;
      if (cut.live) this.live(cut, now, title);
      else {
        if (title) this.title(title, LEFT, 62, 1, t);
        this.row(cut, now);
        this.score(cut, now);
      }
    }
    g.restore();
  }

  private title(s: string, x: number, y: number, k: number, t: number): void {
    ribbon(this.b, s, x, y, 52 * k, 82 * k, 34 * k, SALT, SOLID, out(t / 10));
  }

  private name(t: number): void {
    const { kana, cost, role } = this.machine;
    const { b } = this;
    const size = Math.min(150, (150 * 760) / b.wide(kana, 150));
    const h = size * 1.36;
    const w = b.wide(kana, size) + 100;
    const [x, y] = [1800 - w, 640];
    const [p, q] = [out(t / 12), out((t - 6) / 12)];
    if (p > 0) ribbon(b, kana, x + (1 - p) * 900, y, size, h, 50, SALT, SOLID, 1, "Orvelka");
    if (q <= 0) return;
    const at = x - 20 + (1 - q) * 900;
    const cw = b.wide(String(cost), 62);
    const rw = b.wide(role, 44, FACE, 900);
    plate(b, at, y + h + 8, cw + rw + 104, 84, GOLD);
    b.text(String(cost), at + 42, y + h + 74, 62, INK);
    b.text(role, at + 42 + cw + 28, y + h + 66, 44, INK, "left", 900, FACE);
  }

  private creed(t: number): void {
    const { b } = this;
    const { creed, kana } = this.machine;
    const list = creed.split(/(?<=、)/);
    const size = 58;
    const w = Math.max(...list.map((q, i) => this.b.wide(q, size, FACE, 900) + 90 + i * 46));
    const x = 1810 - w;
    list.forEach((q, i) => {
      const e = out((t - i * 8) / 12);
      if (e > 0) ribbon(b, q, x + i * 46 + (1 - e) * 900, 560 + i * 106, size, 98, 45, SALT, SOLID);
    });
    const e = out((t - 20) / 12);
    if (e > 0)
      ribbon(
        b,
        kana,
        x + 4 + (1 - e) * 900,
        560 + list.length * 106 + 2,
        50,
        74,
        36,
        INK,
        GOLD,
        1,
        "Orvelka",
      );
  }

  private row(cut: Cut, now: number): void {
    const { b, g } = this;
    const chips = chipsOf(cut);
    const most = cut.kind === "arm" || cut.kind === "craft" ? 1 : 0.8;
    const gap = 12;
    const width = (c: Chip): number =>
      Math.max(
        b.wide(c.name, 60, FACE, 900) + 34 + 72 + 34,
        b.wide(c.press, 36, FACE, 900) + 60,
        c.tag ? b.wide(c.tag[0], 30, FACE, 900) + 44 : 0,
      );
    const sum = chips.reduce((n, c) => n + width(c) + gap, 0);
    const k = Math.min(most, (RIGHT - LEFT - 30) / sum);
    let x = 0;
    g.save();
    g.translate(LEFT, 1028);
    g.scale(k, k);
    chips.forEach((c, i) => {
      const w = width(c);
      const n = now - c.at;
      const [left, hot] = [x, now < (chips[i + 1]?.at ?? c.at + 40)];
      x += w + gap;
      if (n < 0) return;
      const rise = 60 * (1 - out(n / 7));
      plate(b, left, -164 + rise, w, 98, SOLID);
      trace(g, c.mark, left + 34 + 30, -115 + rise, 1.75, SALT);
      b.text(c.name, left + 34 + 74, -164 + rise + 71, 60, SALT, "left", 900, FACE);
      if (c.press) ribbon(b, c.press, left - 11, -60 + rise, 36, 56, 30, INK, hot ? GOLD : SALT, 1);
      if (c.tag)
        ribbon(
          b,
          c.tag[0],
          left + 21,
          -164 - 52 + rise,
          30,
          46,
          22,
          c.tag[2],
          c.tag[1],
          out((n - 2) / 6),
        );
    });
    g.restore();
  }

  private live(cut: Cut, now: number, title: string): void {
    const { b } = this;
    this.title(title, 56, 208, 0.78, now - cut.press + 20);
    const chips = chipsOf(cut);
    const side = Math.max(...chips.map((c) => b.wide(c.press, 27, FACE, 900))) + 40;
    chips.forEach((c, i) => {
      const n = now - c.at;
      if (n < 0) return;
      const x = 50 - 300 * (1 - out(n / 7));
      const y = 290 + i * 42;
      const hot = now < (chips[i + 1]?.at ?? c.at + 40);
      plate(b, x + side - 4, y, b.wide(c.name, 24, FACE, 800) + 40, 37, SOLID);
      plate(b, x, y, side, 37, hot ? GOLD : SALT);
      b.text(c.press, x + side / 2 + 3, y + 28, 27, INK, "center", 900, FACE);
      b.text(c.name, x + side + 16, y + 27, 24, SALT, "left", 800, FACE);
    });
  }

  private score({ bout, press }: Cut, now: number): void {
    const { b, g } = this;
    const hits = bout.blows.filter((q) => q.at <= now && q.at >= press);
    const last = hits.at(-1);
    if (!last) return;
    const [sum, count] = [String(hits.reduce((n, q) => n + q.dmg, 0)), String(hits.length)];
    const n = now - last.at;
    const swell = 1 + 0.14 * (1 - clamp(n / 8));
    const [dw, cw] = [b.wide(sum, 118), b.wide(count, 62)];
    const side = Math.max(cw + 8 + b.wide("HIT", 26, FACE, 900), b.wide("ダメージ", 30, FACE, 900));
    const w = side + dw + 104;
    plate(b, RIGHT - w - 24, 62, w, 150, SOLID);
    b.text("ダメージ", RIGHT - w + 22, 110, 30, SALT, "left", 900, FACE);
    b.text(count, RIGHT - w + 10, 186, 62, GOLD);
    b.text("HIT", RIGHT - w + 18 + cw, 186, 26, SALT, "left", 900, FACE);
    g.save();
    g.translate(RIGHT - 40, 184);
    g.scale(swell, swell);
    b.text(sum, 0, 0, 118, SALT, "right");
    g.restore();
    if (bout.forced >= 0 && bout.forced <= now)
      ribbon(
        b,
        "強制ダウン",
        RIGHT - 256,
        220,
        34,
        56,
        22,
        INK,
        GOLD,
        out((now - bout.forced - 5) / 9),
      );
  }

  wipe(p: number): void {
    const { g } = this;
    for (const [color, late] of [
      [INK, 0],
      [GOLD, 0.08],
      [INK, 0.12],
    ] as const) {
      const ease = (x: number): number => clamp(x) ** 2 * (3 - 2 * clamp(x));
      const from = p > 1 ? ease((p - 1 - (0.12 - late)) / 0.88) : 0;
      const to = p > 1 ? 1 : ease((p - late) / 0.88);
      const [a, z] = [-500 + 2920 * from, -500 + 2920 * to];
      if (z - a < 1) continue;
      g.fillStyle = color;
      g.beginPath();
      g.moveTo(a + 216, 0);
      g.lineTo(z + 216, 0);
      g.lineTo(z, TALL);
      g.lineTo(a, TALL);
      g.closePath();
      g.fill();
    }
  }
}

export async function loadFaces(machine: number): Promise<void> {
  const { role, creed } = MACHINES[machine]!;
  const labels = [...CARDS.values()].filter((c) => c.machine === machine).map((c) => c.def.label);
  const words = [
    role,
    creed,
    ...labels,
    ...Object.values(LABEL),
    ...[MET, ...Object.values(TAGS)].map((t) => t[0]),
    "ダメージHIT強制ダウン0123456789A+B+C溜↑↓←→ジャンプ",
  ].join("");
  await Promise.all(
    [800, 900].map((w) => document.fonts.load(`${w} 40px "Noto Sans JP Variable"`, words)),
  );
}
