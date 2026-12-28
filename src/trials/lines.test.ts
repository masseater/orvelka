import { expect, test } from "vite-plus/test";
import { DEG } from "#/math.ts";
import { NEUTRAL, lineOfFire } from "#/sim/index.ts";
import { CARDS, isMelee, type ActionDef } from "#/tuning/index.ts";
import { dot, sub, unit, type V3 } from "#/vec.ts";
import { enter, parse, rig } from "./drive.ts";

const DODGES = {
  止まった: "5",
  歩く: "6*200",
  ダッシュする: "6C 6 6C 6*200",
  跳ぶ: "5C*30 5*200",
  ステップで誘導を切った: "5*8 6 5 6 5*200",
};
const aimed = [...CARDS.values()].filter((c) => {
  if (isMelee(c.def)) return false;
  const { sight, aimTurn, spawns } = c.def;
  return sight ?? aimTurn ?? spawns?.some((s) => s.shot.kind === "laser");
});

test.each(Object.entries(DODGES))("%s敵へも、予測線は撃つ直前に最初の弾と重なる", (name, moves) => {
  expect(aimed.length).toBeGreaterThan(10);
  for (const c of aimed) {
    const { id, spawns } = c.def as ActionDef;
    const r = rig([c.machine, null, 1, null], { dist: 90 });
    const [me, foe] = [r.w.fighters[0]!, r.w.fighters[1]!];
    const mine = parse(enter(me, c));
    let theirs: number[] = [];
    let begun = false;
    const fired = (): typeof r.w.shots =>
      r.w.shots.filter((s) => s.owner === me.slot && s.source === id);
    for (let t = 0; t < 160 && !fired().length; t++) {
      if (!begun && me.action?.id === id) [begun, theirs] = [true, parse(moves)];
      const lines = begun && me.action ? spawns!.map((s) => lineOfFire(r.w, me, s)) : [];
      const words = [NEUTRAL, NEUTRAL, NEUTRAL, NEUTRAL];
      words[me.slot] = mine.shift() ?? NEUTRAL;
      words[foe.slot] = theirs.shift() ?? NEUTRAL;
      r.step(words);
      fired().forEach((s, i) => {
        const { at, way } = lines[i]!;
        const from: V3 = s.spec.kind === "laser" ? [s.x, s.y, s.z] : [s.prevX, s.prevY, s.prevZ];
        const moved = Math.hypot(me.vx, me.vy, me.vz);
        expect(Math.hypot(...sub(from, at)), `${id} 始点`).toBeLessThan(1 + moved);
        const off = Math.acos(Math.min(1, dot(unit([s.vx, s.vy, s.vz]), way)));
        expect(off, `${id} 向き`).toBeLessThan(2 * DEG);
      });
    }
    expect(fired().length, id).toBeGreaterThan(0);
    if (name === "ステップで誘導を切った") expect(me.tracking, id).toBe(0);
  }
});
