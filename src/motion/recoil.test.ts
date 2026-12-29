import { Vector3 } from "three/webgpu";
import { expect, test } from "vite-plus/test";
import { close, enter, ready, rig, type Rig } from "#/trials/index.ts";
import { CARDS, MACHINES, derived, isMelee, type MoveCard } from "#/tuning/index.ts";
import { Actor } from "./index.ts";
import { MIGHT } from "./melee-poses.ts";

const SIDES = ["L", "R"] as const;
const UP = new Vector3(0, 1, 0);
const BLAST = 4;
const LONGEST = 150;

const steady = (card: MoveCard): boolean => {
  const { id, def } = card;
  return (
    !isMelee(def) &&
    !close(card) &&
    !!def.spawns?.length &&
    def.move === "stop" &&
    !def.glide &&
    !def.blow &&
    !(id in MIGHT)
  );
};

function facing({ machine }: MoveCard, dist: number): Rig & { actor: Actor } {
  const r = rig([machine, null, machine === 1 ? 0 : 1, null], { dist });
  return { ...r, actor: new Actor(0, r.w.fighters[0]!) };
}

const legs = ({ rig: { bones } }: Actor): Vector3[][] =>
  SIDES.map((m) =>
    ["hip", "knee", "ankle"].map((n) => bones[`${n}${m}`]!.getWorldPosition(new Vector3())),
  );

function shaken(card: MoveCard, pre: string): number {
  const { w, play, actor } = facing(card, 110);
  const f = w.fighters[0]!;
  let since = -1;
  let first: Vector3[] = [];
  let most = 0;
  const watch = (): void => {
    actor.tick(w, f);
    if (f.action?.id !== card.id) return;
    if (since < 0 && !w.events.some((e) => e.t === "shoot" && e.a === f.slot)) return;
    since++;
    if (since < BLAST) return;
    actor.place(w, f, 1);
    actor.rig.mesh.updateMatrixWorld(true);
    const now = legs(actor).flatMap(([hip, knee, ankle]) =>
      [knee!.clone().sub(hip!), ankle!.clone().sub(knee!)].map((v) =>
        v.normalize().applyAxisAngle(UP, -f.yaw),
      ),
    );
    if (since === BLAST) first = now;
    most = Math.max(most, ...now.map((v, i) => v.angleTo(first[i]!)));
  };
  play([pre], 0, watch);
  play([derived(card) ? enter(f, card) : ready(f, card)], LONGEST, watch);
  return most;
}

test.each(MACHINES.map((m, i) => [m.id, i] as const))(
  "%s の脚は、撃った反動で動かない",
  (_, machine) => {
    for (const card of CARDS.values())
      if (card.machine === machine && steady(card))
        for (const pre of ["8*40", "5C*26 5*6"])
          expect(shaken(card, pre), `${card.id} ${pre}`).toBeLessThan(0.3);
  },
);

const HURLED = [...CARDS.values()].filter(
  ({ def }) => isMelee(def) && def.stages.some((s) => s.backfire),
);

test.each(HURLED.map((card) => [card.id, card] as const))(
  "%s は、当てても外しても、敵と反対へ1度だけ撃ち、当てる脚は伸び切っている",
  (_, card) => {
    const landed: number[] = [];
    for (const dist of [40, 150, 400]) {
      const { w, play, actor } = facing(card, dist);
      const [f, foe] = w.fighters;
      const blasts: number[] = [];
      play([ready(f!, card)], LONGEST, () => {
        actor.tick(w, f!);
        actor.place(w, f!, 1);
        actor.rig.mesh.updateMatrixWorld(true);
        const at = new Vector3(foe!.x, foe!.y + 9, foe!.z);
        if (w.events.some((e) => e.t === "backfire" && e.a === f!.slot)) {
          const way = actor.point("gun").sub(actor.point("gun", [0, 1, 0]));
          const ahead = at.clone().sub(new Vector3(f!.x, at.y, f!.z));
          blasts.push(way.normalize().dot(ahead.normalize()));
        }
        if (!w.events.some((e) => e.t === "hit" && e.b === f!.slot)) return;
        const [near] = legs(actor).sort((p, q) => p[2]!.distanceTo(at) - q[2]!.distanceTo(at));
        const [hip, knee, ankle] = near!;
        landed.push(hip!.distanceTo(ankle!) / (hip!.distanceTo(knee!) + knee!.distanceTo(ankle!)));
      });
      expect(blasts).toHaveLength(1);
      expect(blasts[0]).toBeLessThan(-0.5);
    }
    expect(landed.length).toBeGreaterThan(0);
    expect(Math.min(...landed)).toBeGreaterThan(0.97);
  },
);
