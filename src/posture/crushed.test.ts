import { Quaternion, Vector3, type Object3D } from "three/webgpu";
import { expect, test } from "vite-plus/test";
import { Actor, type Motion } from "#/motion/index.ts";
import { BTN, NEUTRAL, meleeOf, packPad, stepWorld } from "#/sim/index.ts";
import { enter, parse, rig } from "#/trials/index.ts";
import { CARDS, MACHINES, isMelee, rebounds, type MeleeDef } from "#/tuning/index.ts";

const UP = new Vector3(0, 1, 0);
const AGAIN = packPad({ x: 0, y: 0, btn: BTN.melee });
const BEAT = 10;
const LONG = 320;
const LATE = 3;
const BENT = 40;
const CRUSHING = [...CARDS.values()].flatMap((c) => {
  const { id, def, machine, weapon, fly } = c;
  return isMelee(def) &&
    weapon !== "super" &&
    !fly &&
    !MACHINES[machine]!.draft &&
    rebounds(def.stages.at(-1)!.hit)
    ? [[id, c, def] as const]
    : [];
});

const bentOf = ({ rig: { bones } }: Actor): number => {
  const [hip, chest, neck] = [bones["pelvis"]!, bones["chest"]!, bones["neck"] ?? bones["head"]!];
  hip.updateWorldMatrix(true, true);
  const up = (bone: Object3D): Vector3 =>
    UP.clone().applyQuaternion(bone.getWorldQuaternion(new Quaternion()));
  const spine = neck.getWorldPosition(new Vector3()).sub(hip.getWorldPosition(new Vector3()));
  return (Math.max(spine.angleTo(UP), up(hip).angleTo(up(chest))) * 180) / Math.PI;
};

test.each(CRUSHING)(
  "%s の締めで止まっている間、叩きつけた敵は折れたまま、立ち上がらない",
  (_, c, def: MeleeDef) => {
    const { w } = rig([c.machine, null, c.machine ? 0 : 6, null], { dist: 36 });
    const [me, foe] = w.fighters;
    const actors = [me!, foe!].map((f) => new Actor(f.slot, f));
    const motionOf = (slot: number): Motion | undefined =>
      actors.find((a) => a.slot === slot)?.motion;
    const last = def.stages.length - 1;
    const closing = (): boolean => meleeOf(me!) === def && me!.meleeStage === last;
    const bends: number[] = [];
    const pass = (word: number): void => {
      stepWorld(w, [word, NEUTRAL, NEUTRAL, NEUTRAL]);
      foe!.hp = foe!.hpMax;
      actors[0]!.tick(w, me!, motionOf);
      actors[1]!.tick(w, foe!, motionOf);
      for (const e of w.events)
        if (e.t === "hit" && e.a === foe!.slot) {
          const { ahead, across } = actors[1]!.motion.blow;
          actors[1]!.motion.struck(ahead, across, 1, true);
        }
      if (!closing() || !foe!.hitstop || foe!.hitstop > LATE) return;
      actors[1]!.place(w, foe!, 1);
      bends.push(bentOf(actors[1]!));
    };
    for (let i = 0; i < 20; i++) pass(NEUTRAL);
    for (const word of parse(enter(me!, c))) pass(word);
    for (let i = 1; i < LONG; i++) pass(def.auto || closing() || i % BEAT ? NEUTRAL : AGAIN);
    expect(bends.length).toBeGreaterThan(0);
    expect(Math.min(...bends)).toBeGreaterThan(BENT);
  },
);
