import {
  ALERT,
  BODY,
  BURST,
  GOLD,
  INK,
  SALT,
  SEA,
  STATES,
  alpha,
  trace,
  type Brush,
  type State,
} from "#/lettering/index.ts";
import { ST, dashCost, spec, type Fighter } from "#/sim/index.ts";
import { BURSTS, SYSTEM } from "#/tuning/index.ts";
import type { Mast } from "./ensign.ts";
import { LABEL } from "./rack.ts";

const X = 40;
const WIDE = 352;
const TALL = 132;
const FOOT = 34;
const STRIP = 30;
const NOTCH = 20;

export const CREST = FOOT + TALL + STRIP;
export const HULL = X + WIDE;

export const vigour = (k: number): string => (k < 0.25 ? ALERT : k < 0.5 ? GOLD : SALT);

export function plimsoll(
  b: Brush,
  x: number,
  y: number,
  r: number,
  level: number,
  tint: string,
  ink: string,
  paper: string,
  mark: string,
): void {
  const { g } = b;
  const thick = Math.max(3, r * 0.12);
  const top = y + r - 2 * r * level;
  g.beginPath();
  g.arc(x, y, r, 0, 7);
  g.fillStyle = paper;
  g.fill();
  g.save();
  g.clip();
  g.fillStyle = tint;
  g.fillRect(x - r, top, r * 2, r * 2);
  g.restore();
  g.strokeStyle = ink;
  g.lineWidth = thick;
  g.beginPath();
  g.arc(x, y, r, 0, 7);
  g.stroke();
  const size = r * 1.06;
  const word = (color: string): void =>
    b.text(mark, x, y + size * 0.37, size, color, "center", 800, BODY);
  b.part(x - r, y - r, r * 2, Math.max(0, top - y + r), () => word(ink));
  b.part(x - r, top, r * 2, r * 2, () => word(paper === ink ? ink : INK));
  g.fillStyle = ink;
  for (const s of [-1, 1])
    g.fillRect(x + s * r * 1.08 - (s < 0 ? r * 0.42 : 0), y - thick / 2, r * 0.42, thick);
}

interface Tag {
  text: string;
  sign: State;
  color: string;
  fill: number;
  room?: number;
}

export class Hull {
  private readonly b: Brush;
  private hp = 0;
  private ghost = 0;
  private hurt = 0;
  private frames = 0;
  private dim = 1;
  private readonly held = [0, 0];
  private readonly full = [0, 0];
  private loaded: readonly boolean[] = [true, true];
  private spent = 0;
  private mire = 1;

  constructor(b: Brush) {
    this.b = b;
  }

  tick(me: Fighter, struck: boolean, loaded: readonly boolean[]): void {
    this.frames++;
    this.loaded = loaded;
    this.hurt = struck ? 1 : this.hurt * 0.88;
    if (me.hp > this.hp) this.ghost = me.hp;
    this.hp = me.hp;
    if (this.ghost > me.hp && this.frames % 2 === 0) this.ghost = Math.max(me.hp, this.ghost - 6);
    const need = spec(me).charge;
    const now = [
      me.input.shotHold / need.shot,
      spec(me).actions.chargeMelee ? me.input.meleeHold / need.melee : 0,
    ];
    now.forEach((k, i) => {
      this.held[i] = Math.min(1, k);
      this.full[i] = k >= 1 ? this.full[i]! + 1 : 0;
    });
    this.spent = me.boost <= 0 ? this.spent + 1 : 0;
    this.mire = me.slowLeft > 0 ? Math.max(this.mire, me.slowLeft) : 1;
  }

  private tags(me: Fighter): Tag[] {
    const { damage, react, stand } = SYSTEM;
    const list: Tag[] = [];
    if (me.standLeft > 0)
      list.push({
        text: me.shell > 0 ? `背水 +${me.shell}` : "背水",
        sign: "might",
        color: SEA,
        fill: me.standLeft / stand.frames,
        room: 168,
      });
    if (me.yellowLock > 0 || me.invincibleLeft > 0)
      list.push({ text: "無敵", sign: "safe", color: GOLD, fill: 1 });
    if (me.slowLeft > 0)
      list.push({ text: "鈍足", sign: "mired", color: ALERT, fill: me.slowLeft / this.mire });
    if (me.guardBuff > 0)
      list.push({
        text: `+${Math.round(damage.guardBuff * 100)}%`,
        sign: "might",
        color: GOLD,
        fill: me.guardBuff / damage.guardBuffFrames,
      });
    if (me.state === ST.guard || me.state === ST.guardHit)
      list.push({
        text: "盾",
        sign: "guard",
        color: SEA,
        fill: 1 - me.guardDrain / SYSTEM.boost.guardHoldMax,
        room: 150,
      });
    else if (me.guardCooldown > 0)
      list.push({
        text: "盾",
        sign: "worn",
        color: alpha(SALT, 0.5),
        fill: 1 - me.guardCooldown / react.guardCooldown,
        room: 150,
      });
    return list;
  }

  draw(me: Fighter, own: string, vh: number, mast: number): void {
    const { b } = this;
    const { g } = b;
    const y = vh - FOOT - TALL;
    const m = spec(me);
    const k = me.hp / me.hpMax;
    const kind = BURSTS[me.burstType]!;
    const tint = BURST[me.burstType]!;
    const on = me.burstLeft > 0;
    const total = on ? Math.max(1, me.burstLeft > kind.half ? kind.full : kind.half) : 1;
    const level = on ? Math.min(1, me.burstLeft / total) : me.ex / 100;
    this.mast(mast, vh);
    let [tx, ty] = [X, y - STRIP - 46];
    for (const t of this.tags(me)) {
      const w = this.long(t);
      if (tx > X && tx + w > X + WIDE) [tx, ty] = [X, ty - 40];
      this.tag(t, tx, ty, w);
      tx += w + 6;
    }
    const name = b.wide(m.kana, 19) + 92;
    g.fillStyle = own;
    g.fillRect(X, y - STRIP, name, STRIP);
    b.text(String(m.cost), X + 10, y - 7, 23, INK);
    b.text(m.kana, X + 80, y - 8, 19, INK);
    b.shape([
      [X, y],
      [X + WIDE, y],
      [X + WIDE - NOTCH, y + TALL / 2],
      [X + WIDE, y + TALL],
      [X, y + TALL],
    ]);
    g.fillStyle = alpha(INK, 0.86);
    g.fill();
    if (on) {
      g.save();
      g.clip();
      g.fillStyle = tint;
      g.fillRect(X, y, WIDE * level, TALL);
      g.restore();
    }
    const shake = this.hurt > 0.1 ? Math.sin(this.frames * 2.4) * this.hurt * 7 : 0;
    const low = k < 0.25 && this.frames % 40 < 20;
    const digits = (color: string): void =>
      b.text(String(me.hp), X + 14 + shake, y + 90, 108, color);
    const cut = on ? X + WIDE * level : X;
    b.part(X, y, cut - X, TALL, () => digits(INK));
    b.part(cut, y, WIDE + 20, TALL, () => digits(low ? SALT : vigour(k)));
    this.life(me, X + 16, y + TALL - 24, 214, on ? INK : vigour(k), on);
    const ready = !on && me.ex >= 50;
    plimsoll(
      b,
      X + WIDE - 78,
      y + TALL / 2,
      38,
      level,
      ready && this.frames % 50 < 14 ? SALT : tint,
      on && level > 0.8 ? INK : SALT,
      alpha(INK, on ? 1 : 0.35),
      kind.name,
    );
  }

  private mast(y: number, vh: number): void {
    const { g } = this.b;
    g.fillStyle = alpha(INK, 0.8);
    g.fillRect(X - 14, y - 2, 12, vh - y + 2);
    g.fillStyle = SALT;
    g.fillRect(X - 10, y, 5, vh - y);
  }

  private life(me: Fighter, x: number, y: number, w: number, color: string, on: boolean): void {
    const { g } = this.b;
    g.fillStyle = alpha(on ? INK : SALT, 0.24);
    g.fillRect(x, y, w, 11);
    g.fillStyle = ALERT;
    g.fillRect(x, y, w * (this.ghost / me.hpMax), 11);
    g.fillStyle = color;
    g.fillRect(x, y, w * (me.hp / me.hpMax), 11);
    g.fillStyle = alpha(INK, 0.9);
    for (let v = 100; v < me.hpMax; v += 100) g.fillRect(x + (w * v) / me.hpMax - 1, y, 2, 11);
  }

  private long(t: Tag): number {
    return Math.max(t.room ?? 0, this.b.wide(t.text, 20, BODY, 800) + 62);
  }

  private tag(t: Tag, x: number, y: number, w: number): void {
    const { b } = this;
    const { g } = b;
    const h = 34;
    const cut = w * Math.max(0, Math.min(1, t.fill));
    b.shape([
      [x, y],
      [x + w, y],
      [x + w - 10, y + h / 2],
      [x + w, y + h],
      [x, y + h],
    ]);
    g.fillStyle = alpha(INK, 0.86);
    g.fill();
    g.save();
    g.clip();
    g.fillStyle = t.color;
    g.fillRect(x, y, cut, h);
    g.restore();
    const words = (color: string): void => {
      trace(g, STATES[t.sign], x + 22, y + h / 2, 0.68, color);
      b.text(t.text, x + 40, y + 24, 20, color, "left", 800, BODY);
    };
    b.part(x, y, cut, h, () => words(INK));
    b.part(x + cut, y, w, h, () => words(SALT));
  }

  boost(me: Fighter, vw: number, vh: number, crossed: boolean, floor: number, wall: number): Mast {
    const { b } = this;
    const { g } = b;
    this.dim += ((crossed ? 0.4 : 1) - this.dim) * 0.2;
    g.globalAlpha = this.dim;
    const off = Math.min(316, vw * 0.24) + 15;
    const h = vh * 0.29;
    const y0 = Math.min(vh * 0.88, vw / 2 - off - 70 < X + WIDE ? vh - CREST - 24 : vh) - h;
    const k = me.boost / SYSTEM.boostMax;
    const cost = dashCost(me) / SYSTEM.boostMax;
    const arc = this.arc(vw / 2 - off, y0, h, -28);
    const empty = this.spent > 0;
    const beat = this.frames % 14 < 7;
    arc(-0.02, 1.02, -5, 25, alpha(empty && beat ? ALERT : INK, empty ? 0.95 : 0.78));
    const color = me.burstLeft > 0 ? BURST[me.burstType]! : k < 0.14 ? ALERT : k < 0.4 ? GOLD : SEA;
    if (k > 0) arc(0, k, 0, 20, color);
    for (let i = 1; i * cost < 0.995; i++)
      arc(i * cost - 0.0045, i * cost + 0.0045, 0, 20, i * cost <= k ? INK : alpha(SALT, 0.5));
    const left = Math.floor(k / cost + 0.02);
    const [tx, ty] = arc.at(Math.max(0.03, k));
    if (!empty) b.rim(String(left), tx + 34, ty + 15, 46, color, "left", 8);
    g.globalAlpha = 1;
    if (empty) {
      const [bx, by] = arc.at(1);
      const w = 176;
      g.fillStyle = beat ? ALERT : INK;
      g.fillRect(bx + 10 - w / 2, by - 60, w, 42);
      b.text("オーバーヒート", bx + 10, by - 31, 23, beat ? INK : ALERT, "center");
    }
    let n = 0;
    this.held.forEach((q, i) => {
      if (q < 0.1) return;
      const x = vw / 2 + off + n * 74;
      const low = x + 60 > wall ? Math.min(vh * 0.88, floor - 60) : vh * 0.88;
      this.charge(
        x,
        low - vh * 0.22,
        vh * 0.22,
        q,
        this.full[i]!,
        i ? "chargeMelee" : "chargeShot",
        this.loaded[i]!,
      );
      n++;
    });
    return { top: arc.at(1), foot: arc.at(0) };
  }

  private charge(
    x: number,
    y0: number,
    h: number,
    k: number,
    full: number,
    key: "chargeShot" | "chargeMelee",
    loaded: boolean,
  ): void {
    const { b } = this;
    const arc = this.arc(x, y0, h, 24);
    const hot = full > 0 && loaded;
    const beat = full % 10 < 5;
    const tint = loaded ? (hot && beat ? SALT : GOLD) : alpha(SALT, 0.45);
    arc(-0.02, 1.02, -5, 23, alpha(INK, 0.8));
    arc(0, k, 0, 18, tint);
    const [tx, ty] = arc.at(1);
    const w = 54;
    b.g.fillStyle = hot ? tint : alpha(INK, 0.86);
    b.g.fillRect(tx - 14, ty - 46, w, 36);
    b.text(LABEL[key], tx - 14 + w / 2, ty - 20, 22, hot ? INK : tint, "center", 800, BODY);
  }

  private arc(
    x: number,
    y0: number,
    h: number,
    lean: number,
  ): ((a: number, b: number, from: number, to: number, color: string) => void) & {
    at: (t: number) => [number, number];
  } {
    const { g } = this.b;
    const at = (t: number): [number, number] => [x + lean * (1 - (1 - t) ** 2), y0 + h * (1 - t)];
    const strip = (a: number, z: number, from: number, to: number, color: string): void => {
      const n = z - a < 0.05 ? 1 : 12;
      g.beginPath();
      for (let i = 0; i <= n; i++) {
        const [px, py] = at(a + ((z - a) * i) / n);
        if (i) g.lineTo(px + from, py);
        else g.moveTo(px + from, py);
      }
      for (let i = n; i >= 0; i--) {
        const [px, py] = at(a + ((z - a) * i) / n);
        g.lineTo(px + to, py - 4);
      }
      g.closePath();
      g.fillStyle = color;
      g.fill();
    };
    return Object.assign(strip, { at });
  }
}
