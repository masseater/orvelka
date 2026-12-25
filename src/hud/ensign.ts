import { BURST, INK, LEAN, SALT, alpha, entered, type Brush } from "#/lettering/index.ts";
import { ST, alive, burstReady, isReacting, type Fighter } from "#/sim/index.ts";
import { BURSTS } from "#/tuning/index.ts";
import { burstLeft } from "./forces.ts";
import { FLAG, FOOT } from "./hull.ts";
import { arcade, cap, type Caps } from "./keys.ts";

export const PERIL = 0.35;
const CAP = { tall: 40, from: FLAG.x + FLAG.wide + 36 } as const;
export const REACH = 820;
const CALLED = 110;
const CALL = { wide: 260, tall: 48, up: 128 } as const;

export class Ensign {
  private readonly b: Brush;
  private frames = 0;
  private raised = CALLED;
  private grade = 0;
  private peril = false;
  private escape = false;
  private due = false;
  private able = false;
  hushed = false;
  caps: Caps = arcade;

  constructor(b: Brush) {
    this.b = b;
  }

  private get calling(): boolean {
    return this.able && !this.hushed && this.raised < CALLED;
  }

  tick(me: Fighter): void {
    const on = me.burstLeft > 0;
    const grade = !alive(me) ? 0 : on || me.ex >= 100 ? 2 : me.ex >= 50 ? 1 : 0;
    const peril = grade > 0 && !on && me.hp <= me.hpMax * PERIL;
    const caught = isReacting(me);
    const thrown = caught && me.state !== ST.down && me.state !== ST.getUp;
    this.able =
      grade > 0 && burstReady(me) && (!caught || (!on && me.ex >= BURSTS[me.burstType]!.escapeAt));
    const escape = this.able && !on && thrown;
    this.due ||= grade > this.grade || (peril && !this.peril) || (escape && !this.escape);
    this.due &&= grade > 0 && !on;
    this.frames++;
    this.raised = on || (this.escape && !escape) ? CALLED : this.raised + 1;
    if (this.due && this.able) [this.due, this.raised] = [false, 0];
    [this.grade, this.peril, this.escape] = [grade, peril, escape];
  }

  draw(me: Fighter, vh: number): void {
    const { b, raised, able, frames, calling } = this;
    const { x, wide, tall } = FLAG;
    const y = vh - FLAG.y;
    const on = me.burstLeft > 0;
    const tint = BURST[me.burstType]!;
    const level = on ? burstLeft(me) : me.ex / 100;
    const lit = able && !calling && (raised < 24 ? raised % 8 < 4 : this.peril && frames % 40 < 12);
    const mark = (color: string): void =>
      b.seal(BURSTS[me.burstType]!.name, x + wide / 2 + 13, y + 90, 80, color);
    b.slab(x - 5, y - 5, wide + 10, tall + 10, alpha(INK, 0.82));
    mark(on || me.ex >= 50 ? tint : alpha(SALT, 0.8));
    const paint = lit ? SALT : alpha(tint, on || me.ex >= 50 ? 1 : 0.62);
    b.pour(x, y, wide, tall, level, paint, () => mark(INK));
    if (!on)
      for (const way of [-1, 1]) {
        const [tip, mid] = [x + wide / 2 + (tall * LEAN) / 2 + way * (wide / 2 - 7), y + tall / 2];
        b.area(
          [
            [tip, mid],
            [tip + way * 12, mid - 9],
            [tip + way * 12, mid + 9],
          ],
          SALT,
        );
      }
    b.figure(
      String(Math.floor(level * 100)),
      x + wide + 14,
      vh - FOOT - 28,
      42,
      on || me.ex >= 50 ? tint : SALT,
      { bare: true },
    );
    if (able && !calling) cap(b, this.caps("burst"), CAP.from, y - 5, CAP.tall, true, lit);
  }

  call(me: Fighter, vw: number, vh: number): void {
    if (!this.calling) return;
    const { b, raised, frames } = this;
    const { g } = b;
    const come = entered(raised);
    const { wide, tall } = CALL;
    const x = vw / 2 - wide / 2 - (1 - come) * 160;
    const y = vh - CALL.up - tall;
    const tint = BURST[me.burstType]!;
    const lit = this.escape ? frames % 12 < 5 : raised < 20 && raised % 8 < 4;
    g.save();
    g.globalAlpha = come * Math.min(1, (CALLED - raised) / 14);
    b.slab(x, y, wide, tall, lit ? SALT : tint);
    b.slab(x, y, 76, tall, INK);
    b.seal(BURSTS[me.burstType]!.name, x + 43, y + 37, 36, tint);
    b.say(this.caps("burst"), x + 76 + (wide - 76) / 2 + 5, y + 40, 38, INK, { align: "center" });
    g.restore();
  }
}
