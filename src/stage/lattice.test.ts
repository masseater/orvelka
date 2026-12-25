import { describe, expect, test } from "vite-plus/test";
import { STAGES } from "#/tuning/index.ts";
import { cross, sub, unit, type V2, type V3 } from "#/vec.ts";
import { buildBrittle } from "./brittle.ts";
import { LATTICE, placeIn, stance, type Lattice } from "./lattice.ts";

const TURN = 0.5;
const SIZE = 3;
const CORNERS = [0, 1.14, 2.02, 3.2, 4.1, 5.3].map((u): V2 => [Math.cos(u), Math.sin(u) * 0.7]);
const UP: V3 = [Math.sin(TURN), Math.cos(TURN), 0];
const ACROSS: V3 = [Math.cos(TURN), -Math.sin(TURN), 0];
const leaning: Lattice = {
  foot: [10, -1, 4],
  axes: [ACROSS, UP, [0, 0, 1]],
  corners: CORNERS,
  r: SIZE,
  h: 20,
  warm: true,
};
const spot = ([x, z]: V2, up: number): V3 => [
  10 + ACROSS[0] * x * SIZE + UP[0] * up,
  -1 + ACROSS[1] * x * SIZE + UP[1] * up,
  4 + z * SIZE,
];

describe("結晶のどの点も、自分の結晶の中の位置を知っている", () => {
  test("傾いた、いびつな結晶でも、角は正六角形の角に、高さは根元からの長さになる", () => {
    const place = placeIn(leaning);
    CORNERS.forEach((c, i) => {
      const [x, y, z] = place(spot(c, 7));
      expect(x).toBeCloseTo(Math.cos((i / 6) * Math.PI * 2), 6);
      expect(z).toBeCloseTo(Math.sin((i / 6) * Math.PI * 2), 6);
      expect(y).toBeCloseTo(7, 6);
    });
    expect(Math.hypot(...sub(place(spot([0, 0], 3)), [0, 3, 0]))).toBeCloseTo(0, 6);
  });

  test("傾きと向きと色の種類は、3つの数だけから元に戻せる", () => {
    for (const turn of [0, 0.9, 2.4, 4, 6.1])
      for (const warm of [false, true]) {
        const flank = unit(cross(UP, [0, 0, 1]));
        const deep = cross(flank, UP);
        const across = [0, 1, 2].map(
          (k) => flank[k]! * Math.cos(turn) + deep[k]! * Math.sin(turn),
        ) as unknown as V3;
        const [x, z, w] = stance([across, UP], warm);
        const up: V3 = [x * 2 - 1, Math.sqrt(1 - (x * 2 - 1) ** 2 - (z * 2 - 1) ** 2), z * 2 - 1];
        expect(Math.hypot(...sub(up, UP))).toBeCloseTo(0, 6);
        expect(w >= 0.5).toBe(warm);
        expect(((w * 2) % 1) * Math.PI * 2).toBeCloseTo(turn, 6);
      }
  });

  test("塩の結晶は、割れ口の面まで含めて、芯から外側までの位置を持つ", () => {
    const stage = STAGES.find((s) => s.solids.some((o) => o.t === "cyl" && o.tag === "saltstack"))!;
    const { shape, chunks } = buildBrittle(stage);
    const of = (name: string): ArrayLike<number> => shape.getAttribute(name).array;
    const [owner, seat, wear] = [of("aHost"), of("aSurf"), of("aWear")];
    const count = { all: 0, far: 0, core: 0 };
    for (let v = 0; v < owner.length; v++) {
      const s = stage.solids[chunks[owner[v]!]!.host - 1]!;
      const grown = Math.abs(wear[v * 4 + 3]! - LATTICE.kind) < 1e-6;
      if (grown !== ("tag" in s && s.tag === "saltstack"))
        throw new Error(`${v} 番の点が、結晶かどうかを取り違えている`);
      if (!grown) continue;
      const [x, z] = [0, 1].map((k) => (seat[v * 4 + k]! - 0.5) * 2 * LATTICE.spread);
      const away = Math.hypot(x!, z!);
      count.all++;
      if (away >= LATTICE.spread) count.far++;
      if (away < 0.6) count.core++;
    }
    expect(count.far).toBe(0);
    expect(count.core).toBeGreaterThan(count.all * 0.02);
  });
});
