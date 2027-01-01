import type { Bout, By } from "#/sparring/index.ts";
import type { Beat as Press } from "#/training/index.ts";
import {
  CARDS,
  derived,
  forksOf,
  isMelee,
  trunk,
  type Button,
  type Lever,
  type MoveCard,
} from "#/tuning/index.ts";

export type { Press };
export interface Stroke {
  at: number;
  press: Press;
}

type Key = NonNullable<Press["keys"]>[number];

export const KEY: Record<Button | "super", Key> = {
  main: "shot",
  sub: "sub",
  spShot: "spShot",
  spMelee: "spMelee",
  melee: "melee",
  super: "burst",
};
const LEAN: Record<string, Lever> = { f: "fore", s: "side", b: "back" };

export const LEAD = {
  step: { stick: "any", how: "twice" },
  dash: { stick: "any", keys: ["jump"], how: "twice" },
} as const satisfies Record<string, Press>;
const SOAR: readonly Press[] = [{ keys: ["jump"], hold: 1 }, LEAD.step];

export const heldOf = ({ weapon }: MoveCard): "shot" | "melee" | null =>
  weapon === "chargeShot" ? "shot" : weapon === "chargeMelee" ? "melee" : null;
export const loops = ({ def }: MoveCard): boolean =>
  !isMelee(def) && def.loop !== undefined && !!def.spawns?.length;
export const leverOf = ({ key, lever }: MoveCard): Lever | undefined =>
  lever ?? LEAN[key.split(".")[1]!];

interface Grip {
  button: Button | "super";
  lever: Lever | undefined;
}
export function gripOf(c: MoveCard, by: By = "open", from?: MoveCard): Grip {
  if (by === "chain") return { button: "melee", lever: undefined };
  if (c.weapon === "super") return { button: "super", lever: undefined };
  const fork =
    (from && forksOf(c.machine, from.key).find((f) => f.to.id === c.id)) ??
    (derived(c) ? c.forks[0] : undefined);
  return {
    button: fork?.press ?? (trunk(c.key) as Button),
    lever: fork ? fork.lever : leverOf(c),
  };
}

export function pressOf(c: MoveCard, by: By = "open", from?: MoveCard): Press {
  const held = heldOf(c);
  if (held) return { keys: [held], hold: 1 };
  const { button, lever } = gripOf(c, by, from);
  return {
    ...(lever ? { stick: lever } : {}),
    keys: [KEY[button]],
    ...(loops(c) ? { hold: 1 } : {}),
  };
}

export function strokesOf({ moves }: Bout, from: number, to: number): Stroke[] {
  let last: MoveCard | undefined;
  return moves
    .filter((m) => m.at >= from && m.at < to && !m.auto)
    .flatMap((m): Stroke[] => {
      if (m.id === "morph") return SOAR.map((press) => ({ at: m.at, press }));
      if (m.id === "step" || m.id === "dash") {
        last = undefined;
        return [{ at: m.at, press: LEAD[m.id] }];
      }
      const c = CARDS.get(m.id);
      if (!c || c.weapon === "counter") return [];
      const press = pressOf(c, m.by, last);
      last = c;
      return [{ at: m.at, press }];
    });
}
