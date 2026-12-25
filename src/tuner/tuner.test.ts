import { afterEach, describe, expect, test } from "vite-plus/test";
import { GROUPS, LIVE, keyOf, shown, write, type Knob, type Values } from "./knobs.ts";
import { studyOf } from "./plots.ts";
import { RIDERS } from "./riders.ts";

describe("調整画面", () => {
  afterEach(() => write(LIVE));
  const seen = (tab: string, rider: number, v: Values): string => {
    write(v);
    const { rows, lines } = studyOf(tab, rider, v);
    return JSON.stringify([rows, lines]);
  };
  const pushed = (k: Knob, r: number, way: 1 | -1): Values => {
    const to = Math.min(k.max, Math.max(k.min, shown(k.id, LIVE, r) + way * (k.max - k.min) * 0.2));
    return { ...LIVE, [keyOf(k.id, r)]: k.from(to, r) };
  };
  test.each(RIDERS.map((q, i) => [q.name, i] as const))(
    "%s で動かせるつまみは、どれを動かしても画面の数字か線が変わる",
    (_, m) => {
      for (const g of GROUPS) {
        const usual = seen(g.id, m, LIVE);
        const still = g.knobs
          .filter((k) =>
            ([1, -1] as const).every((way) => seen(g.id, m, pushed(k, m, way)) === usual),
          )
          .map((k) => k.name);
        expect(still, g.name).toEqual(g.knobs.filter((k) => k.idle?.(m)).map((k) => k.name));
      }
    },
  );
});
