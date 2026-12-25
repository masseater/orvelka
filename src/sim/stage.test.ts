import { describe, expect, test } from "vite-plus/test";
import { nextRandom } from "#/math.ts";
import { MACHINES, STAGES, SYSTEM, type Solid, type Stage } from "#/tuning/index.ts";
import { createWorld } from "./create.ts";
import { NEUTRAL } from "./input.ts";
import { groundAt, pushOut, segmentHit, surfaceAt } from "./stage.ts";
import { ST } from "./state.ts";
import { stepWorld } from "./world.ts";

const stages = STAGES.map((s) => [s.name, s] as const);
const dice = (seed: number): ((lo: number, hi: number) => number) => {
  const s = { seed };
  return (lo, hi) => lo + (hi - lo) * nextRandom(s);
};
const alone = (stage: Stage): Stage[] => stage.solids.map((s) => ({ ...stage, solids: [s] }));
const deep = (s: Solid, x: number, z: number): number => {
  if (s.t === "hill" || s.t === "ramp") return -99;
  if (s.t === "cyl") return s.r - Math.hypot(x - s.x, z - s.z);
  const c = Math.cos(s.yaw);
  const n = Math.sin(s.yaw);
  const lx = Math.abs((x - s.x) * c - (z - s.z) * n) - s.hx;
  const lz = Math.abs((x - s.x) * n + (z - s.z) * c) - s.hz;
  return lx > 0 && lz > 0 ? -Math.hypot(lx, lz) : -Math.max(lx, lz);
};

const rim = (s: Extract<Solid, { y1: number }>): [number, number][] =>
  Array.from({ length: 400 }, (_, i) => {
    const a = (i / 400) * Math.PI * 2;
    if (s.t === "cyl") return [s.x + Math.cos(a) * s.r, s.z + Math.sin(a) * s.r];
    const k = 1 / Math.max(Math.abs(Math.cos(a)) / s.hx, Math.abs(Math.sin(a)) / s.hz);
    const [lx, lz] = [Math.cos(a) * k, Math.sin(a) * k];
    return [
      s.x + lx * Math.cos(s.yaw) + lz * Math.sin(s.yaw),
      s.z - lx * Math.sin(s.yaw) + lz * Math.cos(s.yaw),
    ];
  });

test("上の面へ速く落ちれば横へ押し出されずに乗り、下から昇れば梁の下で止まる", () => {
  const stage = STAGES.find((s) => s.solids.some((q) => q.tag === "beam"))!;
  const quay = stage.solids.find((s) => s.tag === "quay") as Extract<Solid, { t: "box" }>;
  const p = { x: quay.x, y: quay.y1 - 3, z: quay.z, vx: 0, vy: -4, vz: 0 };
  pushOut(stage, p);
  expect([p.x, p.z]).toEqual([quay.x, quay.z]);
  const beam = stage.solids.find((s) => s.tag === "beam") as Extract<Solid, { t: "box" }>;
  const q = { x: beam.x, y: beam.y0 - SYSTEM.body.height + 0.5, z: beam.z, vx: 0, vy: 0.8, vz: 0 };
  pushOut({ ...stage, solids: [beam] }, q);
  expect(q).toEqual({ x: beam.x, y: beam.y0 - SYSTEM.body.height, z: beam.z, vx: 0, vy: 0, vz: 0 });
});

describe.each(stages)("%s", (_, stage) => {
  test("どのステージとも同じ広さで、開始位置は両軍が赤ロックの外にいて、足元が平ら", () => {
    expect(stage.half).toBe(STAGES[0]!.half);
    const [a, , c] = stage.spawns;
    const apart = Math.abs(a![1] - c![1]);
    expect(apart).toBeGreaterThan(Math.max(...MACHINES.map((m) => m.lock)) * 1.3);
    expect(apart).toBeLessThan(stage.half);
    for (const [x, z] of stage.spawns) {
      expect(groundAt(stage, x, z, 999)).toBeLessThan(1);
      for (const s of stage.solids) expect(deep(s, x, z)).toBeLessThan(-SYSTEM.body.radius);
    }
  });
  test("升目で絞った当たり判定は、一つずつ全部調べた結果と同じ", () => {
    const r = dice(7);
    const each = alone(stage);
    for (let i = 0; i < 1500; i++) {
      const [x, z, y] = [r(-stage.half, stage.half), r(-stage.half, stage.half), r(0, 90)];
      expect(surfaceAt(stage, x, z)).toBe(Math.max(...each.map((s) => surfaceAt(s, x, z))));
      expect(groundAt(stage, x, z, y)).toBe(Math.max(...each.map((s) => groundAt(s, x, z, y))));
      const far = i % 3 === 0 ? 200 : 14;
      const b = [x + r(-far, far), r(0, 60), z + r(-far, far)] as const;
      const hits = each.map((s) => segmentHit(s, x, y, z, ...b)).filter((v) => v >= 0);
      const all = segmentHit(stage, x, y, z, ...b);
      expect(all >= 0).toBe(hits.length > 0);
      if (hits.length)
        expect(
          Math.abs(all - Math.min(...hits)) * Math.hypot(b[0] - x, b[1] - y, b[2] - z),
        ).toBeLessThan(1.6);
    }
  });
  test("機体が挟まる細い隙間がない", () => {
    const solid = stage.solids.filter((s) => s.t === "box" || s.t === "cyl") as Extract<
      Solid,
      { y1: number }
    >[];
    const tight: string[] = [];
    for (const [i, p] of solid.entries())
      for (const q of solid.slice(i + 1)) {
        if (p.y0 >= q.y1 || q.y0 >= p.y1) continue;
        const gap = Math.min(...rim(p).map(([x, z]) => -deep(q, x, z)));
        if (gap > 1 && gap < SYSTEM.body.radius * 2.4)
          tight.push(`${p.tag}(${p.x},${p.z}) ${q.tag}(${q.x},${q.z}) ${gap.toFixed(1)}`);
      }
    expect(tight).toEqual([]);
  });
  test("どの向きから坂や箱へ入っても、1コマで段差より高くは持ち上がらない", () => {
    const { radius, stepUp, vaultRise } = SYSTEM.body;
    for (const s of stage.solids) {
      if (s.t === "hill") continue;
      const reach = (s.t === "cyl" ? s.r : Math.hypot(s.hx, s.hz)) + radius + 4;
      for (let i = 0; i < 48; i++) {
        const a = (i / 48) * Math.PI * 2;
        const [vx, vz] = [-Math.cos(a) * 2, -Math.sin(a) * 2];
        const p = { x: s.x - (vx * reach) / 2, y: 0, z: s.z - (vz * reach) / 2, vx, vy: 0, vz };
        p.y = groundAt(stage, p.x, p.z, "y0" in s ? s.y0 : 0);
        for (let n = 0; n < reach; n++) {
          const from = p.y;
          Object.assign(p, { x: p.x + vx, z: p.z + vz, vx, vz });
          pushOut(stage, p, i % 2 === 0);
          p.y = Math.max(p.y, groundAt(stage, p.x, p.z, p.y));
          expect(p.y - from, `${s.t} ${s.tag} (${s.x},${s.z}) ${i} ${n}`).toBeLessThan(
            stepUp + vaultRise,
          );
        }
      }
    }
  });
  test("撃破されたあとは、相方の近くで、敵から離れた、低い所へ戻る", () => {
    const r = dice(3);
    for (let i = 0; i < 120; i++) {
      const w = createWorld({
        stage: STAGES.indexOf(stage),
        seed: i,
        slots: [0, 1, 2, 3].map((machine) => ({ machine, burst: 0 })),
      });
      const [me, mate, a, b] = w.fighters;
      const spot = (): number => r(-0.95, 0.95) * stage.half;
      Object.assign(mate!, { x: spot(), z: spot() });
      for (const f of [a!, b!])
        Object.assign(f, { x: mate!.x + r(-120, 120), z: mate!.z + r(-120, 120) });
      Object.assign(me!, { state: ST.dead, stateFrame: 0, stateLength: 1 });
      stepWorld(w, [NEUTRAL, NEUTRAL, NEUTRAL, NEUTRAL]);
      expect(me!.state).toBe(ST.enter);
      const to = (f: { x: number; z: number }): number => Math.hypot(f.x - me!.x, f.z - me!.z);
      expect(to(mate!)).toBeLessThan(SYSTEM.respawn.apart + 5);
      expect(Math.min(to(a!), to(b!))).toBeGreaterThan(50);
      expect(Math.max(Math.abs(me!.x), Math.abs(me!.z))).toBeLessThan(stage.half);
      expect(groundAt(stage, me!.x, me!.z, SYSTEM.respawn.height)).toBeLessThanOrEqual(
        SYSTEM.respawn.roof,
      );
    }
  });
});
