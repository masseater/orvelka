import { describe, expect, it } from "vite-plus/test";
import { TAU } from "#/math.ts";
import type { Act } from "./action-kit.ts";
import { MOTIONS } from "./motions.ts";
import { reelAt, type Reeling } from "./winch.ts";

const PLATES = 4;
const fastest = (reel: Reeling): number =>
  Math.max(
    ...Array.from({ length: Math.ceil(reel.at(-1)![0]) }, (_, t) =>
      Math.abs(reelAt(reel, t)?.v ?? 0),
    ),
  );
const REELED = Object.entries(MOTIONS).flatMap(([id, { acts }]) =>
  Object.entries<Act>(acts).flatMap(([move, { reel }]) =>
    reel ? [[`${id}.${move}`, reel] as const] : [],
  ),
);

describe("巻き胴の板", () => {
  it.each(REELED)("%s: 回る向きが逆に見えない速さで回る", (_, reel) => {
    expect(fastest(reel)).toBeLessThan(TAU / PLATES / 2);
  });
});
