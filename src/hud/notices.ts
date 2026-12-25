import type { Box } from "./slate.ts";
import { INK, LEAN, SALT, SPACE, alpha, entered, type Brush } from "#/lettering/index.ts";

export interface Notice {
  text: string;
  sub?: string;
  sum?: string;
  grand?: boolean;
  color: string;
  life?: number;
}

interface Shown extends Notice {
  age: number;
  life: number;
}

const MOST = 3;
const AT_ONCE = 6;
const BAND = { left: 84, top: 0.2, gap: SPACE.gap, least: 230 } as const;
const PLAIN = { tall: 60, size: 38, sub: 24, foot: 44 } as const;
const GRAND = { tall: 80, size: 48, sub: 28, foot: 58 } as const;

export class Notices {
  private readonly b: Brush;
  private list: Shown[] = [];
  private far = 0;
  private down = 0;

  constructor(b: Brush) {
    this.b = b;
  }

  add(n: Notice): void {
    const same = this.list.find((q) => q.text === n.text && q.color === n.color);
    if (same && same.sub === n.sub) {
      same.age = Math.min(same.age, 10);
      return;
    }
    if (same && same.age < AT_ONCE && !n.sum) {
      same.sub = [same.sub, n.sub].filter(Boolean).join("・");
      return;
    }
    this.list.push({ ...n, age: 0, life: n.life ?? 90 });
    if (this.list.length > MOST) this.list.shift();
  }

  tick(): void {
    for (const n of this.list) n.age++;
    this.list = this.list.filter((n) => n.age < n.life);
  }

  box(vh: number): Box[] {
    const top = vh * BAND.top;
    return this.list.length ? [[0, top, this.far, top + this.down]] : [];
  }

  draw(vh: number): void {
    const { b } = this;
    const { left, top, gap, least } = BAND;
    let down = 0;
    let far = 0;
    for (const n of this.list) {
      const { tall, size, sub: small, foot } = n.grand ? GRAND : PLAIN;
      const come = entered(n.age);
      const gone = Math.min(1, (n.life - n.age) / 10);
      const head = b.sayLong(n.text, size);
      const sub = n.sub ? b.sayLong(n.sub, small) + 22 : 0;
      const sum = n.sum ? b.figureLong(n.sum, 52) + 26 : 0;
      const wide = Math.max(least, head + sub + sum + 62);
      const x = left - (down + tall) * LEAN - (1 - come) * 260;
      const y = vh * top + down;
      b.g.globalAlpha = come * gone;
      b.slab(x, y, wide, tall, alpha(INK, 0.88));
      b.slab(x - 10, y, 10, tall, n.age < 12 && n.age % 6 < 3 ? SALT : n.color);
      b.say(n.text, x + 30, y + foot, size, SALT, { lean: true });
      if (n.sub) b.say(n.sub, x + 52 + head, y + foot - 4, small, SALT);
      if (n.sum) b.figure(n.sum, x + wide - 8, y + foot + 3, 52, n.color, { align: "right" });
      b.g.globalAlpha = 1;
      down += tall + gap;
      far = Math.max(far, x + wide);
    }
    [this.far, this.down] = [far, down];
  }
}
