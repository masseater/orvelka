import { describe, expect, test } from "vite-plus/test";
import { ST, isReacting, type Fighter } from "#/sim/index.ts";
import {
  CARDS,
  MAIN_REST,
  MACHINES,
  SYSTEM,
  derived,
  isMelee,
  trunk,
  untechable,
  type ActionDef,
  type HitKind,
  type MoveCard,
} from "#/tuning/index.ts";
import { enter, parse, rig, struck } from "./drive.ts";

const FAR = 40;
const SNIPES: Record<string, number> = {
  "halyard.cs": 1,
  "fresnel.cs": 2,
  "sextant.main": 2,
  "kedge.main.b": 2,
};
const STREAMS = [
  "ballast.main",
  "ballast.main.aft",
  "ballast.main.light",
  "fresnel.main",
  "kedge.main.a",
];
const VOLLEYS = ["outrigger.main", "outrigger.main.away", "skipjack.main"];
const UNBROKEN = ["ballast b", "capstan melee", "halyard b", "halyard melee"];

const shot = (c: MoveCard): ActionDef => c.def as ActionDef;
const shots = [...CARDS.values()].filter((c) => !isMelee(c.def) && c.def.spawns);
const mains = shots.filter((c) => c.weapon === "main" && !c.fly && !derived(c));
const lastShot = (a: ActionDef): number => Math.max(a.start, ...a.spawns!.map((s) => s.at));
const among = (ids: readonly string[], c: MoveCard): boolean => ids.includes(c.def.id);

const DASH = "8C 8 8C 8 8 8";
const STEP = "6 5 6 6 6 6";
const IDLE = parse("5")[0]!;
const LEAP = "5C*5 5";

function follow(c: MoveCard, escape: string, button: string): { linked: boolean; next: number } {
  const r = rig([c.machine, null, 0, null], { dist: FAR });
  const [me, foe] = [r.w.fighters[0]!, r.w.fighters[1]!];
  foe.hp = foe.hpMax = 9999;
  const words = parse(enter(me, c));
  const queue: number[] = [];
  let [fired, next, hit] = [0, 0, 0];
  for (let t = 0; t < 200; t++) {
    me.ammo = me.ammo.map((n) => Math.max(n, 3));
    me.boost = SYSTEM.boostMax;
    if (fired && !queue.length) queue.push(...parse(`5${button} 5`));
    r.step([words.shift() ?? (fired ? queue.shift()! : IDLE)]);
    for (const e of r.w.events) {
      if (e.t === "shoot" && e.a === me.slot && !fired) {
        fired = r.w.frame;
        queue.push(...(escape ? parse(escape) : []));
      }
      if (e.t !== "hit" || e.b !== me.slot) continue;
      if (hit && r.w.frame > hit + 8) return { linked: true, next };
      hit ||= r.w.frame;
    }
    const moved = me.meleeKey !== "" || (me.action !== null && me.moveFrame <= 2);
    if (fired && !next && r.w.frame > fired + 3 && moved) next = r.w.frame - fired;
    if (hit && r.w.frame > hit + 1 && !isReacting(foe)) break;
  }
  return { linked: false, next };
}

describe("射撃の原則", () => {
  test("狙撃は2発でダウンする。HALYARD の帆柱狙撃だけは1発", () => {
    for (const [id, count] of Object.entries(SNIPES)) {
      const { down } = shot(CARDS.get(id)!).spawns![0]!.shot;
      expect(Math.ceil(SYSTEM.damage.downLimit / down), id).toBe(count);
    }
  });
  test("狙撃と照射の発生は、どの普通のメインよりも遅い", () => {
    const normal = mains.filter((c) => !(c.def.id in SNIPES) && !STREAMS.includes(c.def.id));
    const slowest = Math.max(...normal.map((c) => shot(c).start));
    const beams = shots.filter((c) => !derived(c) && shot(c).spawns![0]!.shot.kind === "laser");
    for (const c of [...beams, ...Object.keys(SNIPES).map((id) => CARDS.get(id)!)])
      expect(shot(c).start, c.def.id).toBeGreaterThan(slowest);
  });
  test("狙撃の銃口補正は、弾が出る瞬間まで続く。横へ歩く敵には遠くても当たり、横へBDし続ける敵には外れる", () => {
    const hits = (id: string, course: string): boolean => {
      const c = CARDS.get(id)!;
      const r = rig([c.machine, null, 1, null], { dist: 100 });
      const [me, foe] = [r.w.fighters[0]!, r.w.fighters[1]!];
      const [mine, theirs] = [parse(enter(me, c)), parse(course)];
      for (let t = 0; t < 120; t++) {
        foe.boost = Math.max(foe.boost, SYSTEM.boostMax / 2);
        r.step(
          [0, 1, 2, 3].map(
            (k) => (k === me.slot ? mine[t] : k === foe.slot ? theirs[t] : undefined) ?? IDLE,
          ),
        );
      }
      return r.log.some((e) => e.t === "hit" && e.a === foe.slot);
    };
    for (const id of Object.keys(SNIPES)) {
      expect(hits(id, "6*120"), id).toBe(true);
      expect(hits(id, "6C 6 6C 6*120"), id).toBe(false);
    }
  });
  test("照射は、かすると受け身の取れるダウンになる", () => {
    const beams = shots.flatMap((c) =>
      shot(c)
        .spawns!.filter((s) => s.shot.kind === "laser")
        .map((s) => [c.def.id, s.shot.hit] as const),
    );
    expect(beams.length).toBeGreaterThan(0);
    for (const [id, hit] of beams) {
      expect(hit, id).toBe("knock");
      expect(untechable(hit), id).toBe(false);
    }
  });
});

describe("ステップと BD の原則", () => {
  const LEAD = [0, 4, 8, 12];
  const hunters = shots.filter((c) => shot(c).spawns!.some((s) => s.shot.hunts));

  function caught(c: MoveCard, moves: string): number {
    const hits = LEAD.map((lead) => {
      const r = rig([c.machine, null, 0, null], { dist: 100 });
      const [me, foe] = [r.w.fighters[0]!, r.w.fighters[1]!];
      const mine = parse(enter(me, c));
      const theirs = parse(`5*${lead + 1} ${Array(12).fill(moves).join(" ")}`);
      for (let t = 0; t < 170; t++) {
        const words = Array<number>(4).fill(IDLE);
        words[me.slot] = mine[t] ?? IDLE;
        words[foe.slot] = theirs[t] ?? IDLE;
        r.step(words);
      }
      return r.log.some((e) => e.t === "hit" && e.a === foe.slot) ? 1 : 0;
    });
    return hits.reduce<number>((n, one) => n + one, 0) / hits.length;
  }

  test("ステップを狩る武装は、連打には当たり、ステップから BD へ移れば外れる", () => {
    expect(hunters.length).toBeGreaterThanOrEqual(5);
    for (const c of hunters) {
      expect(caught(c, "6 5 6 6*24 5*2"), c.def.id).toBeGreaterThanOrEqual(0.75);
      expect(caught(c, "6 5 6 6*3 6C 6 6C 6*20 5*4"), c.def.id).toBeLessThanOrEqual(0.25);
    }
  });
  test("地面で左右へステップし続けると、ブーストが尽きる", () => {
    const r = rig([0, null, null, null]);
    let least = Infinity;
    r.play([Array(8).fill("6 5 6 6*26 4 5 4 4*26").join(" ")], 0, () => {
      least = Math.min(least, r.w.fighters[0]!.boost);
    });
    expect(least).toBeLessThanOrEqual(0);
  });
});

describe("当たりの原則", () => {
  const hurt = (kind: HitKind, melee: boolean, flinch = 1): Fighter => {
    const r = rig([0, null, 0, null], { dist: FAR });
    const [me, foe] = [r.w.fighters[0]!, r.w.fighters[1]!];
    struck(r.w, me, foe, kind, 0, 1, melee, 0, { flinch });
    return me;
  };
  test("よろけの長さは段階だけで決まり、射撃でも格闘でも同じ", () => {
    const steps = { stagger: 28, midStagger: 42, heavyStagger: 56 } as const;
    for (const [kind, frames] of Object.entries(steps))
      for (const melee of [true, false]) {
        const me = hurt(kind as keyof typeof steps, melee);
        expect([me.state, me.stateLength], kind).toEqual([ST.stagger, frames]);
      }
  });
  test("ひるみは何も失わず、引き寄せはスタンとして固まる", () => {
    expect(isReacting(hurt("stagger", false, 0.34))).toBe(false);
    expect(hurt("kneel", false).state).toBe(ST.stun);
  });
});

describe("つなぎの原則", () => {
  const plain = mains.filter((c) => !among(STREAMS, c));

  test("メインは、撃ち終えてから次の武装まで、最低時間が空く", () => {
    for (const c of plain)
      expect(shot(c).total - lastShot(shot(c)), c.def.id).toBeGreaterThanOrEqual(MAIN_REST);
  });
  test("メインから直接キャンセルできるのは、例外に挙げた機体だけ", () => {
    const direct = MACHINES.flatMap((m) =>
      m.routes.flatMap(([from, when, to]) =>
        trunk(from) === "main" && when !== "never"
          ? to.filter((k) => k !== "main").map((k) => `${m.id} ${k.replace("melee.", "")}`)
          : [],
      ),
    );
    expect(direct.sort()).toEqual(UNBROKEN);
  });
  test("メインを撃ち続けても、ステップやジャンプを挟んでも、メインにも格闘にもつながらない", () => {
    const felling = (c: MoveCard): boolean => shot(c).spawns!.some((s) => s.shot.hit === "float");
    const strict = plain.filter(
      (c) =>
        !among(VOLLEYS, c) && !felling(c) && !UNBROKEN.includes(`${MACHINES[c.machine]!.id} melee`),
    );
    expect(strict.length).toBeGreaterThan(8);
    for (const c of strict)
      for (const escape of ["", STEP, LEAP])
        for (const button of ["A", "B"])
          expect(follow(c, escape, button).linked, `${c.def.id} ${escape} ${button}`).toBe(false);
  });
  test("メインは、BD を挟めばメインにも格闘にもつながる", () => {
    const c = CARDS.get("cutwater.main")!;
    for (const button of ["A", "B"]) {
      const { linked, next } = follow(c, DASH, button);
      expect(linked, button).toBe(true);
      expect(next, button).toBeLessThan(MAIN_REST / 2);
    }
  });
  test("動きながら撃ったメインの硬直は、ステップもジャンプも出せるが、残る", () => {
    const states = { [STEP]: ST.step, [LEAP]: ST.rise };
    for (const [escape, state] of Object.entries(states)) {
      const r = rig([MACHINES.findIndex((m) => m.id === "cutwater"), null, 0, null], { dist: FAR });
      const me = r.w.fighters[0]!;
      r.play(["5A"]);
      while (!r.w.events.some((e) => e.t === "shoot")) r.play(["5"]);
      let moved = false;
      r.play([escape], 0, () => {
        moved ||= me.state === state && me.action !== null;
      });
      expect(moved, escape).toBe(true);
    }
  });
});
