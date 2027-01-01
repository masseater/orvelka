import { byMove } from "#/by-move.ts";
import { HANDS, OFFHAND, UPRIGHT, handOf, mirrored, type Strike } from "./melee-kit.ts";
import { MOTIONS } from "./motions.ts";
import { flipped, type Part } from "./pose.ts";

const ARM = /^[rl](x|y|z|e|t|w|wy|g|f)$/;
const trunkOf = (o: Part): Part =>
  Object.fromEntries(Object.entries(flipped(o)).filter(([c]) => !ARM.test(c)));
const crossed = ({ turns, ...rest }: Strike): Strike => {
  const S: Strike = { ...rest, ...(turns ? { turns: -turns } : {}) };
  const { arc, arcL, after } = S;
  if (arc && arcL) return { ...mirrored(S), arc: arcL, arcL: arc };
  if (S.lance || S.pointblank || (arc && Math.abs(arc.tilt) > UPRIGHT)) return S;
  if (!arc) return mirrored(S);
  const hand = handOf(arc.edge[0] - arc.edge[1]);
  const [back, front] = OFFHAND[hand];
  return {
    ...S,
    lead: S.lead === "R" ? "L" : "R",
    wind: { ...trunkOf(S.wind), ...back },
    hit: { ...trunkOf(S.hit), ...front },
    ...(after ? { after: { ...trunkOf(after), ...front } } : {}),
    arc: { ...arc, edge: [-arc.edge[0], -arc.edge[1]], ...(arc.staff ? {} : HANDS[hand]) },
  };
};
const CROSSED = new WeakMap<Strike, Strike>();
export function sided(S: Strike, side: number): Strike {
  if (side >= 0) return S;
  let had = CROSSED.get(S);
  if (!had) CROSSED.set(S, (had = crossed(S)));
  return had;
}

export const STRIKES = byMove(MOTIONS, (m) => m.strikes);

export const MIGHT = byMove(MOTIONS, (m) => m.might);
