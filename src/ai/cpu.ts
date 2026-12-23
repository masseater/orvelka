import { CPU, SYSTEM } from "../tuning.ts";
import { dashCost } from "../sim/fighter.ts";
import { BTN, NEUTRAL, packPad, type Pad } from "../sim/input.ts";
import { canHaul, lineSpan } from "../sim/line.ts";
import { lockState } from "../sim/shots.ts";
import { groundAt, segmentHit } from "../sim/stage.ts";
import { ST, type Fighter, type World, actionsOf, alive, allyOf, bySlot, isReacting, spec } from "../sim/state.ts";

interface Seen {
  slot: number;
  team: number;
  x: number; y: number; z: number;
  vx: number; vy: number; vz: number;
  st: number;
  rush: number;
  busy: number;
  hp: number;
  yellow: number;
  target: number;
}
interface SeenShot {
  id: number;
  kind: string;
  target: number;
  team: number;
  x: number; y: number; z: number;
  vx: number; vy: number; vz: number;
  r: number;
}
interface Snap {
  foes: Seen[];
  shots: SeenShot[];
}

type When = "any" | "punish" | "near" | "far" | "far-punish";
interface Option {
  btn: number;
  slot: number;
  min: number;
  max: number;
  weight: number;
  when: When;
  hold?: number;
}

interface Habit {
  range: [number, number];
  melee: number;
  high: number;
  list: Option[];
}

const o = (btn: number, slot: number, min: number, max: number, weight: number, when: When = "any", hold = 1): Option => ({ btn, slot, min, max, weight, when, hold });

const HABITS: Record<string, Habit> = {
  halyard: { range: [78, 128], melee: 0.32, high: 0.3, list: [o(BTN.shot, 0, 24, 172, 5), o(BTN.sub, 2, 30, 130, 3.4), o(BTN.spShot, 4, 60, 190, 2.6, "punish"), o(BTN.shot, 6, 70, 172, 1.8, "punish", 92), o(BTN.spMelee, 5, 14, 60, 0.9, "near"), o(BTN.melee, 7, 60, 400, 1.6, "far", 112)] },
  cutwater: { range: [34, 72], melee: 0.95, high: 0.2, list: [o(BTN.shot, 0, 18, 130, 4), o(BTN.sub, 2, 20, 80, 2.4), o(BTN.spShot, 4, 40, 130, 2), o(BTN.spMelee, 5, 34, 105, 2.8), o(BTN.shot, 6, 12, 60, 1.4, "near", 82), o(BTN.melee, 7, 20, 62, 0.8, "punish", 102)] },
  bollard: { range: [118, 172], melee: 0.1, high: 0.12, list: [o(BTN.shot, 0, 24, 205, 5), o(BTN.sub, 2, 60, 205, 2.6), o(BTN.spShot, 4, 70, 180, 1.6), o(BTN.spMelee, 5, 50, 170, 0.8), o(BTN.shot, 6, 80, 230, 2.4, "punish", 112)] },
  kedge: { range: [92, 148], melee: 0.16, high: 0.3, list: [o(BTN.shot, 0, 24, 160, 5), o(BTN.sub, 2, 20, 120, 2), o(BTN.shot, 6, 60, 170, 1.8, "any", 102), o(BTN.spMelee, 5, 0, 400, 0.5)] },
  fresnel: { range: [104, 160], melee: 0.14, high: 0.34, list: [o(BTN.shot, 0, 24, 190, 5), o(BTN.sub, 2, 40, 190, 3.2), o(BTN.spShot, 4, 60, 210, 2.6, "punish"), o(BTN.spMelee, 5, 0, 46, 2, "near"), o(BTN.shot, 6, 70, 190, 2, "punish", 97)] },
  fid: { range: [30, 66], melee: 0.95, high: 0.24, list: [o(BTN.shot, 0, 16, 125, 4), o(BTN.sub, 2, 18, 110, 2.8), o(BTN.spShot, 4, 24, 120, 2.2), o(BTN.spMelee, 5, 26, 110, 2.4), o(BTN.shot, 6, 40, 125, 1.4, "punish", 87)] },
  sextant: { range: [96, 150], melee: 0.2, high: 0.4, list: [o(BTN.shot, 0, 24, 176, 5), o(BTN.sub, 2, 30, 170, 3.4), o(BTN.spShot, 4, 40, 150, 2.2), o(BTN.spMelee, 5, 0, 70, 1, "near"), o(BTN.shot, 6, 70, 176, 1.8, "punish", 97)] },
  harpoon: { range: [44, 92], melee: 0.75, high: 0.22, list: [o(BTN.shot, 0, 20, 140, 4.4), o(BTN.sub, 2, 14, 92, 2.4), o(BTN.spShot, 4, 40, 135, 2.6, "punish"), o(BTN.spMelee, 5, 0, 140, 1.2), o(BTN.shot, 6, 40, 135, 1.6, "punish", 87)] },
  fender: { range: [40, 86], melee: 0.72, high: 0.18, list: [o(BTN.shot, 0, 18, 136, 5), o(BTN.sub, 2, 24, 120, 2.6), o(BTN.spShot, 4, 24, 110, 2), o(BTN.shot, 6, 20, 90, 1.6, "punish", 92)] },
  foghorn: { range: [84, 136], melee: 0.12, high: 0.22, list: [o(BTN.shot, 0, 20, 182, 5), o(BTN.sub, 2, 50, 200, 1.6), o(BTN.spShot, 4, 20, 120, 2.6), o(BTN.spMelee, 5, 0, 26, 3, "near"), o(BTN.shot, 6, 40, 182, 2, "punish", 102)] },
  limpet: { range: [92, 146], melee: 0.12, high: 0.1, list: [o(BTN.shot, 0, 20, 156, 5), o(BTN.sub, 2, 10, 110, 2.6), o(BTN.spShot, 4, 50, 156, 2.2), o(BTN.shot, 6, 30, 156, 1.8, "any", 107)] },
  semaphore: { range: [90, 148], melee: 0.22, high: 0.36, list: [o(BTN.shot, 0, 24, 166, 5), o(BTN.sub, 2, 20, 166, 3.2), o(BTN.spMelee, 5, 0, 80, 1, "near"), o(BTN.shot, 6, 30, 166, 2, "punish", 102)] },
};

const len = (x: number, y: number, z = 0): number => Math.sqrt(x * x + y * y + z * z);

export class Cpu {
  private memory: Snap[] = [];
  private queue: number[] = [];
  private seed: number;
  private wait = 0;
  private dir: [Pad["x"], Pad["y"]] = [1, 0];
  private dashLeft = 0;
  private judged = new Map<string, boolean>();
  private charge: Option | null = null;
  private chargeFor = 0;
  private switchWait = 60;
  private chain = 0;
  private rest = 0;
  private wake = 0;
  private falling = false;
  private pull = 0;

  readonly slot: number;
  level: number;

  constructor(slot: number, level: number, seed: number) {
    this.slot = slot;
    this.level = level;
    this.seed = (seed * 7919 + slot * 104729 + 17) >>> 0 || 1;
  }

  clone(): Cpu {
    const c = new Cpu(this.slot, this.level, 0);
    return Object.assign(c, this, { memory: this.memory.slice(), queue: this.queue.slice(), judged: new Map(this.judged), dir: [...this.dir] });
  }

  private r(): number {
    let x = this.seed;
    x ^= x << 13;
    x >>>= 0;
    x ^= x >>> 17;
    x ^= x << 5;
    this.seed = x >>> 0;
    return this.seed / 4294967296;
  }

  private roll(key: string, p: number): boolean {
    const k = this.judged.get(key);
    if (k !== undefined) return k;
    const v = this.r() < p;
    this.judged.set(key, v);
    if (this.judged.size > 80) this.judged.delete(this.judged.keys().next().value!);
    return v;
  }

  private pad(btn = 0, x: Pad["x"] = this.dir[0], y: Pad["y"] = this.dir[1]): number {
    const held = (this.charge ? this.charge.btn : 0) | (this.pull > 0 ? BTN.line : 0);
    return packPad({ x, y, btn: btn | held });
  }

  private watch(w: World, me: Fighter): Snap {
    this.memory.push({
      foes: w.fighters.filter((f) => f.team !== me.team).map((f) => ({
        slot: f.slot, team: f.team, x: f.x, y: f.y, z: f.z, vx: f.vx, vy: f.vy, vz: f.vz, st: f.st, rush: f.st === ST.act && (f.mk !== "" || f.act?.weapon === "melee") ? 1 : 0,
        busy: f.st === ST.act && f.act && f.act.move === "stop" ? f.act.total - f.af : 0, hp: f.hp, yellow: f.yellow, target: f.target,
      })),
      shots: w.shots.filter((s) => s.team !== me.team && s.spec.kind !== "drone" && s.spec.kind !== "wall" && s.spec.kind !== "fog").map((s) => ({
        id: s.id, kind: s.spec.kind, target: s.target, team: s.team, x: s.x, y: s.y, z: s.z, vx: s.spec.kind === "laser" ? s.vx * 40 : s.vx, vy: s.vy, vz: s.spec.kind === "laser" ? s.vz * 40 : s.vz, r: s.spec.radius,
      })),
    });
    const lag = CPU.levels[this.level]!.delay;
    if (this.memory.length > lag + 1) this.memory.shift();
    return this.memory[0]!;
  }

  think(w: World): number {
    const me = bySlot(w, this.slot);
    if (!me) return NEUTRAL;
    const seen = this.watch(w, me);
    if (w.over) return NEUTRAL;
    const L = CPU.levels[this.level]!;
    if (this.wait > 0) this.wait--;
    if (this.switchWait > 0) this.switchWait--;
    if (this.rest > 0) this.rest--;

    if (!alive(me)) {
      this.queue.length = 0;
      this.charge = null;
      return NEUTRAL;
    }
    const foe = seen.foes.find((f) => f.slot === me.target);
    if (isReacting(me)) {
      this.queue.length = 0;
      this.charge = null;
      this.chain = 0;
      const need = me.burstType === 3 ? 50 : 100;
      if (me.st !== ST.down && me.st !== ST.getUp && me.burstLeft === 0 && me.ex >= need && me.sf === L.delay && this.r() < L.punish * (me.hp < me.hpMax * 0.55 ? 0.9 : 0.35)) return packPad({ x: 0, y: 0, btn: BTN.burst });
      if (me.st === ST.down) {
        if (this.wake === 0) this.wake = 20 + Math.floor(this.r() * 70);
        if (me.sf >= this.wake) {
          this.wake = 0;
          return packPad({ x: 0, y: 0, btn: BTN.jump });
        }
      }
      if (me.st === ST.knock && me.sf > 26 && me.boost > 2000) return packPad({ x: this.r() < 0.5 ? 1 : -1, y: 0, btn: w.frame % 2 ? BTN.jump : 0 });
      return NEUTRAL;
    }
    this.wake = 0;

    const dodge = this.defend(me, seen, foe);
    if (dodge) this.queue = dodge;
    if (this.queue.length) return this.queue.shift()!;

    if (!foe) return NEUTRAL;
    const rope = this.rope(w, me, seen);
    if (rope !== undefined) return rope;
    const pick = this.choose(w, me, seen);
    if (pick !== undefined) return pick;
    const act = this.attack(w, me, foe, seen);
    if (act !== undefined) return act;
    return this.move(w, me, foe);
  }

  private defend(me: Fighter, seen: Snap, foe: Seen | undefined): number[] | null {
    const L = CPU.levels[this.level]!;
    const lag = L.delay;
    if (me.st === ST.step && me.sf < 8) return null;
    const free = me.st !== ST.act || (me.act !== null && me.act.move === "free") || me.mk !== "";
    if (!free) return null;
    for (const s of seen.shots) {
      if (s.kind !== "mine" && s.target !== me.slot) continue;
      if (s.kind === "mine") {
        if (len(s.x - me.x, s.z - me.z) < 17 && this.roll(`m${s.id}`, L.step)) {
          this.dir = this.away(me, s.x, s.z);
          return null;
        }
        continue;
      }
      const px = s.x + s.vx * lag;
      const py = s.y + s.vy * lag;
      const pz = s.z + s.vz * lag;
      const v2 = s.vx * s.vx + s.vy * s.vy + s.vz * s.vz || 1;
      const t = ((me.x - px) * s.vx + (me.y + 9 - py) * s.vy + (me.z - pz) * s.vz) / v2;
      if (t < -4 || t > 15) continue;
      const mx = px + s.vx * t - (me.x + me.vx * t);
      const my = py + s.vy * t - (me.y + 9 + me.vy * t);
      const mz = pz + s.vz * t - (me.z + me.vz * t);
      if (len(mx, my, mz) > 12 + s.r) continue;
      if (!this.roll(`s${s.id}`, L.step)) continue;
      if (me.boost < SYSTEM.boost.step && !me.grounded) continue;
      return this.step(this.r() < 0.5 ? 1 : -1, this.r() < 0.25 ? 1 : 0);
    }
    if (foe && foe.rush && foe.target === me.slot) {
      const d = len(foe.x + foe.vx * lag * 0.6 - me.x, foe.y - me.y, foe.z + foe.vz * lag * 0.6 - me.z);
      const key = `r${foe.slot}.${Math.floor((this.memory.length + me.sf) / 1e9)}.${Math.round(foe.x / 14)}.${Math.round(foe.z / 14)}`;
      if (d < 36 && this.roll(key, 0.35 + L.step * 0.5)) {
        const k = this.r();
        const turn = spec(me).actions.spMelee;
        if (turn.counter && me.ammo[5]! > 0 && me.st !== ST.act && d < 30 && k < 0.2 + L.guard) return [packPad({ x: 0, y: 0, btn: BTN.spMelee }), NEUTRAL, NEUTRAL, NEUTRAL];
        if (k < L.guard * 1.5 && me.guardCool === 0 && me.st !== ST.act) return [packPad({ x: 0, y: -1, btn: 0 }), packPad({ x: 0, y: -1, btn: 0 }), ...Array.from({ length: 22 }, () => packPad({ x: 0, y: 1, btn: 0 }))];
        if (k < 0.72) return this.step(k < 0.45 ? 1 : -1, 0);
        return this.step(0, -1);
      }
    }
    return null;
  }

  private rope(w: World, me: Fighter, seen: Snap): number | undefined {
    const mate = allyOf(w, me);
    if (!mate || w.setup.noLine) return undefined;
    const L = CPU.levels[this.level]!;
    const k = w.lines[me.team as 0 | 1];
    if (this.pull > 0) {
      this.pull = k.cool > 0 || isReacting(mate) ? 0 : this.pull - 1;
      return undefined;
    }
    if (k.cool > 0 || k.taut) return undefined;
    if (canHaul(w, me) && mate.st === ST.land && mate.sf >= 3 + L.delay * 0.3 && me.boost > SYSTEM.line.haulCost * 1.25) {
      const lag = L.delay;
      const shot = seen.shots.some((s) => s.target === mate.slot && s.kind !== "mine" && len(s.x + s.vx * lag - mate.x, s.y + s.vy * lag - mate.y - 9, s.z + s.vz * lag - mate.z) < 90 && (mate.x - s.x) * s.vx + (mate.z - s.z) * s.vz > 0);
      const rush = seen.foes.some((f) => f.rush && f.target === mate.slot && len(f.x - mate.x, f.z - mate.z) < 60);
      if ((shot || rush) && this.roll(`h${Math.floor((w.frame - mate.sf) / 20)}`, L.focus * 0.8)) return packPad({ x: this.dir[0], y: this.dir[1], btn: BTN.line | (this.charge?.btn ?? 0) });
      return undefined;
    }
    const span = lineSpan(w, me.team);
    if (!span || span.d < 50 || span.d > SYSTEM.line.reach || me.boost < SYSTEM.boostMax * 0.55 || isReacting(mate)) return undefined;
    const ux = mate.x - me.x;
    const uz = mate.z - me.z;
    const l2 = Math.max(1, ux * ux + uz * uz);
    for (const f of seen.foes) {
      if (f.yellow || f.st === ST.dead || f.st >= ST.stagger) continue;
      const near = (n: number): number => {
        const x = f.x + f.vx * n;
        const z = f.z + f.vz * n;
        const t = ((x - me.x) * ux + (z - me.z) * uz) / l2;
        return t < 0.12 || t > 0.88 ? 999 : len(x - me.x - ux * t, z - me.z - uz * t);
      };
      const now = near(0);
      const y = Math.abs((me.y + mate.y) / 2 - f.y);
      if (y > 14 || now > 64 || Math.min(near(L.delay + 16), near(L.delay + 26)) > 9) continue;
      if (this.r() < 0.3 * L.focus) {
        this.pull = 46;
        return this.pad();
      }
    }
    return undefined;
  }

  private away(me: Fighter, x: number, z: number): [Pad["x"], Pad["y"]] {
    return Math.abs(x - me.x) + Math.abs(z - me.z) < 1 ? [0, -1] : [this.r() < 0.5 ? 1 : -1, -1];
  }

  private step(x: Pad["x"], y: Pad["y"]): number[] {
    this.charge = null;
    const p = packPad({ x, y, btn: 0 });
    return [p, NEUTRAL, p, p, p, p, p, p];
  }

  private choose(w: World, me: Fighter, seen: Snap): number | undefined {
    if (this.switchWait > 0 || seen.foes.length < 2) return undefined;
    this.switchWait = 45 + Math.floor(this.r() * 40);
    const L = CPU.levels[this.level]!;
    const mate = allyOf(w, me);
    const order = mate?.order ?? 0;
    const cur = seen.foes.find((f) => f.slot === me.target);
    const other = seen.foes.find((f) => f.slot !== me.target);
    if (!cur || !other) return undefined;
    const dead = (f: Seen): boolean => f.st === ST.dead || f.st === ST.enter;
    if (dead(other)) return undefined;
    const score = (f: Seen): number => {
      if (dead(f)) return -99;
      const d = len(f.x - me.x, f.z - me.z);
      let k = -d / 60;
      if (f.yellow || f.st === ST.down) k -= 2.5;
      if (f.target === me.slot) k += 0.5;
      if (f.rush && d < 90) k += 1;
      if (mate && alive(mate)) {
        if (f.slot === mate.target) k += (order === 3 ? 9 : 0.9) * (order === 3 ? 1 : L.focus);
        if (mate.st >= ST.stagger && mate.st <= ST.knock && len(f.x - mate.x, f.z - mate.z) < 50) k += 2.2 * L.focus;
      }
      k += (1 - f.hp / 700) * L.focus;
      return k;
    };
    if (score(other) > score(cur) + 0.8) return this.pad(BTN.search);
    return undefined;
  }

  private attack(w: World, me: Fighter, foe: Seen, seen: Snap): number | undefined {
    const L = CPU.levels[this.level]!;
    const lock = lockState(w, me);
    const mate = allyOf(w, me);
    const order = mate?.order ?? 0;
    const h = HABITS[spec(me).id]!;
    const d = lock.dist;
    const list = actionsOf(spec(me));
    if (foe.st === ST.dead || foe.st === ST.enter || foe.yellow || (foe.st === ST.down && this.r() > 0.04)) {
      this.chain = 0;
      return undefined;
    }

    if (me.burstLeft === 0 && me.ex >= 50 && this.rest === 0 && lock.red && me.st !== ST.act) {
      const last = w.gauge[me.team as 0 | 1] <= spec(me).cost;
      const low = me.hp < me.hpMax * 0.42;
      if ((me.ex >= 100 && (low || this.r() < 0.006)) || (me.ex >= 50 && low && (last || spec(me).cost >= 2500) && this.r() < 0.03 * L.thrift)) {
        this.rest = 40;
        return this.pad(BTN.burst);
      }
    }

    if (me.st === ST.act && me.mk && me.mPhase === 1) {
      const m = spec(me).melee[me.mk];
      const s = m.stages[me.mStage]!;
      if (me.mHits > 0 && me.af >= s.start + s.active) {
        if (me.mStage + 1 < m.stages.length) return w.frame % 4 === 0 ? this.pad(BTN.melee) : this.pad();
        if (this.r() < 0.12 * L.thrift && me.boost > 1800) {
          this.chain++;
          if (this.chain < 3) {
            this.queue = [...this.step(1, 0).slice(0, 4), this.pad(BTN.melee, 0, 1), this.pad(0, 0, 1), this.pad(0, 0, 1)];
            return this.queue.shift()!;
          }
        }
      }
      return this.pad();
    }
    if (me.st === ST.act && me.act) {
      if (this.wait === 0 && me.af > me.act.start + 2 && this.r() < 0.1 * L.thrift) {
        for (const q of h.list) {
          const def = list[q.slot];
          if (!def || (q.hold ?? 1) > 1 || !lock.red || d < q.min || d > q.max || q.when === "far") continue;
          if (def.ammo && me.ammo[q.slot]! < 1) continue;
          if (def.weapon === "melee" && d > 50) continue;
          this.wait = 14;
          return this.pad(q.btn);
        }
      }
      return undefined;
    }

    if (this.charge) {
      this.chargeFor++;
      const need = this.charge.slot === 6 ? spec(me).charge.shot : spec(me).charge.melee;
      if (this.chargeFor >= need + 2) {
        const open = foe.st === ST.land || foe.st === ST.fall || foe.busy > 14 || foe.st === ST.stagger;
        if (open || this.charge.when === "far" || this.chargeFor > need + 45 + 120 * L.thrift || (d < 60 && this.charge.when === "near")) {
          this.charge = null;
          this.wait = 12;
          return packPad({ x: this.dir[0], y: this.dir[1], btn: 0 });
        }
      }
      return undefined;
    }

    const super_ = me.burstLeft > 0 && !me.superUsed;
    if (super_ && lock.red && (foe.st === ST.land || foe.st === ST.stagger || foe.st === ST.knock) && this.roll(`x${me.burstLeft >> 6}`, 0.5 * L.punish)) return this.pad(BTN.spShot | BTN.spMelee | BTN.burst);

    const landing = foe.st === ST.land || foe.st === ST.getUp;
    const open = landing || foe.busy > 12 || foe.st === ST.stun || foe.st === ST.recoil;
    const key = `p${foe.slot}.${foe.st}.${Math.round(foe.x / 8)}.${Math.round(foe.z / 8)}`;
    const punish = open && this.roll(key, L.punish);
    const early = !punish && foe.st === ST.fall ? this.readLanding(w, me, foe, d) : false;
    if (this.wait > 0 && !punish && !early) return undefined;
    if (!punish && !early && this.r() > 0.03 + L.aggression * 0.05) return undefined;
    if (this.wait > 26 && !early) return undefined;

    const hot = seen.shots.some((s) => s.target === me.slot && s.kind !== "mine" && len(s.x + s.vx * L.delay - me.x, s.z + s.vz * L.delay - me.z) < 130 && (me.x - s.x) * s.vx + (me.z - s.z) * s.vz > 0) && this.r() < L.thrift;
    const meleeRange = spec(me).melee.n.rush * spec(me).melee.n.speed * 0.75 + 12;
    const flat = Math.abs(foe.y - me.y);
    const bold = h.melee * (order === 1 ? 1.5 : order === 2 ? 0.3 : 1) * (me.burstLeft > 0 && me.burstType === 0 ? 1.8 : 1);
    if (!hot && d < meleeRange && flat < 26 && this.r() < bold * (punish ? 1 : 0.16) * (0.4 + L.aggression * 0.6)) {
      const pickDir: [Pad["x"], Pad["y"]][] = [[0, 0], [0, 1], [1, 0], [-1, 0], [0, -1]];
      const [x, y] = d > meleeRange * 0.7 ? [0, 1] as [Pad["x"], Pad["y"]] : pickDir[Math.floor(this.r() * pickDir.length)]!;
      this.wait = 24;
      return this.pad(BTN.melee, x, y);
    }
    const blocked = segmentHit(w.stage, me.x, me.y + 12, me.z, foe.x, foe.y + 9, foe.z) >= 0;
    const swapped = me.mode === 1 && spec(me).actions.main.length > 1;
    const held = (k: number): number => (swapped && (k === 0 || k === 2) ? k + 1 : k);
    const usable = h.list.filter((q) => {
      const def = list[held(q.slot)] ?? list[q.slot];
      if (!def || d < q.min || d > q.max) return false;
      const slot = held(q.slot);
      const a = list[slot] ?? def;
      if (a.ammo && me.ammo[slot]! < 1) return false;
      if (q.when === "punish" && !punish) return (q.hold ?? 1) > 1 && this.r() < 0.4;
      if (q.when === "far" && d < 85) return false;
      if (q.when === "near" && d > 62) return false;
      if (hot && def.move === "stop" && (q.hold ?? 1) === 1 && !def.barrier) return false;
      if (blocked && def.weapon === "shot" && !def.spawns?.some((v) => v.shot.kind === "lob" || v.shot.kind === "drone" || v.shot.look === "missile" || v.over)) return false;
      if (q.when !== "far" && !lock.red && def.weapon === "shot") return false;
      if (def.mode?.toggle) return (d < 70 && me.mode === 1) || (d > 125 && me.mode === 0);
      if (def.mode?.set === 0 && me.mode === 0 && d > 60) return false;
      return true;
    });
    if (spec(me).actions.spShot.aid && mate && alive(mate) && me.ammo[4]! > 0 && mate.boost < SYSTEM.boostMax * 0.45 && !mate.grounded && !hot && this.r() < 0.12 * (0.4 + L.focus)) return this.pad(BTN.spShot);
    if (spec(me).actions.spMelee.barrier?.around && hot && me.ammo[5]! > 0 && this.r() < 0.3 * L.step) return this.pad(BTN.spMelee);
    if (spec(me).actions.spShot.tow && mate && alive(mate) && mate.st >= ST.stagger && mate.st <= ST.stun && me.ammo[4]! > 0 && this.r() < 0.2 * L.focus) return this.pad(BTN.spShot);
    const value = (q: Option): number => {
      const def = list[held(q.slot)] ?? list[q.slot + 1]!;
      const stuck = def.move === "stop" && def.weapon === "shot" && (q.hold ?? 1) === 1;
      return q.weight * (punish ? (q.when.includes("punish") ? 2.4 : 1) : stuck ? 1 - 0.75 * L.thrift : 1);
    };
    let total = 0;
    for (const q of usable) total += value(q);
    let at = this.r() * total;
    for (const q of usable) {
      at -= value(q);
      if (at > 0) continue;
      if ((q.hold ?? 1) > 1) {
        this.charge = q;
        this.chargeFor = 0;
        return this.pad();
      }
      this.wait = Math.round((punish || early ? 24 : 120) + this.r() * 80 * (1.3 - L.aggression) + L.noise * 50);
      return this.pad(q.btn);
    }
    return undefined;
  }

  private readLanding(w: World, me: Fighter, foe: Seen, d: number): boolean {
    const L = CPU.levels[this.level]!;
    const def = actionsOf(spec(me))[me.mode === 1 && spec(me).actions.main.length > 1 ? 1 : 0]!;
    const shot = def.spawns?.[0];
    if (!shot || foe.vy >= 0) return false;
    let y = foe.y - groundAt(w.stage, foe.x, foe.z, foe.y);
    let v = foe.vy;
    let t = -L.delay;
    while (y > 0 && t < 70) {
      v = Math.max(SYSTEM.move.terminal, v - SYSTEM.move.gravity);
      y += v;
      t++;
    }
    const slack = shot.at + d / shot.shot.speed - t;
    return slack > 0 && slack < 21 && this.roll(`e${foe.slot}.${Math.round((w.frame + t) / 24)}`, L.punish * (1 - L.noise));
  }

  private move(w: World, me: Fighter, foe: Seen): number {
    const L = CPU.levels[this.level]!;
    const h = HABITS[spec(me).id]!;
    const mate = allyOf(w, me);
    const order = mate?.order ?? 0;
    const d = len(foe.x - me.x, foe.z - me.z);
    const twin = mate !== undefined && alive(mate) && spec(me).cost === 3000 && spec(mate).cost === 3000;
    const scale = order === 1 ? 0.62 : order === 2 ? 1.5 : twin ? (me.slot < mate.slot ? 0.8 : 1.3) : 1;
    const weak = me.hp < me.hpMax * 0.3 && me.burstLeft === 0 ? 1.25 : 1;
    const near = h.range[0] * scale * weak;
    const far = h.range[1] * scale * weak;
    const cost = dashCost(me);
    const reserve = cost * (0.4 + L.thrift * 1.7);

    const heading = (): void => {
      const y: Pad["y"] = d > far ? 1 : d < near ? -1 : this.r() < 0.42 - 0.3 * L.thrift ? 1 : 0;
      const x: Pad["x"] = this.r() < 0.5 ? 1 : -1;
      this.dir = d > far * 1.35 && this.r() < 0.6 ? [0, 1] : [this.dir[0] !== 0 && this.r() < 0.62 ? this.dir[0] : x, y];
      const e = w.stage.half - 26;
      if (Math.abs(me.x) > e || Math.abs(me.z) > e) this.dir = [this.dir[0], 1];
    };

    if (me.st === ST.ground) {
      this.falling = false;
      if (me.boost < SYSTEM.boostMax * 0.95) return this.pad();
      if (this.r() < 0.05 + L.noise * 0.75 && this.rest === 0) this.rest = Math.floor(8 + L.noise * 60 * this.r());
      if (this.rest > 0) return this.pad();
      heading();
      if (this.r() < h.high) {
        this.queue = Array.from({ length: 14 + Math.floor(this.r() * 16) }, () => this.pad(BTN.jump));
        return this.queue.shift()!;
      }
      this.dashLeft = 14 + Math.floor(this.r() * 26);
      this.queue = [this.pad(BTN.jump), this.pad(), this.pad(BTN.jump), this.pad(BTN.jump)];
      return this.queue.shift()!;
    }
    if (me.st === ST.dash) {
      if (me.boost < reserve) this.falling = true;
      if (this.falling && me.sf > 10) {
        if (this.r() < 0.4 * L.thrift && me.boost > SYSTEM.boost.step && me.sf > 14) {
          this.queue = this.step(this.dir[0] || 1, 0);
          return this.queue.shift()!;
        }
        return packPad({ x: 0, y: 0, btn: this.charge?.btn ?? 0 });
      }
      this.dashLeft--;
      if (this.dashLeft <= 0) {
        heading();
        this.dashLeft = 12 + Math.floor(this.r() * 26);
        this.queue = [this.pad(), this.pad(BTN.jump), this.pad(), this.pad(BTN.jump), this.pad(BTN.jump)];
        return this.queue.shift()!;
      }
      return this.pad(BTN.jump);
    }
    if (!me.grounded && (me.st === ST.fall || me.st === ST.rise || me.st === ST.dashEnd)) {
      if (me.boost < reserve || this.falling) {
        this.falling = true;
        return packPad({ x: this.dir[0], y: 0, btn: this.charge?.btn ?? 0 });
      }
      if (me.st === ST.dashEnd && this.r() > 0.3) return this.pad();
      if (this.r() < 0.16) {
        heading();
        this.dashLeft = 12 + Math.floor(this.r() * 24);
        this.queue = [this.pad(BTN.jump), this.pad(), this.pad(BTN.jump), this.pad(BTN.jump)];
        return this.queue.shift()!;
      }
      return this.pad();
    }
    return this.pad();
  }
}
