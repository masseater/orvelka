import { Quaternion, Vector3 } from "three/webgpu";
import { expect, test } from "vite-plus/test";
import { ST } from "#/sim/index.ts";
import { rig } from "#/trials/index.ts";
import { MACHINES } from "#/tuning/index.ts";
import { Actor } from "./index.ts";

const CRUISING = 30;
const [LONG, CHAINED] = ["8C 8 8C*110", `8C 8 8C*8 ${"8 8C 8 8C*8 ".repeat(3)}`];

interface Moment {
  up: Vector3;
  high: number;
  dashed: number;
}

function ridden(id: number, script: string): Moment[] {
  const r = rig([id, null, id === 1 ? 0 : 1, null], { dist: 700 });
  const f = r.w.fighters[0]!;
  const actor = new Actor(0, f);
  const chest = actor.rig.bones["chest"]!;
  const seen: Moment[] = [];
  r.play([`5*8 ${script}`], 0, () => {
    actor.tick(r.w, f);
    if (!seen.length && f.state !== ST.dash) return;
    actor.place(r.w, f, 1);
    actor.rig.mesh.updateMatrixWorld(true);
    seen.push({
      up: new Vector3(0, 1, 0).applyQuaternion(chest.getWorldQuaternion(new Quaternion())),
      high: chest.getWorldPosition(new Vector3()).y - f.y,
      dashed: f.state === ST.dash ? f.stateFrame : 0,
    });
  });
  return seen.slice(0, seen.findLastIndex(({ dashed }) => dashed > 0) + 1);
}

const most = (seen: readonly Moment[], by: (a: Moment, b: Moment) => number): number =>
  Math.max(...seen.slice(1).map((now, i) => by(seen[i]!, now)));
const spread = (list: readonly number[]): number => Math.max(...list) - Math.min(...list);

test.each(MACHINES.map((m, i) => [m.id, i] as const))(
  "%s の胴は、ブーストの途中でも踏み直しでも跳ねない",
  (_, id) => {
    const [long, chained] = [ridden(id, LONG), ridden(id, CHAINED)];
    for (const seen of [long, chained]) {
      expect(most(seen, (a, b) => a.up.angleTo(b.up))).toBeLessThan(0.3);
      expect(most(seen, (a, b) => Math.abs(b.high - a.high))).toBeLessThan(0.9);
    }
    const cruise = long.filter(({ dashed }) => dashed > CRUISING);
    expect(cruise.length).toBeGreaterThan(60);
    expect(spread(cruise.map(({ up }) => Math.acos(up.y)))).toBeLessThan(0.15);
    expect(spread(cruise.map(({ high }) => high))).toBeLessThan(0.6);
  },
);
