import type { Beat } from "#/training/index.ts";
import {
  CARDS,
  MACHINES,
  forksOf,
  variantsOf,
  type ActionDef,
  type Button,
  type Lever,
  type MeleeDef,
  type MeleeKey,
  type MoveCard,
  type MoveKey,
} from "#/tuning/index.ts";
import { KEY } from "./strokes.ts";

type Key = NonNullable<Beat["keys"]>[number];

export interface Line {
  id: string;
  card: MoveCard | null;
  way: Lever | "dash" | null;
  press: Key | null;
  after: boolean;
  form: number;
}
export interface Group {
  key: Key;
  held: boolean;
  lines: readonly Line[];
}

const SHOTS = ["main", "sub", "spShot", "spMelee"] as const;
const SWINGS: readonly (readonly [MeleeKey, Line["way"]])[] = [
  ["n", null],
  ["f", "fore"],
  ["s", "side"],
  ["b", "back"],
  ["d", "dash"],
];
const ARMS: readonly Button[] = [...SHOTS, "melee"];

export function arsenalOf(machine: number): Group[] {
  const { actions, melee, morph, counterBack, counterShot } = MACHINES[machine]!;
  const shown = new Set<string>();
  const line = (d: ActionDef | MeleeDef, more: Partial<Line> = {}): Line[] => {
    if (shown.has(d.id)) return [];
    shown.add(d.id);
    return [
      {
        id: d.id.slice(d.id.indexOf(".") + 1),
        card: CARDS.get(d.id)!,
        way: null,
        press: null,
        after: false,
        form: -1,
        ...more,
      },
    ];
  };
  const forks = (from: MoveKey, mode: number): Line[] =>
    forksOf(machine, from)
      .filter((b) => mode < 0 || b.mode === undefined || b.mode === mode)
      .flatMap((b) =>
        line(b.to, {
          way: b.lever ?? null,
          press: KEY[b.press],
          after: true,
          form: mode < 0 ? (b.mode ?? -1) : -1,
        }),
      );
  const next = (d: ActionDef): Line[] => {
    const { key, mode } = CARDS.get(d.id)!;
    return forks(key as MoveKey, mode);
  };
  const shots = SHOTS.map((button): [Key, Line[]] => [
    KEY[button],
    actions[button].flatMap((d, n) => [
      ...line(d, { form: n || -1 }),
      ...next(d),
      ...variantsOf(d).flatMap(([way, v]) => [...line(v, { way }), ...next(v)]),
    ]),
  ]);
  shots
    .at(-1)![1]
    .push(...[counterBack, counterShot].flatMap((d) => (d ? line(d, { after: true }) : [])));
  const group = (key: Key, lines: readonly Line[], held = false): Group[] =>
    lines.length ? [{ key, held, lines }] : [];
  return [
    ...shots.flatMap(([key, lines]) => group(key, lines)),
    ...group("shot", line(actions.chargeShot), true),
    ...group("melee", actions.chargeMelee ? line(actions.chargeMelee) : [], true),
    ...group("melee", [
      ...SWINGS.flatMap(([k, way]) => line(melee[k], { way })),
      ...SWINGS.flatMap(([k]) => forks(`melee.${k}`, -1)),
    ]),
    ...(morph
      ? group(
          "jump",
          [
            { id: "morph", card: null, way: null, press: null, after: false, form: -1 },
            ...ARMS.flatMap((b) => {
              const d = morph.arms[b];
              return d ? line(d, { press: KEY[b], after: true }) : [];
            }),
          ],
          true,
        )
      : []),
    ...group("burst", line(actions.super)),
  ];
}
