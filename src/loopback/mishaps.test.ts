import { expect, test } from "vite-plus/test";
import { randomMishaps } from "./mishaps.ts";

test.each([2, 5, 13, 16, 30, 45, 1007, 1021, 2016, 2034, 3003, 3008])(
  "回線の切断、読み直し、固まりを乱数で重ねても、残った全員の結果と部屋がそろう（%i）",
  (seed) => {
    const { fault, log } = randomMishaps(seed);
    expect(fault, log.join(" / ")).toBeNull();
  },
);

test.each([9, 145, 1103, 2177])(
  "回線がまるごと11〜70秒落ちる人がいても、残った全員の結果と部屋がそろう（%i）",
  (seed) => {
    const { fault, log } = randomMishaps(seed, { long: true });
    expect(fault, log.join(" / ")).toBeNull();
  },
);
