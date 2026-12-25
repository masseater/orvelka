import { FACE, TALL, WIDE, out, plate, ribbon } from "#/film/index.ts";
import { Brush, GOLD, INK, SALT, SIDE, alpha } from "#/lettering/index.ts";
import { MACHINES, machineIndex } from "#/tuning/index.ts";
import type { Sign } from "./story.ts";

const SOLID = alpha(INK, 0.95);
const LEFT = 62;
const UNDER_NOTICE = 306;
const FOOT = 950;
const HOME = "masseater.github.io/orvelka";

export class Signs {
  private readonly b: Brush;

  constructor(g: CanvasRenderingContext2D) {
    this.b = new Brush(g);
  }

  draw(sign: Sign, t: number, gauge: readonly [number, number]): void {
    const { b } = this;
    b.g.save();
    b.g.textBaseline = "alphabetic";
    if (sign.kind === "tagline") this.tagline(t);
    if (sign.kind === "line") this.line(sign.text, sign.split ? UNDER_NOTICE : FOOT, t);
    if (sign.kind === "gauge") this.gauge(gauge, sign.side, t);
    if (sign.kind === "machine") this.machine(sign.id, sign.order, t);
    if (sign.kind === "card") this.card(t);
    b.g.restore();
  }

  private tagline(t: number): void {
    const { b } = this;
    ribbon(b, "ブラウザだけで動く", LEFT + 12, 806, 34, 56, 30, INK, GOLD, out((t - 5) / 10));
    ribbon(b, "2対2の3D対戦アクション", LEFT, 862, 78, 124, 48, SALT, SOLID, out(t / 10));
  }

  private line(text: string, y: number, t: number): void {
    const { b } = this;
    const x = WIDE / 2 - b.wide(text, 58, FACE, 900) / 2 - 34;
    ribbon(b, text, x, y, 58, 96, 34, SALT, SOLID, out(t / 8));
    plate(b, x - 10, y, 14, 96, GOLD, out(t / 5));
  }

  private gauge([own, foe]: readonly [number, number], side: 0 | 1, t: number): void {
    if (side && !foe) return;
    const { b } = this;
    const { g } = b;
    const [size, small] = [168, 62];
    const parts = [
      ["残り", small, SALT, FACE],
      [String(own), size, SIDE[0], "Orvelka"],
      ["対", small, SALT, FACE],
      [String(foe), size, SIDE[1], "Orvelka"],
    ] as const;
    const gap = 22;
    const long = parts.reduce((n, [s, k, , f]) => n + b.wide(s, k, f, 900) + gap, -gap);
    const scale = side ? 0.5 : 1;
    const k = scale * (1.25 - 0.25 * out(t / 9));
    g.translate(side ? LEFT + (long / 2 + 70) * scale : WIDE / 2, UNDER_NOTICE + 112 * scale);
    g.scale(k, k);
    g.globalAlpha = out(t / 4);
    b.plate(-long / 2 - 70, -112, long + 140, 206, SOLID, 0.1);
    let x = -long / 2;
    for (const [s, k2, color, face] of parts) {
      b.text(s, x, k2 === size ? 58 : 40, k2, color, "left", 900, face);
      x += b.wide(s, k2, face, 900) + gap;
    }
  }

  private machine(id: string, order: number, t: number): void {
    const { b } = this;
    const { kana, cost, role } = MACHINES[machineIndex(id)]!;
    ribbon(
      b,
      `全${MACHINES.length}機`,
      LEFT + 10,
      UNDER_NOTICE - 64,
      34,
      56,
      28,
      INK,
      SALT,
      order ? 1 : out(t / 6),
    );
    const e = out((t + 2) / 5);
    const size = Math.min(116, (116 * 620) / b.wide(kana, 116));
    const w = ribbon(
      b,
      kana,
      LEFT - 26 * (1 - e),
      UNDER_NOTICE,
      size,
      150,
      40,
      SALT,
      SOLID,
      e,
      "Orvelka",
    );
    const y = UNDER_NOTICE + 158;
    const cw = b.wide(String(cost), 46);
    const long = Math.max(w * 0.62, cw + b.wide(role, 32, FACE, 900) + 84);
    b.g.save();
    plate(b, LEFT - 6, y, long, 60, GOLD, e);
    b.g.clip();
    b.text(String(cost), LEFT + 30, y + 46, 46, INK);
    b.text(role, LEFT + 50 + cw, y + 42, 32, INK, "left", 900, FACE);
    b.g.restore();
  }

  private card(t: number): void {
    const { b } = this;
    const { g } = b;
    const e = out(t / 9);
    g.save();
    g.globalAlpha = e;
    g.translate(97 - 60 * (1 - e), 610);
    b.text("ORVELKA", 8, 8, 212, INK);
    b.text("ORVELKA", 0, 0, 212, SALT);
    g.restore();
    ribbon(
      b,
      "2対2の3D対戦アクション。ブラウザだけで動く。",
      97,
      662,
      40,
      70,
      30,
      SALT,
      SOLID,
      out((t - 8) / 9),
    );
    ribbon(b, HOME, 97, 752, 58, 98, 38, INK, GOLD, out((t - 16) / 9));
    ribbon(b, "キーボード / ゲームパッド", 97, 872, 30, 54, 28, SALT, SOLID, out((t - 24) / 9));
    if (t < 30) return;
    b.text(
      "音源  CrocellKit: DrumGizmo.org / epic-choir: thepok (VocalSet) / Sonic Palimpsest: University of Kent ― CC BY 4.0",
      WIDE - 40,
      TALL - 30,
      17,
      alpha(SALT, 0.85),
      "right",
      700,
      FACE,
    );
  }
}
