import { expect, test } from "vite-plus/test";
import { rig } from "#/trials/index.ts";
import { MACHINES } from "#/tuning/index.ts";
import { Actor } from "./index.ts";

const SETTLES = "5*8";

test("ステップの始めから止まるまで、どの機体も足を踏み替えない", () => {
  for (const [id, m] of MACHINES.entries())
    for (const way of ["6", "8"]) {
      const r = rig([id, null, id === 1 ? 0 : 1, null], { dist: 70 });
      const f = r.w.fighters[0]!;
      const actor = new Actor(0, f);
      const show = (): void => actor.tick(r.w, f);
      r.play([`${SETTLES} ${way} 5 ${way}`], 0, show);
      r.play(["5*50"], 0, () => {
        show();
        expect(actor.motion.marks, `${m.id} ${way}`).toEqual([]);
      });
    }
});
