import { ST, type Fighter, type World, bySlot } from "../sim/state.ts";
import { MACHINES, SYSTEM } from "../tuning.ts";

export type Cause = "land" | "dry" | "act" | "melee" | "fly" | "move" | "still";

export interface Wound {
  frame: number;
  slot: number;
  by: number;
  cause: Cause;
  blind: boolean;
  damage: number;
  hits: number;
  source: string;
  last: number;
  dead: boolean;
}

interface Before {
  st: number;
  boost: number;
  mk: string;
  acting: boolean;
  target: number;
  taken: number;
}

export const CAUSE: Record<Cause, { name: string; advice: string }> = {
  land: { name: "着地の硬直", advice: "ブーストを残して早めに降りるか、陰に降りる。残せないときは、相手がこちらを見ていない間に降りる" },
  dry: { name: "ブースト切れの落下", advice: "使い切る前に降り始める。落ちている間は避ける手が何も残らない" },
  act: { name: "足を止めて撃つ間", advice: "足の止まる武装は、相手の着地の直後か、相手が別の方を見ているときに使う" },
  melee: { name: "格闘の途中", advice: "踏み込む前に、もう1機の敵がこちらを見ていないかを確かめる。当てた後はステップで離れる" },
  fly: { name: "変形中", advice: "飛んでいる間は、ステップも盾も出ない。狙われたら早めに解いて、ステップで避ける" },
  move: { name: "動いている間", advice: "同じ向きに動き続けると当たる。ダッシュの終わりにステップを挟むと誘導が切れる" },
  still: { name: "立ち止まり、歩き", advice: "赤い照準の距離では歩かない。小さく跳ぶだけでも射線がずれる" },
};

const causeOf = (b: Before): Cause => {
  if (b.st === ST.land) return "land";
  if (b.mk) return "melee";
  if (b.st === ST.morph) return "fly";
  if (b.acting) return "act";
  if ((b.st === ST.fall || b.st === ST.dashEnd || b.st === ST.stepEnd) && b.boost < SYSTEM.boostMax * 0.06) return "dry";
  return b.st === ST.ground || b.st === ST.slide ? "still" : "move";
};

export class Ledger {
  readonly wounds: Wound[] = [];
  readonly gauge: [number, number][] = [];
  private was = new Map<number, Before>();
  private open = new Map<number, Wound>();

  before(w: World): void {
    for (const f of w.fighters) this.was.set(f.slot, { st: f.st, boost: f.boost, mk: f.mk, acting: f.st === ST.act, target: f.target, taken: f.taken });
  }

  after(w: World): void {
    if (w.frame % 30 === 0) this.gauge.push([w.gauge[0], w.gauge[1]]);
    for (const e of w.events) {
      if (e.t !== "hit") continue;
      const b = this.was.get(e.a);
      const f = bySlot(w, e.a);
      if (!b || !f) continue;
      let o = this.open.get(e.a);
      if (!o || b.taken <= 0) {
        o = { frame: w.frame, slot: e.a, by: e.b, cause: causeOf(b), blind: e.b !== b.target, damage: 0, hits: 0, source: e.s, last: w.frame, dead: false };
        this.open.set(e.a, o);
        this.wounds.push(o);
      }
      o.damage += e.v;
      o.hits++;
      o.last = w.frame;
      b.taken = 1;
    }
    for (const e of w.events) if (e.t === "kill") {
      const o = this.open.get(e.a);
      if (o) o.dead = true;
      this.open.delete(e.a);
    }
  }
}

export interface Lesson {
  rows: { cause: Cause; count: number; damage: number; share: number }[];
  total: number;
  blind: number;
  advice: string[];
  scenes: Wound[];
}

export const clock = (frame: number): string => `${Math.floor(frame / 3600)}:${String(Math.floor(frame / 60) % 60).padStart(2, "0")}`;

export function lessonOf(l: Ledger, w: World, slot: number, shown = 3): Lesson {
  const mine = l.wounds.filter((o) => o.slot === slot);
  const total = mine.reduce((s, o) => s + o.damage, 0);
  const rows = (Object.keys(CAUSE) as Cause[]).map((cause) => {
    const of = mine.filter((o) => o.cause === cause);
    const damage = of.reduce((s, o) => s + o.damage, 0);
    return { cause, count: of.length, damage, share: total ? damage / total : 0 };
  }).filter((r) => r.count).sort((a, b) => b.damage - a.damage);
  const blind = total ? mine.filter((o) => o.blind).reduce((s, o) => s + o.damage, 0) / total : 0;
  const f = bySlot(w, slot) as Fighter;
  const advice: string[] = [];
  if (rows[0]) advice.push(CAUSE[rows[0].cause].advice);
  if (blind > 0.45 && w.fighters.length > 2) advice.push("見ていない敵からの被弾が半分に近い。サーチで2機を交互に見て、離れた敵の位置を覚える");
  if (f.deaths && MACHINES[f.machine]!.cost === 3000 && w.gauge[f.team] <= 0 && f.deaths > 1) advice.push("コスト3000が2回落ちると、それだけで戦力が尽きる。1回目は先に、2回目は相方の後に落ちる");
  const scenes = [...mine].sort((a, b) => b.damage + (b.dead ? 60 : 0) - a.damage - (a.dead ? 60 : 0)).slice(0, shown).sort((a, b) => a.frame - b.frame);
  return { rows, total, blind, advice, scenes };
}
