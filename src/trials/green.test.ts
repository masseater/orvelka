import { describe, expect, test } from "vite-plus/test";
import { DEG, atan2, len2, wrap } from "#/math.ts";
import { meleeOf, type Fighter } from "#/sim/index.ts";
import { CARDS, MACHINES, derived, isMelee, machineIndex, type MoveCard } from "#/tuning/index.ts";
import { parse, ready, rig } from "./drive.ts";

const ASIDE = 100 * DEG;
const [still] = parse("5") as [number];

const lunging = ({ def }: MoveCard): boolean =>
  isMelee(def) || def.dive !== undefined || def.glide?.toward === "enemy";
const lunges = [...CARDS.values()].filter(
  (c) => !derived(c) && lunging(c) && !c.key.startsWith("counter"),
);

interface Exit {
  red: number;
  fromFoe: number;
  fromNose: number;
}

function leaving(c: MoveCard, dist: number): Exit {
  const r = rig([c.machine, null, 0, null], { dist });
  const [me, foe] = r.w.fighters as [Fighter, Fighter];
  const { def } = c;
  const running = (): boolean =>
    isMelee(def)
      ? meleeOf(me) === def && me.moveFrame > (def.brace ?? 0)
      : me.action === def && me.moveFrame > (def.dive?.from ?? def.glide!.from);
  const nose = Math.PI - ASIDE;
  for (const word of [...parse(ready(me, c)), ...parse("5*60")]) {
    const v = len2(me.vx, me.vz);
    if (!meleeOf(me) && !me.action)
      Object.assign(me, { yaw: nose, vx: v * Math.sin(nose), vz: v * Math.cos(nose) });
    r.step([word, still, still, still]);
    if (running()) break;
  }
  const way = atan2(me.vx, me.vz) + (isMelee(def) ? def.around[0] : 0);
  expect(len2(me.vx, me.vz)).toBeGreaterThan(0.2);
  return {
    red: me.redLock,
    fromFoe: Math.abs(wrap(way - atan2(foe.x - me.x, foe.z - me.z))),
    fromNose: Math.abs(wrap(way - nose)),
  };
}

describe("緑ロックで出した格闘の向き", () => {
  test.each(lunges.map((c) => [c.id, c] as const))(
    "%s は、赤ロックなら相手へ、緑ロックなら定義で決めた方へ出る",
    (_, c) => {
      const { lock } = MACHINES[c.machine]!;
      const red = leaving(c, lock * 0.6);
      expect(red.red).toBe(1);
      expect(red.fromFoe).toBeLessThan(0.3);
      const green = leaving(c, lock + 60);
      expect(green.red).toBe(0);
      expect(c.def.green === "keep" ? green.fromNose : green.fromFoe).toBeLessThan(0.05);
    },
  );
  test("相手が頭の上にいて緑ロックのときも、立ち止まらずに向いている方へ出る", () => {
    const r = rig([machineIndex("fid"), null, 0, null], { dist: 16 });
    const [me, foe] = r.w.fighters as [Fighter, Fighter];
    Object.assign(foe, { y: 90, grounded: 0 });
    me.yaw = 0;
    const from = me.z;
    r.play(["5B 5*5"]);
    expect([me.redLock, me.x]).toEqual([0, expect.closeTo(0, 5)]);
    expect(me.z - from).toBeGreaterThan(MACHINES[me.machine]!.melee.n.early * 5);
  });
});
