import { describe, expect, test } from "vite-plus/test";
import { DEG } from "#/math.ts";
import { ST, isReacting, type Fighter } from "#/sim/index.ts";
import {
  CARDS,
  MAIN_REST,
  MACHINES,
  SYSTEM,
  derived,
  isMelee,
  namesOf,
  reachOf,
  spentAt,
  trains,
  trunk,
  untechable,
  type ActionDef,
  type HitKind,
  type MoveCard,
} from "#/tuning/index.ts";
import { enter, parse, rig, struck } from "./drive.ts";

const FAR = 40;
const STEEP = 75 * DEG;
const SNIPES: Record<string, number> = {
  "halyard.cs": 1,
  "fresnel.cs": 2,
  "sextant.main": 2,
  "kedge.main.b": 2,
};
const STREAMS = ["ballast.main", "ballast.main.aft", "ballast.main.light", "kedge.main.a"];
const VOLLEYS = ["outrigger.main", "skipjack.main"];
const UNBROKEN = ["ballast b", "capstan melee", "halyard b", "halyard melee"];
const WOVEN = [
  "ballast spMelee",
  "ballast sub",
  "bollard spMelee.n",
  "bollard spShot.n",
  "bollard sub",
  "capstan spShot",
  "cutwater spMelee",
  "cutwater sub",
  "davit spMelee.n",
  "davit sub",
  "fender spMelee.side",
  "fender sub",
  "fid spMelee.n",
  "fid sub",
  "foghorn spShot",
  "fresnel spShot",
  "halyard spShot.side",
  "halyard sub.n",
  "harpoon spMelee",
  "harpoon spShot.n",
  "kedge spMelee",
  "limpet spMelee.n",
  "limpet sub.n",
  "outrigger spShot.fore",
  "semaphore sub",
  "sextant spMelee.back",
  "sextant sub.n",
  "skipjack spShot.side",
  "skipjack sub.n",
];

const shot = (c: MoveCard): ActionDef => c.def as ActionDef;
const shots = [...CARDS.values()].filter((c) => !isMelee(c.def) && c.def.spawns);
const mains = shots.filter((c) => c.weapon === "main" && !c.fly && !derived(c));
const lit = (c: MoveCard): boolean => shot(c).spawns![0]!.shot.kind === "laser";
const among = (ids: readonly string[], c: MoveCard): boolean => ids.includes(c.def.id);

const DASH = "8C 8 8C 8 8 8";
const STEP = "6 5 6 6 6 6";
const IDLE = parse("5")[0]!;
const LEAP = "5C*5 5";

function waits(c: MoveCard, escape: string, press: string): number {
  const r = rig([c.machine, null, 0, null], { dist: FAR });
  const me = r.w.fighters[0]!;
  const words = parse(enter(me, c));
  let spent = Infinity;
  for (let t = 0; t < 200; t++) {
    if (!words.length) words.push(...(t > spent ? parse(`${press} 5`) : [IDLE]));
    r.step([words.shift()!]);
    me.boost = SYSTEM.boostMax;
    if (t > spent && (me.meleeKey || (me.action && me.action !== c.def))) return t - spent;
    if (spent === Infinity && r.w.events.some((e) => e.t === "shoot" && e.a === me.slot)) {
      const a = shot(c);
      spent = t + spentAt(a) - a.spawns![0]!.at;
      words.push(...Array<number>(spent - t).fill(IDLE), ...(escape ? parse(escape) : []));
    }
  }
  return Infinity;
}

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
    const normal = mains.filter(
      (c) => !(c.def.id in SNIPES) && !STREAMS.includes(c.def.id) && !lit(c),
    );
    const slowest = Math.max(...normal.map((c) => shot(c).start));
    const beams = shots.filter((c) => !derived(c) && lit(c));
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
    const steps = { stagger: 30, midStagger: 42, heavyStagger: 56 } as const;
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
  const plain = mains.filter((c) => !among(STREAMS, c) && !lit(c));

  test("メインは、単発も連射も照射も、撃ち切ってから次の武装まで同じ間隔が空く", () => {
    const all = shots.filter((c) => c.weapon === "main");
    expect(all.some((c) => c.fly)).toBe(true);
    for (const c of all) {
      const { total, rest = 0 } = shot(c);
      expect(total + rest - spentAt(shot(c)), c.def.id).toBe(MAIN_REST);
    }
  });
  test.each(mains.map((c) => [c.def.id, c] as const))(
    "%s は、撃ち切った後にステップやジャンプをしても、間隔が明けるまで次の武装を出せない",
    (_id, c) => {
      const written = MACHINES[c.machine]!.routes.flatMap(([from, when, to]) =>
        trunk(from) === "main" && when !== "never" ? to : [],
      );
      const sided = [...CARDS.values()].some(
        (q) => q.machine === c.machine && q.key === "spShot.side",
      );
      const presses = Object.entries({
        sub: "5S",
        [sided ? "spShot.side" : "spShot"]: "6X",
        spMelee: "5Z",
        melee: "5B",
      });
      for (const [key, press] of presses) {
        if (written.some((k) => namesOf(key).includes(k))) continue;
        for (const escape of ["", STEP, LEAP])
          expect(waits(c, escape, press), `${escape} ${press}`).toBeGreaterThanOrEqual(MAIN_REST);
        expect(waits(c, DASH, press), press).toBeLessThan(MAIN_REST / 2);
      }
    },
  );
  test("動きながら撃つ照射は、撃っている間にステップしても最後まで出る", () => {
    const c = CARDS.get("fresnel.main")!;
    const burns = (escape: string): number => {
      const r = rig([c.machine, null, 0, null], { dist: FAR });
      let frames = 0;
      r.play([`${enter(r.w.fighters[0]!, c)} 5*${shot(c).start} ${escape} 5*60`], 0, () => {
        frames += r.w.shots.some((s) => s.source === c.def.id) ? 1 : 0;
      });
      return frames;
    };
    expect(burns(STEP)).toBeGreaterThan(0);
    expect(burns(STEP)).toBe(burns("5*6"));
  });
  test.each(["fresnel.main", "kedge.main.a"])(
    "%s は、撃っている間に敵が射角の外へ出たら、足を止めて振り向き、敵へ撃ち続ける",
    (id) => {
      const c = CARDS.get(id)!;
      const ends = (way: string): { turned: number; state: number; hits: number } => {
        const r = rig([c.machine, null, 0, null], { dist: 80 });
        const me = r.w.fighters[0]!;
        const seen = { turned: 0, state: -1, hits: 0 };
        r.play([`4*20 4A 4*${shot(c).start} ${way}*24`], 0, () => {
          if (!me.action) return;
          seen.turned = me.turnedAround;
          seen.state = me.state;
          seen.hits += r.w.events.some((e) => e.t === "hit") ? 1 : 0;
        });
        return seen;
      };
      expect(ends("4")).toMatchObject({ turned: 0, state: ST.ground });
      expect(ends("2")).toMatchObject({ turned: 1, state: ST.act });
      expect(ends("2").hits).toBe(ends("4").hits);
    },
  );
  test("メインから直接キャンセルできるのは、書き出したつなぎだけ", () => {
    const direct = MACHINES.flatMap((m) =>
      m.routes.flatMap(([from, when, to]) =>
        trunk(from) === "main" && when !== "never"
          ? to.filter((k) => k !== "main").map((k) => `${m.id} ${k.replace("melee.", "")}`)
          : [],
      ),
    );
    expect(direct.sort()).toEqual([...UNBROKEN, ...WOVEN].sort());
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

test("砲で狙う武装は、真上と真下へ撃てない", () => {
  for (const c of shots.filter((s) => trains(shot(s)))) {
    const { up, down } = reachOf(shot(c));
    expect(Math.max(up, down), c.def.id).toBeLessThan(STEEP);
  }
});
