import { expect, test } from "vite-plus/test";
import { randomMishaps } from "./mishaps.ts";

test.each([2, 13, 1007, 2016])(
  "回線の切断、読み直し、固まりを乱数で重ねても、残った全員の結果と部屋がそろう（%i）",
  (seed) => {
    const { fault, log } = randomMishaps(seed);
    expect(fault, log.join(" / ")).toBeNull();
  },
);

test.each([9, 1103])(
  "回線がまるごと11〜70秒落ちる人がいても、残った全員の結果と部屋がそろう（%i）",
  (seed) => {
    const { fault, log } = randomMishaps(seed, { long: true });
    expect(fault, log.join(" / ")).toBeNull();
  },
);
