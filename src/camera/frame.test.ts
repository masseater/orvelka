import { Vector3 } from "three/webgpu";
import { describe, expect, it } from "vite-plus/test";
import { aim, placed, zoom } from "./frame.ts";

const ASPECT = 1.78;
const PANE = { left: 0.07, right: 0.93, top: 0.07, bottom: 0.8 };
const EYE = new Vector3(0, 10, 0);

const pair = (apart: number): Vector3[] =>
  [
    [-apart / 2, 24],
    [apart / 2, 150],
  ].map(([yaw, far]) => new Vector3(Math.sin(yaw!) * far!, 10, Math.cos(yaw!) * far!));

describe("2つの点を狙うカメラ", () => {
  it.each([0.3, 0.9, 1.3, 1.6])(
    "%f ラジアン離れていても、2点の真ん中が枠の真ん中に来る",
    (apart) => {
      const points = pair(apart);
      const { look } = aim(EYE, points, PANE, 75, ASPECT);
      const { left, right, top, bottom } = placed({ eye: EYE, look, fov: 75 }, points, ASPECT);
      expect((left + right) / 2).toBeCloseTo((PANE.left + PANE.right) / 2, 2);
      expect((top + bottom) / 2).toBeCloseTo((PANE.top + PANE.bottom) / 2, 2);
    },
  );

  it.each([0.3, 0.9, 1.3])("%f ラジアン離れた2点が、枠の幅いっぱいになる画角を選ぶ", (apart) => {
    const points = pair(apart);
    const { fov, over } = zoom(EYE, points, PANE, { least: 8, most: 90 }, ASPECT);
    const { look } = aim(EYE, points, PANE, fov, ASPECT);
    const { left, right } = placed({ eye: EYE, look, fov }, points, ASPECT);
    expect(over).toBeCloseTo(1, 2);
    expect(right - left).toBeCloseTo(PANE.right - PANE.left, 1);
  });
});
