import { describe, expect, test } from "vite-plus/test";
import { DEG, atan2, len2, wrap } from "#/math.ts";
import { ST, meleeOf, type Fighter } from "#/sim/index.ts";
import {
  CARDS,
  MACHINES,
  SYSTEM,
  derived,
  isMelee,
  machineIndex,
  windup,
  type MeleeDef,
} from "#/tuning/index.ts";
import { ready, rig, struck, type Rig } from "./drive.ts";

const F = machineIndex("fid");
const { n, d } = MACHINES[F]!.melee as Record<"n" | "d", MeleeDef>;

interface Run {
  speeds: number[];
  ways: number[];
}

function run(r: Rig, script: string, drift = 0): Run {
  const [me, foe] = r.w.fighters as [Fighter, Fighter];
  const out: Run = { speeds: [], ways: [] };
  r.play([script], 90, () => {
    foe.x += drift;
    if (!meleeOf(me) || me.meleePhase) return;
    out.speeds.push(len2(me.vx, me.vz));
    out.ways.push(atan2(me.vx, me.vz));
  });
  return out;
}

const facing = (dist: number, machine = F): Rig =>
  rig([machine, null, machineIndex("halyard"), null], { dist });

const landsAt = (machine: number, dist: number): number => {
  const r = facing(dist, machine);
  r.play(["5B"], 90);
  return r.log.find((e) => e.t === "hit")?.f ?? Infinity;
};

describe("格闘の踏み込み", () => {
  test("種別が格闘寄りなほど速い。出足や伸びが特徴の機体は、同じ種別の普通の機体と、見て分かるほど違う", () => {
    const usual = ["fid", "fender", "halyard", "fresnel", "kedge"].map((id) =>
      landsAt(machineIndex(id), 60),
    );
    expect(usual).toEqual(usual.toSorted((a, b) => a - b));
    expect(new Set(usual).size).toBe(usual.length);
    const lead = (id: string, plain: string, dist: number): number =>
      landsAt(machineIndex(plain), dist) - landsAt(machineIndex(id), dist);
    expect(lead("cutwater", "fid", 60)).toBeGreaterThanOrEqual(6);
    expect(lead("skipjack", "halyard", 30)).toBeGreaterThanOrEqual(7);
  });
  test("立った所からは遅く出て、決めたコマ数でいちばん速くなる", () => {
    const { speeds } = run(facing(n.stretch - 4), "5B");
    expect(speeds[0]).toBeCloseTo(n.early, 5);
    expect(speeds).toEqual(speeds.toSorted((a, b) => a - b));
    expect(speeds.findIndex((v) => v > n.speed - 0.001)).toBe(n.ramp);
  });
  test("ダッシュから出すと、そのときの速さから走り始める", () => {
    const r = facing(140);
    r.play(["8C 8 8C 8*7"]);
    const before = r.w.fighters[0]!.vz;
    const { speeds } = run(r, "8B");
    expect(speeds[0]).toBeGreaterThan(n.early * 1.5);
    expect(speeds[0]).toBeCloseTo(Math.min(d.speed, -before), 1);
  });
  test("動けない敵へは、最初からいちばん速く走る", () => {
    const r = facing(70);
    struck(r.w, r.w.fighters[1]!, r.w.fighters[0]!, "stun", 0, -1, false);
    expect(run(r, "5B").speeds[0]).toBeCloseTo(n.speed, 5);
  });
  test("敵へ曲がるのは、誘導が続く距離まで。そこから先は、まっすぐ走る", () => {
    const { speeds, ways } = run(facing(n.stretch - 4), "5B", 1.2);
    let ran = 0;
    const turning = ways.slice(1).filter((way, i) => {
      ran += speeds[i]!;
      return ran < n.track - windup(n) === (way === ways[i]);
    });
    expect(turning).toEqual([]);
    expect(ran).toBeGreaterThan(n.track);
  });
  test.each(
    [...CARDS.values()]
      .filter((c) => isMelee(c.def) && /\.[nfsd]$/.test(c.id))
      .map((c) => [c.id, c] as const),
  )("%s は、相手が遠くても目の前でも、走った勢いのまま斬りへ入る", (_, c) => {
    for (const dist of [400, 70]) {
      const r = rig([c.machine, null, F, null], { dist });
      const me = r.w.fighters[0]!;
      let [vx, vz, lost] = [0, 0, 0];
      r.play([ready(me, c)], 60, () => {
        const v = len2(vx, vz);
        if (meleeOf(me) && me.meleeStage === 0 && me.moveFrame <= 5 && v > 0)
          lost = Math.max(lost, v - (me.vx * vx + me.vz * vz) / v);
        [vx, vz] = [me.vx, me.vz];
      });
      expect(lost).toBeLessThan(SYSTEM.melee.rush.brake + 0.01);
    }
  });
  test.each(
    [...CARDS.values()]
      .filter((c) => isMelee(c.def) && !c.fly && !derived(c))
      .map((c) => [c.id, c] as const),
  )("%s は、よろけた敵が60m上にいても下にいても、高さを合わせてから斬る", (_, c) => {
    const missed = [25, 60].flatMap((dist) =>
      [-60, 60]
        .filter((above) => {
          const r = rig([c.machine, null, F, null], {
            dist: Math.min(dist, (c.def as MeleeDef).track * 0.9),
          });
          const [me, foe] = r.w.fighters as [Fighter, Fighter];
          Object.assign(me, {
            y: Math.max(0, -above),
            grounded: above < 0 ? 0 : 1,
            state: above < 0 ? ST.fall : ST.ground,
          });
          struck(r.w, foe, me, "stagger", 0, -1, false, Math.max(4, above));
          r.play([ready(me, c)], 60 + (c.def as MeleeDef).stages[0]!.start);
          return !r.log.some((e) => e.t === "hit" && e.a === foe.slot);
        })
        .map((above) => `${dist}m先の${above}m`),
    );
    expect(missed).toEqual([]);
  });
  test.each(MACHINES.map((m, i) => [m.id, i] as const))(
    "%s の横格闘は、レバーを入れた側へふくらみながら近づき、敵へ向いたまま当てる",
    (_, i) => {
      const { track } = MACHINES[i]!.melee.s;
      for (const [side, key] of [
        [1, "6B"],
        [-1, "4B"],
      ] as const) {
        const r = rig([i, null, F, null], { dist: track });
        const [me, foe] = r.w.fighters as [Fighter, Fighter];
        let [wide, off] = [0, 0];
        r.play([key], 90, () => {
          if (r.log.some((e) => e.t === "hit")) return;
          wide = Math.max(wide, me.x * side);
          if (meleeOf(me) && !me.meleePhase)
            off = Math.max(off, Math.abs(wrap(me.yaw - atan2(foe.x - me.x, foe.z - me.z))));
        });
        expect(r.log.some((e) => e.t === "hit" && e.a === foe.slot)).toBe(true);
        expect(wide).toBeGreaterThan(5);
        expect(off).toBeLessThan(6 * DEG);
      }
    },
  );
  test("回り込みは、誘導が切れる前にまっすぐへ戻る。届く長さの端からでも、立っている敵へ当たる", () => {
    const missed = MACHINES.filter((m, i) => {
      const { s } = m.melee;
      const r = rig([i, null, F, null], { dist: Math.min(s.stretch, s.track + windup(s)) - 2 });
      r.play(["6B"], 110);
      return !r.log.some((e) => e.t === "hit");
    });
    expect(missed.map((m) => m.id)).toEqual([]);
  });
  test("寄りきった相手が跳んで離れても、最初の一太刀は届く", () => {
    for (const away of ["2C*140", "6C*140"]) {
      const r = facing(n.track * 0.7);
      r.play(["5B", undefined, away], 140);
      expect(r.log.some((e) => e.t === "hit")).toBe(true);
    }
  });
});
