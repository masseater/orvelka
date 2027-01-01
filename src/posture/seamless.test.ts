import { Quaternion, Vector3 } from "three/webgpu";
import { expect, test } from "vite-plus/test";
import { Actor, type Motion } from "#/motion/index.ts";
import { BTN, NEUTRAL, ST, meleeOf, packPad, stepWorld, type Fighter } from "#/sim/index.ts";
import { enter, parse, rig } from "#/trials/index.ts";
import { CARDS, MACHINES, isMelee, machineIndex, type MeleeDef } from "#/tuning/index.ts";

const MECHS = MACHINES.flatMap((m, i) => (m.draft ? [] : [[m.id, i] as const]));
const AGAIN = packPad({ x: 0, y: 0, btn: BTN.melee });

const hipsOf = ({ rig: { bones } }: Actor): Vector3 =>
  bones["pelvis"]!.getWorldPosition(new Vector3());
const turnOf = ({ rig: { bones } }: Actor): Quaternion =>
  bones["pelvis"]!.getWorldQuaternion(new Quaternion());
const degrees = (a: Quaternion, b: Quaternion): number => (a.angleTo(b) * 180) / Math.PI;

const TAKEOFFS = {
  歩き: "5*20 8*40 8C*10",
  ダッシュ: "5*20 8C 8 8C 8*30 8 8C*10",
  滑り: "5*20 8C 8 8C 8*20 5*12 5C*10",
  後ろ滑り: "5*20 2C 2 2C 2*20 5*12 5C*10",
  ステップ: "5*20 6 5 6 5*6 5C*10",
};
const HOP = 2.2;

test.each(MECHS)("%s は、どこから跳んでも、踏み切りで腰が沈んで跳ね返らない", (_, machine) => {
  const hops: string[] = [];
  for (const [from, script] of Object.entries(TAKEOFFS)) {
    const { w, step } = rig([machine, null, 0], { dist: 120 });
    const me = w.fighters[0]!;
    const actor = new Actor(0, me);
    const hips: number[] = [];
    for (const word of parse(script)) {
      step([word, NEUTRAL, NEUTRAL, NEUTRAL]);
      actor.tick(w, me);
      actor.place(w, me, 1);
      hips.push(hipsOf(actor).y);
      const [a, b, c] = hips.slice(-3) as [number, number, number];
      const hop = Math.abs(c - 2 * b + a);
      if (me.state === ST.rise && hop > HOP)
        hops.push(`${from}から ${me.stateFrame}コマ目に ${hop.toFixed(1)}`);
    }
  }
  expect(hops).toEqual([]);
});

const LONG = 320;
const BEAT = 10;
const FLYING = 14;
const WHIRL = 72;
const LEAP = 2.4;

test.each(MECHS)(
  "%s の格闘は、止まりが解けたとき、自分の体が1コマで前へ飛ばず、締めを受けた敵も1コマで裏返らない",
  (_, machine) => {
    const leaps: string[] = [];
    const flips: string[] = [];
    for (const c of CARDS.values()) {
      const { id, def, fly } = c;
      if (c.machine !== machine || !isMelee(def) || fly) continue;
      const { w } = rig([machine, null, machine ? 0 : machineIndex("sextant"), null], { dist: 36 });
      const [me, foe] = w.fighters as [Fighter, Fighter];
      const [hitter, victim] = [new Actor(me.slot, me), new Actor(foe.slot, foe)];
      const motionOf = (slot: number): Motion | undefined =>
        [hitter, victim].find((a) => a.slot === slot)?.motion;
      const last = def.stages.length - 1;
      let [free, held, hips, turn] = [-1, false, new Vector3(), new Quaternion()];
      const beat = (word: number): boolean => {
        stepWorld(w, [word, NEUTRAL, NEUTRAL, NEUTRAL]);
        foe.hp = foe.hpMax;
        hitter.tick(w, me, motionOf);
        victim.tick(w, foe, motionOf);
        if (w.events.some((e) => e.t === "hit" && e.a === foe.slot)) {
          const { ahead, across } = victim.motion.blow;
          victim.motion.struck(ahead, across, 1, true);
        }
        hitter.place(w, me, 1);
        victim.place(w, foe, 1);
        const closing = meleeOf(me) === (def as MeleeDef) && me.meleeStage === last;
        const [at, facing] = [hipsOf(hitter), turnOf(victim)];
        const [leap, flip] = [at.distanceTo(hips), degrees(facing, turn)];
        if (held && !me.hitstop && leap > LEAP)
          leaps.push(`${id} ${me.meleeKey}${me.meleeStage} ${leap.toFixed(1)}`);
        if (foe.hitstop) free = closing ? 0 : -1;
        else if (free >= 0 && ++free > 1 && flip > WHIRL)
          flips.push(`${id} ${free}コマ目 ${flip.toFixed(0)}度`);
        [held, hips, turn] = [me.hitstop > 0, at, facing];
        return closing;
      };
      let closing = false;
      for (const word of parse(`5*20 ${enter(me, c)}`)) closing = beat(word);
      for (let i = 1; i < LONG && free < FLYING; i++)
        closing = beat(def.auto || closing || i % BEAT ? NEUTRAL : AGAIN);
    }
    expect({ leaps, flips }).toEqual({ leaps: [], flips: [] });
  },
  60000,
);
