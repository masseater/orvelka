import { describe, expect, it } from "vite-plus/test";
import { DEG } from "#/math.ts";
import { COST, HANDS, KIND, type Hand } from "./kinds.ts";
import { trunk, type ActionDef, type ShotSpec } from "./moves.ts";
import { REACTIONS, launches } from "./reactions.ts";
import { CARDS, MACHINES, fallsOf, isMelee, type MoveCard } from "./roster.ts";

const CREW = MACHINES.flatMap((m, i) => (m.draft ? [] : [[m.name, i] as const]));

const BUTTONS: readonly string[] = [
  "main",
  "sub",
  "spShot",
  "spMelee",
  "chargeShot",
  "chargeMelee",
];
const AIMED: readonly string[] = ["poke", "punish"];
const PLACED: readonly string[] = ["mine", "drone", "wall", "fog", "pool", "skim"];
const TURNING = 1.4 * DEG;
const LASTING = 400;
const HEAVY = 110;

const roundsOf = (d: ActionDef): ShotSpec[] =>
  [...(d.spawns ?? []), ...(d.assist ?? []).flatMap((a) => a.spawns ?? [])].map((s) => s.shot);
const hitsOf = (d: ActionDef): Pick<ShotSpec, "hit" | "down" | "dmg" | "slow">[] => [
  ...roundsOf(d).filter((s) => s.dmg > 0),
  ...[d.blow, ...(d.assist ?? []).map((a) => a.blow)].flatMap((b) => (b ? [b] : [])),
];
const placed = (s: ShotSpec): boolean => PLACED.includes(s.kind);
const lasts = (s: ShotSpec | undefined): boolean =>
  s !== undefined && ((placed(s) && s.life >= LASTING) || lasts(s.leave));
const weightOf = (s: ShotSpec): number => s.dmg * (s.every ? Math.floor(s.life / s.every) : 1);

const HAS: Record<Hand, (d: ActionDef, c: MoveCard) => boolean> = {
  fall: (d, c) =>
    MACHINES[c.machine]!.modes.some((_, k) =>
      fallsOf(c.machine, k).some(([from]) => from.def === d),
    ),
  fell: (d) => hitsOf(d).some((h) => launches(h.hit) || h.down >= 5),
  press: (d) =>
    d.assist !== undefined ||
    roundsOf(d).some(
      (s) => placed(s) || lasts(s.leave) || s.phases !== undefined || s.home >= TURNING,
    ),
  enter: (d) => d.use!.for === "enter",
  brave: (d) => d.use!.for === "enter" && (d.armor !== undefined || d.barrier !== undefined),
  catch: (d) => hitsOf(d).some((h) => REACTIONS[h.hit].state === "stun" || h.slow),
  stop: (d) => d.use!.for === "ward",
  reach: (d, c) =>
    c.weapon !== "main" &&
    AIMED.includes(d.use!.for) &&
    d.use!.at[1] >= MACHINES[c.machine]!.lock &&
    roundsOf(d).reduce((n, s) => n + weightOf(s), 0) >= HEAVY,
  flow: (d, c) =>
    c.weapon === "main" &&
    (d.loop !== undefined || (d.ammo !== undefined && (d.ammo.mode === "hand" || d.ammo.max >= 8))),
  aid: (d) => d.use!.for === "aid" || d.use!.for === "cover" || roundsOf(d).some(lasts),
};

const ownOf = (machine: number): MoveCard[] =>
  [...CARDS.values()].filter(
    (c) => c.machine === machine && !c.fly && !isMelee(c.def) && BUTTONS.includes(c.weapon),
  );
export const holdersOf = (machine: number, hand: Hand): MoveCard[] =>
  ownOf(machine).filter((c) => HAS[hand](c.def as ActionDef, c));
export const handsFor = (machine: number): Hand[] => {
  const { kind, cost } = MACHINES[machine]!;
  return [...new Set([...KIND[kind].hands, ...COST[cost as keyof typeof COST].hands])];
};

describe("種別とコストの基準", () => {
  it.each(CREW)("%s: 種別とコストが決める手を、どれも持っている", (_, i) => {
    expect(
      handsFor(i)
        .filter((h) => !holdersOf(i, h).length)
        .map((h) => HANDS[h]),
    ).toEqual([]);
  });
  it.each(CREW.filter(([, i]) => MACHINES[i]!.kind === "allround"))(
    "%s: 万能機なので、どの姿のどのサブからも、撃ってすぐ主射を出せる",
    (_, i) => {
      const { modes, routes } = MACHINES[i]!;
      const subs = ownOf(i).filter((c) => c.weapon === "sub");
      expect(subs.length).toBeGreaterThan(0);
      for (const c of subs)
        for (const [k, mode] of modes.entries())
          if (c.mode < 0 || c.mode === k)
            expect(
              routes.some(
                ([from, when, to, only]) =>
                  (from === c.key || from === trunk(c.key)) &&
                  when === "fire" &&
                  to.includes("main") &&
                  (only === undefined || only === k),
              ),
              `${c.id} ${mode.name}`,
            ).toBe(true);
    },
  );
  it.each(CREW)(
    "%s: ダッシュの回数、耐久、撃ちながら落ちる技の数が、コストの基準に収まる",
    (_, i) => {
      const m = MACHINES[i]!;
      const {
        dashes,
        hp: [least, most],
        falls,
      } = COST[m.cost as keyof typeof COST];
      const kind = KIND[m.kind];
      expect(m.dashes).toBe(dashes + kind.extra);
      const lasts = m.hp + (m.rally?.hp ?? 0) / 2;
      expect(lasts).toBeGreaterThanOrEqual(least);
      expect(lasts).toBeLessThanOrEqual(most);
      if ((kind.hands as readonly string[]).includes("fall"))
        expect(holdersOf(i, "fall").length).toBeGreaterThanOrEqual(falls);
    },
  );
});
