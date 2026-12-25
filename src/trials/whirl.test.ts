import { describe, expect, it } from "vite-plus/test";
import { TAU, atan2, len2, wrap } from "#/math.ts";
import { ST, stageOf, type Fighter } from "#/sim/index.ts";
import { CARDS, isMelee, machineIndex, type MoveCard } from "#/tuning/index.ts";
import { enter, rig, struck } from "./drive.ts";

const HALYARD = machineIndex("halyard");
const spinning = [...CARDS.values()].filter(
  ({ def }) => isMelee(def) && def.stages.some((s) => s.path?.spin),
);

function swing(c: MoveCard, lose = false) {
  const r = rig([c.machine, HALYARD, HALYARD, HALYARD], { dist: 24 });
  const [me, mate, foe, other] = r.w.fighters as [Fighter, Fighter, Fighter, Fighter];
  Object.assign(other, { x: 15, z: -6 });
  let [turns, last, lost, astray, blows] = [0, me.yaw, false, 0, 0];
  r.play([enter(me, c)], 200, () => {
    const way = atan2(foe.x - me.x, foe.z - me.z);
    const s = stageOf(me);
    if (foe.grippedBy === me.slot) turns += Math.abs(wrap(way - last)) / TAU;
    else if (lost && s && me.moveFrame <= s.start)
      astray = Math.max(astray, Math.abs(wrap(me.yaw - way)));
    last = way;
    if (lose && !lost && s?.path?.spin && me.hitsLanded === s.hits) {
      lost = true;
      struck(r.w, foe, mate, "stagger", 1, 0, false, 0, { down: 0 });
    }
    if (other.grippedBy >= 0) blows = -Infinity;
  });
  blows += r.log.filter((e) => e.t === "hit" && e.a === other.slot && e.b === me.slot).length;
  return { me, foe, other, turns, lost, astray, blows };
}

describe.each(spinning.map((c) => [c.id, c] as const))("%s", (_, c) => {
  it("つかんだ敵を2回以上振り回し、はじめに向いていた方へ、100 m より遠くへ投げる", () => {
    const { me, foe, turns } = swing(c);
    expect(turns).toBeGreaterThan(2);
    expect([me.z - foe.z > 100, Math.abs(foe.x - me.x) < 30, len2(me.x, me.z - 12) < 20]).toEqual([
      true,
      true,
      true,
    ]);
  });
  it("振り回しに巻き込まれた敵は、つかまずに跳ね飛ばす", () => {
    const { blows, other } = swing(c);
    expect([blows, other.state === ST.stun]).toEqual([1, false]);
  });
  it("相方の弾で敵が手からこぼれたら、回るのをやめて、敵へ向き直る", () => {
    const { lost, astray } = swing(c, true);
    expect([lost, astray < TAU / 36]).toEqual([true, true]);
  });
});
