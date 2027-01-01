import { describe, expect, test } from "vite-plus/test";
import { NEUTRAL, cloneWorld, stepWorld, type Arms, type World } from "#/sim/index.ts";
import { parse, rig } from "#/trials/index.ts";
import { MAIN_REST, machineIndex } from "#/tuning/index.ts";
import { cellOf } from "./index.meter.ts";

const PRESSES = ["5A", "5S", "5X", "6X", "2X", "5Z", "5B", "6B", "2B"].map((k) => parse(k)[0]!);
const SCRIPTS = {
  何もしない: "5*20",
  メイン: "5A 5*110",
  メインからステップ: "5A 5*20 6 5 6*2 5*110",
  "メインから BD": "5A 5*20 6C 6 6C 5*110",
  サブ: "5S 5*110",
  特射: "5X 5*140",
  ジャンプと着地: "5C*20 5*110",
  "BD からの着地": "6C 6 6C*30 5*110",
  盾: "2 5 8*20 5*60",
};

const fired = (w: World, word: number): boolean => {
  const q = cloneWorld(w);
  const me = q.fighters[0]!;
  const [action, melee, at] = [me.action, me.meleeKey, me.moveFrame];
  stepWorld(q, [word, NEUTRAL, NEUTRAL, NEUTRAL]);
  return (
    (me.action !== null && (me.action !== action || me.moveFrame < at)) ||
    (me.meleeKey !== "" && me.meleeKey !== melee)
  );
};

function watched(id: string, script: string, seen: (arms: Arms, w: World) => void): void {
  const machine = machineIndex(id);
  const r = rig([machine, null, machine === 0 ? 1 : 0, null], { dist: 80 });
  const me = r.w.fighters[0]!;
  r.play([`5*3 ${script}`], 0, () => {
    me.ammo = me.ammo.map((n) => Math.max(n, 3));
    seen(cellOf(me).arms, r.w);
  });
}

describe("フレームメーターの武装の段", () => {
  test.each(["halyard", "cutwater", "fresnel", "sextant"])(
    "%s は、押して出る武装の有無と、付く印が合う",
    (id) => {
      for (const [name, script] of Object.entries(SCRIPTS)) {
        let t = 0;
        watched(id, script, (arms, w) => {
          const can = PRESSES.filter((k) => fired(w, k)).length;
          const real = can === PRESSES.length ? "any" : can ? "some" : "none";
          expect(arms, `${name} ${++t}コマ目`).toBe(real);
        });
      }
    },
  );
  test("メインを撃ち切ってから、武装の制限が間隔の長さだけ続く", () => {
    let [left, last] = [0, 0];
    watched("cutwater", SCRIPTS["メイン"], (arms, w) => {
      last = w.events.some((e) => e.t === "shoot" && e.a === 0) ? 1 : last + 1;
      if (arms !== "any") left = last;
    });
    expect(left).toBe(MAIN_REST);
  });
});
