import { burning, charged, throb, type Actor } from "#/motion/index.ts";
import { ST, type Fighter, type World } from "#/sim/index.ts";
import { xyz } from "#/vec.ts";
import { LIMBS } from "./fighters.ts";
import { scorched, singe } from "./fire.ts";
import type { Kit } from "./kit.ts";
import { crackle, shock } from "./shock.ts";

const POLES = [
  "@head",
  "@chest",
  "@elbowL",
  "@elbowR",
  "@wristL",
  "@wristR",
  "@waist",
  "@kneeL",
  "@kneeR",
];

export function ails(kit: Kit, w: World, f: Fighter, a: Actor): void {
  if (f.state !== ST.stun) return;
  const volt = charged(f);
  if (burning(f) > 0)
    scorched(
      kit,
      LIMBS.map((name) => a.point(name)),
      a.point("@chest", [0, 3, -2]),
      w.frame,
      a.slot * 3,
      burning(f),
    );
  else if (volt && throb(f) > 0)
    shock(
      kit,
      w.stage,
      POLES.map((name) => a.point(name)),
      a.point("@chest"),
      a.slot,
      { tone: volt, hard: f.reaction === "hardStun", k: throb(f), t: w.frame },
    );
}

export function afflict(kit: Kit, w: World, f: Fighter, a: Actor, floor: number): void {
  const volt = charged(f);
  const fire = burning(f);
  if (!volt && !fire) return;
  a.place(w, f, 1);
  const heart = xyz(a.point("@chest"));
  if (fire) singe(kit, w.stage, heart, floor, f.stateFrame, fire);
  else if (volt && throb(f) > 0)
    crackle(
      kit,
      POLES.map((name) => a.point(name)),
      heart,
      floor,
      { tone: volt, hard: f.reaction === "hardStun", k: throb(f), t: f.stateFrame },
    );
}
