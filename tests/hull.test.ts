import { expect, test } from "vitest";
import { hasMech, mechOf } from "../src/mech/index.ts";
import { MACHINES } from "../src/tuning.ts";

const built = MACHINES.filter((m) => hasMech(m.id));

test.each(built.map((m) => [m.name, m.id] as const))("%s の形は、描くときに数値の型が変わらない。変わると、細かさが替わるたびに材質を組み立て直し、画面が一瞬止まる", (_, id) => {
  for (const [rank, g] of mechOf(id).levels.entries()) {
    for (const [name, a] of Object.entries(g.attributes)) expect(a.normalized || a.array.BYTES_PER_ELEMENT === 4, `${rank} ${name}`).toBe(true);
  }
});
