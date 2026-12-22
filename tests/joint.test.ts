import { writeFileSync } from "node:fs";
import { expect, test } from "vitest";
import { clips } from "./clip.ts";

test.each([0, 1, 2, 3])("機体%iの装甲は、戦闘中の姿勢で0.75(全高の約4%)より深くめり込まない", (m) => {
  const all = clips(m);
  if (process.env.CLIP) writeFileSync(`${process.env.CLIP}/${m}.json`, JSON.stringify(all.filter((c) => c.depth > 0.3), null, 1));
  const body = all.filter((c) => !/blade|bow|gun/.test(c.pair) && c.often > 0.05);
  expect(body.filter((c) => c.depth > 0.75).map((c) => c.pair)).toEqual([]);
}, 60000);
