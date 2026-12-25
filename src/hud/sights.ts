import type { BattleView } from "#/battle/index.ts";
import {
  ALERT,
  BODY,
  GOLD,
  INK,
  LOCK,
  NEAR,
  RELOAD,
  SALT,
  STATES,
  alpha,
  badge,
  trace,
  type Brush,
  type State,
} from "#/lettering/index.ts";
import { alive, lockState, segmentHit, spec, type Fighter, type World } from "#/sim/index.ts";
import { beatOf, hueOf, worst, type Threat } from "#/threats/index.ts";
import { SYSTEM } from "#/tuning/index.ts";
import { Ahead } from "./ahead.ts";
import { eaves, lane } from "./forces.ts";
import { vigour } from "./hull.ts";
import { LINGER, Tally } from "./tally.ts";

interface Spot {
  x: number;
  y: number;
  front: boolean;
}

const RIM: readonly (readonly [number, number, number])[] = [
  [0, 0, -0.35],
  [45, 0.29, -0.29],
  [90, 0.43, 0],
  [120, 0.36, 0.13],
  [150, 0.262, 0.3],
  [165, 0.2, 0.415],
  [180, 0, 0.415],
];
const EAVE = 160;
const SPLIT = Math.cos(0.4);
const LINE = 26;
const DIGITS = 116;
const TOTAL = 62;
const CALLS = {
  safe: "ムテキ",
  decoy: "オトリ",
  hidden: "シャヘイ",
  mired: "ドンソク",
} satisfies Partial<Record<State, string>>;

function around(bearing: number, vw: number, vh: number): [number, number] {
  const turn = Math.atan2(Math.sin(bearing), Math.cos(bearing));
  const deg = (Math.abs(turn) * 180) / Math.PI;
  const i = Math.max(
    1,
    RIM.findIndex((q) => q[0] >= deg),
  );
  const [a, z] = [RIM[i - 1]!, RIM[i]!];
  const k = (deg - a[0]) / (z[0] - a[0]);
  return [
    vw / 2 - Math.sign(turn) * vw * (a[1] + (z[1] - a[1]) * k),
    vh / 2 + vh * (a[2] + (z[2] - a[2]) * k),
  ];
}

export class Sights {
  private readonly b: Brush;
  private frames = 0;
  private lockAge = 0;
  private last = -1;
  private readonly tally = new Tally();
  private ring = { x: 0, left: false, roof: 0, above: 0, under: 0 };
  private readonly notch = new Map<number, [number, number]>();
  private readonly ahead: Ahead;
  covered = false;
  crossed = false;
  dry = false;

  constructor(b: Brush) {
    this.b = b;
    this.ahead = new Ahead(b);
  }

  tick(w: World, me: Fighter): void {
    this.frames++;
    this.lockAge++;
    this.tally.tick(w, me);
    if (me.target !== this.last) {
      this.last = me.target;
      this.lockAge = 0;
    }
  }

  draw(
    w: World,
    view: BattleView,
    index: number,
    me: Fighter,
    side: (team: number) => string,
    names: Record<number, string>,
    said: Record<number, string>,
    threats: readonly Threat[],
    vw: number,
    vh: number,
    rack: number,
  ): void {
    const spot = (f: Fighter, up: number): Spot => {
      const { at } = view.actors.find((q) => q.slot === f.slot)!;
      const p = view.project(index, at.x, at.y + up, at.z);
      return { x: (p.x * 0.5 + 0.5) * vw, y: (0.5 - p.y * 0.5) * vh, front: p.front };
    };
    const { heading } = view.viewers[index]!.follow;
    const foes = w.fighters
      .filter((f) => f.team !== me.team && alive(f))
      .map((f) => spot(f, 9))
      .filter((p) => p.front);
    const bar = vw / 2 - Math.min(316, vw * 0.24) - 14;
    this.covered = foes.some((p) => p.x > vw - 420 && p.x < vw + 40 && p.y > vh - rack - 60);
    this.crossed = foes.some(
      (p) => p.x > bar - 200 && p.x < bar + 80 && p.y > vh * 0.5 && p.y < vh * 0.94,
    );
    this.notch.clear();
    const bearing = (o: { x: number; z: number }): number =>
      Math.atan2(o.x - me.x, o.z - me.z) - heading;
    const hot = threats.filter((t) => t.kind !== "lock").map(bearing);
    for (const f of w.fighters.toSorted(
      (a, z) => Number(z.slot === me.target) - Number(a.slot === me.target),
    )) {
      if (f === me || !alive(f)) continue;
      const foe = f.team !== me.team;
      const mid = spot(f, SYSTEM.body.center);
      const sign = [...(foe ? [spec(f).kana] : []), names[f.slot] ?? ""].filter(Boolean);
      const roof = (x: number, half: number): number =>
        eaves(x, half, vw, w.fighters.filter((q) => q.team !== me.team).length);
      if (foe && f.slot === me.target && mid.front)
        this.lock(w, me, f, mid, spot, side(me.team), sign, roof, vw, vh);
      else {
        const inside = mid.front && mid.x > 24 && mid.x < vw - 24 && mid.y > 24 && mid.y < vh - 24;
        if (inside) this.crown(f, spot(f, 21.5), side(f.team), sign, said[f.slot] ?? "", roof);
        else if (!foe || !hot.some((a) => Math.cos(a - bearing(f)) > 0.94))
          this.beyond(f, me, bearing(f), side(f.team), vw, vh);
      }
    }
    this.alarms(view, index, me, threats, heading, vw, vh);
  }

  private lock(
    w: World,
    me: Fighter,
    f: Fighter,
    m: Spot,
    spot: (f: Fighter, up: number) => Spot,
    own: string,
    sign: readonly string[],
    roof: (x: number, half: number) => number,
    vw: number,
    vh: number,
  ): void {
    const { b } = this;
    const { g } = b;
    const { red } = lockState(w, me);
    const height = Math.abs(spot(f, 0).y - spot(f, 17).y);
    const r =
      Math.min(vh * 0.2, Math.max(42, height * 0.84)) *
      (1 + Math.max(0, 1 - this.lockAge / 9) * 0.9);
    const down = f.yellowLock > 0;
    const wall =
      segmentHit(w.stage, me.x, me.y + 11, me.z, f.x, f.y + SYSTEM.body.center, f.z) >= 0;
    const color = down ? GOLD : red ? ALERT : NEAR;
    this.shackle(m.x, m.y, r, red, color, wall);
    const mate = w.fighters.find(
      (q) => q.team === me.team && q !== me && alive(q) && q.target === f.slot,
    );
    if (mate)
      for (const s of [-1, 1]) {
        const x = m.x + s * (r + 12);
        b.shape([
          [x, m.y],
          [x + s * 15, m.y - 11],
          [x + s * 15, m.y + 11],
        ]);
        g.lineWidth = 5;
        g.strokeStyle = INK;
        g.stroke();
        g.fillStyle = own;
        g.fill();
      }
    const mine = spot(me, 9);
    const gap = r + (mate ? 36 : 18);
    const long = Math.max(DIGITS, ...sign.map((s, i) => this.long(s, i)));
    const flip =
      m.x + gap + long + 14 > vw ||
      (m.x - gap - long > 14 &&
        mine.x > m.x &&
        mine.x - m.x < r * 2.4 + 60 &&
        Math.abs(mine.y - m.y) < r * 1.8);
    const x = flip ? m.x - gap : m.x + gap;
    const tall = sign.length * LINE;
    const top = roof(flip ? x - long / 2 : x + long / 2, long / 2);
    const y = Math.max(m.y, top + tall + 34);
    this.ring = { x, left: flip, roof: top, above: y - 26 - tall, under: y + 24 + TOTAL };
    const out = (r + 40) * Math.SQRT1_2;
    this.notch.set(f.slot, [flip ? Math.min(vw - 36, m.x + out) : m.x - out, m.y - out]);
    const align = flip ? "right" : "left";
    b.rim(String(f.hp), x, y + 16, 46, down ? GOLD : vigour(f.hp / f.hpMax), align, 9);
    this.called(sign, x, y - 29, align);
    const free = down || f.invincibleLeft > 0;
    const decoy = w.shots.some((s) => s.spec.lure && !s.dead && s.owner === f.slot);
    const tag: keyof typeof CALLS | null = free
      ? "safe"
      : decoy
        ? "decoy"
        : wall
          ? "hidden"
          : f.slowLeft > 0
            ? "mired"
            : null;
    const above = m.y - r - 42 > EAVE;
    const under = m.y + r * 1.2 + 34;
    if (tag) this.label(CALLS[tag], m.x, above ? m.y - r - 20 : under, free ? GOLD : SALT, tag);
    if (this.dry) this.spent(m.x, tag && !above ? under + 36 : under);
  }

  private long(s: string, line: number): number {
    return this.b.wide(s, line ? 19 : 23, BODY);
  }

  private called(sign: readonly string[], x: number, foot: number, align: CanvasTextAlign): void {
    sign.forEach((s, i) =>
      this.b.rim(s, x, foot - (sign.length - 1 - i) * LINE, i ? 19 : 23, SALT, align, 6, BODY),
    );
  }

  private spent(x: number, y: number): void {
    const { b } = this;
    const color = this.frames % 30 < 15 ? GOLD : SALT;
    b.g.fillStyle = alpha(INK, 0.86);
    b.g.fillRect(x - 37, y - 24, 74, 34);
    trace(b.g, RELOAD, x - 17, y - 7, 0.8, color);
    b.text("A", x + 17, y + 2, 26, color, "center");
  }

  private label(s: string, x: number, y: number, color: string, sign?: State): void {
    const { b } = this;
    const [lead, family] = sign ? [26, "Orvelka"] : [0, BODY];
    const w = b.wide(s, 20, family) + 22 + lead;
    b.g.fillStyle = alpha(INK, 0.86);
    b.g.fillRect(x - w / 2, y - 22, w, 30);
    if (sign) trace(b.g, STATES[sign], x - w / 2 + 20, y - 7, 0.64, color);
    b.text(s, x + lead / 2, y, 20, color, "center", 700, family);
  }

  private shackle(
    x: number,
    y: number,
    r: number,
    red: boolean,
    color: string,
    wall: boolean,
  ): void {
    const { g } = this.b;
    const e = red ? 0.96 : 0.62;
    g.save();
    g.translate(x, y);
    if (wall) g.setLineDash([13, 10]);
    for (const [w, tint] of [
      [13, alpha(INK, 0.72)],
      [6.5, color],
    ] as const) {
      g.lineWidth = w;
      g.strokeStyle = tint;
      for (let i = 0; i < 2; i++) {
        g.save();
        g.rotate((red ? 0 : Math.PI / 2) + i * Math.PI);
        g.beginPath();
        g.moveTo(r * 0.84 * Math.cos(e), -r * 1.16 * Math.sin(e));
        g.lineTo(r * Math.cos(e), -r * Math.sin(e));
        g.arc(0, 0, r, -e, e);
        g.lineTo(r * 0.84 * Math.cos(e), r * 1.16 * Math.sin(e));
        g.stroke();
        g.restore();
      }
    }
    g.restore();
  }

  private crown(
    f: Fighter,
    p: Spot,
    color: string,
    sign: readonly string[],
    word: string,
    roof: (x: number, half: number) => number,
  ): void {
    const { b } = this;
    const { g } = b;
    const tall = sign.length * LINE;
    const half = Math.max(40, ...sign.map((s, i) => this.long(s, i) / 2));
    const y = Math.max(roof(p.x, half) + (word ? 102 : 50) + tall, p.y);
    if (word) {
      const top = y - 94 - tall;
      const wide = b.wide(word, 28) + 28;
      b.area(
        [
          [p.x - wide / 2, top],
          [p.x + wide / 2, top],
          [p.x + wide / 2, top + 40],
          [p.x + 9, top + 40],
          [p.x, top + 49],
          [p.x - 9, top + 40],
          [p.x - wide / 2, top + 40],
        ],
        color,
      );
      b.text(word, p.x, top + 30, 28, INK, "center");
    }
    b.shape([
      [p.x - 17, y - 24],
      [p.x + 17, y - 24],
      [p.x, y - 2],
    ]);
    g.lineJoin = "round";
    g.lineWidth = 6;
    g.strokeStyle = alpha(INK, 0.9);
    g.stroke();
    g.lineJoin = "miter";
    g.fillStyle = color;
    g.fill();
    const w = 74;
    const k = f.hp / f.hpMax;
    g.fillStyle = alpha(INK, 0.9);
    g.fillRect(p.x - w / 2 - 3, y - 42, w + 6, 13);
    g.fillStyle = vigour(k);
    g.fillRect(p.x - w / 2, y - 39, w * k, 7);
    this.called(sign, p.x, y - 51, "center");
    const high = y - 82 - tall;
    this.notch.set(f.slot, high - 36 > roof(p.x, 36) ? [p.x, high] : [p.x + w / 2 + 42, y - 30]);
  }

  private beyond(
    f: Fighter,
    me: Fighter,
    bearing: number,
    color: string,
    vw: number,
    vh: number,
  ): void {
    const { b } = this;
    const { g } = b;
    const [x, y] = around(bearing, vw, vh);
    g.save();
    g.translate(x, y);
    g.rotate(Math.atan2(y - vh / 2, x - vw / 2));
    b.shape([
      [30, 0],
      [-6, -22],
      [2, 0],
      [-6, 22],
    ]);
    g.lineJoin = "round";
    g.lineWidth = 7;
    g.strokeStyle = alpha(INK, 0.9);
    g.stroke();
    g.lineJoin = "miter";
    g.fillStyle =
      f.team === me.team && f.hp / f.hpMax < 0.3 && this.frames % 30 < 15 ? ALERT : color;
    g.fill();
    g.restore();
  }

  private alarms(
    view: BattleView,
    index: number,
    me: Fighter,
    threats: readonly Threat[],
    heading: number,
    vw: number,
    vh: number,
  ): void {
    const fore: Threat[] = [];
    const rest: Threat[] = [];
    for (const t of threats) {
      const p = view.project(
        index,
        t.x,
        t.y + (t.kind === "melee" || t.kind === "lock" ? 9 : 0),
        t.z,
      );
      (p.front && Math.abs(p.x) < 0.94 && Math.abs(p.y) < 0.94 ? fore : rest).push(t);
    }
    const taken: number[] = [];
    for (const t of worst(rest)) {
      const way = Math.atan2(t.x - me.x, t.z - me.z) - heading;
      if (taken.some((a) => Math.cos(a - way) > SPLIT)) continue;
      taken.push(way);
      const [x, y] = around(way, vw, vh);
      this.arrow(t, x, y, Math.atan2(y - vh / 2, x - vw / 2));
    }
    for (const [slot, at] of this.notch) {
      const t = worst(fore.filter((q) => q.by === slot))[0];
      if (t) this.intent(t, at[0], at[1], slot === me.target);
    }
    this.ahead.draw(fore, this.frames, vw / 2, lane(vw) / 2);
  }

  private intent(t: Threat, x: number, y: number, marked: boolean): void {
    const { b } = this;
    if (t.kind === "lock" || (marked && t.kind === "shot")) return;
    badge(b, t.kind, x, y, 1.14 + 0.12 * Math.sin(this.frames * 0.6), hueOf(t));
  }

  private arrow(t: Threat, x: number, y: number, angle: number): void {
    const { b } = this;
    const { g } = b;
    g.save();
    g.translate(x, y);
    g.rotate(angle);
    if (t.kind === "lock") {
      g.translate(18, 0);
      for (const [w, c] of [
        [14, alpha(INK, 0.85)],
        [7, GOLD],
      ] as const) {
        g.lineWidth = w;
        g.strokeStyle = c;
        g.stroke(new Path2D(LOCK));
      }
      g.restore();
      return;
    }
    const k = (t.wait ? 0.8 : 1.05) + t.near * 0.4 + beatOf(t) * 0.1;
    const color = hueOf(t);
    g.scale(k, k);
    b.shape([
      [74, 0],
      [24, -50],
      [38, 0],
      [24, 50],
    ]);
    g.lineWidth = 8;
    g.lineJoin = "round";
    g.strokeStyle = alpha(INK, 0.9);
    g.stroke();
    g.lineJoin = "miter";
    g.fillStyle = color;
    g.fill();
    g.restore();
    badge(b, t.kind, x, y, 1.12, color);
  }

  chain(vw: number, vh: number): void {
    const { b } = this;
    const { g } = b;
    const c = this.tally.shown(this.last);
    if (!c) return;
    g.globalAlpha = Math.min(1, (LINGER - c.age) / 12);
    const pop = Math.max(0, 1 - c.age / 7);
    const size = TOTAL + pop * 12;
    const { left, roof, above, under } = this.ring;
    const y = Math.min(vh * 0.7, above - TOTAL > roof ? above : under);
    const long = b.wide(String(c.dmg), size) + (c.hits > 1 ? 66 : 0);
    const x = Math.min(vw - long - 60, Math.max(60, left ? this.ring.x - long : this.ring.x));
    b.rim(String(c.dmg), x, y, size, pop > 0.5 ? SALT : GOLD, "left", 11);
    if (c.hits > 1)
      b.rim(`×${c.hits}`, x + b.wide(String(c.dmg), size) + 12, y, 32, SALT, "left", 8);
    g.globalAlpha = 1;
  }
}
