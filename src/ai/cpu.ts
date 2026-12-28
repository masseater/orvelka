import { len2 } from "#/math.ts";
import {
  NEUTRAL,
  ST,
  aimedAt,
  alive,
  bySlot,
  isReacting,
  packPad,
  type Pad,
  type World,
} from "#/sim/index.ts";
import { CPU, type Weights } from "#/tuning/index.ts";
import { attack } from "./attack.ts";
import { leverPad, press } from "./buttons.ts";
import { swing } from "./chain.ts";
import { dodge } from "./dodge.ts";
import { endAction } from "./finish.ts";
import { fly } from "./flight.ts";
import { actWhileHurt } from "./hurt.ts";
import { Kit } from "./kit.ts";
import { move } from "./move.ts";
import { Eyes } from "./notice.ts";
import { holdCharge, reloadMain } from "./perform.ts";
import { isInTrouble, readScene, type Moment } from "./scene.ts";
import { chooseTactic, chooseTarget, tideTurned } from "./tactic.ts";
import { blameHabit, driftFocus, feelPressure, watchManners } from "./temper.ts";
import { noteMyHits } from "./wound.ts";

export class Cpu {
  readonly slot: number;
  readonly level: number;
  private readonly kit: Kit;
  private eyes: Eyes;

  constructor(slot: number, level: number, seed: number, weights: Weights = CPU.weights) {
    this.slot = slot;
    this.level = level;
    const own = (seed * 7919 + slot * 104729 + 17) >>> 0 || 1;
    this.eyes = new Eyes(own);
    this.kit = new Kit(slot, level, own, weights);
  }

  clone(): Cpu {
    const c = new Cpu(this.slot, this.level, 0, this.kit.weights);
    c.eyes = this.eyes.clone();
    c.kit.copy(this.kit);
    return c;
  }

  think(world: World): number {
    const me = bySlot(world, this.slot);
    if (!me) return NEUTRAL;
    const { kit } = this;
    const { mind } = kit;
    if (world.halt > 0) {
      mind.haltedFrames++;
      return packPad(me.input as Pad);
    }
    const w = { stage: world.stage, frame: world.frame - mind.haltedFrames };
    const seen = this.eyes.watch(world, me, kit.skill, kit.slowness, w.frame);
    if (world.over) return NEUTRAL;
    kit.passFrame();
    driftFocus(kit);
    feelPressure(kit, me, seen.own);
    watchManners(kit, w.frame, seen);
    const now: Moment = { w, me, seen };
    noteMyHits(kit, now, world.fighters);
    if (!alive(me)) {
      kit.dropPlans();
      mind.heldButtons = 0;
      mind.panic = 0;
      return NEUTRAL;
    }
    const hurting = isReacting(me);
    if (hurting && !mind.hurting) blameHabit(kit, w.frame);
    mind.hurting = hurting;
    return press(kit, me, hurting ? actWhileHurt(kit, now) : fight(kit, now));
  }
}

function fight(kit: Kit, now: Moment): number {
  const { mind } = kit;
  const { w, me, seen } = now;
  mind.liesFor = 0;
  const flying = me.state === ST.morph;
  const answer = flying ? null : dodge(kit, now);
  if (answer) {
    kit.dropPlans();
    mind.plannedPads = answer;
    mind.dodgeCommittedFor = kit.weights.dodge.commitsFor;
    mind.steppedAt = w.frame;
    kit.absorb(kit.weights.attention.absorbedByDodge);
  }
  if (mind.plannedPads.length) return mind.plannedPads.shift()!;
  const foe = seen.foes.find((f) => f.slot === aimedAt(me));
  if (!foe) return flying ? NEUTRAL : leverPad(kit);
  holdCharge(kit, me, len2(foe.x - me.x, foe.z - me.z));
  const switchTarget = chooseTarget(kit, now);
  if (switchTarget !== undefined) return switchTarget;
  const mateInTrouble = seen.mate !== undefined && isInTrouble(seen, seen.mate);
  if (
    tideTurned(kit, now, foe) ||
    mind.tacticLeft === 0 ||
    (mateInTrouble &&
      mind.tactic !== "helpMate" &&
      kit.decides(`help mate ${w.frame >> 6}`, kit.skill.playsForTeam))
  )
    chooseTactic(kit, now, foe, mateInTrouble);
  const scene = readScene(kit, now, foe, mateInTrouble);
  if (foe.untouchable || foe.state === ST.down || !scene.redLock) mind.autofireLeft = 0;
  if (me.meleeKey) return swing(kit, scene);
  if (me.state === ST.act && me.action) return endAction(kit, scene);
  return (
    reloadMain(kit, now) ?? attack(kit, scene) ?? (flying ? fly(kit, scene) : move(kit, scene))
  );
}
