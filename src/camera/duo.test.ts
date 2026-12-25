import { Vector3 } from "three/webgpu";
import { describe, expect, it } from "vite-plus/test";
import { segmentHit, surfaceAt } from "#/sim/index.ts";
import { STAGES, type Stage } from "#/tuning/index.ts";
import { seatFor, veiled, type Mass, type Pairing } from "./duo.ts";

const ASPECT = 1.78;
const PANE = { left: 0.05, right: 0.95, top: 0.08, bottom: 0.92 };

const mass = (stage: Stage, x: number, z: number): Mass => ({
  at: new Vector3(x, surfaceAt(stage, x, z), z),
  tall: 18,
  half: 7,
});
const pairing = (stage: Stage, front: Mass, back: Mass): Pairing => ({
  stage,
  front,
  back,
  others: [],
  pane: PANE,
  lens: { least: 14, most: 50 },
  lit: 0,
  aspect: ASPECT,
  backlit: false,
});

describe.each(STAGES.map((s) => [s.kana, s] as const))("%s の決着のカメラ", (_, stage) => {
  it("手前に別の機体が立つと、2機とも隠れない席へ移る", () => {
    const [front, back] = [mass(stage, 130, 200), mass(stage, 130, 170)];
    const alone = pairing(stage, front, back);
    for (const subject of [front, back])
      for (const between of [0.3, 0.45, 0.6]) {
        const { eye } = seatFor(alone)!;
        const { x, z } = eye.clone().lerp(subject.at, between);
        const others = [{ ...mass(stage, x, z), half: 5 }];
        const seat = seatFor({ ...alone, others })!;
        for (const shown of [front, back])
          expect(veiled(seat, shown, others, ASPECT), `${between}`).toBeLessThan(0.12);
      }
  });

  it("固い物のすぐそばにも、固い物に遮られる所にも、席を置かない", () => {
    const pillars = stage.solids.flatMap((s) => (s.t === "cyl" && s.y1 > 12 ? [s] : []));
    for (const { x, z, r } of pillars) {
      const [front, back] = [mass(stage, x + r + 14, z), mass(stage, x + r + 14, z - 34)];
      const seat = seatFor(pairing(stage, front, back));
      if (!seat) continue;
      const { eye } = seat;
      for (let a = 0; a < Math.PI * 2; a += Math.PI / 12) {
        const [ex, ez] = [eye.x + Math.sin(a) * 5, eye.z + Math.cos(a) * 5];
        expect(segmentHit(stage, eye.x, eye.y, eye.z, ex, eye.y, ez, true)).toBeLessThan(0);
      }
      for (const { at, tall } of [front, back])
        expect(segmentHit(stage, eye.x, eye.y, eye.z, at.x, at.y + tall * 0.6, at.z)).toBeLessThan(
          0,
        );
    }
  });
});
