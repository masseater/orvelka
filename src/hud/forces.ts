import { ALERT, BODY, BURST, INK, SALT, SEA, alpha, type Brush } from "#/lettering/index.ts";
import { ST, alive, spec, type Fighter, type World } from "#/sim/index.ts";
import { BURSTS, SYSTEM } from "#/tuning/index.ts";
import { plimsoll, vigour } from "./hull.ts";
import type { Box } from "./slate.ts";

const ORDER = ["ジユウ", "マエへ", "サガレ", "ネライ"];
const TOP = 20;
const BAR = 30;
const CORE = 92;
const CARD = 316;
const HIGH = 58;
const HOLD = 100;
const HAIL = 150;
const longOf = (vw: number): number => Math.min(470, vw * 0.29);
const edgeOf = (vw: number): number => CORE + longOf(vw) + 106;
const PITCH = HIGH + 8;
const DECK = TOP + BAR + 26;
const AHEAD = 156;
const SEAM = DECK - 5;
const FOOT = DECK + HIGH + 160;
const MARK = 24;
export const lane = (vw: number): number => (edgeOf(vw) - CARD - 36) * 2;

export function eaves(x: number, half: number, vw: number, foes: number): number {
  const off = Math.abs(x - vw / 2);
  const edge = edgeOf(vw);
  if (off + half > edge - CARD - 24 && off - half < edge)
    return DECK + (x < vw / 2 ? HIGH + 34 : foes * PITCH);
  return off < edge - CARD ? AHEAD : off - half < edge ? TOP + BAR + 6 : 0;
}

interface Beat {
  hp: number;
  ghost: number;
  hurt: number;
  told: number;
  call: number;
}

export class Forces {
  private readonly b: Brush;
  private readonly ghost: [number, number] = [SYSTEM.teamGauge, SYSTEM.teamGauge];
  private readonly beats = new Map<number, Beat>();
  private frames = 0;
  readonly said: Record<number, string> = {};

  constructor(b: Brush) {
    this.b = b;
  }

  tick(w: World, me: Fighter): void {
    this.frames++;
    for (const t of [0, 1] as const) this.ghost[t] += (w.gauge[t] - this.ghost[t]) * 0.045;
    for (const f of w.fighters) {
      let q = this.beats.get(f.slot);
      if (!q) this.beats.set(f.slot, (q = { hp: f.hp, ghost: f.hp, hurt: 0, told: 0, call: 0 }));
      if (f.hp > q.hp) q.ghost = f.hp;
      if (f.hp < q.hp) q.hurt = 1;
      q.hurt *= 0.88;
      q.hp = f.hp;
      q.told = Math.max(0, q.told - 1);
      q.call = Math.max(0, q.call - 1);
      if (!q.call) delete this.said[f.slot];
      if (q.ghost > f.hp && this.frames % 2 === 0) q.ghost = Math.max(f.hp, q.ghost - 6);
    }
    for (const e of w.events) {
      if (e.t !== "order") continue;
      for (const f of w.fighters) {
        if (f.team !== me.team || f === me) continue;
        const q = this.beats.get(f.slot)!;
        if (e.a === me.slot) q.told = HOLD;
        else if (e.a === f.slot) {
          q.call = HAIL;
          this.said[f.slot] = ORDER[f.order] ?? "";
        }
      }
    }
  }

  boxes(vw: number): Box[] {
    const [mid, out, inner] = [vw / 2, edgeOf(vw) + MARK, edgeOf(vw) - CARD - MARK];
    return [
      [mid - out, 0, mid + out, SEAM],
      [mid - CORE - 5, SEAM, mid + CORE + 5, DECK],
      [mid - out, SEAM, mid - inner, FOOT],
      [mid + inner, SEAM, mid + out, FOOT],
    ];
  }

  draw(
    w: World,
    me: Fighter,
    home: number,
    side: (team: number) => string,
    names: Record<number, string>,
    vw: number,
  ): void {
    const long = longOf(vw);
    const mark = w.fighters.find((f) => f.slot === me.target);
    ([home, 1 - home] as (0 | 1)[]).forEach((t, i) => {
      const dir = i ? 1 : -1;
      const next =
        t !== me.team
          ? mark?.team === t && alive(mark)
            ? mark
            : w.fighters
                .filter((f) => f.team === t && alive(f))
                .sort((a, z) => spec(z).cost - spec(a).cost)[0]
          : me;
      this.wing(
        w.gauge[t],
        this.ghost[t],
        next && alive(next) ? spec(next).cost : 0,
        side(t),
        vw / 2,
        long,
        dir,
      );
      w.fighters
        .filter((f) => f.team === t && f !== me)
        .forEach((f, n) => {
          const edge = vw / 2 + dir * edgeOf(vw);
          this.card(
            w,
            f,
            me,
            side(t),
            names[f.slot] ?? "",
            dir > 0 ? edge - CARD : edge,
            DECK + n * PITCH,
            dir,
          );
        });
    });
    this.clock(w, vw / 2);
  }

  private clock(w: World, mid: number): void {
    const { b } = this;
    const sec = Math.ceil(w.timeLeft / 60);
    const free = w.setup.training;
    const late = !free && sec <= 30;
    const beat = late && w.timeLeft % 60 > 40;
    b.area(
      [
        [mid - 96, 0],
        [mid + 96, 0],
        [mid + 78, 74],
        [mid - 78, 74],
      ],
      alpha(late ? (beat ? ALERT : INK) : INK, 0.9),
    );
    b.bolts(
      [
        [mid - 74, 14],
        [mid + 74, 14],
      ],
      alpha(SALT, 0.4),
      3,
    );
    b.text(
      free ? "∞" : String(sec),
      mid,
      60,
      60,
      late && !beat ? ALERT : SALT,
      "center",
      700,
      free ? BODY : "Orvelka",
    );
  }

  private wing(
    now: number,
    ghost: number,
    next: number,
    color: string,
    mid: number,
    long: number,
    dir: number,
  ): void {
    const { b } = this;
    const { g } = b;
    const whole = SYSTEM.teamGauge;
    const x0 = mid + dir * CORE;
    const at = (v: number, y: number): number =>
      x0 + dir * (long * (v / whole) + (1 - (y - TOP) / BAR) * 9);
    const strip = (a: number, z: number, tint: string, pad = 0): void =>
      b.area(
        [
          [at(a, TOP - pad) - dir * pad, TOP - pad],
          [at(z, TOP - pad) + dir * pad, TOP - pad],
          [at(z, TOP + BAR + pad) + dir * pad, TOP + BAR + pad],
          [at(a, TOP + BAR + pad) - dir * pad, TOP + BAR + pad],
        ],
        tint,
      );
    strip(0, whole, alpha(INK, 0.84), 5);
    if (ghost > now + 1) strip(now, ghost, SALT);
    if (now > 0) strip(0, now, color);
    if (next && now > 0) {
      const last = Math.max(0, now - next);
      g.save();
      b.shape([
        [at(last, TOP), TOP],
        [at(now, TOP), TOP],
        [at(now, TOP + BAR), TOP + BAR],
        [at(last, TOP + BAR), TOP + BAR],
      ]);
      g.clip();
      g.strokeStyle = alpha(INK, now <= next && this.frames % 40 < 20 ? 0.7 : 0.3);
      g.lineWidth = 4;
      g.beginPath();
      for (let q = -40; q < long + 40; q += 15) {
        g.moveTo(x0 + dir * q, TOP + BAR + 2);
        g.lineTo(x0 + dir * (q + 20), TOP - 2);
      }
      g.stroke();
      g.restore();
    }
    g.fillStyle = INK;
    for (let v = 1000; v < whole; v += 1000) {
      const h = v === whole / 2 ? BAR : BAR * 0.42;
      g.fillRect(at(v, TOP + BAR - h / 2) - 1.5, TOP + BAR - h, 3, h);
    }
    b.rim(
      String(now),
      at(whole, TOP) + dir * 16,
      TOP + 28,
      36,
      now <= next ? ALERT : SALT,
      dir < 0 ? "right" : "left",
      7,
    );
  }

  private card(
    w: World,
    f: Fighter,
    me: Fighter,
    color: string,
    name: string,
    x: number,
    y: number,
    dir: number,
  ): void {
    const { b } = this;
    const { g } = b;
    const m = spec(f);
    const beat = this.beats.get(f.slot);
    const live = alive(f);
    const locked = f.slot === me.target;
    const mate = f.team === me.team;
    const kind = BURSTS[f.burstType]!;
    const on = live && f.burstLeft > 0;
    const level = on
      ? Math.min(1, f.burstLeft / (f.burstLeft > kind.half ? kind.full : kind.half))
      : 0;
    const chip = 74;
    const flip = dir > 0;
    const body = flip ? x : x + chip;
    const wide = CARD - chip;
    const last = live && w.gauge[f.team as 0 | 1] <= m.cost;
    const word = !last ? "" : f.standLeft > 0 ? "ハイスイ" : "ラスト";
    const tip = 12;
    b.shape(
      flip
        ? [
            [x, y],
            [x + CARD, y],
            [x + CARD, y + HIGH],
            [x, y + HIGH],
            [x + tip, y + HIGH / 2],
          ]
        : [
            [x, y],
            [x + CARD, y],
            [x + CARD - tip, y + HIGH / 2],
            [x + CARD, y + HIGH],
            [x, y + HIGH],
          ],
    );
    g.fillStyle = alpha(INK, live ? 0.84 : 0.6);
    g.fill();
    g.save();
    g.clip();
    if (on) {
      g.fillStyle = BURST[f.burstType]!;
      g.fillRect(body, y, wide * level, HIGH);
    }
    g.fillStyle = alpha(color, live ? 1 : 0.4);
    g.fillRect(flip ? x + CARD - chip : x, y, chip, HIGH);
    g.restore();
    const cx = (flip ? x + CARD - chip : x) + chip / 2;
    const flash = last && this.frames % 40 < 20;
    if (flash) {
      g.fillStyle = INK;
      g.fillRect(cx - chip / 2, y, chip, HIGH);
    }
    b.text(String(m.cost), cx, y + 29, 26, flash ? color : INK, "center");
    b.text(
      word || (name ? "" : kind.name),
      cx,
      y + 50,
      word ? 17 : 18,
      flash ? color : INK,
      "center",
      800,
      word ? "Orvelka" : BODY,
    );
    const left = body + (flip ? 24 : 14);
    const right = body + wide - (flip ? 12 : 24);
    const shake = beat && beat.hurt > 0.1 ? Math.sin(this.frames * 2.4) * beat.hurt * 5 : 0;
    const write = (ink: string, soft: string, hot: string): void => {
      const room = right - left - 84;
      if (name) {
        b.fit(name, left, y + 21, 16, room, ink);
        b.fit(m.kana, left, y + 40, 15, room, soft);
      } else b.fit(m.kana, left, y + 30, 19, room, ink);
      if (live) b.text(String(f.hp), right + shake, y + 37, 40, hot, "right");
      else
        b.text(
          `アト${Math.max(1, Math.ceil((f.stateLength - f.stateFrame) / 60))}`,
          right,
          y + 36,
          30,
          SALT,
          "right",
        );
    };
    const k = f.hp / f.hpMax;
    if (on) {
      b.part(body, y, wide * level, HIGH, () => write(INK, alpha(INK, 0.7), INK));
      b.part(body + wide * level, y, wide, HIGH, () => write(SALT, alpha(SALT, 0.7), vigour(k)));
    } else write(live ? SALT : alpha(SALT, 0.6), alpha(SALT, 0.7), vigour(k));
    const bw = right - left;
    g.fillStyle = alpha(on ? INK : SALT, 0.24);
    g.fillRect(left, y + HIGH - 13, bw, 7);
    if (live) {
      g.fillStyle = ALERT;
      g.fillRect(left, y + HIGH - 13, bw * ((beat?.ghost ?? f.hp) / f.hpMax), 7);
      g.fillStyle = on ? INK : vigour(k);
      g.fillRect(left, y + HIGH - 13, bw * k, 7);
    }
    if (locked) {
      g.fillStyle = SALT;
      b.area(
        flip
          ? [
              [x - 20, y + HIGH / 2 - 12],
              [x - 4, y + HIGH / 2],
              [x - 20, y + HIGH / 2 + 12],
            ]
          : [
              [x + CARD + 20, y + HIGH / 2 - 12],
              [x + CARD + 4, y + HIGH / 2],
              [x + CARD + 20, y + HIGH / 2 + 12],
            ],
        SALT,
      );
      g.fillRect(x + (flip ? 0 : 0), y - 4, CARD, 4);
      g.fillRect(x, y + HIGH, CARD, 4);
    }
    if (mate) this.mate(f, me, x, y + HIGH + 6, color, beat?.told ?? 0, beat?.call ?? 0);
  }

  private mate(
    f: Fighter,
    me: Fighter,
    x: number,
    y: number,
    color: string,
    told: number,
    call: number,
  ): void {
    const { b } = this;
    const { g } = b;
    const live = alive(f);
    const tint = BURST[f.burstType]!;
    const w = CARD - 74;
    const at = x + 74;
    g.fillStyle = alpha(INK, 0.8);
    g.fillRect(at, y - 6, w - 6, 34);
    const line = (y0: number, h: number, k: number, c: string): void => {
      g.fillStyle = alpha(SALT, 0.2);
      g.fillRect(at + 14, y0, w - 74, h);
      g.fillStyle = c;
      g.fillRect(at + 14, y0, (w - 74) * k, h);
    };
    line(y + 6, 8, live ? f.boost / SYSTEM.boostMax : 0, SEA);
    if (f.state === ST.down || f.state === ST.knock) b.text("ダウン", at + 14, y + 16, 18, ALERT);
    plimsoll(
      b,
      at + w - 30,
      y + 10,
      13,
      f.burstLeft > 0 ? 1 : f.ex / 100,
      tint,
      SALT,
      INK,
      BURSTS[f.burstType]!.name,
    );
    const top = y + 34;
    if (call) this.pennant(this.said[f.slot] ?? "", at, top, color, HAIL - call, call, true);
    if (told)
      this.pennant(
        `→ ${ORDER[me.order] ?? ""}`,
        at,
        top + (call ? 58 : 0),
        color,
        HOLD - told,
        told,
        false,
      );
  }

  private pennant(
    word: string,
    x: number,
    y: number,
    color: string,
    age: number,
    left: number,
    loud: boolean,
  ): void {
    const { b } = this;
    const { g } = b;
    const size = loud ? 34 : 25;
    const h = loud ? 50 : 36;
    const out = Math.min(1, age / 7);
    const w = (b.wide(word, size) + 44) * out;
    const flash = loud && age < 24 && age % 8 < 4;
    g.save();
    g.globalAlpha = Math.min(1, left / 12);
    g.fillStyle = color;
    for (const q of [20, w - 40]) g.fillRect(x + q, y - 6, 5, 8);
    b.shape([
      [x, y],
      [x + w, y],
      [x + w - 14, y + h / 2],
      [x + w, y + h],
      [x, y + h],
    ]);
    g.fillStyle = flash ? SALT : loud ? color : alpha(INK, 0.86);
    g.fill();
    if (!loud) {
      g.fillStyle = color;
      g.fillRect(x, y, 5, h);
    }
    g.clip();
    b.text(word, x + 16, y + h / 2 + size * 0.36, size, loud ? INK : color);
    g.restore();
  }
}
