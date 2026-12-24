import { afterEach, describe, expect, test } from "vitest";
import { MACHINES } from "../src/tuning.ts";
import { GROUPS, type Knob, LIVE, type Values, keyOf, shown, write } from "../tools/tuner/knobs.ts";
import { studyOf } from "../tools/tuner/plots.ts";

describe("調整画面", () => {
  afterEach(() => write(LIVE));
  const seen = (tab: string, machine: number, v: Values): string => {
    write(v);
    const { rows, lines } = studyOf(tab, machine, v);
    return JSON.stringify([rows, lines]);
  };
  const pushed = (k: Knob, m: number): Values => {
    const was = shown(k.id, LIVE, m);
    const to = was + (k.max - was > was - k.min ? 1 : -1) * (k.max - k.min) * 0.2;
    return { ...LIVE, [keyOf(k.id, m)]: k.from(to, m) };
  };
  test.each(MACHINES.map((m, i) => [m.name, i] as const))("%s で動かせるつまみは、どれを動かしても画面の数字か線が変わる", (_, m) => {
    for (const g of GROUPS) {
      const usual = seen(g.id, m, LIVE);
      const still = g.knobs.filter((k) => seen(g.id, m, pushed(k, m)) === usual).map((k) => k.name);
      expect(still, g.name).toEqual(g.knobs.filter((k) => k.idle?.(m)).map((k) => k.name));
    }
  });
});
