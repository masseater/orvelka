import { BODY, BURST, INK, SALT, alpha, type Brush } from "#/lettering/index.ts";
import { ST, alive, burstReady, isReacting, type Fighter } from "#/sim/index.ts";
import { BURSTS } from "#/tuning/index.ts";
import { emblem } from "./emblem.ts";

type Spot = readonly [x: number, y: number];
export interface Mast {
  top: Spot;
  foot: Spot;
}

export const CHORD = "A+B+C";
const WIDE = 128;
const TALL = 98;
const NOTCH = 24;
const HOIST = 9;
const SETTLE = 16;
export const PERIL = 0.35;
const HEM = [0, 0.2, 0.4, 0.6, 0.8, 1];

const out = (x: number): number => 1 - (1 - Math.min(1, Math.max(0, x))) ** 3;

export class Ensign {
  private readonly b: Brush;
  private frames = 0;
  private raised = 99;
  private phase = 0;
  private size = 1;
  private veil = 1;
  private grade = 0;
  private peril = false;
  private able = false;
  private urgent = false;

  constructor(b: Brush) {
    this.b = b;
  }

  tick(me: Fighter): boolean {
    const on = me.burstLeft > 0;
    const grade = !alive(me) ? 0 : on || me.ex >= 100 ? 2 : me.ex >= 50 ? 1 : 0;
    const peril = grade > 0 && !on && me.hp <= me.hpMax * PERIL;
    const caught = isReacting(me);
    const thrown = caught && me.state !== ST.down && me.state !== ST.getUp;
    this.able =
      grade > 0 && burstReady(me) && (!caught || (!on && me.ex >= BURSTS[me.burstType]!.escapeAt));
    this.urgent = this.able && !on && (peril || thrown);
    const calls = !on && (grade > this.grade || (peril && !this.peril));
    [this.grade, this.peril] = [grade, peril];
    this.frames++;
    this.raised = calls ? 0 : this.raised + 1;
    this.phase += this.urgent ? 0.34 : 0.13;
    this.size +=
      ((!this.urgent
        ? this.able || on
          ? 1
          : 0.8
        : 1.4 + (thrown ? 0.3 : 0) + (peril && thrown ? 0.3 : 0)) -
        this.size) *
      0.2;
    return calls;
  }

  draw(me: Fighter, { top, foot }: Mast, vw: number, crossed: boolean): void {
    if (!this.grade) return;
    const { b, raised, urgent, able, frames } = this;
    const { g } = b;
    const on = me.burstLeft > 0;
    const kind = BURSTS[me.burstType]!;
    const tint = BURST[me.burstType]!;
    const climb = out(raised / HOIST);
    const [x, y] = [foot[0] + (top[0] - foot[0]) * climb, foot[1] + (top[1] - foot[1]) * climb];
    const flash = (raised - HOIST + 2) / 14;
    this.veil += ((crossed && !urgent && raised > 40 ? 0.4 : 1) - this.veil) * 0.2;
    g.save();
    g.translate(x - 12, y);
    if (flash > 0 && flash < 1) {
      g.fillStyle = alpha(tint, 0.85 * (1 - flash));
      g.fillRect(-vw, TALL / 2 - 5 * (1 - flash), vw * 2, 10 * (1 - flash));
    }
    const k = this.size * (1 + 1.2 * (1 - out((raised - HOIST) / SETTLE)));
    g.scale(k, k);
    g.globalAlpha = this.veil * (able || on ? 1 : 0.55);
    const swell = (u: number): number => Math.sin(this.phase - u * 4.4) * (urgent ? 11 : 7) * u;
    const hem = (v: number): [number, number][] => HEM.map((u) => [-u * WIDE, v * TALL + swell(u)]);
    const flag: [number, number][] = [
      ...hem(0),
      [NOTCH - WIDE, TALL / 2 + swell(1 - NOTCH / WIDE)],
      ...hem(1).reverse(),
    ];
    this.ripple(flag, tint, urgent ? 28 : 110);
    b.shape(flag);
    g.lineWidth = 12;
    g.strokeStyle = alpha(INK, 0.92);
    g.stroke();
    g.fillStyle = INK;
    g.fill();
    const level = on
      ? Math.min(1, me.burstLeft / (me.burstLeft > kind.half ? kind.full : kind.half))
      : 1;
    const beat = able && frames % (urgent ? 12 : 60) < (urgent ? 5 : 8);
    const letter = (color: string): void => {
      g.save();
      g.translate(-0.46 * WIDE, TALL / 2 + swell(0.46));
      g.rotate(Math.atan2(swell(0.3) - swell(0.62), 0.32 * WIDE));
      emblem(g, kind.name, 76, color);
      g.restore();
    };
    letter(tint);
    g.save();
    b.shape(flag);
    g.clip();
    b.shape([...hem(1 - level), [-WIDE, TALL * 1.3], [0, TALL * 1.3]]);
    g.clip();
    g.fillStyle = beat ? SALT : tint;
    g.fillRect(-WIDE - 4, -40, WIDE + 8, TALL + 80);
    letter(INK);
    g.restore();
    if (able && raised > HOIST + 4)
      this.keys(
        on ? "覚醒技" : me.ex >= 100 ? "全覚醒" : "半覚醒",
        TALL + 16,
        urgent && beat ? SALT : tint,
        urgent,
      );
    g.restore();
  }

  private ripple(flag: readonly [number, number][], tint: string, every: number): void {
    const t = (this.frames % every) / 28;
    if (!this.able || t >= 1) return;
    const { g } = this.b;
    const grown = 1 + 0.55 * out(t);
    g.save();
    g.translate(-WIDE / 2, TALL / 2);
    g.scale(grown, grown);
    g.translate(WIDE / 2, -TALL / 2);
    this.b.shape(flag);
    g.lineWidth = 9 * (1 - t);
    g.strokeStyle = alpha(tint, 0.9 * (1 - t));
    g.stroke();
    g.restore();
  }

  private keys(word: string, y: number, tint: string, loud: boolean): void {
    const { b } = this;
    const [first, last] = [b.wide(word, 21, BODY, 800), b.wide(CHORD, 25)];
    const w = first + last + 30;
    b.g.fillStyle = loud ? tint : alpha(INK, 0.9);
    b.g.fillRect(6 - w, y, w, 36);
    b.text(word, 16 - w, y + 26, 21, loud ? INK : tint, "left", 800, BODY);
    b.text(CHORD, -4, y + 27, 25, loud ? INK : SALT, "right");
  }
}
