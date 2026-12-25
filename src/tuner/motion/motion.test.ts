import { afterEach, describe, expect, test } from "vite-plus/test";
import { GROUPS, LIVE, SHEET, write } from "./knobs.ts";
import { studyOf } from "./plots.ts";
import { RIDERS } from "./riders.ts";
import { unmoved } from "../unmoved.testing.ts";

describe("調整画面", () => {
  afterEach(() => write(LIVE));
  test.each(RIDERS.map((q, i) => [q.name, i] as const))(
    "%s で動かせるつまみは、どれを動かしても画面の数字か線が変わる",
    (_, m) => {
      for (const g of GROUPS) {
        const still = unmoved(SHEET, g, m, (v) => {
          write(v);
          const { rows, lines } = studyOf(g.id, m, v);
          return JSON.stringify([rows, lines]);
        });
        expect(still, g.name).toEqual(g.knobs.filter((k) => k.idle?.(m)).map((k) => k.name));
      }
    },
  );
});
