import { type ActionDef, CARDS, MACHINES, type MoveCard, type ShotSpec, fallsOf, isMelee } from "../src/tuning.ts";
import { DEG } from "../src/sim/math.ts";
import { COST, type Hand, KIND } from "../src/tuning/language/kinds.ts";

const BUTTONS: readonly string[] = ["main", "sub", "spShot", "spMelee", "chargeShot", "chargeMelee"];
const AIMED: readonly string[] = ["poke", "punish"];
const PLACED: readonly string[] = ["mine", "drone", "wall", "fog", "pool", "skim"];
const FELLING: readonly string[] = ["knock", "hard", "bounce"];
const HOLDING: readonly string[] = ["stun", "pull"];
const TURNING = 1.4 * DEG;
const LASTING = 400;
const HEAVY = 110;

const roundsOf = (d: ActionDef): ShotSpec[] => [...(d.spawns ?? []), ...(d.assist ?? []).flatMap((a) => a.spawns ?? [])].map((s) => s.shot);
const hitsOf = (d: ActionDef): Pick<ShotSpec, "hit" | "down" | "dmg" | "slow">[] => [...roundsOf(d).filter((s) => s.dmg > 0), ...[d.blow, ...(d.assist ?? []).map((a) => a.blow)].flatMap((b) => (b ? [b] : []))];
const placed = (s: ShotSpec): boolean => PLACED.includes(s.kind);
const lasts = (s: ShotSpec | undefined): boolean => s !== undefined && ((placed(s) && s.life >= LASTING) || lasts(s.leave));
const weightOf = (s: ShotSpec): number => s.dmg * (s.every ? Math.floor(s.life / s.every) : 1);

const HAS: Record<Hand, (d: ActionDef, c: MoveCard) => boolean> = {
  fall: (d, c) => MACHINES[c.machine]!.modes.some((_, k) => fallsOf(c.machine, k).some(([from]) => from.def === d)),
  fell: (d) => hitsOf(d).some((h) => FELLING.includes(h.hit) || h.down >= 5),
  press: (d) => d.assist !== undefined || roundsOf(d).some((s) => placed(s) || lasts(s.leave) || s.phases !== undefined || s.home >= TURNING),
  enter: (d) => d.use!.for === "enter",
  brave: (d) => d.use!.for === "enter" && (d.armor !== undefined || d.barrier !== undefined),
  catch: (d) => hitsOf(d).some((h) => HOLDING.includes(h.hit) || h.slow),
  stop: (d) => d.use!.for === "ward",
  reach: (d, c) => c.weapon !== "main" && AIMED.includes(d.use!.for) && d.use!.at[1] >= MACHINES[c.machine]!.lock && roundsOf(d).reduce((n, s) => n + weightOf(s), 0) >= HEAVY,
  flow: (d, c) => c.weapon === "main" && (d.loop !== undefined || (d.ammo !== undefined && (d.ammo.mode === "hand" || d.ammo.max >= 8))),
  aid: (d) => d.use!.for === "aid" || d.use!.for === "cover" || roundsOf(d).some(lasts),
};

const ownOf = (machine: number): MoveCard[] => [...CARDS.values()].filter((c) => c.machine === machine && !c.fly && !isMelee(c.def) && BUTTONS.includes(c.weapon));
export const holdersOf = (machine: number, hand: Hand): MoveCard[] => ownOf(machine).filter((c) => HAS[hand](c.def as ActionDef, c));
export const handsFor = (machine: number): Hand[] => {
  const { kind, cost } = MACHINES[machine]!;
  return [...new Set([...KIND[kind].hands, ...COST[cost as keyof typeof COST].hands])];
};
