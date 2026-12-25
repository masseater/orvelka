import type { BattleView } from "#/battle/index.ts";
import { BODY, GOLD, INK, SALT, SIDE, SKIP, alpha, trace, type Pen } from "#/lettering/index.ts";
import { bySlot, spec, type Fighter, type World } from "#/sim/index.ts";

export interface Heading {
  mark: string;
  title: string;
}

export interface Billing {
  slot: number;
  index: number;
  heading: Heading | null;
  names: Record<number, string>;
  squads: readonly string[] | null;
  side(team: number): 0 | 1;
}

const clamp = (x: number): number => Math.min(1, Math.max(0, x));
const out = (x: number): number => 1 - (1 - clamp(x)) ** 3;
const stop = (n: number, long: number): number =>
  n < long
    ? out(n / long)
    : 1 + Math.sin(((n - long) / 7) * Math.PI) * 0.016 * (n < long + 7 ? 1 : 0);

const WORD = 118;

function bolts(g: CanvasRenderingContext2D, at: readonly [number, number][], color: string): void {
  g.fillStyle = color;
  for (const [x, y] of at) {
    g.beginPath();
    g.arc(x, y, 3.4, 0, 7);
    g.fill();
  }
}

function wide(pen: Pen, s: string, size: number, family = "Orvelka", weight = 700): number {
  pen.g.font = `${weight} ${size}px ${family}`;
  return pen.g.measureText(s).width;
}

function caption(pen: Pen, w: World, u: number, heading: Heading | null, vh: number): void {
  const { stage } = w;
  const e = stop(u - 12, 13);
  if (u <= 12) return;
  const x = -760 * (1 - e);
  const y = vh - 176;
  const kana = wide(pen, stage.kana, 46, BODY, 800);
  pen.plate(x - 60, y, kana + 196, 78, alpha(INK, 0.93));
  pen.text(stage.kana, x + 56, y + 55, 46, SALT, "left", 800, BODY);
  bolts(
    pen.g,
    [
      [x + kana + 110, y + 18],
      [x + kana + 96, y + 60],
    ],
    alpha(SALT, 0.4),
  );
  const name = wide(pen, stage.name, 30);
  pen.plate(x - 60, y - 44, name + 146, 44, GOLD);
  pen.text(stage.name, x + 56, y - 11, 30, INK);
  if (!heading) return;
  const k = stop(u - 4, 12);
  const at = -900 * (1 - k);
  const mark = wide(pen, heading.mark, 58);
  const title = wide(pen, heading.title, 28, BODY, 700);
  pen.plate(at - 60, 74, mark + title + 226, 88, alpha(INK, 0.93));
  pen.text(heading.mark, at + 56, 138, 58, GOLD);
  pen.text(heading.title, at + 92 + mark, 130, 28, SALT, "left", 700, BODY);
  bolts(
    pen.g,
    [
      [at + mark + title + 142, 96],
      [at + mark + title + 127, 140],
    ],
    alpha(SALT, 0.4),
  );
}

interface Card {
  f: Fighter;
  x: number;
  w: number;
  tag: string;
  from: number;
}

function names(pen: Pen, w: World, view: BattleView, who: Billing, vw: number, vh: number): void {
  const s = view.staging;
  const { u, cast, down } = s.scene;
  const own = bySlot(w, who.slot)!.team;
  const team = cast === "own" ? own : 1 - own;
  const cards: Card[] = w.fighters
    .filter((f) => f.team === team)
    .map((f) => {
      const a = view.actors.find((q) => q.slot === f.slot)!.at;
      const p = view.project(who.index, a.x, a.y, a.z);
      const kana = spec(f).kana;
      const tag =
        who.names[f.slot] ||
        who.squads?.[f.team] ||
        (cast === "own" ? (f.slot === who.slot ? "自機" : "相方") : "");
      return {
        f,
        tag,
        x: (p.x * 0.5 + 0.5) * vw,
        w: Math.max(290, wide(pen, kana, 50) + 78),
        from: (f.slot === s.lead(f.team) ? down[0] : down[1]) + 12,
      };
    })
    .sort((a, b) => a.x - b.x);
  const [a, b] = cards;
  if (a && b) {
    const lack = (a.w + b.w) / 2 + 44 - (b.x - a.x);
    if (lack > 0) {
      a.x -= lack / 2;
      b.x += lack / 2;
    }
  }
  for (const c of cards) {
    const n = u - c.from;
    if (n <= 0) continue;
    const e = stop(n, 11);
    const x = Math.min(vw - c.w / 2 - 46, Math.max(c.w / 2 + 46, c.x)) - c.w / 2;
    const y = vh * 0.795 + (1 - e) * 240;
    const m = spec(c.f);
    const color = SIDE[who.side(c.f.team)];
    const role = wide(pen, m.role, 18, BODY, 700);
    pen.plate(x + 26, y + 64, role + 138, 36, color);
    pen.text(String(m.cost), x + 36, y + 92, 28, INK);
    pen.text(m.role, x + 122, y + 89, 18, INK, "left", 700, BODY);
    pen.plate(x, y, c.w, 66, alpha(INK, 0.95));
    pen.text(m.kana, x + 34, y + 50, 50, SALT);
    bolts(
      pen.g,
      [
        [x + c.w - 8, y + 15],
        [x + c.w - 20, y + 51],
      ],
      alpha(SALT, 0.4),
    );
    if (c.tag) {
      const t = wide(pen, c.tag, 18, BODY, 700);
      const top = who.names[c.f.slot] ? y + 104 : y - 29;
      pen.plate(x + 18, top, t + 30, 30, SALT);
      pen.text(c.tag, x + 33, top + 21, 18, INK, "left", 700, BODY);
    }
  }
}

function ready(pen: Pen, n: number, long: number, vw: number, vh: number): void {
  if (n < 0) return;
  const e = stop(n, 10);
  const x = vw / 2 - 215 + (1 - e) * 1100;
  const y = vh * 0.7;
  pen.plate(x, y, 430, 104, alpha(INK, 0.94));
  pen.text("ヨウイ", x + 215, y + 78, 76, SALT, "center");
  pen.plate(x - 25, y + 110, 430 * (1 - clamp(n / long)), 9, GOLD);
}

function go(pen: Pen, n: number, vw: number): void {
  if (n > 40) return;
  const { g } = pen;
  const k = n < 4 ? 1.42 - 0.42 * out(n / 4) : 1 + n * 0.0012;
  const part = Math.max(0, n - 20);
  const [x, y, w, h] = [vw / 2, 206, 560, 150];
  for (const s of part ? [-1, 1] : [0]) {
    g.save();
    g.globalAlpha = 1 - clamp((part - 9) / 9);
    g.translate(x + s * part * part * 0.9, y - s * part * part * 0.34);
    g.scale(k, k);
    if (s) {
      g.beginPath();
      g.moveTo(-w, -s * h);
      g.lineTo(w, -s * h);
      g.lineTo(w, -44);
      g.lineTo(-w, 44);
      g.closePath();
      g.clip();
    }
    pen.plate(-w / 2 + 9, -h / 2 + 12, w, h, alpha(INK, 0.9));
    pen.plate(-w / 2, -h / 2, w, h, GOLD);
    pen.text("カカレ", 0, 60, 168, INK, "center");
    bolts(
      g,
      [
        [-w / 2 + 34, -h / 2 + 18],
        [w / 2 + 14, -h / 2 + 18],
        [-w / 2 - 12, h / 2 - 18],
        [w / 2 - 36, h / 2 - 18],
      ],
      alpha(INK, 0.6),
    );
    g.restore();
  }
}

function halt(pen: Pen, t: number, word: string, until: number, vw: number, vh: number): void {
  const { g } = pen;
  const list = Array.from(word);
  const step = Math.min(WORD + 12, (vw - 120) / list.length);
  const size = step - 12;
  const x0 = vw - 70 - step * list.length;
  const y = Math.min(130, vh * 0.12);
  list.forEach((c, i) => {
    const n = t - 9 - i * 5;
    if (n < 0) return;
    const drop =
      n < 6
        ? (1 - (n / 6) ** 2) * -(y + size + 90)
        : n < 13
          ? -Math.sin(((n - 6) / 7) * Math.PI) * 9
          : 0;
    const away = Math.max(0, t - until - i * 2);
    g.save();
    g.translate(x0 + i * step + size / 2, y + drop - away * away * 2.4 + size / 2);
    g.rotate((i % 2 ? 1 : -1) * (n < 13 ? 0.02 : 0.008));
    g.fillStyle = alpha(INK, 0.95);
    g.fillRect(-size / 2, -size / 2, size, size * 1.12);
    pen.text(c, 0, size * 0.4, size * 0.98, SALT, "center");
    bolts(
      g,
      [
        [-size / 2 + 11, -size / 2 + 11],
        [size / 2 - 11, -size / 2 + 11],
      ],
      alpha(SALT, 0.4),
    );
    g.restore();
  });
}

function hint(pen: Pen, vw: number): void {
  const s = "飛ばす";
  const w = wide(pen, s, 17, BODY, 600);
  pen.plate(vw - w - 98, 34, w + 72, 34, alpha(INK, 0.66));
  trace(pen.g, SKIP, vw - w - 66, 51, 0.62, SALT);
  pen.text(s, vw - w - 46, 57, 17, SALT, "left", 600, BODY);
}

export function titles(
  pen: Pen,
  w: World,
  view: BattleView,
  who: Billing,
  vw: number,
  vh: number,
): void {
  const s = view.staging;
  if (s.phase === "open") {
    const { cast, u } = s.scene;
    if (cast === "title") caption(pen, w, u, who.heading, vh);
    else if (cast !== "front") names(pen, w, view, who, vw, vh);
    ready(pen, s.t - s.span + 60, 60, vw, vh);
  } else if (s.phase === "play") {
    if (s.span) go(pen, s.since, vw);
  } else if (s.phase === "blow")
    halt(pen, s.t, s.idle ? "ジカンギレ" : "ソレマデ", s.idle ? 130 : 88, vw, vh);
  if (s.skippable) hint(pen, vw);
}
