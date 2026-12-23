import { dashCost } from "../sim/fighter.ts";
import { ST, type Fighter, type Shot, type World, actionsOf, alive, allyOf, bySlot, spec } from "../sim/state.ts";
import { canHaul, lineSpan, savable } from "../sim/line.ts";
import { lockState } from "../sim/shots.ts";
import { segmentHit } from "../sim/stage.ts";
import { BURSTS, SYSTEM } from "../tuning.ts";
import type { BattleView } from "../view/battle.ts";
import { BODY, BURST, GOLD, INK, ROSE, SALT, SEA, SIDE, alpha } from "./palette.ts";

const ORDER = ["ジユウ", "マエへ", "サガレ", "ネライ"];
const SLOT_LABEL = ["A", "A", "A+B", "A+B", "A+C", "B+C", "A長", "B長"];

type Kind = "shot" | "laser" | "missile" | "melee" | "mine" | "lock" | "line";
export interface Threat {
  kind: Kind;
  x: number;
  z: number;
  y: number;
  near: number;
  key: string;
}

export function threatsTo(w: World, me: Fighter): Threat[] {
  const out: Threat[] = [];
  if (!alive(me)) return out;
  const from = (s: Shot): Fighter | undefined => bySlot(w, s.owner);
  for (const s of w.shots) {
    if (s.team === me.team || s.spec.kind === "wall" || s.spec.kind === "drone") continue;
    const d = Math.hypot(s.x - me.x, s.y - me.y, s.z - me.z);
    if (s.spec.kind === "mine") {
      if (d < 26) out.push({ kind: "mine", x: s.x, y: s.y, z: s.z, near: 1 - d / 40, key: `m${s.id}` });
      continue;
    }
    if (s.spec.kind === "laser") {
      if (s.target === me.slot) out.push({ kind: "laser", x: s.x, y: s.y, z: s.z, near: 0.9, key: `l${s.id}` });
      continue;
    }
    if (s.target !== me.slot) continue;
    const closing = (me.x - s.x) * s.vx + (me.z - s.z) * s.vz;
    if (closing <= 0) continue;
    const o = from(s);
    out.push({ kind: s.spec.look === "missile" ? "missile" : "shot", x: s.x, y: s.y, z: s.z, near: Math.max(0, 1 - d / 190), key: `s${o?.slot ?? 9}${s.source}` });
  }
  const rival = (1 - me.team) as 0 | 1;
  const span = w.lines[rival].taut ? lineSpan(w, rival) : null;
  if (span) {
    const { a, b } = span;
    const ux = b.x - a.x;
    const uz = b.z - a.z;
    const t = Math.min(0.95, Math.max(0.05, ((me.x - a.x) * ux + (me.z - a.z) * uz) / Math.max(1, ux * ux + uz * uz)));
    const at = { x: a.x + ux * t, y: a.y + (b.y - a.y) * t + SYSTEM.body.center, z: a.z + uz * t };
    const d = Math.hypot(at.x - me.x, at.z - me.z);
    if (d < 58) out.push({ kind: "line", ...at, near: 1 - d / 70, key: "line" });
  }
  for (const f of w.fighters) {
    if (f.team === me.team || !alive(f) || f.target !== me.slot) continue;
    const d = Math.hypot(f.x - me.x, f.y - me.y, f.z - me.z);
    const rushing = f.st === ST.act && (f.mk !== "" || f.act?.weapon === "melee");
    if (rushing && d < 95) out.push({ kind: "melee", x: f.x, y: f.y, z: f.z, near: 1 - d / 120, key: `b${f.slot}` });
    else if (f.st === ST.act && f.act && f.act.weapon === "shot" && f.af < f.act.start && f.act.start >= 20) out.push({ kind: "laser", x: f.x, y: f.y, z: f.z, near: 0.6, key: `c${f.slot}` });
    else if (lockState(w, f).red) out.push({ kind: "lock", x: f.x, y: f.y, z: f.z, near: 0, key: `k${f.slot}` });
  }
  return out;
}

interface Notice {
  text: string;
  sub: string;
  color: string;
  age: number;
  life: number;
}

export interface HudOptions {
  threats: boolean;
  names: boolean;
}

export class Hud {
  private g: CanvasRenderingContext2D;
  private notices: Notice[] = [];
  private combo = { hits: 0, dmg: 0, age: 999, burst: 0 };
  private shownHp = 0;
  private hpGhost = 0;
  private hurt = 0;
  private lockAge = 0;
  private ring = { x: 0, y: 0, left: false };
  private taught: Record<string, number> = {};
  private mateDanger = false;
  private mateBoost = 1;
  private pullGlow = 0;
  private coil = 0;
  private lastTarget = -1;
  private frames = 0;
  private gaugeGhost: [number, number] = [6000, 6000];
  threats: Threat[] = [];
  hint = "";
  lineKey = "";

  constructor(readonly canvas: HTMLCanvasElement, readonly slot: number, private index: number) {
    this.g = canvas.getContext("2d")!;
  }

  notice(text: string, sub: string, color: string, life = 90): void {
    const same = this.notices.findIndex((n) => n.text === text);
    if (same >= 0) {
      this.notices[same]!.age = Math.min(this.notices[same]!.age, 10);
      return;
    }
    this.notices.push({ text, sub, color, age: 0, life });
    if (this.notices.length > 3) this.notices.shift();
  }

  tick(w: World): void {
    const me = bySlot(w, this.slot)!;
    this.frames++;
    this.combo.age++;
    this.lockAge++;
    this.hurt *= 0.88;
    if (me.target !== this.lastTarget) {
      this.lastTarget = me.target;
      this.lockAge = 0;
    }
    if (me.hp > this.shownHp) this.hpGhost = me.hp;
    this.shownHp = me.hp;
    if (this.hpGhost > me.hp && this.frames % 2 === 0) this.hpGhost = Math.max(me.hp, this.hpGhost - 6);
    for (const t of [0, 1] as const) this.gaugeGhost[t] += (w.gauge[t] - this.gaugeGhost[t]) * 0.045;
    this.threats = threatsTo(w, me);
    for (const e of w.events) {
      if (e.t === "hit" && e.b === this.slot) {
        if (this.combo.age > 110) this.combo = { hits: 0, dmg: 0, age: 0, burst: 0 };
        this.combo.hits++;
        this.combo.dmg += e.v;
        this.combo.age = 0;
      }
      if (e.t === "hit" && e.a === this.slot) this.hurt = 1;
      if (e.t === "kill") {
        const v = bySlot(w, e.a)!;
        if (v.team !== me.team) this.notice("ゲキハ", `${spec(v).name}  -${e.v}`, SIDE[me.team]!, 110);
        else if (v !== me) this.notice("アイカタ ダウン", `-${e.v}`, ROSE, 100);
      }
      if (e.t === "splice" && bySlot(w, e.a)?.team === me.team) this.notice("ツギナワ", this.lesson("splice", "相方の追撃で威力が戻る"), SEA, 70);
      if (e.t === "haul" && e.a === this.slot) this.notice("ヒイタ", this.lesson("haul", "相方の着地を消した。次の自分の着地は重い"), GOLD, 60);
      if (e.t === "haul" && e.b === this.slot) this.notice("ヒカレタ", this.lesson("hauled", "空中で動ける。もう一度着地を選べる"), GOLD, 60);
      if (e.t === "snap") {
        const ours = bySlot(w, e.a)?.team === me.team;
        this.notice(ours ? "キラレタ" : "キッタ", ours ? this.lesson("snapped", "綱に弾が当たると切れて、相方が落ちる") : this.lesson("cut", "落ちた相手は動けない"), ours ? ROSE : GOLD, 80);
      }
      if (e.t === "trip" && e.b === this.slot) this.notice("カカッタ", this.lesson("trip", "敵の綱。ステップで通り抜けられる"), ROSE, 70);
      if (e.t === "trip" && bySlot(w, e.a)?.team === me.team) this.notice("カケタ", "", SEA, 60);
      if (e.t === "deflect" && e.a === this.slot) this.notice("ハジイタ", "", SEA, 40);
      if (e.t === "burst" && e.a === this.slot) this.notice(BURSTS[me.burstType]!.reading, "", BURST[me.burstType]!, 70);
    }
    const mate = allyOf(w, me);
    const pull = !!mate && canHaul(w, me);
    this.mateDanger = pull && threatsTo(w, mate).some((t) => t.kind !== "lock" && t.kind !== "line" && t.near > 0.2);
    this.pullGlow += ((pull ? 1 : 0) - this.pullGlow) * (pull ? 0.5 : 0.14);
    if (mate) this.mateBoost += (mate.boost / SYSTEM.boostMax - this.mateBoost) * 0.4;
    const line = w.lines[me.team as 0 | 1];
    this.coil += line.haul >= 0 ? 0.5 : line.taut ? 0.05 : line.cool ? -0.03 : 0;
    for (const n of this.notices) n.age++;
    this.notices = this.notices.filter((n) => n.age < n.life);
  }

  private lesson(key: string, text: string): string {
    this.taught[key] = (this.taught[key] ?? 0) + 1;
    return this.taught[key]! <= 2 ? text : "";
  }

  private text(s: string, x: number, y: number, size: number, color: string, align: CanvasTextAlign = "left", weight = 700, family = "Orvelka"): void {
    const g = this.g;
    g.font = `${weight} ${size}px ${family}`;
    g.textAlign = align;
    g.fillStyle = color;
    g.fillText(s, x, y);
  }

  private plate(x: number, y: number, w: number, h: number, color: string, skew = 0.22): void {
    const g = this.g;
    const k = h * skew;
    g.beginPath();
    g.moveTo(x + k, y);
    g.lineTo(x + w + k, y);
    g.lineTo(x + w - k, y + h);
    g.lineTo(x - k, y + h);
    g.closePath();
    g.fillStyle = color;
    g.fill();
  }

  draw(w: World, view: BattleView): void {
    const c = this.canvas;
    const g = this.g;
    const W = c.width;
    const H = c.height;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, W, H);
    const s = Math.min(H / 1080, W / 1380);
    g.scale(s, s);
    const vw = W / s;
    const vh = H / s;
    const me = bySlot(w, this.slot)!;
    g.textBaseline = "alphabetic";
    g.lineJoin = "miter";
    this.markers(w, view, me, vw, vh);
    this.gauges(w, me, vw);
    this.condition(me, vh);
    this.weapons(me, vw, vh);
    if (alive(me)) this.boost(me, vw, vh);
    this.tether(w, me, vw, vh);
    this.comboBox(vw, vh);
    this.messages(vw, vh);
    if (me.st === ST.dead && !w.over) {
      this.plate(vw / 2 - 150, vh * 0.52, 300, 58, alpha(INK, 0.86));
      this.text("サイシュツゲキ", vw / 2, vh * 0.52 + 40, 30, SALT, "center");
      g.fillStyle = GOLD;
      g.fillRect(vw / 2 - 150, vh * 0.52 + 62, 300 * Math.min(1, me.sf / Math.max(1, me.sd)), 5);
    }
  }

  private gauges(w: World, me: Fighter, vw: number): void {
    const g = this.g;
    const mid = vw / 2;
    const y = 30;
    const L = Math.min(470, vw * 0.3);
    const mine = me.team as 0 | 1;
    const teams = [mine, (1 - mine) as 0 | 1] as const;
    teams.forEach((t, i) => {
      const dir = i === 0 ? -1 : 1;
      const x0 = mid + dir * 82;
      const k = w.gauge[t] / SYSTEM.teamGauge;
      const ghost = this.gaugeGhost[t] / SYSTEM.teamGauge;
      const bar = (a: number, b: number, color: string, h = 24): void => {
        g.beginPath();
        g.moveTo(x0 + dir * L * a, y);
        g.lineTo(x0 + dir * L * b, y);
        g.lineTo(x0 + dir * (L * b - 12), y + h);
        g.lineTo(x0 + dir * (L * a - 12), y + h);
        g.closePath();
        g.fillStyle = color;
        g.fill();
      };
      bar(-0.006, 1.006, alpha(INK, 0.8), 30);
      bar(0, ghost, SALT);
      bar(0, k, SIDE[t]!);
      const f = w.fighters.filter((q) => q.team === t && alive(q));
      const next = Math.max(0, ...f.map((q) => spec(q).cost));
      if (next && k > 0) {
        g.save();
        g.beginPath();
        g.rect(Math.min(x0 + dir * L * k, x0 + dir * L * Math.max(0, k - next / SYSTEM.teamGauge)), y, L * Math.min(k, next / SYSTEM.teamGauge), 24);
        g.clip();
        g.strokeStyle = alpha(INK, 0.34);
        g.lineWidth = 3;
        for (let q = 0; q < L * 1.2; q += 11) {
          g.beginPath();
          g.moveTo(x0 + dir * q, y + 26);
          g.lineTo(x0 + dir * (q + 12), y - 2);
          g.stroke();
        }
        g.restore();
      }
      g.fillStyle = alpha(INK, 0.85);
      for (let q = 1; q < 6; q++) g.fillRect(x0 + dir * ((L * q) / 6 - 6) - 1, y + (q === 3 ? 6 : 14), 2.4, q === 3 ? 20 : 12);
      this.text(String(w.gauge[t]), x0 + dir * L, y + 58, 26, SALT, i === 0 ? "left" : "right");
      const list = w.fighters.filter((q) => q.team === t && q !== me);
      list.forEach((q, n) => {
        const pw = 236;
        const px = i === 0 ? 34 : vw - 34 - pw;
        const py = 96 + n * 52;
        const locked = q.slot === me.target;
        this.plate(px, py, pw, 42, alpha(INK, 0.76), 0.12);
        g.fillStyle = SIDE[t]!;
        g.fillRect(i === 0 ? px - 7 : px + pw + 1, py, 6, 42);
        this.text(spec(q).name, px + 12, py + 27, 19, locked ? GOLD : SALT, "left", 700);
        const dead = !alive(q);
        this.text(dead ? "--" : String(q.hp), px + pw - 10, py + 30, 27, q.hp / q.hpMax < 0.3 ? ROSE : SALT, "right");
        g.fillStyle = alpha(SALT, 0.22);
        g.fillRect(px + 12, py + 34, pw - 24, 3);
        g.fillStyle = q.burstLeft > 0 ? BURST[q.burstType]! : SALT;
        g.fillRect(px + 12, py + 34, (pw - 24) * (dead ? 0 : q.hp / q.hpMax), 3);
      });
      if (i === 0 && allyOf(w, me)) this.text(`シジ ${ORDER[me.order] ?? ""}`, 38, 96 + list.length * 52 + 30, 24, SALT);
    });
    const sec = Math.ceil(w.timeLeft / 60);
    this.plate(mid - 66, y - 10, 132, 56, alpha(INK, 0.88), 0.14);
    this.text(w.setup.training ? "∞" : String(sec), mid, y + 34, 46, sec <= 30 && !w.setup.training ? ROSE : SALT, "center", 700, w.setup.training ? BODY : "Orvelka");
  }

  private condition(me: Fighter, vh: number): void {
    const g = this.g;
    const x = 44;
    const y = vh - 60;
    const m = spec(me);
    const k = me.hp / me.hpMax;
    const shake = this.hurt > 0.1 ? Math.sin(this.frames * 2.4) * this.hurt * 6 : 0;
    this.plate(x - 8, y - 92, 322, 122, alpha(INK, 0.78), 0.1);
    g.fillStyle = SIDE[me.team]!;
    g.fillRect(x - 26, y - 92, 7, 122);
    const color = k < 0.25 ? ROSE : k < 0.5 ? GOLD : SALT;
    this.text(String(me.hp), x + 4 + shake, y - 18, 84, color);
    this.text(m.name, x + 206, y - 60, 20, SALT);
    this.text(String(m.cost), x + 206, y - 34, 26, GOLD);
    if (m.modes.length > 1 && (me.mode || m.actions.main.length > 1)) this.text(m.modes[me.mode]!.name, x + 206, y - 14, 15, SEA, "left", 700, BODY);
    g.fillStyle = alpha(SALT, 0.2);
    g.fillRect(x + 4, y - 8, 292, 6);
    g.fillStyle = ROSE;
    g.fillRect(x + 4, y - 8, 292 * (this.hpGhost / me.hpMax), 6);
    g.fillStyle = color;
    g.fillRect(x + 4, y - 8, 292 * k, 6);
    const b = BURSTS[me.burstType]!;
    const tint = BURST[me.burstType]!;
    const bw = 262;
    const on = me.burstLeft > 0;
    const total = on ? Math.max(1, me.burstLeft > b.half ? b.full : b.half) : 100;
    const fill = on ? me.burstLeft / total : me.ex / 100;
    const ready = !on && me.ex >= 50;
    const blink = ready && this.frames % 40 < 20;
    this.text(b.name, x + 14, y + 23, 22, tint, "center", 800, BODY);
    g.fillStyle = alpha(SALT, 0.18);
    g.fillRect(x + 34, y + 6, bw, 16);
    g.fillStyle = blink ? SALT : tint;
    g.fillRect(x + 34, y + 6, bw * fill, 16);
    g.fillStyle = INK;
    if (!on) g.fillRect(x + 34 + bw / 2 - 1.5, y + 6, 3, 16);
    if (ready || on) this.text(on ? "カクセイ" : me.ex >= 100 ? "マンタン" : "ハンブン", x + 34 + bw - 6, y + 20, 14, INK, "right");
  }

  private veil = 0;
  private covered = false;
  private crossed = false;
  private dim = 1;

  private weapons(me: Fighter, vw: number, vh: number): void {
    const g = this.g;
    this.veil += ((this.covered ? 1 : 0) - this.veil) * 0.2;
    const thin = 1 - this.veil * 0.78;
    const list = actionsOf(spec(me));
    const alt = me.mode === 1 && spec(me).actions.main.length > 1;
    const rows = [alt ? 1 : 0, alt ? 3 : 2, 4, 5, 6, 7].filter((i) => list[i]).reverse();
    const rw = 214;
    const rh = 42;
    const x = vw - rw - 34;
    let y = vh - 30 - rows.length * (rh + 5);
    for (const i of rows) {
      const a = list[i]!;
      const has = !a.ammo || me.ammo[i]! >= (a.ammo.use ?? 1);
      this.plate(x, y, rw, rh, alpha(INK, (has ? 0.56 : 0.4) * thin), 0.12);
      this.text(SLOT_LABEL[i]!, x + 9, y + 28, 18, has ? GOLD : alpha(SALT, 0.45), "left", 700, i > 5 ? BODY : "Orvelka");
      this.text(a.label, x + 55, y + 28, 18, alpha(SALT, (has ? 1 : 0.45) * thin), "left", 700, BODY);
      if (a.ammo) {
        this.text(String(me.ammo[i]), x + rw - 6, y + 33, 32, has ? SALT : ROSE, "right");
        const load = me.ammo[i]! >= a.ammo.max ? 1 : me.reload[i]! / a.ammo.reload;
        g.fillStyle = alpha(SALT, 0.16);
        g.fillRect(x + 4, y + rh - 5, rw - 8, 4);
        g.fillStyle = has ? alpha(SALT, load >= 1 ? 0.5 : 0.8) : ROSE;
        g.fillRect(x + 4, y + rh - 5, (rw - 8) * Math.min(1, load), 4);
      } else if (i >= 6) {
        const need = i === 6 ? spec(me).charge.shot : spec(me).charge.melee;
        const hold = i === 6 ? me.input.shotHold : me.input.meleeHold;
        const k = Math.min(1, hold / need);
        g.fillStyle = k >= 1 ? (this.frames % 10 < 5 ? SALT : GOLD) : GOLD;
        g.fillRect(x + 4, y + rh - 5, (rw - 8) * k, 4);
      }
      y += rh + 5;
    }
  }

  private boost(me: Fighter, vw: number, vh: number): void {
    const g = this.g;
    this.dim += ((this.crossed ? 0.45 : 1) - this.dim) * 0.2;
    g.globalAlpha = this.dim;
    const x = vw / 2 - Math.min(316, vw * 0.24) - 15;
    const y0 = vh * 0.6;
    const h = vh * 0.28;
    const k = me.boost / SYSTEM.boostMax;
    const cost = dashCost(me) / SYSTEM.boostMax;
    const lean = -26;
    const at = (t: number): [number, number] => [x + lean * (1 - (1 - t) ** 2), y0 + h * (1 - t)];
    const strip = (a: number, b: number, w: number, color: string): void => {
      g.beginPath();
      const n = 14;
      for (let i = 0; i <= n; i++) {
        const [px, py] = at(a + ((b - a) * i) / n);
        if (i) g.lineTo(px, py);
        else g.moveTo(px, py);
      }
      for (let i = n; i >= 0; i--) {
        const [px, py] = at(a + ((b - a) * i) / n);
        g.lineTo(px + w, py - 4);
      }
      g.closePath();
      g.fillStyle = color;
      g.fill();
    };
    const empty = me.boost <= 0;
    strip(-0.015, 1.015, 21, alpha(empty && this.frames % 12 < 6 ? ROSE : INK, 0.72));
    const color = me.burstLeft > 0 ? BURST[me.burstType]! : k < 0.14 ? ROSE : k < 0.4 ? GOLD : SEA;
    if (k > 0) strip(0, k, 15, color);
    g.strokeStyle = SALT;
    for (let i = 1; i * cost < 0.995; i++) {
      const [px, py] = at(i * cost);
      g.lineWidth = 2.4;
      g.globalAlpha = (i * cost <= k ? 0.95 : 0.4) * this.dim;
      g.beginPath();
      g.moveTo(px - 1, py);
      g.lineTo(px + 22, py - 4);
      g.stroke();
    }
    g.globalAlpha = this.dim;
    const left = Math.floor(k / cost + 0.02);
    const [tx, ty] = at(Math.max(0.02, k));
    if (empty) this.text("カラ", x - 10, y0 + h - 2, 28, ROSE, "right");
    else {
      g.lineWidth = 5;
      g.strokeStyle = alpha(INK, 0.75);
      g.font = "700 30px Orvelka";
      g.textAlign = "right";
      g.strokeText(String(left), tx - 10, ty + 8);
      this.text(String(left), tx - 10, ty + 8, 30, color, "right");
    }
    g.globalAlpha = 1;
  }

  private tether(w: World, me: Fighter, vw: number, vh: number): void {
    const mate = allyOf(w, me);
    if (!mate || w.setup.noLine) return;
    const g = this.g;
    const line = w.lines[me.team as 0 | 1];
    const x = vw / 2 + Math.min(316, vw * 0.24) + 15;
    const y0 = vh * 0.64;
    const h = vh * 0.24;
    const at = (t: number): [number, number] => [x + 22 * (1 - (1 - t) ** 2), y0 + h * (1 - t)];
    const strip = (a: number, b: number, wide: number, color: string): void => {
      g.beginPath();
      for (let i = 0; i <= 12; i++) {
        const [px, py] = at(a + ((b - a) * i) / 12);
        if (i) g.lineTo(px, py);
        else g.moveTo(px, py);
      }
      for (let i = 12; i >= 0; i--) {
        const [px, py] = at(a + ((b - a) * i) / 12);
        g.lineTo(px - wide, py - 3);
      }
      g.closePath();
      g.fillStyle = color;
      g.fill();
    };
    const up = alive(mate);
    const pull = up && canHaul(w, me);
    const fall = up && savable(mate);
    const flash = this.frames % (this.mateDanger ? 6 : 12) < (this.mateDanger ? 3 : 7);
    const hot = this.mateDanger ? ROSE : GOLD;
    strip(-0.02, 1.02, 13, alpha(INK, 0.7));
    const k = up ? this.mateBoost : 0;
    if (k > 0.01) strip(0, k, 8, fall ? hot : k < 0.25 ? GOLD : alpha(SIDE[me.team]!, 0.9));
    const [tx, ty] = at(1);
    g.fillStyle = SIDE[me.team]!;
    g.beginPath();
    g.moveTo(tx - 16, ty - 20);
    g.lineTo(tx + 4, ty - 20);
    g.lineTo(tx - 6, ty - 8);
    g.closePath();
    g.fill();
    const [cx, cy] = [x - 6, y0 + h + 34];
    const spare = line.cool > 0 ? 1 - line.cool / Math.max(1, line.coolMax) : line.taut ? 1 - line.taut / SYSTEM.line.tautMax : 1;
    const ready = line.cool === 0;
    const tint = line.haul >= 0 || line.taut ? GOLD : ready ? SALT : alpha(SALT, 0.5);
    g.beginPath();
    g.arc(cx, cy, 25, 0, 7);
    g.fillStyle = alpha(INK, 0.78);
    g.fill();
    g.save();
    g.translate(cx, cy);
    g.rotate(this.coil);
    g.lineCap = "round";
    for (const [r, a, b] of [[8, 0.4, 5.6], [13.5, 2.2, 7.6], [19, 0, 5]] as const) {
      const cut = a + (b - a) * (ready ? 1 : Math.min(1, spare * 1.05));
      g.lineWidth = 3.4;
      g.strokeStyle = alpha(SALT, 0.16);
      g.beginPath();
      g.arc(0, 0, r, a, b);
      g.stroke();
      g.strokeStyle = tint;
      g.beginPath();
      g.arc(0, 0, r, a, cut);
      g.stroke();
    }
    g.lineCap = "butt";
    g.restore();
    if (line.cool > 0) this.text(String(Math.ceil(line.cool / 60)), cx + 34, cy + 9, 24, alpha(SALT, 0.75));
    else if (line.taut) this.text("ハリ", cx + 34, cy + 9, 24, GOLD);
    if (this.pullGlow > 0.05) {
      g.globalAlpha = Math.min(1, this.pullGlow * 1.4) * (pull && !flash ? 0.72 : 1);
      this.plate(cx + 30, cy - 22, this.lineKey ? 152 : 104, 40, hot, 0.16);
      this.text(this.mateDanger ? "ヒケ!" : "ヒケル", cx + 42, cy + 9, 28, this.mateDanger ? SALT : INK);
      if (this.lineKey) this.text(this.lineKey, cx + 168, cy + 7, 20, this.mateDanger ? SALT : INK, "center", 800, BODY);
      g.globalAlpha = 1;
    }
  }

  private mateMark(x: number, y: number, inside: boolean, angle: number, me: Fighter, mate: Fighter): void {
    const g = this.g;
    const hot = this.mateDanger ? ROSE : GOLD;
    const glow = this.pullGlow;
    if (glow > 0.05) {
      const r = 26 + (1 - glow) * 30 + Math.sin(this.frames * 0.5) * 2;
      g.globalAlpha = Math.min(1, glow * 1.3);
      for (const [wide, c] of [[8, alpha(INK, 0.6)], [4, hot]] as const) {
        g.lineWidth = wide;
        g.strokeStyle = c;
        g.beginPath();
        g.arc(x, y, r, 0, 7);
        g.stroke();
      }
      g.lineWidth = 6;
      g.strokeStyle = alpha(INK, 0.85);
      g.font = "700 24px Orvelka";
      g.textAlign = "center";
      const word = this.mateDanger ? "ヒケ!" : "ヒケル";
      g.strokeText(word, x, y - r - 9);
      this.text(word, x, y - r - 9, 24, hot, "center");
      g.globalAlpha = 1;
    }
    if (inside) return;
    const color = mate.hp / mate.hpMax < 0.3 ? ROSE : SIDE[me.team]!;
    g.save();
    g.translate(x, y);
    g.rotate(angle);
    g.beginPath();
    g.moveTo(17, 0);
    g.lineTo(-8, -12);
    g.lineTo(-2, 0);
    g.lineTo(-8, 12);
    g.closePath();
    g.lineWidth = 5;
    g.strokeStyle = alpha(INK, 0.8);
    g.stroke();
    g.fillStyle = color;
    g.fill();
    g.restore();
  }

  private shackle(x: number, y: number, r: number, red: boolean, color: string, spin: number): void {
    const g = this.g;
    g.save();
    g.translate(x, y);
    for (const [w, col] of [[9, alpha(INK, 0.55)], [6, alpha(SALT, 0.9)], [3.4, color]] as const) {
      g.lineWidth = w;
      g.strokeStyle = col;
      for (let i = 0; i < 2; i++) {
        g.save();
        g.rotate(spin + i * Math.PI);
        g.beginPath();
        g.arc(0, 0, r, red ? -0.98 : -0.7, red ? 0.98 : 0.7);
        g.stroke();
        g.beginPath();
        const e = red ? 0.98 : 0.7;
        g.moveTo(r * Math.cos(e), r * Math.sin(e));
        g.lineTo(r * Math.cos(e) * 0.86, r * Math.sin(e) * 1.16);
        g.stroke();
        g.restore();
      }
    }
    g.restore();
  }

  private markers(w: World, view: BattleView, me: Fighter, vw: number, vh: number): void {
    const g = this.g;
    const spot = (f: Fighter, up: number): { x: number; y: number; front: boolean } => {
      const act = view.actors.find((q) => q.slot === f.slot)!;
      const p = view.project(this.index, act.at.x, act.at.y + up, act.at.z);
      return { x: (p.x * 0.5 + 0.5) * vw, y: (0.5 - p.y * 0.5) * vh, front: p.front };
    };
    const cam = view.viewers[this.index]!.follow;
    this.covered = w.fighters.some((f) => {
      if (f.team === me.team || !alive(f)) return false;
      const p = spot(f, 9);
      return p.front && p.x > vw - 300 && p.x < vw + 40 && p.y > vh - 390;
    });
    const bar = vw / 2 - Math.min(316, vw * 0.24) - 14;
    this.crossed = w.fighters.some((f) => {
      if (f === me || !alive(f)) return false;
      const p = spot(f, 9);
      return p.front && Math.abs(p.x - bar) < 70 && p.y > vh * 0.52 && p.y < vh * 0.94;
    });
    for (const f of w.fighters) {
      if (f === me || !alive(f)) continue;
      const p = spot(f, 21.5);
      const color = SIDE[f.team]!;
      if (f.slot === me.target && f.team !== me.team) {
        const m = spot(f, SYSTEM.body.center);
        if (!m.front) continue;
        const l = lockState(w, me);
        const tall = Math.abs(spot(f, 0).y - spot(f, 17).y);
        const r = Math.min(vh * 0.2, Math.max(34, tall * 0.82)) * (1 + Math.max(0, 1 - this.lockAge / 9) * 0.9);
        const down = f.yellow > 0;
        const wall = segmentHit(w.stage, me.x, me.y + 11, me.z, f.x, f.y + SYSTEM.body.center, f.z) >= 0;
        if (wall) g.setLineDash([9, 9]);
        this.shackle(m.x, m.y, r, l.red, down ? GOLD : l.red ? ROSE : SEA, l.red ? 0 : Math.PI / 2);
        g.setLineDash([]);
        g.strokeStyle = alpha(INK, 0.85);
        g.lineWidth = 6;
        g.font = "700 30px Orvelka";
        g.textAlign = "left";
        const mine = spot(me, 9);
        const flip = (mine.x > m.x && mine.x - m.x < r * 2.4 + 60 && Math.abs(mine.y - m.y) < r * 1.8);
        this.ring = { x: flip ? m.x - r - 16 : m.x + r + 16, y: m.y - r * 0.5, left: flip };
        const hx = flip ? m.x - r - 14 : m.x + r + 14;
        g.textAlign = flip ? "right" : "left";
        g.strokeText(String(f.hp), hx, m.y + 11);
        this.text(String(f.hp), hx, m.y + 11, 30, down ? GOLD : SALT, flip ? "right" : "left");
        const tag = down ? "ムテキ" : wall ? "シャヘイ" : "";
        if (tag) {
          g.font = "700 20px Orvelka";
          g.textAlign = "center";
          g.strokeText(tag, m.x, m.y - r - 12);
          this.text(tag, m.x, m.y - r - 12, 20, down ? GOLD : SALT, "center");
        }
        continue;
      }
      if (f.team === me.team) {
        const m = spot(f, SYSTEM.body.center);
        const inside = m.front && m.x > 30 && m.x < vw - 30 && m.y > 30 && m.y < vh - 30;
        if (inside) this.mateMark(m.x, m.y, true, 0, me, f);
        else {
          const bearing = Math.atan2(f.x - me.x, f.z - me.z) - cam.heading;
          const ex = vw / 2 - Math.sin(bearing) * vw * 0.42;
          const ey = vh * 0.5 - Math.cos(bearing) * vh * 0.37;
          this.mateMark(ex, ey, false, Math.atan2(ey - vh / 2, ex - vw / 2), me, f);
        }
      }
      if (!p.front || p.x < 20 || p.x > vw - 20) continue;
      g.beginPath();
      g.moveTo(p.x - 11, p.y - 14);
      g.lineTo(p.x + 11, p.y - 14);
      g.lineTo(p.x, p.y);
      g.closePath();
      g.fillStyle = color;
      g.strokeStyle = alpha(INK, 0.8);
      g.lineWidth = 4;
      g.stroke();
      g.fill();
    }
    const merged = new Map<string, Threat>();
    for (const t of this.threats) {
      const b = Math.round(Math.atan2(t.x - me.x, t.z - me.z) * 3);
      const key = `${t.kind}${b}`;
      const o = merged.get(key);
      if (!o || o.near < t.near) merged.set(key, t);
    }
    for (const t of merged.values()) {
      const p = view.project(this.index, t.x, t.y + (t.kind === "melee" || t.kind === "lock" ? 9 : 0), t.z);
      const inside = p.front && Math.abs(p.x) < 0.94 && Math.abs(p.y) < 0.94;
      if (inside && t.kind !== "melee" && t.kind !== "line") continue;
      const bearing = Math.atan2(t.x - me.x, t.z - me.z) - cam.heading;
      const side = -Math.sin(bearing);
      const fwd = Math.cos(bearing);
      const ex = vw / 2 + side * vw * 0.37;
      const ey = vh * 0.5 - fwd * vh * 0.32;
      if (inside) {
        const q = { x: (p.x * 0.5 + 0.5) * vw, y: (0.5 - p.y * 0.5) * vh };
        if (this.frames % 8 < 5) this.icon(t.kind, q.x, q.y - (t.kind === "line" ? 40 : 92), 1.1, ROSE);
        continue;
      }
      this.arrow(t, ex, ey, Math.atan2(ey - vh / 2, ex - vw / 2));
    }
  }

  private arrow(t: Threat, x: number, y: number, angle: number): void {
    const g = this.g;
    if (t.kind === "lock") {
      g.save();
      g.translate(x, y);
      g.rotate(angle);
      g.lineWidth = 7;
      g.strokeStyle = alpha(INK, 0.6);
      for (const [w, c] of [[8, alpha(INK, 0.6)], [3.4, SALT]] as const) {
        g.lineWidth = w;
        g.strokeStyle = c;
        g.beginPath();
        g.moveTo(16, -26);
        g.lineTo(28, 0);
        g.lineTo(16, 26);
        g.stroke();
      }
      g.restore();
      return;
    }
    const pulse = 0.5 + 0.5 * Math.sin(this.frames * (0.25 + t.near * 0.6));
    const k = 1 + t.near * 0.35 + pulse * 0.08;
    const color = t.kind === "melee" || t.near > 0.62 ? ROSE : GOLD;
    g.save();
    g.translate(x, y);
    g.save();
    g.rotate(angle);
    g.scale(k, k);
    g.beginPath();
    g.moveTo(66, 0);
    g.lineTo(22, -38);
    g.lineTo(34, 0);
    g.lineTo(22, 38);
    g.closePath();
    g.lineWidth = 6;
    g.strokeStyle = alpha(INK, 0.85);
    g.stroke();
    g.fillStyle = color;
    g.fill();
    g.restore();
    g.beginPath();
    g.arc(0, 0, 27, 0, 7);
    g.fillStyle = alpha(INK, 0.86);
    g.fill();
    g.restore();
    this.icon(t.kind, x, y, 1, color);
  }

  private icon(kind: Kind, x: number, y: number, k: number, color: string): void {
    const g = this.g;
    g.save();
    g.translate(x, y);
    g.scale(k, k);
    g.fillStyle = color;
    g.strokeStyle = color;
    g.lineWidth = 5;
    g.beginPath();
    if (kind === "shot") {
      for (const o of [-7, 7]) {
        g.moveTo(-9, o + 6);
        g.lineTo(9, o - 6);
      }
      g.stroke();
    } else if (kind === "laser") {
      g.lineWidth = 9;
      g.moveTo(-14, 9);
      g.lineTo(14, -9);
      g.stroke();
      g.lineWidth = 2.5;
      g.beginPath();
      g.moveTo(-14, -3);
      g.lineTo(5, -15);
      g.moveTo(-5, 15);
      g.lineTo(14, 3);
      g.stroke();
    } else if (kind === "missile") {
      g.moveTo(0, -15);
      g.lineTo(6, -4);
      g.lineTo(6, 7);
      g.lineTo(13, 14);
      g.lineTo(-13, 14);
      g.lineTo(-6, 7);
      g.lineTo(-6, -4);
      g.closePath();
      g.fill();
    } else if (kind === "line") {
      g.moveTo(-15, -11);
      g.lineTo(-15, 11);
      g.moveTo(15, -11);
      g.lineTo(15, 11);
      g.moveTo(-15, 0);
      g.lineTo(15, 0);
      g.stroke();
    } else if (kind === "melee") {
      g.moveTo(-14, 13);
      g.quadraticCurveTo(13, 9, 12, -15);
      g.quadraticCurveTo(4, 2, -14, 13);
      g.fill();
      g.stroke();
    } else {
      g.arc(0, 0, 8, 0, 7);
      g.fill();
      g.lineWidth = 4;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * 6.283;
        g.beginPath();
        g.moveTo(Math.cos(a) * 9, Math.sin(a) * 9);
        g.lineTo(Math.cos(a) * 15, Math.sin(a) * 15);
        g.stroke();
      }
    }
    g.restore();
  }

  private comboBox(vw: number, vh: number): void {
    const c = this.combo;
    if (c.age > 52 || c.hits === 0) return;
    const g = this.g;
    g.globalAlpha = Math.min(1, (52 - c.age) / 12);
    const y = Math.min(vh * 0.7, Math.max(170, this.ring.y - 14));
    const pop = Math.max(0, 1 - c.age / 7) * 10;
    const size = 54 + pop;
    g.lineWidth = 9;
    g.strokeStyle = alpha(INK, 0.88);
    g.font = `700 ${size}px Orvelka`;
    const long = g.measureText(String(c.dmg)).width + (c.hits > 1 ? 58 : 0);
    const x = Math.min(vw - 230, Math.max(40, this.ring.left ? this.ring.x - 20 - long : this.ring.x + 20));
    g.textAlign = "left";
    g.strokeText(String(c.dmg), x, y);
    this.text(String(c.dmg), x, y, size, GOLD);
    if (c.hits > 1) {
      const wide = x + g.measureText(String(c.dmg)).width + 12;
      g.lineWidth = 7;
      g.font = "700 26px Orvelka";
      g.strokeText(`×${c.hits}`, wide, y);
      this.text(`×${c.hits}`, wide, y, 26, SALT);
    }
    g.globalAlpha = 1;
  }

  private messages(vw: number, vh: number): void {
    this.notices.forEach((n, i) => {
      const g = this.g;
      const t = Math.min(1, n.age / 7);
      const out = Math.min(1, (n.life - n.age) / 12);
      const y = vh * 0.235 + i * 62;
      g.globalAlpha = t * out;
      const w = Math.max(230, n.text.length * 40 + 60);
      this.plate(vw / 2 - w / 2 + (1 - t) * 60, y, w, 50, alpha(INK, 0.86), 0.2);
      g.fillStyle = n.color;
      g.fillRect(vw / 2 - w / 2 + (1 - t) * 60 - 6, y + 50, w * out, 5);
      this.text(n.text, vw / 2 + (1 - t) * 60, y + 37, 34, n.color, "center");
      if (n.sub) this.text(n.sub, vw / 2, y + 76, 17, SALT, "center", 700, BODY);
      g.globalAlpha = 1;
    });
    if (this.hint) this.text(this.hint, vw / 2, vh - 34, 18, SALT, "center", 700, BODY);
  }
}
