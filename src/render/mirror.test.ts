import {
  Object3D,
  PerspectiveCamera,
  Vector3,
  Vector4,
  WebGLCoordinateSystem,
  WebGPUCoordinateSystem,
  type CoordinateSystem,
} from "three/webgpu";
import { describe, expect, test } from "vite-plus/test";
import { Mirror, held, hidden, lookUnder, poolsSeen, type Pane, type Pool } from "./mirror.ts";

const WHOLE: Pane = [-1, -1, 1, 1];
const PLACES = [
  [0, 3, -20],
  [14, 0.5, -60],
  [-9, 30, -45],
  [60, 55, -300],
  [-20, 12, -8],
] as const;

function eyeAt(
  [x, y, z]: readonly [number, number, number],
  [tx, ty, tz]: readonly [number, number, number],
  system: CoordinateSystem = WebGPUCoordinateSystem,
): PerspectiveCamera {
  const eye = new PerspectiveCamera(56, 16 / 9, 0.6, 5200);
  eye.coordinateSystem = system;
  eye.position.set(x, y, z);
  eye.lookAt(tx, ty, tz);
  eye.updateProjectionMatrix();
  eye.updateMatrixWorld();
  return eye;
}
const under = (): PerspectiveCamera => new PerspectiveCamera();
const seenBy = (camera: PerspectiveCamera, [x, y, z]: readonly [number, number, number]): Vector3 =>
  new Vector3(x, y, z)
    .applyMatrix4(camera.matrixWorldInverse)
    .applyMatrix4(camera.projectionMatrix);

describe("水の中の目は、画面を上下に返した絵を撮る", () => {
  const eyes = [
    eyeAt([0, 12, 0], [0, 6, -40]),
    eyeAt([30, 40, 20], [0, 0, -60]),
    eyeAt([-8, 2, 6], [4, 30, -60]),
  ];
  const wide = eyeAt([0, 9, 0], [0, 9, -60]);
  wide.setViewOffset(1280, 720, -400, 60, 1280, 720);
  wide.updateProjectionMatrix();

  test("水の上の物は、水に映って見える位置を上下に返した所へ写る", () => {
    for (const eye of [...eyes, wide]) {
      const below = under();
      expect(lookUnder(eye, below)).toBeGreaterThan(0);
      for (const [x, y, z] of PLACES) {
        const image = seenBy(eye, [x, -y, z]);
        const shot = seenBy(below, [x, y, z]);
        expect(shot.x).toBeCloseTo(image.x, 5);
        expect(shot.y).toBeCloseTo(-image.y, 5);
      }
    }
  });

  test("画面の一部だけを撮るときは、その枠いっぱいに同じ絵が広がる", () => {
    const pane: Pane = [-0.3, -0.8, 0.9, 0.1];
    const [left, low, right, high] = pane;
    for (const eye of [...eyes, wide]) {
      const [whole, part] = [under(), under()];
      lookUnder(eye, whole, WHOLE);
      lookUnder(eye, part, pane);
      for (const place of PLACES) {
        const [a, b] = [seenBy(whole, place), seenBy(part, place)];
        expect(b.x).toBeCloseTo((2 * a.x - left - right) / (right - left), 4);
        expect(b.y).toBeCloseTo((2 * a.y - low - high) / (high - low), 4);
      }
    }
  });

  test("水面より下の物は写らず、水面より上の物は遠くまで写る", () => {
    for (const system of [WebGPUCoordinateSystem, WebGLCoordinateSystem] as const) {
      const below = under();
      lookUnder(eyeAt([0, 12, 0], [0, 6, -40], system), below);
      const nearest = system === WebGPUCoordinateSystem ? 0 : -1;
      const depth = (y: number, z: number): number => seenBy(below, [3, y, z]).z;
      for (const z of [-30, -200, -2000]) {
        expect(depth(-0.5, z)).toBeLessThan(nearest);
        expect(depth(0, z)).toBeCloseTo(nearest, 5);
        for (const y of [0.5, z * -0.05, z * -0.2]) {
          expect(depth(y, z)).toBeGreaterThan(nearest);
          expect(depth(y, z)).toBeLessThanOrEqual(1);
        }
      }
    }
  });

  test("写った深さから、映った物が水面からどれだけ離れているかが分かる", () => {
    const eye = eyeAt([0, 12, 0], [0, 6, -40]);
    const below = under();
    const lens = lookUnder(eye, below);
    for (const [x, y, z] of PLACES) {
      const share = y / (12 + y);
      const surface = new Vector3(x, -y, z).lerp(eye.position, share);
      const away = -surface.applyMatrix4(eye.matrixWorldInverse).z;
      expect(seenBy(below, [x, y, z]).z * lens * away).toBeCloseTo(share, 5);
    }
  });

  test("目が水面すれすれか水の中にあるときは、鏡を使わない", () => {
    expect(lookUnder(eyeAt([0, 0.2, 0], [0, 0, -40]), under())).toBe(0);
    expect(lookUnder(eyeAt([0, -3, 0], [0, 0, -40]), under())).toBe(0);
  });
});

describe("水が画面に入るときだけ、入った範囲で鏡を描く", () => {
  const ahead: Pool = [-20, -90, 20, -40];
  const behind: Pool = [-20, 40, 20, 90];
  const level = eyeAt([0, 12, 0], [0, 10, -60]);

  test("前の水は、その四隅を囲む範囲を返す", () => {
    const [left, low, right, high] = poolsSeen([ahead, behind], level)!;
    const corners = [
      [-20, 0, -40],
      [20, 0, -40],
      [-20, 0, -90],
      [20, 0, -90],
    ] as const;
    const spots = corners.map((c) => {
      const { x, y, z } = new Vector3(...c);
      const p = new Vector4(x, y, z, 1)
        .applyMatrix4(level.matrixWorldInverse)
        .applyMatrix4(level.projectionMatrix);
      return [p.x / p.w, p.y / p.w] as const;
    });
    expect(left).toBeCloseTo(Math.min(...spots.map((s) => s[0])), 5);
    expect(right).toBeCloseTo(Math.max(...spots.map((s) => s[0])), 5);
    expect(low).toBeCloseTo(Math.min(...spots.map((s) => s[1])), 5);
    expect(high).toBeCloseTo(Math.max(...spots.map((s) => s[1])), 5);
  });

  test("後ろの水と、見上げた画面に入らない水には、鏡を描かない", () => {
    expect(poolsSeen([behind], level)).toBeNull();
    expect(poolsSeen([ahead], eyeAt([0, 12, 0], [0, 90, -60]))).toBeNull();
    expect(poolsSeen([], level)).toBeNull();
  });

  test("足元から広がる水は、画面の下の端まで入る", () => {
    const [left, low, right, high] = poolsSeen([[-200, -200, 200, 200]], level)!;
    expect([left, low, right]).toEqual([-1, -1, 1]);
    expect(high).toBeGreaterThan(-0.2);
    expect(high).toBeLessThan(0.2);
  });
});

describe("鏡に映さない物は、鏡を描くあいだだけ場面から外す", () => {
  test("描き終えると、重ねて外した物も元に戻る", () => {
    const [shown, unseen] = [new Object3D(), new Object3D()];
    unseen.visible = false;
    const melt = { value: 0.7 };
    const mirror = new Mirror([]);
    mirror.asides.push(hidden(shown), hidden(shown), hidden(unseen), held(melt, "value", 0));
    let during: unknown[] = [];
    mirror.without(() => (during = [shown.visible, unseen.visible, melt.value]));
    expect(during).toEqual([false, false, 0]);
    expect([shown.visible, unseen.visible, melt.value]).toEqual([true, false, 0.7]);
  });

  test("途中で描けなくなっても、外した物は戻る", () => {
    const o = new Object3D();
    const mirror = new Mirror([]);
    mirror.asides.push(hidden(o));
    expect(() =>
      mirror.without(() => {
        throw new Error("lost");
      }),
    ).toThrow("lost");
    expect(o.visible).toBe(true);
  });
});
