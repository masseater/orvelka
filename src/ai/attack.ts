import { allReleased, BTN, busy, dashCost, routeOpen, spec, ST } from "#/sim/index.ts";
import { keepsShining } from "./beam.ts";
import { BOOK, FLYING_BOOK, MELEE_STARTS, PLAYS, type MeleeStart, type Play } from "./book.ts";
import { burstOrSuper } from "./burst.ts";
import { chordIsSettled } from "./buttons.ts";
import type { Opening } from "./eye.ts";
import { chooseDirection } from "./heading.ts";
import type { Kit, Weighted } from "./kit.ts";
import {
  chargeShotCuts,
  chargeShotOf,
  fireCharge,
  hasAmmo,
  isCharged,
  likingOf,
  perform,
  startMelee,
} from "./perform.ts";
import { framesToHit, isBehindCover, shoots, type Scene } from "./scene.ts";
import { dash } from "./steps.ts";
import { letsLandingPass } from "./temper.ts";
import { meleeChoices, noticedOpening, valueOf } from "./value.ts";

const DASH_ROOM = 1.1;

function cutsLandingShort(kit: Kit, scene: Scene): boolean {
  const { me } = scene;
  if (!isCharged(me, BTN.shot) || !chargeShotCuts(me)) return false;
  const open = noticedOpening(kit, scene);
  return scene.underFire || (open !== null && valueOf(kit, scene, chargeShotOf(me), open) > 0);
}

const dashesOutOf = (kit: Kit, { w, me }: Scene): boolean =>
  me.action?.weapon === "shot" &&
  !me.action.loop &&
  allReleased(me.action, me.moveFrame) &&
  me.boost > dashCost(me) * DASH_ROOM &&
  kit.decides(
    `dash out ${w.frame - me.moveFrame}`,
    kit.weights.tempo.followsUpAtOpening * kit.skill.avoidsWaste,
  );

function planFollowUp(kit: Kit, scene: Scene, play: Play, open: Opening | null): void {
  const { me } = scene;
  const { skill, mind } = kit;
  mind.followUp = "";
  if (play.def.inRow && kit.random() < kit.weights.tempo.pressesAgain) mind.followUp = play.def.id;
  else if (play.aim === "enter" && play.cancelsInto.includes("melee")) mind.followUp = "melee";
  else if (play.aim === "flee" && play.fallCancels.length) mind.followUp = play.fallCancels[0]!;
  else if (
    kit.random() <
    (open
      ? kit.weights.tempo.followsUpAtOpening
      : scene.watched
        ? kit.weights.tempo.followsUpWhileWatched
        : kit.weights.tempo.followsUp) *
      skill.avoidsWaste
  ) {
    const bag = play.cancelsInto.flatMap((id): Weighted<string> => {
      const next = PLAYS.get(id);
      if (!next) return id === "melee" && open ? [[id, spec(me).character.style.melee * 3]] : [];
      return !next.charged &&
        hasAmmo(me, next) &&
        (next.aim === "poke" || next.aim === "punish" || (next.aim === "enter" && open))
        ? [[id, likingOf(kit, next)]]
        : [];
    });
    mind.followUp = kit.pickWeighted(bag) ?? "";
  }
}

export function doFollowUp(kit: Kit, scene: Scene): number | undefined {
  const { me } = scene;
  const { mind } = kit;
  if (mind.followUp === "melee") {
    const c = MELEE_STARTS[me.machine]!.find((q) => q.key === (scene.distance > 40 ? "f" : "n"))!;
    if (busy(me) && !routeOpen(me, "melee")) return undefined;
    mind.followUp = "";
    return scene.redLock &&
      !scene.foe.untouchable &&
      scene.distance < c.def.track * 0.9 &&
      !isCharged(me, BTN.melee)
      ? startMelee(kit, me, c)
      : undefined;
  }
  const play = PLAYS.get(mind.followUp)!;
  if (busy(me) && (keepsShining(kit, scene) || !routeOpen(me, play.key))) return undefined;
  mind.followUp =
    me.action === play.def && me.timesInRow + 1 < (play.def.inRow ?? 0) ? play.def.id : "";
  if (
    !hasAmmo(me, play) ||
    (scene.mateInWay && shoots(play)) ||
    !scene.redLock ||
    scene.foe.untouchable ||
    scene.foe.state === ST.down ||
    (scene.foe.state === ST.knock && framesToHit(play, scene) > scene.opening!.to) ||
    scene.distance > play.far * 1.1 ||
    (play.weapon === "main" && isCharged(me, BTN.shot))
  )
    return undefined;
  return perform(kit, me, play);
}

export function attack(kit: Kit, scene: Scene): number | undefined {
  const { w, me } = scene;
  const { skill, mind } = kit;
  const W = kit.weights.tempo;
  if (!chordIsSettled(me) || me.state === ST.burst) return undefined;
  const burst = burstOrSuper(kit, scene);
  if (burst !== undefined) return burst;
  if (me.state === ST.land) return cutsLandingShort(kit, scene) ? fireCharge(kit, me) : undefined;
  if (me.state === ST.step && me.stateFrame < W.stepBeforeFiring) return undefined;
  const flying = me.state === ST.morph;
  if (mind.followUp && !flying) return doFollowUp(kit, scene);
  const open = noticedOpening(kit, scene);
  if (!open && scene.opening?.isLanding && letsLandingPass(kit, scene.foe)) return undefined;
  if (open && !open.isLanding && dashesOutOf(kit, scene)) {
    chooseDirection(kit, scene);
    return dash(kit, me);
  }
  if (
    !open &&
    (mind.nextAttackIn > 0 ||
      mind.thinksIn > 0 ||
      (me.state === ST.dash && me.stateFrame < W.dashBeforeFiring) ||
      (me.loading > 0 && kit.decides(`wait for reload ${w.frame >> 6}`, skill.avoidsWaste)))
  )
    return undefined;
  mind.thinksIn = W.thinksEvery + Math.floor(kit.random() * W.thinksEverySpread);
  scene.foeBehindCover = isBehindCover(scene);
  const { shooting, melee } = kit.tacticWeights;
  const tide = kit.tideWeights;
  const bag: Weighted<Play | MeleeStart> = meleeChoices(kit, scene, open).map(([c, v]) => [
    c,
    open ? v : v * melee * tide.melee,
  ]);
  for (const play of flying ? FLYING_BOOK[me.machine]! : BOOK[me.machine]![me.mode]!) {
    const v = valueOf(kit, scene, play, open) * (open ? 1 : shooting);
    if (v > 0) bag.push([play, v]);
  }
  if (!open && kit.random() * W.hesitatesOverWeakChoices > bag.reduce((n, [, v]) => n + v, 0))
    return undefined;
  const chosen = kit.pickWeighted(bag);
  if (!chosen) return undefined;
  mind.nextAttackIn = Math.round(
    (open
      ? W.nextAttackAfterOpening
      : flying
        ? kit.weights.flying.nextAttackAfter
        : (W.nextAttackAfter - W.nextAttackSoonerByAggression * skill.aggression) * tide.pausing) +
      kit.random() * W.nextAttackAfterSpread +
      skill.wavers * 60,
  );
  if (!("id" in chosen)) return startMelee(kit, me, chosen);
  if (flying) mind.followUp = "";
  else planFollowUp(kit, scene, chosen, open);
  return perform(kit, me, chosen);
}
