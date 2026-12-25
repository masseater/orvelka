import { describe, expect, test } from "vite-plus/test";
import { ST, isReacting, steadied } from "#/sim/index.ts";
import { ready, rig, type Rig } from "#/trials/index.ts";
import { CARDS, MACHINES, isMelee } from "#/tuning/index.ts";
import { FIRED, SOON, noticeOf } from "./alarm.ts";
import { Lookout, threatsTo, type Threat } from "./threats.ts";

const FLYING = MACHINES.flatMap((m, i) => (m.draft ? [] : [[m.name, i] as const]));
const attacks = (list: readonly Threat[]): Threat[] => list.filter((t) => t.kind !== "lock");
const duel = (id: string, dist: number): Rig =>
  rig([MACHINES.findIndex((m) => m.id === id.split(".")[0]), null, 0, null], {
    dist,
    training: true,
  });

describe("警告", () => {
  test.each(FLYING)(
    "%s の攻撃は、止まっている相手に当たる前に、避ける間を残して知らせる",
    (_name, machine) => {
      const late = FIRED.filter((c) => c.machine === machine).flatMap((c) =>
        [24, 60, 120].flatMap((dist) => {
          const q = noticeOf(c, dist);
          return q && q.lead < Math.min(SOON, q.span - 3)
            ? [`${c.id} ${dist}m ${q.lead}コマ前`]
            : [];
        }),
      );
      expect(late).toEqual([]);
    },
  );

  test.each(FLYING)("%s の連続技を受けている間は、続きの段を知らせない", (_name, machine) => {
    for (const c of FIRED.filter(
      (q) => q.machine === machine && isMelee(q.def) && q.def.stages.length > 1 && !q.fly,
    )) {
      const r = rig([machine, null, 0, null], { dist: 24, training: true });
      const [f, foe] = r.w.fighters;
      const look = new Lookout();
      const called: number[] = [];
      let [n, hits, done] = [0, 0, false];
      r.play([`${ready(f!, c)} ${"5B 5*3 ".repeat(30)}`], 0, (w) => {
        n++;
        done ||= hits > 0 && !f!.meleeKey;
        if (done) return;
        hits += w.events.filter((e) => e.t === "hit" && e.a === foe!.slot).length;
        if (attacks(look.list(w, foe!)).length && hits && isReacting(foe!)) called.push(n);
      });
      expect([c.id, hits > 1, called]).toEqual([c.id, true, []]);
    }
  });

  test("誘導を切れば、向かって来ていた弾の知らせは消える", () => {
    const r = duel("halyard.main", 110);
    const [f, foe] = r.w.fighters;
    const look = new Lookout();
    const seen: number[] = [];
    r.play([ready(f!, CARDS.get("halyard.main")!), undefined, "5*22 6 5 6*2"], 40, (w) =>
      seen.push(attacks(look.list(w, foe!)).filter((t) => !t.wait).length),
    );
    const cut = r.log.find((e) => e.t === "cut" && e.a === foe!.slot)!.f - r.log[0]!.f;
    expect(seen.slice(0, cut).some((q) => q > 0)).toBe(true);
    expect(seen.slice(cut + 1).every((q) => q === 0)).toBe(true);
    expect(r.log.some((e) => e.t === "hit")).toBe(false);
  });

  test("着地で固まっている間も、当たる弾の知らせは消えない", () => {
    const r = duel("halyard.main", 60);
    const [f, foe] = r.w.fighters;
    const due: number[] = [];
    r.play([ready(f!, CARDS.get("halyard.main")!)], 30, (w) => {
      Object.assign(foe!, { state: ST.land, stateFrame: 0, stateLength: 24 });
      due.push(...attacks(threatsTo(w, foe!)).map((t) => t.due));
    });
    expect(Math.min(...due)).toBeLessThan(12);
  });

  test("届かない格闘と、横を抜ける弾は、赤で知らせない", () => {
    const far = duel("halyard.n", 200);
    far.play(["B"], 60, (w) => expect(attacks(threatsTo(w, w.fighters[1]!))).toEqual([]));
    const past = duel("halyard.main", 110);
    const foe = past.w.fighters[1]!;
    past.play(["A", undefined, "5*2 6C 6 6C 6*60"], 0, (w) => {
      if (foe.state === ST.dash && !w.shots.some((s) => s.tracking))
        expect(attacks(threatsTo(w, foe)).filter((t) => !t.wait)).toEqual([]);
    });
  });

  test("狙いを固めた狙撃は、そこに留まる相手へは赤で知らせ、横へ歩いて外れる相手へは知らせない", () => {
    const snipes = FIRED.filter((c) => !isMelee(c.def) && c.def.steady !== undefined);
    expect(snipes.length).toBeGreaterThan(0);
    for (const c of snipes)
      for (const [walk, lands] of [
        ["5*90", true],
        ["6*90", false],
      ] as const) {
        const r = duel(c.id, 130);
        const [f, foe] = r.w.fighters;
        const red: boolean[] = [];
        r.play([`5*20 ${ready(f!, c)}`, undefined, walk], 40, (w) => {
          if (steadied(f!) || w.shots.length)
            red.push(attacks(threatsTo(w, foe!)).some((q) => !q.wait));
        });
        expect([
          c.id,
          walk,
          red.length > 0,
          red.some(Boolean),
          r.log.some((e) => e.t === "hit"),
        ]).toEqual([c.id, walk, true, lands, lands]);
      }
  });
});
