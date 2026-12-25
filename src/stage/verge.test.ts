import type { Mesh } from "three/webgpu";
import { describe, expect, test } from "vite-plus/test";
import { Air } from "#/render/index.ts";
import { ST, createWorld, surfaceAt, type World } from "#/sim/index.ts";
import { STAGES, SYSTEM, type Stage } from "#/tuning/index.ts";
import { SIDES, onSide, spread, type Side } from "./border.ts";
import { LOOKS } from "./looks.ts";
import { Verge } from "./verge.ts";

const PLACE = 0;
const stage = STAGES[PLACE]!;
const edge = stage.half - SYSTEM.body.radius;
const own = new Set([0]);

function field(): { w: World; verge: Verge; swelling: () => boolean } {
  const w = createWorld({
    stage: PLACE,
    seed: 1,
    slots: [0, 1, 2, 3].map((machine) => ({ machine, burst: 0 })),
  });
  for (const f of w.fighters)
    Object.assign(f, { x: 0, y: 0, z: 0, vx: 0, vz: 0, state: ST.ground });
  const verge = new Verge(stage, new Air(LOOKS[stage.id]!.sky));
  return { w, verge, swelling: () => verge.group.children.every((m) => m.visible) };
}

const partsOf = (s: Stage): { swell: Mesh; string: Mesh } => {
  const { children } = new Verge(s, new Air(LOOKS[s.id]!.sky)).group;
  const [, swell, string] = children as [Mesh, Mesh, Mesh];
  return { swell, string };
};

const push = (w: World, [nx, nz]: readonly [number, number], speed = 2): void => {
  Object.assign(w.fighters[0]!, { x: nx * edge, z: nz * edge, vx: nx * speed, vz: nz * speed });
};

describe("戦場の端は、近づいた機体の前にだけ波を立てる", () => {
  test("どの辺に触れても、線の上から内側へ、触れた瞬間に一度だけしぶきを上げる", () => {
    for (const side of SIDES) {
      const { w, verge } = field();
      push(w, side);
      verge.tick(w, own);
      expect(verge.grazes).toHaveLength(1);
      const [{ at, way, slot }] = verge.grazes as [(typeof verge.grazes)[number]];
      expect(slot).toBe(w.fighters[0]!.slot);
      expect([at[0], at[2]]).toEqual(side.map((n) => n * stage.half));
      expect(way[0] * side[0] + way[2] * side[1]).toBe(-1);
      for (let i = 0; i < 40; i++) {
        verge.tick(w, own);
        expect(verge.grazes).toHaveLength(0);
      }
    }
  });

  test("離れてから触れ直すと、またしぶきを上げる", () => {
    const { w, verge } = field();
    push(w, [1, 0]);
    verge.tick(w, own);
    push(w, [0, 0]);
    for (let i = 0; i < 30; i++) verge.tick(w, own);
    push(w, [1, 0]);
    verge.tick(w, own);
    expect(verge.grazes).toHaveLength(1);
  });

  test("端に沿って動くだけなら、しぶきを上げない", () => {
    const { w, verge } = field();
    Object.assign(w.fighters[0]!, { x: edge, vx: 0, vz: 3 });
    verge.tick(w, own);
    expect(verge.grazes).toHaveLength(0);
  });

  test("全員が端から遠ければ波を描かず、一人でも近づけば描く", () => {
    const { w, verge, swelling } = field();
    verge.tick(w, own);
    expect(swelling()).toBe(false);
    w.fighters[3]!.z = -stage.half + 60;
    verge.tick(w, own);
    expect(swelling()).toBe(true);
    w.fighters[3]!.state = ST.dead;
    verge.tick(w, own);
    expect(swelling()).toBe(false);
  });

  test("波紋が消えるまでは波を描き続け、場面が変われば残さない", () => {
    const { w, verge, swelling } = field();
    push(w, [0, 1]);
    verge.tick(w, own);
    push(w, [0, 0]);
    verge.tick(w, own);
    expect(swelling()).toBe(true);
    verge.clear();
    verge.tick(w, own);
    expect(swelling()).toBe(false);
  });
});

describe("端の線には、浮きをつないだ綱を渡す", () => {
  test("浮きは、線の両端から同じだけ離れて、等しい間隔で並ぶ", () => {
    for (const { half } of STAGES) {
      const runs = spread(half, 11);
      expect(runs[0]! + half).toBeCloseTo(half - runs.at(-1)!);
      const gaps = runs.slice(1).map((r, i) => r - runs[i]!);
      expect(Math.max(...gaps) - Math.min(...gaps)).toBeLessThan(1e-6);
      expect(gaps[0]).toBeGreaterThan(10);
      expect(gaps[0]).toBeLessThan(12);
    }
  });

  test("綱も波も、地形の高さから立ち上げる", () => {
    for (const s of STAGES) {
      const { swell, string } = partsOf(s);
      for (const [{ geometry }, run] of [
        [swell, 0],
        [string, 2],
      ] as const) {
        const [at, foot] = [geometry.getAttribute("position"), geometry.getAttribute("edge")];
        for (let i = 0; i < foot.count; i += 97) {
          const side = [foot.getX(i), foot.getY(i)] as unknown as Side;
          const spot = onSide(side, s.half, at.getComponent(i, run));
          expect(foot.getZ(i)).toBeCloseTo(surfaceAt(s, ...spot), 2);
        }
      }
    }
  });
});
