import { Vector3 } from "three/webgpu";
import { describe, expect, it } from "vite-plus/test";
import { segmentHit, surfaceAt } from "#/sim/index.ts";
import { reach, type Obstacle } from "#/stage/index.glance.ts";
import { STAGES, type Stage } from "#/tuning/index.ts";
import { xyz } from "#/vec.ts";
import { corners, seatFor, veiled, type Moment, type Pairing } from "./duo.ts";
import { aim } from "./frame.ts";
import { openness, type Mass } from "./sight.ts";

const ASPECT = 1.78;
const PANE = { left: 0.05, right: 0.95, top: 0.08, bottom: 0.92 };

const mass = (stage: Stage, x: number, z: number): Mass => ({
  at: new Vector3(x, surfaceAt(stage, x, z), z),
  tall: 18,
  half: 7,
});
const pairing = (stage: Stage, moments: readonly Moment[]): Pairing => ({
  scenery: { stage, solid: () => false, still: () => false },
  moments,
  pane: PANE,
  lens: { least: 14, most: 50 },
  lit: 0,
  aspect: ASPECT,
  backlit: false,
});

describe.each(STAGES.map((s) => [s.kana, s] as const))("%s の決着のカメラ", (_, stage) => {
  it("手前に別の機体が立つと、2機とも隠れない席へ移る", () => {
    const [front, back] = [mass(stage, 130, 200), mass(stage, 130, 170)];
    for (const subject of [front, back])
      for (const between of [0.3, 0.45, 0.6]) {
        const { eye } = seatFor(pairing(stage, [{ front, back, others: [] }]))!;
        const { x, z } = eye.clone().lerp(subject.at, between);
        const others = [{ ...mass(stage, x, z), half: 5 }];
        const seat = seatFor(pairing(stage, [{ front, back, others }]))!;
        for (const shown of [front, back])
          expect(veiled(seat, shown, others, ASPECT), `${between}`).toBeLessThan(0.12);
      }
  });

  it("2機のあいだに柱が立って見える席を避ける", () => {
    const [front, back] = [mass(stage, 130, 200), mass(stage, 130, 170)];
    const open = seatFor(pairing(stage, [{ front, back, others: [] }]))!;
    const middle = front.at.clone().lerp(back.at, 0.5);
    for (const between of [0.4, 0.6]) {
      const { x, z } = open.eye.clone().lerp(middle, between);
      const solid: Obstacle = (px, py, pz) => py < 40 && Math.hypot(px - x, pz - z) < 5;
      const seat = seatFor({
        ...pairing(stage, [{ front, back, others: [] }]),
        scenery: { stage, solid, still: solid },
      })!;
      for (const at of [front.at, middle, back.at]) {
        const way = at.clone().setY(9).sub(seat.eye);
        const far = way.length();
        expect(reach(solid, xyz(seat.eye), xyz(way), far), `${between}`).toBe(far);
      }
    }
  });

  it("覚醒技の巨大な腕が2機のあいだに渡っていても、2機とも見える席を選ぶ", () => {
    const [front, back] = [mass(stage, 130, 200), mass(stage, 130, 170)];
    const high = (front.at.y + back.at.y) / 2 + 9;
    const solid: Obstacle = (x, y, z) => Math.hypot(x - 130, y - high) < 5 && z > 175 && z < 195;
    const scenery = { stage, solid, still: () => false };
    const seat = seatFor({ ...pairing(stage, [{ front, back, others: [] }]), scenery })!;
    for (const shown of [front, back])
      expect(openness(scenery, seat.eye, shown)).toBeGreaterThan(0.8);
  });

  it("決めた機体がどちらへ飛んでも、近付かれず、大きく首を振らずに2機を収める席を選ぶ", () => {
    let found = 0;
    for (let way = 0; way < 8; way++) {
      const yaw = (way / 8) * Math.PI * 2;
      const moments = [0, 12, 24, 36, 48].map((far): Moment => {
        const front = mass(stage, 130 + Math.sin(yaw) * far, 200 + Math.cos(yaw) * far);
        front.at.y += far * 0.5;
        return { front, back: mass(stage, 130, 160), others: [] };
      });
      const seat = seatFor(pairing(stage, moments));
      if (!seat) continue;
      found++;
      const { eye, fov } = seat;
      const ways = moments.map(({ front, back }) => {
        const { look, over } = aim(eye, [...corners(front), ...corners(back)], PANE, fov, ASPECT);
        expect(
          front.at
            .clone()
            .setY(front.at.y + 9)
            .distanceTo(eye),
        ).toBeGreaterThan(16);
        return { over, to: look.sub(eye).normalize() };
      });
      expect(ways[0]!.over).toBeLessThan(1.02);
      expect(ways.at(-1)!.over).toBeLessThan(1.02);
      expect(ways[0]!.to.angleTo(ways.at(-1)!.to) * (180 / Math.PI)).toBeLessThan(18);
    }
    expect(found).toBeGreaterThan(3);
  });

  it("固い物のすぐそばにも、固い物に遮られる所にも、席を置かない", () => {
    const pillars = stage.solids.flatMap((s) => (s.t === "cyl" && s.y1 > 12 ? [s] : []));
    for (const { x, z, r } of pillars) {
      const [front, back] = [mass(stage, x + r + 14, z), mass(stage, x + r + 14, z - 34)];
      const seat = seatFor(pairing(stage, [{ front, back, others: [] }]));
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
