import { describe, expect, test } from "vite-plus/test";
import { ST, isReacting } from "#/sim/index.ts";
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
  type MoveCard,
} from "#/tuning/index.ts";
import { enter, parse, rig } from "./drive.ts";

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
    r.step([words.shift() ?? (fired ? queue.shift()! : parse("5")[0]!)]);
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
