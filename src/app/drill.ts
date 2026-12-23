import { Cpu } from "../ai/cpu.ts";
import { BTN, NEUTRAL, packPad } from "../sim/input.ts";
import { canHaul, savable } from "../sim/line.ts";
import { groundAt } from "../sim/stage.ts";
import { ST, type Fighter, type World, bySlot, isReacting, spec as machineOf } from "../sim/state.ts";
import { SYSTEM, actionsOf } from "../tuning.ts";
import { BODY, GOLD, INK, ROSE, SALT, SEA, alpha } from "../ui/palette.ts";
import type { Action } from "./devices.ts";

type Name = (a: Action) => string;
type Hand = (d: Drill, w: World, f: Fighter) => number;
type Verdict = { ok: boolean; note: string } | null;

export interface DrillSpec {
  id: string;
  name: string;
  why: string;
  goal: (k: Name) => string;
  need: number;
  slots: (number | null)[];
  at: ([number, number] | null)[];
  hands: (Hand | null)[];
  ex?: boolean;
  reseat?: boolean;
  judge: (d: Drill, w: World, me: Fighter, k: Name) => Verdict;
}

const pad = (x: -1 | 0 | 1, y: -1 | 0 | 1, btn = 0): number => packPad({ x, y, btn });
const good = (note = ""): Verdict => ({ ok: true, note });
const bad = (note: string): Verdict => ({ ok: false, note });
const mine = (w: World, t: string, slot = 0) => w.events.find((e) => e.t === t && e.a === slot);
const landed = (w: World, by = 0) => w.events.find((e) => e.t === "hit" && e.b === by);

const idle: Hand = () => NEUTRAL;
const hop: Hand = (d) => {
  const k = d.clock % 300;
  const x = d.clock % 600 < 300 ? 1 : -1;
  return k < 40 ? NEUTRAL : k < 84 ? pad(x, 0, BTN.jump) : k < 88 ? pad(x, 0) : k < 190 ? pad(x, 0, BTN.jump) : NEUTRAL;
};
const shoot = (every: number, first = 40): Hand => (d) => pad(0, 0, d.clock % every === first ? BTN.shot : 0);
const stroll: Hand = (d) => pad(d.clock % 150 < 75 ? 1 : -1, 0);
const drain: Hand = (d, _w, f) => {
  const k = d.clock % 300;
  const x = d.clock % 600 < 300 ? 1 : -1;
  if (f.boost <= 0 || k > 210) return NEUTRAL;
  return k < 20 ? NEUTRAL : k < 24 ? pad(x, 0, BTN.jump) : k < 27 ? pad(x, 0) : pad(x, 0, BTN.jump);
};
const hunter = (prey: number): Hand => (d, w, f) => {
  const v = bySlot(w, prey)!;
  const hit = v.st === ST.land && v.sf === 6;
  if (hit) d.memo.shot = w.frame;
  return pad(0, 0, hit && f.st === ST.ground ? BTN.shot : 0);
};
const toward = (w: World, f: Fighter, to: Fighter): [-1 | 0 | 1, -1 | 0 | 1] => {
  const foe = bySlot(w, f.target) ?? to;
  const l = Math.max(1, Math.sqrt((foe.x - f.x) ** 2 + (foe.z - f.z) ** 2));
  const [fx, fz] = [(foe.x - f.x) / l, (foe.z - f.z) / l];
  const [dx, dz] = [to.x - f.x, to.z - f.z];
  const n = Math.max(1, Math.sqrt(dx * dx + dz * dz));
  const ahead = (dx * fx + dz * fz) / n;
  const right = (dz * fx - dx * fz) / n;
  const cut = (v: number): -1 | 0 | 1 => (v > 0.4 ? 1 : v < -0.4 ? -1 : 0);
  return [cut(right), cut(ahead)];
};
const helper: Hand = (d, w, f) => {
  const me = bySlot(w, 0)!;
  const ready = savable(me) && canHaul(w, f);
  d.memo.wait = ready ? (d.memo.wait ?? 0) + 1 : 0;
  if (d.memo.wait === 5) return pad(0, 0, BTN.line);
  const gap = Math.sqrt((me.x - f.x) ** 2 + (me.z - f.z) ** 2);
  if (ready || gap < 50) return NEUTRAL;
  const [x, y] = toward(w, f, me);
  const k = d.clock % 90;
  return gap > 100 && f.boost > 5200 ? pad(x, y, k < 3 || k > 5 ? BTN.jump : 0) : pad(x, y);
};
const cpu = (level: number): Hand => (d, w, f) => (d.minds[f.slot] ??= new Cpu(f.slot, level, 11 + f.slot)).think(w);

const F = 60;
const QUICK = 45;
const FAR: [number, number] = [-10, 142];
const HERE: [number, number] = [-10, 58];

export const DRILLS: readonly DrillSpec[] = [
  {
    id: "dash", name: "ブーストダッシュ", why: "ほとんどの行動は、ダッシュで中断できる", need: 4, slots: [0, null, 1, null], at: [HERE, null, FAR, null], hands: [null, null, idle, null],
    goal: (k) => `レバーを入れたまま ${k("jump")} を2回`,
    judge: (_d, w) => (mine(w, "dash") ? good() : null),
  },
  {
    id: "land", name: "早めに降りる", why: "着地の硬直は、使ったブーストの量で20Fから41Fまで伸びる", need: 3, slots: [0, null, 1, null], at: [HERE, null, FAR, null], hands: [null, null, idle, null],
    goal: () => "跳ぶかダッシュした後、ブーストを半分以上残して着地",
    judge: (d, _w, me) => {
      if (me.st !== ST.land || d.was.st === ST.land) return null;
      const left = d.was.boost / SYSTEM.boostMax;
      if (d.was.st === ST.ground || left > 0.97) return null;
      return left >= 0.5 ? good(`硬直 ${me.sd}F`) : bad(`硬直 ${me.sd}F。残りは${Math.round(left * 100)}%だった`);
    },
  },
  {
    id: "glide", name: "慣性ジャンプ", why: "ダッシュの勢いのまま跳ぶ。少ないブーストで遠くまで動ける", need: 3, slots: [0, null, 1, null], at: [HERE, null, FAR, null], hands: [null, null, idle, null],
    goal: (k) => `ダッシュ中にレバーを離して ${k("jump")}、すぐ行きたい向きへ入れる`,
    judge: (d, w, me) => {
      const hop = mine(w, "jump");
      if (hop) {
        Object.assign(d.memo, { x: me.x, z: me.z, up: hop.v === 1 ? 1 : 0 });
        return hop.v === 2 ? bad("低くなった。レバーを離してから跳ぶ") : null;
      }
      if (!d.memo.up) return null;
      const far = Math.sqrt((me.x - d.memo.x!) ** 2 + (me.z - d.memo.z!) ** 2);
      if (far > 40) d.memo.up = 0;
      else if (me.st === ST.rise || me.st === ST.fall) return null;
      d.memo.up = 0;
      return far > 40 ? good("勢いが乗った") : bad(`${Math.round(far)}m で止まった。跳んだらすぐレバーを入れる`);
    },
  },
  {
    id: "punish", name: "着地を取る", why: "先に着地した側が撃たれる。この読み合いが試合の中心", need: 3, slots: [0, null, 1, null], at: [HERE, null, FAR, null], hands: [null, null, hop, null],
    goal: (k) => `相手が着地して動けない間に ${k("shot")} を当てる`,
    judge: (d, w, me) => {
      const foe = bySlot(w, 2)!;
      if (mine(w, "shoot")) d.memo.shot = w.frame;
      if (foe.st === ST.land) d.memo.down = w.frame;
      if (me.caughtOn > d.memo.caught!) {
        delete d.memo.shot;
        return good("着地に命中");
      }
      if (landed(w) && d.fresh(2)) {
        delete d.memo.shot;
        const late = w.frame - (d.memo.down ?? -999);
        return bad(d.was.foe === ST.ground && late < 60 ? `${late}F遅い。足がつく前に撃ち始める` : d.was.foe === ST.ground ? "立っている相手に当てても、次が続かない。跳ぶのを待つ" : "早い。降り始めてから撃つ");
      }
      if (d.memo.shot === undefined || w.frame - d.memo.shot < 46) return null;
      delete d.memo.shot;
      return bad("外れた。動いている間は曲がりきらない。降り始めてから撃つ");
    },
  },
  {
    id: "step", name: "ステップで誘導を切る", why: "ステップを踏んだ瞬間、向かってくる弾は曲がらなくなる", need: 3, slots: [0, null, 2, null], at: [HERE, null, FAR, null], hands: [null, null, shoot(110), null],
    goal: () => "撃たれたら、レバーを同じ方向へ2回",
    judge: (d, w, me) => {
      const on = w.shots.filter((s) => s.target === 0 && s.track > 0).length;
      const was = d.memo.on ?? 0;
      d.memo.on = on;
      if (me.st === ST.step && me.sf <= 3 && was > on) return good("誘導が切れた");
      return mine(w, "hit") ? bad("当たった。弾が届く前に踏む") : null;
    },
  },
  {
    id: "guard", name: "盾で受ける", why: "正面を守り、ブーストが少し戻る。逃げ場のない着地でも間に合うことがある", need: 3, slots: [0, null, 2, null], at: [HERE, null, FAR, null], hands: [null, null, shoot(130), null],
    goal: () => "弾が届く前に、レバーを下、上と入れて押さえる",
    judge: (_d, w) => (mine(w, "guard") ? good() : mine(w, "hit") ? bad("当たった。早めに構える") : null),
  },
  {
    id: "triple", reseat: true, name: "射撃、ダッシュ、射撃", why: "3発でダウンを奪う。1発目が当たれば、残りも間に合う", need: 3, slots: [0, null, 1, null], at: [HERE, null, [-10, 128], null], hands: [null, null, idle, null],
    goal: (k) => `${k("shot")}、${k("jump")}を2回、${k("shot")}、${k("jump")}を2回、${k("shot")} を途切れさせずに当てる`,
    judge: (d, w, me) => {
      const foe = bySlot(w, 2)!;
      if (landed(w)) d.memo.hits = (d.memo.hits ?? 0) + 1;
      if (foe.taken === 0 && !landed(w)) d.memo.hits = 0;
      if (landed(w) && d.memo.hits === 3 && (foe.st === ST.knock || foe.yellow)) return good("ダウン");
      return me.boost <= 0 && d.was.boost > 0 ? bad("ブーストが尽きた。最初のダッシュを短くする") : null;
    },
  },
  {
    id: "drop", name: "落ちながら撃つ", why: "足の止まる武装を主射でつなぐと、撃ちながら自由落下する。着地をずらせる", need: 3, slots: [0, null, 1, null], at: [HERE, null, FAR, null], hands: [null, null, idle, null],
    goal: (k) => `空中で ${k("sub")}、すぐに ${k("shot")}`,
    judge: (d, w, me) => {
      if (w.events.some((e) => e.t === "shoot" && e.a === 0 && e.s.startsWith("halyard.sub"))) d.memo.sub = w.frame;
      const main = w.events.some((e) => e.t === "shoot" && e.a === 0 && e.s.startsWith("halyard.main"));
      return main && w.frame - (d.memo.sub ?? -99) < 30 ? (me.grounded ? bad("地面では落ちない。跳んでから撃つ") : good("落下")) : null;
    },
  },
  {
    id: "call", name: "支援機を呼んで落ちる", why: "呼び出しでも足は止まる。主射でつなぐと、支援機に撃たせながら自分は落ちられる", need: 3, slots: [0, null, 1, null], at: [HERE, null, FAR, null], hands: [null, null, idle, null],
    goal: (k) => `空中でレバーを横に入れて ${k("spShot")}、すぐに ${k("shot")}`,
    judge: (d, w, me) => {
      if (mine(w, "call")) d.memo.call = w.frame;
      const main = w.events.some((e) => e.t === "shoot" && e.a === 0 && e.s.startsWith("halyard.main"));
      return main && w.frame - (d.memo.call ?? -99) < 34 ? (me.grounded ? bad("地面では落ちない。跳んでから呼ぶ") : good("落下")) : null;
    },
  },
  {
    id: "charge", name: "溜め撃ちで隙を消す", why: "チャージショットは、射撃と格闘の戻りを打ち切って出る。外した後の隙を埋められる", need: 3, slots: [0, null, 1, null], at: [HERE, null, FAR, null], hands: [null, null, idle, null],
    goal: (k) => `${k("shot")} を押し続けて溜め、${k("sub")} が出たらすぐ ${k("shot")} を離す`,
    judge: (_d, w) => {
      const out = w.events.find((e) => e.t === "charge" && e.a === 0 && e.s === "halyard.cs");
      return !out ? null : w.events.some((e) => e.t === "cancel" && e.a === 0 && e.v === 1) ? good("打ち切った") : bad("何も打ち切っていない。技を出した直後に離す");
    },
  },
  {
    id: "rainbow", reseat: true, name: "格闘をステップでつなぐ", why: "当てた後の戻りを消し、別の格闘か射撃へつなげる", need: 3, slots: [0, null, 1, null], at: [HERE, null, [-10, 92], null], hands: [null, null, idle, null],
    goal: (k) => `${k("melee")} が当たったら、レバーを同じ方向へ2回、もう一度 ${k("melee")}`,
    judge: (d, w, me) => {
      const hit = w.events.some((e) => e.t === "hit" && e.b === 0 && /\.[nfsbd]$/.test(e.s.split("|")[0]!));
      if (me.st === ST.step && me.sf <= 1 && d.memo.blade && w.frame - d.memo.blade < 50) d.memo.via = w.frame;
      if (!hit) return null;
      const chain = d.memo.via !== undefined && w.frame - d.memo.via < 70 && bySlot(w, 2)!.corr > 0.25;
      d.memo.blade = w.frame;
      if (!chain) return null;
      delete d.memo.via;
      return good("つながった");
    },
  },
  {
    id: "haul", name: "相方を引き上げる", why: "自分の着地は自分では救えない。相方だけが救える", need: 3, slots: [0, 1, 2, null], at: [HERE, [34, 66], [12, 150], null], hands: [null, drain, hunter(1), null],
    goal: (k) => `相方が着地で動けない間に ${k("line")} を短く押す`,
    judge: (_d, w) => (w.events.some((e) => e.t === "haul" && e.a === 0) ? good("救った") : mine(w, "hit", 1) ? bad("間に合わなかった。「ヒケル」が出たらすぐ押す") : null),
  },
  {
    id: "hauled", name: "相方に引いてもらう", why: "引かれると2割5分のブーストが戻り、12Fで動ける", need: 2, slots: [0, 1, 2, null], at: [HERE, [30, 62], FAR, null], hands: [null, helper, shoot(200), null],
    goal: () => "ブーストを使い切って、相方の近くに降りる。引かれたらすぐダッシュで離れる",
    judge: (d, w, me) => {
      if (w.events.some((e) => e.t === "haul" && e.b === 0)) d.memo.up = w.frame;
      if (d.memo.up === undefined) return null;
      if (me.st === ST.dash) {
        delete d.memo.up;
        return good("離れた");
      }
      if (w.frame - d.memo.up > 80) {
        delete d.memo.up;
        return bad("引かれた後に動いていない");
      }
      return null;
    },
  },
  {
    id: "trip", name: "綱を張る", why: "敵を挟んで張ると、横切った敵がよろける", need: 2, slots: [0, 3, 1, null], at: [HERE, [-10, 138], [-10, 98], null], hands: [null, idle, stroll, null],
    goal: (k) => `相方と敵を挟む位置で ${k("line")} を押し続ける`,
    judge: (_d, w) => (w.events.some((e) => e.t === "trip" && e.a === 0) ? good("掛かった") : null),
  },
  {
    id: "splice", name: "継ぎ縄", why: "相方の命中に続けて当てると、威力の低下が半分になり、綱の巻き直しも縮む", need: 3, slots: [0, 2, 1, null], at: [HERE, [34, 58], FAR, null], hands: [null, shoot(150), idle, null],
    goal: () => "相方の弾が敵に当たった直後に、自分の攻撃を当てる",
    judge: (_d, w) => (w.events.some((e) => e.t === "splice" && e.a === 0) ? good() : null),
  },
  {
    id: "burst", name: "覚醒", why: "ブーストと弾が戻り、攻めにも逃げにも使える。もう一度で一度きりの大技", need: 1, slots: [0, null, 1, null], at: [HERE, null, FAR, null], hands: [null, null, idle, null], ex: true,
    goal: (k) => `${k("shot")}${k("melee")}${k("jump")} を同時に押し、覚醒中にもう一度`,
    judge: (_d, w) => (mine(w, "super") ? good("大技") : null),
  },
  {
    id: "spar", name: "仕上げ", why: "弱い敵2機と、相方つきの実戦。ここまでの動きを混ぜる", need: 3, slots: [0, 1, 2, 3], at: [HERE, [24, 58], FAR, [24, 142]], hands: [null, cpu(3), cpu(1), cpu(1)],
    goal: () => "敵の着地を取るか、相方を引き上げる",
    judge: (d, w, me) => (me.caughtOn > d.memo.caught! ? good("着地に命中") : w.events.some((e) => e.t === "haul" && e.a === 0) ? good("救った") : null),
  },
];

export class Drill {
  clock = 0;
  count = 0;
  done = 0;
  minds: Record<number, Cpu> = {};
  memo: Record<string, number> = { caught: 0 };
  was = { st: 0 as number, foe: 0 as number, boost: 0, taken: [0, 0, 0, 0] };
  private seat = 0;
  private note = "";
  private noteOk = false;
  private noteAge = 999;
  private away = 0;
  private cover = 0;

  constructor(readonly spec: DrillSpec, private key: Name) {}

  place(w: World): void {
    for (const f of w.fighters) {
      const [x, z] = this.spec.at[f.slot]!;
      const foe = this.spec.at[f.slot < 2 ? 2 : 0]!;
      Object.assign(f, { x, z, y: groundAt(w.stage, x, z, 60), vx: 0, vy: 0, vz: 0, st: ST.ground, sf: 0, sd: 0, boost: SYSTEM.boostMax, grounded: 1, taken: 0, corr: 0, downValue: 0, act: null, mk: "" });
      f.yaw = f.slot < 2 ? 0 : Math.PI;
      if (Math.abs(foe[0] - x) > 200) f.yaw = 0;
    }
    if (this.spec.hands[1] && this.spec.hands[2] && this.spec.id === "haul") bySlot(w, 2)!.target = 1;
    w.shots.length = 0;
    w.assists.length = 0;
    this.clock = 0;
    this.seat = 0;
    this.cover = 10;
  }

  fresh(slot: number): boolean {
    return this.was.taken[slot] === 0;
  }

  words(w: World, out: number[]): void {
    for (const f of w.fighters) {
      const hand = this.spec.hands[f.slot];
      if (hand) out[f.slot] = isReacting(f) ? NEUTRAL : hand(this, w, f);
    }
    this.clock++;
  }

  before(w: World): void {
    const me = bySlot(w, 0)!;
    this.was = { st: me.st, foe: bySlot(w, 2)!.st, boost: me.boost, taken: [0, 1, 2, 3].map((s) => bySlot(w, s)?.taken ?? 0) };
    this.memo.caught = me.caughtOn;
  }

  after(w: World): "count" | "done" | "bad" | null {
    const me = bySlot(w, 0)!;
    this.noteAge++;
    if (this.cover > 0) this.cover--;
    for (const f of w.fighters) if (!isReacting(f) && f.st !== ST.dead && f.taken === 0) f.hp = f.hpMax;
    if (this.spec.ex && me.burstLeft === 0 && !this.done) me.ex = 100;
    w.gauge[0] = SYSTEM.teamGauge;
    w.gauge[1] = SYSTEM.teamGauge;
    w.timeLeft = 210 * F;
    if (this.spec.id !== "spar") actionsOf(machineOf(me)).forEach((a, k) => {
      if (a?.ammo && me.ammo[k] === 0) me.reload[k] = Math.max(me.reload[k]!, a.ammo.reload - QUICK);
    });
    if (this.spec.id === "haul" || this.spec.id === "trip" || this.spec.id === "hauled") for (const l of w.lines) if (l.cool > 90) l.cool = 90;
    if (this.done) {
      this.done++;
      return null;
    }
    const foe = bySlot(w, 2)!;
    const d = Math.sqrt((me.x - foe.x) ** 2 + (me.z - foe.z) ** 2);
    this.away = this.spec.id !== "spar" && (d > 176 || Math.abs(me.x) > 90) && me.grounded ? this.away + 1 : 0;
    const calm = this.spec.reseat && this.seat > 0 && !isReacting(foe) && foe.st === ST.ground && me.grounded === 1 && me.st !== ST.act;
    if (this.away > 50 || (calm && --this.seat === 0)) {
      this.away = 0;
      this.place(w);
    }
    const v = this.spec.judge(this, w, me, this.key);
    if (this.spec.reseat && !v && landed(w)) this.seat = 34;
    if (!v) return null;
    if (this.spec.reseat) this.seat = 34;
    if (v.note) {
      this.note = v.note;
      this.noteOk = v.ok;
      this.noteAge = 0;
    }
    if (!v.ok) return "bad";
    this.count++;
    if (this.count < this.spec.need) return "count";
    this.done = 1;
    return "done";
  }

  draw(g: CanvasRenderingContext2D, width: number, height: number): void {
    const s = Math.min(height / 1080, width / 1380);
    g.setTransform(s, 0, 0, s, 0, 0);
    if (this.cover > 0) {
      g.fillStyle = alpha(INK, Math.min(1, this.cover / 6));
      g.fillRect(0, 0, width / s, height / s);
    }
    const mid = width / s / 2;
    const y = 104;
    const goal = this.spec.goal(this.key);
    g.textAlign = "center";
    g.textBaseline = "alphabetic";
    g.font = `700 27px ${BODY}`;
    const wide = Math.max(g.measureText(goal).width, 380) + 68;
    g.fillStyle = alpha(INK, 0.88);
    g.beginPath();
    g.moveTo(mid - wide / 2 + 14, y);
    g.lineTo(mid + wide / 2 + 14, y);
    g.lineTo(mid + wide / 2 - 14, y + 104);
    g.lineTo(mid - wide / 2 - 14, y + 104);
    g.fill();
    g.fillStyle = SALT;
    g.fillText(goal, mid, y + 42);
    const n = this.spec.need;
    const gap = 58;
    const x0 = mid - ((n - 1) * gap) / 2;
    g.strokeStyle = GOLD;
    g.lineWidth = 6;
    g.beginPath();
    g.moveTo(x0 - 40, y + 76);
    g.lineTo(x0 + (n - 1) * gap + 40, y + 76);
    g.stroke();
    for (let i = 0; i < n; i++) {
      const x = x0 + i * gap;
      const on = i < this.count;
      g.fillStyle = on ? GOLD : INK;
      g.lineWidth = 5;
      g.strokeStyle = GOLD;
      g.beginPath();
      g.moveTo(x - 13, y + 76);
      g.lineTo(x, y + 63);
      g.lineTo(x + 13, y + 76);
      g.lineTo(x, y + 89);
      g.closePath();
      g.fill();
      g.stroke();
    }
    if (this.noteAge < 150 && this.note) {
      g.globalAlpha = Math.min(1, (150 - this.noteAge) / 20);
      g.font = `700 24px ${BODY}`;
      const w = g.measureText(this.note).width + 44;
      g.fillStyle = this.noteOk ? SEA : ROSE;
      g.fillRect(mid - w / 2, y + 116, w, 42);
      g.fillStyle = this.noteOk ? INK : SALT;
      g.fillText(this.note, mid, y + 146);
      g.globalAlpha = 1;
    }
  }
}
