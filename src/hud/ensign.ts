import { BURST, INK, LEAN, SALT, alpha, type Brush } from "#/lettering/index.ts";
import { ST, alive, burstReady, isReacting, type Fighter } from "#/sim/index.ts";
import { BURSTS } from "#/tuning/index.ts";
import { burstLeft } from "./forces.ts";
import { FLAG, FOOT } from "./hull.ts";
import { arcade, cap, type Caps } from "./keys.ts";

export const PERIL = 0.35;
const CAP = { tall: 40, from: FLAG.x + FLAG.wide + 36 } as const;
export const REACH = CAP.from + CAP.tall * 4;
const CALLED = 110;
const CALL = { wide: 260, tall: 48, up: 128 } as const;

const out = (x: number): number => 1 - (1 - Math.min(1, Math.max(0, x))) ** 3;

export class Ensign {
  private readonly b: Brush;
  private frames = 0;
  private raised = 999;
  private urged = 0;
  private grade = 0;
  private peril = false;
  private able = false;
  caps: Caps = arcade;

  constructor(b: Brush) {
    this.b = b;
  }

  tick(me: Fighter): void {
    const on = me.burstLeft > 0;
    const grade = !alive(me) ? 0 : on || me.ex >= 100 ? 2 : me.ex >= 50 ? 1 : 0;
    const peril = grade > 0 && !on && me.hp <= me.hpMax * PERIL;
    const caught = isReacting(me);
    const thrown = caught && me.state !== ST.down && me.state !== ST.getUp;
    this.able =
      grade > 0 && burstReady(me) && (!caught || (!on && me.ex >= BURSTS[me.burstType]!.escapeAt));
    const urgent = this.able && !on && (peril || thrown);
    const calls = !on && (grade > this.grade || (peril && !this.peril));
    [this.grade, this.peril] = [grade, peril];
    this.frames++;
    this.raised = calls ? 0 : this.raised + 1;
    this.urged = urgent ? this.urged + 1 : 0;
  }

  draw(me: Fighter, vh: number): void {
    const { b, raised, urged, able, frames } = this;
    const { g } = b;
    const { x, wide, tall } = FLAG;
    const y = vh - FLAG.y;
    const on = me.burstLeft > 0;
    const tint = BURST[me.burstType]!;
    const level = on ? burstLeft(me) : me.ex / 100;
    const lit = able && (urged ? frames % 12 < 5 : raised < 24 && raised % 8 < 4);
    const mark = (color: string): void =>
      b.seal(BURSTS[me.burstType]!.name, x + wide / 2 + 13, y + 90, 80, color);
    b.slab(x - 5, y - 5, wide + 10, tall + 10, alpha(INK, 0.82));
    mark(on || me.ex >= 50 ? tint : alpha(SALT, 0.8));
    const cut = y + tall * (1 - level);
    b.within(x, y, wide, tall, () => {
      g.beginPath();
      g.rect(x - 10, cut, wide + 60, tall);
      g.clip();
      g.fillStyle = lit ? SALT : alpha(tint, on || me.ex >= 50 ? 1 : 0.62);
      g.fillRect(x - 10, cut, wide + 60, tall);
      mark(INK);
    });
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
    this.ring(x, y, wide, tall, tint);
    b.figure(
      String(Math.floor(level * 100)),
      x + wide + 14,
      vh - FOOT - 28,
      42,
      on || me.ex >= 50 ? tint : SALT,
      { bare: true },
    );
    if (!able) return;
    cap(b, this.caps("burst"), CAP.from, y - 5, CAP.tall, true, lit);
  }

  private ring(x: number, y: number, wide: number, tall: number, tint: string): void {
    const t = this.raised / 26;
    if (t >= 1 || !this.able) return;
    const { b } = this;
    const grown = 90 * out(t);
    b.slabPath(x - grown / 2, y - grown / 2, wide + grown, tall + grown);
    b.g.lineWidth = 12 * (1 - t);
    b.g.strokeStyle = alpha(tint, 1 - t);
    b.g.stroke();
  }

  call(me: Fighter, vw: number, vh: number): void {
    const { b, raised, urged, able, frames } = this;
    const { g } = b;
    if (!able || (raised > CALLED && !urged)) return;
    const age = urged ? Math.min(urged, raised) : raised;
    const come = out(age / 7);
    const { wide, tall } = CALL;
    const x = vw / 2 - wide / 2 - (1 - come) * 160;
    const y = vh - CALL.up - tall;
    const tint = BURST[me.burstType]!;
    const lit = urged ? frames % 12 < 5 : age < 20 && age % 8 < 4;
    g.save();
    g.globalAlpha = come * (urged ? 1 : Math.min(1, (CALLED - raised) / 14));
    b.slab(x, y, wide, tall, lit ? SALT : tint);
    b.slab(x, y, 76, tall, INK);
    b.seal(BURSTS[me.burstType]!.name, x + 43, y + 37, 36, tint);
    b.say(this.caps("burst"), x + 76 + (wide - 76) / 2 + 5, y + 40, 38, INK, { align: "center" });
    g.restore();
  }
}
