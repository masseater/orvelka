import {
  ALERT,
  GOLD,
  INK,
  SALT,
  SEA,
  SPACE,
  STATES,
  alpha,
  trace,
  type Brush,
  type State,
} from "#/lettering/index.ts";
import { ST, holdsOut, spec, type Fighter, type World } from "#/sim/index.ts";
import { SYSTEM } from "#/tuning/index.ts";
import { pays } from "./forces.ts";
import { TOLD } from "./told.ts";
import { Wound, vigour } from "./vigour.ts";

const LEFT = 58;
export const FOOT = SPACE.edge;
const LIFE = { wide: 344, tall: 14 } as const;
const NAME = 172;
const TAG = { wide: 46, tall: 42 } as const;
const MEND = 50;

export const FLAG = { x: LEFT + 236, y: FOOT + 148, wide: 106, tall: 118 } as const;
export const HULL = LEFT + LIFE.wide + 66;

interface Tag {
  sign: State;
  color: string;
  left: number;
  sum?: number;
}

export class Hull {
  private readonly b: Brush;
  private readonly wound = new Wound();
  private frames = 0;
  private mire = 1;
  private hp = 0;
  private mended = { sum: 0, age: MEND };

  constructor(b: Brush) {
    this.b = b;
  }

  tick(me: Fighter, struck: boolean): void {
    this.frames++;
    this.wound.tick(me.hp, struck);
    this.mire = me.slowLeft > 0 ? Math.max(this.mire, me.slowLeft) : 1;
    const { mended } = this;
    mended.age++;
    if (me.standLeft > 0 && me.hp > this.hp) {
      mended.sum = me.hp - this.hp + (mended.age < MEND ? mended.sum : 0);
      mended.age = 0;
    }
    this.hp = me.hp;
  }

  private tags(w: World, me: Fighter): Tag[] {
    const { damage, react, boost, stand } = SYSTEM;
    const list: Tag[] = [];
    if (holdsOut(w, me)) list.push({ sign: "spare", color: SALT, left: 1 });
    if (me.standLeft > 0)
      list.push({ sign: "stand", color: SEA, left: me.standLeft / stand.frames, sum: me.shell });
    if (me.yellowLock > 0 || me.invincibleLeft > 0)
      list.push({ sign: "safe", color: GOLD, left: 1 });
    if (me.slowLeft > 0) list.push({ sign: "mired", color: ALERT, left: me.slowLeft / this.mire });
    if (me.guardBuff > 0)
      list.push({ sign: "might", color: SALT, left: me.guardBuff / damage.guardBuffFrames });
    if (me.state === ST.guard || me.state === ST.guardHit)
      list.push({ sign: "guard", color: SEA, left: 1 - me.guardDrain / boost.guardHoldMax });
    else if (me.guardCooldown > 0)
      list.push({
        sign: "worn",
        color: alpha(SALT, 0.45),
        left: 1 - me.guardCooldown / react.guardCooldown,
      });
    return list;
  }

  draw(w: World, me: Fighter, own: string, vh: number): void {
    const { b, wound } = this;
    const { kana, cost } = spec(me);
    const base = vh - FOOT;
    const k = me.hp / me.hpMax;
    const color = vigour(k);
    const foot = base - NAME;
    let at = LEFT + 36;
    at += b.figure(String(cost), at, foot, 42, own, { bare: true }) + 12;
    at += b.say(kana, at, foot - 1, 28, SALT, { bare: true, room: 250 }) + 16;
    if (pays(w, me)) at += this.last(at, foot - 28);
    for (const t of this.tags(w, me)) at += this.tag(t, at, foot - 34) + 5;
    const { sum, age } = this.mended;
    if (age < MEND) {
      b.g.globalAlpha = Math.min(1, (MEND - age) / 12);
      b.figure(`+${sum}`, at + 8, foot + 2, 52, SEA, {
        bare: true,
        grow: 1 + Math.max(0, 1 - age / 6) * 0.3,
      });
      b.g.globalAlpha = 1;
    }
    const pale = k < 0.25 && this.frames % 40 < 12;
    const ink = age < 8 ? SEA : pale ? SALT : color;
    b.figure(String(me.hp), LEFT - 4 + wound.shake(8), base - 28, 178, ink, { bare: true });
    const { wide, tall } = LIFE;
    const y = base - tall;
    b.slab(LEFT - 5, y - 5, wide + 10, tall + 10, alpha(INK, 0.82));
    b.slab(LEFT, y, (wide * wound.ghost) / me.hpMax, tall, ALERT);
    b.slab(LEFT, y, wide * k, tall, color);
  }

  private last(x: number, y: number): number {
    const { b } = this;
    const wide = b.sayLong(TOLD.last, 24) + 30;
    b.slab(x, y, wide, 34, GOLD);
    b.say(TOLD.last, x + wide / 2 + 3, y + 28, 24, INK, { align: "center" });
    return wide + 10;
  }

  private tag({ sign, color, left, sum = 0 }: Tag, x: number, y: number): number {
    const { b } = this;
    const { tall } = TAG;
    const wide = TAG.wide + (sum ? b.figureLong(`+${sum}`, 34) + 6 : 0);
    const part = Math.max(0, Math.min(1, left));
    const ink = part > 0.5 ? INK : SALT;
    b.slab(x, y, wide, tall, alpha(INK, 0.86));
    b.within(x, y, wide, tall, () => {
      b.g.fillStyle = color;
      b.g.fillRect(x - 4, y + tall * (1 - part), wide + 20, tall * part);
    });
    trace(b.g, STATES[sign], x + TAG.wide / 2 + 4, y + tall / 2, 0.84, ink);
    if (sum) b.figure(`+${sum}`, x + TAG.wide + 2, y + 33, 34, ink);
    return wide;
  }
}
