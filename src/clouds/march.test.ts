import { describe, expect, it } from "vite-plus/test";
import { LOOKS } from "#/stage/index.ts";
import { march } from "./march.ts";

const N = 96;

describe.each(Object.entries(LOOKS))("%s の雲", (name, { sky: { sunDir: sun } }) => {
  const { light, cover } = march({ name, sun, n: N, fold: 1, top: 0, rows: N });
  const toward = (azimuth: number, climb: number): number => {
    const r = (Math.PI / 2 - climb) / Math.PI;
    const [i, j] = [Math.cos(azimuth), Math.sin(azimuth)].map((v) =>
      Math.floor((0.5 + v * r) * N),
    ) as [number, number];
    return i + N * j;
  };

  it("太陽を隠さない", () => {
    const climb = Math.atan2(sun[1], Math.hypot(sun[0], sun[2]));
    expect(cover[toward(Math.atan2(sun[2], sun[0]), climb)]).toBeLessThan(0.5);
  });

  it("空の一部にだけあり、地平線の手前で霞に溶ける", () => {
    const share = cover.reduce((a, b) => a + b) / (N * N * (Math.PI / 4));
    expect(share).toBeGreaterThan(0.02);
    expect(share).toBeLessThan(0.6);
    for (let k = 0; k < 24; k++) expect(cover[toward((k / 12) * Math.PI, 0.03)]).toBeLessThan(0.25);
  });

  it("日の当たる側と陰を描き分ける", () => {
    const tones = [...light].flatMap((v, o) => (cover[o]! > 0.8 ? [v / cover[o]!] : []));
    expect(Math.max(...tones) - Math.min(...tones)).toBeGreaterThan(0.4);
  });
});
