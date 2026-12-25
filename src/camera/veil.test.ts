import { PerspectiveCamera, Vector3 } from "three/webgpu";
import { describe, expect, it } from "vite-plus/test";
import { veilOf, type Figure } from "./veil.ts";

const TALL = 19;
const BACK = 38;
const camera = new PerspectiveCamera(52, 16 / 9, 0.5, 2000);
camera.position.set(0, 21, -BACK);
camera.lookAt(0, 14, 60);
camera.updateMatrixWorld();

const figure = (x: number, z: number, y = 0): Figure => ({ at: new Vector3(x, y, z), tall: TALL });
const own = figure(0, 0);
const veil = (x: number, z: number, y = 0): number => veilOf(camera, own, figure(x, z, y));

describe("自機の手前に入った機体の透け方", () => {
  it("カメラと自機のあいだに立つ機体は半分より薄くなる", () => {
    for (const z of [-10, -14, -20, -26]) expect(veil(0, z), `z ${z}`).toBeGreaterThan(0.5);
  });

  it("画面の高さいっぱいに写る機体は、横へずれていても透ける", () => {
    for (const x of [-9, 9]) expect(veil(x, -22), `x ${x}`).toBeGreaterThan(0.5);
  });

  it("カメラに触れる機体は消える", () => {
    expect(veil(3, -BACK + 6)).toBe(1);
  });

  it("自機の真横と奥にいる機体は透けない", () => {
    for (const [x, z] of [
      [16, 0],
      [-14, 3],
      [0, 12],
      [4, 60],
    ] as const)
      expect(veil(x, z), `${x},${z}`).toBe(0);
  });

  it("歩く速さで回り込むあいだ、濃さが急に変わらない", () => {
    let last = veil(24, 6);
    let most = 0;
    for (let i = 1; i <= 120; i++) {
      const a = (i / 120) * Math.PI;
      const next = veil(24 * Math.cos(a), 6 - 18 * Math.sin(a));
      most = Math.max(most, Math.abs(next - last));
      last = next;
    }
    expect(most).toBeLessThan(0.1);
  });
});
