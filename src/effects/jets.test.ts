import { afterEach, describe, expect, test } from "vite-plus/test";
import { Sides, dye, lin, type V } from "#/render/index.ts";
import { MACHINES } from "#/tuning/index.ts";
import { tones } from "./jets.ts";
import { APART as LEAST, gapOf, sidesNow } from "./tones.ts";

const APART = 30;
const hueOf = (tone: V): number | null => {
  const [r, g, b] = tone.map((v) => v ** (1 / 2.2)) as [number, number, number];
  const [most, least] = [Math.max(r, g, b), Math.min(r, g, b)];
  if (most - least < 0.1) return null;
  return (Math.atan2(Math.sqrt(3) * (g - b), 2 * r - g - b) * 180) / Math.PI;
};
const sides = new Sides();
const [OWN, FOE] = [0, 1].map((team) => hueOf(sides.rgb(team))!) as [number, number];
const apart = (a: number, b: number): number => Math.abs(((a - b + 540) % 360) - 180);

describe("推進の炎", () => {
  test("噴き方は、どの機体も違う", () => {
    expect(new Set(MACHINES.map((m) => m.jet.form)).size).toBe(MACHINES.length);
  });
  test.each(MACHINES.map((m) => [m.name, m.jet.tone] as const))(
    "%s の炎の色は、敵の赤とも自軍の水色とも離れている",
    (_, tone) => {
      const hue = hueOf(lin(tone));
      if (hue === null) return;
      expect(apart(hue, FOE)).toBeGreaterThan(APART);
      expect(apart(hue, OWN)).toBeGreaterThan(APART);
    },
  );
  describe.each([0, 1, 2])("敵味方の色の組 %i", (pair) => {
    afterEach(() => dye(0));
    test("どの機体の炎も、敵の色とも味方の色とも見分けられる", () => {
      dye(pair);
      const near = tones().flatMap((tone, i) =>
        sidesNow().some((side) => gapOf(tone, side) < LEAST) ? [MACHINES[i]!.name] : [],
      );
      expect(near).toEqual([]);
    });
  });
  test("敵味方の色と離れている炎は、色を変えない", () => {
    const own = MACHINES.map((m) => lin(m.jet.tone));
    expect(tones()).toEqual(own);
  });
});
