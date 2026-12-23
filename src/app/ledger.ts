import { canHaul } from "../sim/line.ts";
import { ST, type Fighter, type World, allyOf, bySlot } from "../sim/state.ts";
import { MACHINES, SYSTEM } from "../tuning.ts";

export type Cause = "land" | "dry" | "act" | "melee" | "move" | "still" | "rope";

export interface Wound {
  frame: number;
  slot: number;
  by: number;
  cause: Cause;
  blind: boolean;
  damage: number;
  hits: number;
  source: string;
  savable: boolean;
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
  saver: boolean;
}

export const CAUSE: Record<Cause, { name: string; advice: string }> = {
  land: { name: "着地の硬直", advice: "ブーストを残して早めに降りるか、陰に降りる。残せないときは、相方の綱が巻き終わっているかを見てから跳ぶ" },
  dry: { name: "ブースト切れの落下", advice: "使い切る前に降り始める。落ちている間は相方の綱で引いてもらえる" },
  act: { name: "足を止めて撃つ間", advice: "足の止まる武装は、相手の着地の直後か、相手が別の方を見ているときに使う" },
  melee: { name: "格闘の途中", advice: "踏み込む前に、もう1機の敵がこちらを見ていないかを確かめる。当てた後はステップで離れる" },
  move: { name: "動いている間", advice: "同じ向きに動き続けると当たる。ダッシュの終わりにステップを挟むと誘導が切れる" },
  still: { name: "立ち止まり、歩き", advice: "赤い照準の距離では歩かない。小さく跳ぶだけでも射線がずれる" },
  rope: { name: "敵の綱", advice: "敵二人の間に張られた綱は、ステップなら通れる" },
};

const causeOf = (b: Before, source: string): Cause => {
  if (source === "line.trip") return "rope";
  if (b.st === ST.land) return "land";
  if (b.mk) return "melee";
  if (b.acting) return "act";
  if ((b.st === ST.fall || b.st === ST.dashEnd || b.st === ST.stepEnd) && b.boost < SYSTEM.boostMax * 0.06) return "dry";
  return b.st === ST.ground || b.st === ST.slide ? "still" : "move";
};

export class Ledger {
  readonly wounds: Wound[] = [];
  readonly gauge: [number, number][] = [];
  readonly missed = [0, 0, 0, 0];
  readonly splices = [0, 0, 0, 0];
  private was = new Map<number, Before>();
  private open = new Map<number, Wound>();

  before(w: World): void {
    for (const f of w.fighters) {
      const mate = allyOf(w, f);
      this.was.set(f.slot, { st: f.st, boost: f.boost, mk: f.mk, acting: f.st === ST.act, target: f.target, taken: f.taken, saver: mate !== undefined && canHaul(w, mate) });
    }
  }

  after(w: World): void {
    if (w.frame % 30 === 0) this.gauge.push([w.gauge[0], w.gauge[1]]);
    for (const e of w.events) {
      if (e.t === "splice") this.splices[e.a]!++;
      if (e.t !== "hit") continue;
      const b = this.was.get(e.a);
      const f = bySlot(w, e.a);
      if (!b || !f) continue;
      let o = this.open.get(e.a);
      if (!o || b.taken <= 0) {
        o = { frame: w.frame, slot: e.a, by: e.b, cause: causeOf(b, e.s), blind: e.b !== b.target, damage: 0, hits: 0, source: e.s, savable: b.saver, last: w.frame, dead: false };
        this.open.set(e.a, o);
        this.wounds.push(o);
        const mate = allyOf(w, f);
        if (mate && b.saver && (o.cause === "land" || o.cause === "dry")) this.missed[mate.slot]!++;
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
  if (l.missed[slot]! >= 2) advice.push(`相方が着地で撃たれたとき、綱を引けたのに引かなかった場面が${l.missed[slot]}回ある`);
  if (f.deaths && MACHINES[f.machine]!.cost === 3000 && w.gauge[f.team] <= 0 && f.deaths > 1) advice.push("コスト3000が2回落ちると、それだけで戦力が尽きる。1回目は先に、2回目は相方の後に落ちる");
  const scenes = [...mine].sort((a, b) => b.damage + (b.dead ? 60 : 0) - a.damage - (a.dead ? 60 : 0)).slice(0, shown).sort((a, b) => a.frame - b.frame);
  return { rows, total, blind, advice, scenes };
}
