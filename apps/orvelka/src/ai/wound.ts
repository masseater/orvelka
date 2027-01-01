import { aimedAt, downRate, meleeOf, type Fighter } from "#/sim/index.ts";
import { isMelee, SYSTEM } from "#/tuning/index.ts";
import { afterHits, countedHits } from "./combo.ts";
import type { Kit } from "./kit.ts";
import type { Moment } from "./scene.ts";

export function noteMyHits(kit: Kit, now: Moment, fighters: readonly Fighter[]): void {
  const { w, me, seen } = now;
  const { mind } = kit;
  const foes = fighters.filter((f) => f.team !== me.team);
  const hurtFoes =
    me.hitsLanded > mind.hitsSeen ? foes.filter((f, i) => f.hp < mind.foeHpsSeen[i]!) : [];
  const victim = hurtFoes.find((f) => f.slot === aimedAt(me)) ?? hurtFoes[0];
  const def = meleeOf(me) ?? me.action;
  if (victim && def) {
    const blows = countedHits(def, me.meleeStage);
    const rate = downRate(me, isMelee(def) || def.blow !== undefined);
    const fresh = blows
      .slice(Math.min(mind.hitsSeen, blows.length - 1), me.hitsLanded)
      .map((b) => ({ at: w.frame, slot: victim.slot, blow: { ...b, at: 0, down: b.down * rate } }));
    mind.myRecentHits = [...mind.myRecentHits, ...fresh].filter(
      (q) => q.at > w.frame - seen.framesLate,
    );
    const onVictim = mind.myRecentHits.filter((q) => q.slot === victim.slot).map((q) => q.blow);
    mind.foeWound = {
      ...afterHits(
        { blows: onVictim, doneAt: 0, cannotCancel: true },
        seen.foes.find((foe) => foe.slot === victim.slot)!.wound,
        1,
      ),
      at: 0,
      gain: 0,
    };
  }
  mind.hitsSeen = me.hitsLanded;
  mind.foeHpsSeen = foes.map((f) => f.hp);
  const justFelled =
    mind.foeWound !== null &&
    (mind.foeWound.hp <= 0 || mind.foeWound.down >= SYSTEM.damage.downLimit)
      ? mind.myRecentHits.findLast((q) => q.at > w.frame - seen.framesLate)
      : undefined;
  if (justFelled) seen.foes.find((foe) => foe.slot === justFelled.slot)!.untouchable = 1;
}
