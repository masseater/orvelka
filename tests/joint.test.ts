import { writeFileSync } from "node:fs";
import { expect, test } from "vitest";
import { MACHINES } from "../src/tuning.ts";
import { clips } from "./clip.ts";

test.each(MACHINES.map((_, i) => i))("機体%iの装甲と武器は、戦闘中のどの姿勢でも0.7(全高の約4%)より深くめり込まず、0.45を超えるのは全姿勢の2%まで", (m) => {
  const all = clips(m);
  if (process.env.CLIP) writeFileSync(`${process.env.CLIP}/${m}.json`, JSON.stringify(all.filter((c) => c.depth > 0.3), null, 1));
  expect(all.filter((c) => c.depth > 0.7 || (c.depth > 0.45 && c.often > 0.02)).map((c) => `${c.pair} ${c.depth} ${c.often}`)).toEqual([]);
}, 120000);
