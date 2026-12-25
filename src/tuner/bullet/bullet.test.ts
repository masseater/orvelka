import { afterEach, describe, expect, test } from "vite-plus/test";
import { NEUTRAL } from "#/sim/index.ts";
import { MACHINES } from "#/tuning/index.ts";
import type { Study } from "../panel.ts";
import { unmoved } from "../unmoved.testing.ts";
import { ARMED } from "./guns.ts";
import { SHEET } from "./knobs.ts";
import { studyOf } from "./measure.ts";
import { Range, SCENES } from "./range.ts";

const { groups, knobs, live, knobOf, keyOf, shown, write } = SHEET;
const [group] = groups;
const NAMED = ARMED.map((i) => [MACHINES[i]!.name, i] as const);
const seen = (i: number, v: typeof live): Study => {
  write(v);
  return studyOf(i, (id) => shown(id, v, i));
};

describe("メインの弾速の調整画面", () => {
  afterEach(() => write(live));

  test("つまみをどう動かしても、既定へ戻せばゲームの値は元のまま", () => {
    const shipped = JSON.stringify(MACHINES);
    write(live);
    expect(JSON.stringify(MACHINES)).toBe(shipped);
    for (const k of knobs)
      for (const i of ARMED)
        for (const to of [k.min, k.max]) write({ ...live, [keyOf(k.id, i)]: k.from(to, i) });
    expect(JSON.stringify(MACHINES)).not.toBe(shipped);
    write(live);
    expect(JSON.stringify(MACHINES)).toBe(shipped);
  });

  test.each(NAMED)("%s で動かせるつまみは、どれを動かしても画面の数字か線が変わる", (_, i) => {
    const still = unmoved(SHEET, group!, i, (v) => {
      const { rows, lines } = seen(i, v);
      return JSON.stringify([rows, lines]);
    });
    expect(still).toEqual(knobs.filter((k) => k.idle?.(i)).map((k) => k.name));
  });

  test.each(NAMED)("%s のグラフの点を引くと、線は引いた所を1コマの幅で通る", (_, i) => {
    const usual = seen(i, live);
    for (const { id, at, pull } of usual.plot(usual).grips) {
      const to = at[1] * 1.3;
      const now = { ...live, [keyOf(id, i)]: knobOf(id).from(pull(to), i) };
      const moved = seen(i, now).plot(usual);
      const passes = moved.grips.find((g) => g.id === id)!.at[1];
      expect(Math.abs(passes - to), id).toBeLessThan(1 / 60);
    }
  });

  test.each(SCENES.filter((s) => s.id !== "hand").map((s) => [s.name, s.id] as const))(
    "「%s」を選ぶと、どの機体でも撃った結果が出る。止まった敵には必ず当たる",
    (_, scene) => {
      for (const i of ARMED) {
        const range = new Range(i);
        range.play(scene);
        for (let f = 0; f < 400 && range.meter().length < 2; f++) range.tick(NEUTRAL);
        const result = range.meter()[1]?.[2];
        expect(result, MACHINES[i]!.name).toBeDefined();
        if (scene === "edge" || scene === "stand")
          expect(result, MACHINES[i]!.name).toBe("で当たった");
      }
    },
  );
});
