import { callOf } from "#/dossier/index.ts";
import {
  Brush,
  GOLD,
  INK,
  LEAN,
  SALT,
  SPACE,
  alpha,
  entered,
  strokesFor,
  trace,
  type Text,
} from "#/lettering/index.ts";
import { nameOf } from "#/names.ts";
import type { Move } from "#/sparring/index.ts";
import { CARDS, derived, machineIndex, type MachineSpec, type MoveCard } from "#/tuning/index.ts";
import { spell, words } from "#/words.ts";
import type { Clip } from "./edit.ts";
import type { Cut } from "./script.ts";

export const WIDE = 1920;
export const TALL = 1080;
export const LEFT = 72;
export const BLEED = 120;
export const SOLID = alpha(INK, 0.92);

export interface Row {
  tall: number;
  size: Text;
  foot: number;
}
export const HEADLINE: Row = { tall: 104, size: 66, foot: 76 };
export const CAPTION: Row = { tall: 84, size: 48, foot: 60 };
export const CHIP: Row = { tall: 44, size: 28, foot: 32 };
const LINE: Row = { tall: 36, size: 24, foot: 27 };

const TOLD = words(
  {
    craft: "変形",
    branch: "派生",
    combo: "コンボ",
    super: "覚醒",
    met: "成立",
    route: "キャンセル",
    cut: "溜め撃ち",
    step: "ステップ",
    dash: "ダッシュ",
    felled: "強制ダウン",
  },
  {
    craft: "Shift",
    branch: "Branch",
    combo: "Combo",
    super: "Burst",
    met: "Triggered",
    route: "Cancel",
    cut: "Charge shot",
    step: "Step",
    dash: "Dash",
    felled: "Forced down",
  },
);
const TITLES: Partial<Record<Clip["kind"], string>> = {
  craft: TOLD.craft,
  branch: TOLD.branch,
  combo: TOLD.combo,
  super: TOLD.super,
};
const TAGS: Partial<Record<Move["by"], string>> = {
  fork: TOLD.branch,
  route: TOLD.route,
  cut: TOLD.cut,
  step: TOLD.step,
  dash: TOLD.dash,
};

export const spellMoves = (machine: number): void =>
  spell([...CARDS.values()].filter((c) => c.machine === machine).map((c) => c.def.label));

export function band(
  b: Brush,
  text: string,
  y: number,
  { tall, size, foot }: Row,
  t: number,
): void {
  const long = LEFT + b.sayLong(text, size) + 52;
  const x = (entered(t) - 1) * (long + BLEED);
  b.slab(x - BLEED, y, long + BLEED, tall, SOLID);
  b.slab(x + long + 8, y, 16, tall, SALT);
  b.say(text, x + LEFT, y + foot, size, SALT, { lean: true });
}

export function chip(
  b: Brush,
  text: string,
  y: number,
  t: number,
  { tall, size, foot }: Row = CHIP,
): void {
  const long = LEFT + b.sayLong(text, size) + 30;
  const x = (entered(t) - 1) * (long + BLEED);
  b.slab(x - BLEED, y, long + BLEED, tall, SALT);
  b.say(text, x + LEFT, y + foot, size, INK);
}

export function nameplate(
  b: Brush,
  { id, cost }: MachineSpec,
  y: number,
  t: number,
  right = false,
): void {
  const { tall, size, foot } = HEADLINE;
  const name = nameOf(machineIndex(id));
  const price = b.figureLong(String(cost), 74) + 56;
  const long = price + b.sayLong(name, size) + 96;
  const away = (1 - entered(t)) * (long + LEFT + BLEED);
  const x = right ? WIDE - long + away : LEFT - 28 - away;
  const [from, to] = right ? [x, WIDE + BLEED] : [x - LEFT - BLEED, x + long];
  b.slab(from, y, to - from, tall, SOLID);
  b.slab(from, y, x + price - from, tall, SALT);
  b.figure(String(cost), x + 28, y + foot + 2, 74, INK);
  b.say(name, x + price + 44, y + foot, size, SALT, { lean: true });
}

interface Chip {
  at: number;
  tag: string;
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
  let tag = "";
  for (const m of bout.moves) {
    if (m.at < press || m.auto) continue;
    const link = TAGS[m.by] ?? "";
    if (!m.id.includes(".")) {
      tag = link;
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
        c.weapon === "counter" ? TOLD.met : c.weapon === "super" && link ? TOLD.route : link || tag,
      name: c.def.label,
      press: pressOf(c),
      mark: strokesFor(c.def),
    });
    tag = "";
  }
  return out;
}

const FLOOR = TALL - SPACE.edge;
const RIM = WIDE - SPACE.edge;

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
    const { g, b } = this;
    g.save();
    g.textBaseline = "alphabetic";
    if (clip.kind === "enter" || clip.kind === "win") nameplate(b, this.machine, 760, t, true);
    const { cut } = clip;
    if (cut) {
      const now = clip.from + t;
      const title = [TITLES[clip.kind], order || null].filter(Boolean).join(" ");
      if (title) band(b, title, 92, CAPTION, cut.live ? now - cut.press + 20 : t);
      if (cut.live) this.live(cut, now);
      else {
        this.row(cut, now);
        this.score(cut, now);
      }
    }
    g.restore();
  }

  private row(cut: Cut, now: number): void {
    const { b, g } = this;
    const chips = chipsOf(cut);
    const width = (c: Chip): number =>
      Math.max(
        b.sayLong(c.name, CAPTION.size) + 128,
        b.sayLong(c.press, CHIP.size) + 44,
        c.tag ? b.sayLong(c.tag, 24) + 40 : 0,
      );
    const sum = chips.reduce((n, c) => n + width(c) + SPACE.gap, 0);
    const k = Math.min(1, (RIM - LEFT) / sum);
    const keys = -CHIP.tall;
    const names = keys - SPACE.gap - CAPTION.tall;
    let x = 0;
    g.save();
    g.translate(LEFT, FLOOR);
    g.scale(k, k);
    chips.forEach((c, i) => {
      const w = width(c);
      const n = now - c.at;
      const [left, hot] = [x, now < (chips[i + 1]?.at ?? c.at + 40)];
      x += w + SPACE.gap;
      if (n < 0) return;
      const rise = 60 * (1 - entered(n));
      const lean = (tall: number): number => tall * LEAN;
      b.slab(left + lean(CHIP.tall + SPACE.gap), names + rise, w, CAPTION.tall, SOLID);
      trace(g, c.mark, left + 62, names + 43 + rise, 1.6, SALT);
      b.say(c.name, left + 104, names + CAPTION.foot + rise, CAPTION.size, SALT);
      if (c.press) {
        b.slab(left, keys + rise, b.sayLong(c.press, CHIP.size) + 44, CHIP.tall, hot ? GOLD : SALT);
        b.say(c.press, left + 26, keys + CHIP.foot + rise, CHIP.size, INK);
      }
      if (c.tag) b.say(c.tag, left + 40, names - 14 + rise, 24, SALT, { bare: true });
    });
    g.restore();
  }

  private live(cut: Cut, now: number): void {
    const { b } = this;
    const chips = chipsOf(cut);
    const side = Math.max(...chips.map((c) => b.sayLong(c.press, LINE.size))) + 40;
    const step = LINE.tall + SPACE.gap;
    chips.forEach((c, i) => {
      const n = now - c.at;
      if (n < 0) return;
      const x = LEFT - i * step * LEAN - 300 * (1 - entered(n));
      const y = 300 + i * step;
      const hot = now < (chips[i + 1]?.at ?? c.at + 40);
      b.slab(x + side + 3, y, b.sayLong(c.name, LINE.size) + 44, LINE.tall, SOLID);
      b.slab(x, y, side, LINE.tall, hot ? GOLD : SALT);
      b.say(c.press, x + side / 2 + 4, y + LINE.foot, LINE.size, INK, { align: "center" });
      b.say(c.name, x + side + 26, y + LINE.foot, LINE.size, SALT);
    });
  }

  private score({ bout, press }: Cut, now: number): void {
    const { b } = this;
    const hits = bout.blows.filter((q) => q.at <= now && q.at >= press);
    const last = hits.at(-1);
    if (!last) return;
    const sum = String(hits.reduce((n, q) => n + q.dmg, 0));
    const pop = Math.max(0, 1 - (now - last.at) / 8);
    const long = b.figureLong(sum, 178) + 96;
    b.slab(RIM - long, 62, long + SPACE.edge + BLEED, 152, SOLID);
    b.figure(sum, RIM - 30, 195, 178, SALT, { align: "right", grow: 1 + 0.12 * pop });
    b.figure(`${hits.length} HIT`, RIM - 30, 284, 74, SALT, { align: "right", bare: true });
    if (bout.forced < 0 || bout.forced > now) return;
    const { tall, size, foot } = CHIP;
    const wide = b.sayLong(TOLD.felled, size) + 60;
    const x = RIM - wide - 20 + (1 - entered(now - bout.forced - 5)) * (wide + BLEED);
    b.slab(x, 308, wide, tall, SALT);
    b.say(TOLD.felled, x + 34, 308 + foot, size, INK);
  }

  wipe(p: number): void {
    const { b } = this;
    const [lean, reach] = [TALL * LEAN, WIDE + TALL * LEAN * 2];
    const ease = (x: number): number => {
      const k = Math.min(1, Math.max(0, x));
      return k ** 2 * (3 - 2 * k);
    };
    for (const [color, late] of [
      [INK, 0],
      [SALT, 0.08],
      [INK, 0.12],
    ] as const) {
      const from = p > 1 ? ease((p - 1 - (0.12 - late)) / 0.88) : 0;
      const to = p > 1 ? 1 : ease((p - late) / 0.88);
      b.slab(reach * from - lean * 2, 0, reach * (to - from), TALL, color);
    }
  }
}
