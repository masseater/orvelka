import { isMelee, type ActionDef, type Look, type MeleeDef } from "#/tuning/index.ts";
import { pathsOf, strokesSvg, type Seat, type Stroke } from "./marks.ts";
import { SIGNS, signOf } from "./signs.ts";

const FAN = Math.PI / 30;
const FLANK = Math.PI / 5;
const STAYS = 60;
const MANY: ReadonlySet<Look> = new Set(["tracer", "dart", "float"]);
const SETTLED: ReadonlySet<Look> = new Set(["mine", "wall", "fog", "pool", "surf", "pulse"]);
const HUGE: Partial<Record<Look, number>> = {
  laser: 6,
  wave: 2.8,
  spear: 1.8,
  buoy: 5,
  stone: 4,
};

const SEATS = {
  one: [[0, 0, 1]],
  huge: [[0, 0, 1.28]],
  twice: [
    [-6, -5, 0.74],
    [6, 5, 0.74],
  ],
  thrice: [
    [-12, -9, 0.52],
    [0, 0, 0.52],
    [12, 9, 0.52],
  ],
  pair: [
    [-8, 0, 0.72],
    [8, 0, 0.72],
  ],
  row: [
    [-11.5, 3, 0.58],
    [0, -4, 0.58],
    [11.5, 3, 0.58],
  ],
  flanks: [
    [-11, -3, 0.6],
    [11, -3, 0.6],
  ],
  fan: [[0, -8, 0.58]],
} as const satisfies Record<string, readonly Seat[]>;

const line = (d: string, width: number): Stroke => ({ d, line: width });
const solid = (d: string): Stroke => ({ d, line: 0, fill: true });
const FRAMES: Partial<Record<keyof typeof SEATS, readonly Stroke[]>> = {
  flanks: [solid("M-4 11H4L0 17Z")],
  fan: [line("M-19 -10L0 17L19 -10", 3)],
};
const GROUND = line("M-14 17H14", 3.2);
const ESCORT = line("M-18 -6V6M18 -6V6", 3.2);
const SHELL = line("M-9 -17A19 19 0 0 0 -9 17M9 -17A19 19 0 0 1 9 17", 3);
const SPARK = solid("M12 -19L14 -13L19 -11L14 -9L12 -3L10 -9L5 -11L10 -13Z");
const DRIFT = [line("M-15 15H5", 3.2), solid("M4 9L16 15L4 21Z")];
const SKEWER = [line("M-16 11L16 -11", 6.4), line("M8 3L12.5 10.5M-1 -9L-5.5 -16.5", 4)];

const seated = (list: readonly Stroke[], seats: readonly Seat[]): Stroke[] =>
  seats.flatMap((at) => list.map((s) => ({ ...s, at })));

function volley(a: ActionDef): readonly Stroke[] {
  const all = a.spawns!;
  const { look, kind, life, speed, radius, hit, pierce, child, leave, slow } = all[0]!.shot;
  const times = new Set(all.map((s) => s.at)).size;
  const yaws = all.map((s) => s.yaw ?? 0);
  const [least, most] = [Math.min(...yaws), Math.max(...yaws)];
  const lens = kind === "wall" && look === "lens";
  const huge = radius >= (HUGE[look] ?? Infinity);
  const shape: keyof typeof SEATS = huge
    ? "huge"
    : all.length === 2 && most > FLANK && least < -FLANK
      ? "flanks"
      : most - least >= FAN
        ? "fan"
        : all.length < 2 || MANY.has(look)
          ? "one"
          : times > 1
            ? times > 2
              ? "thrice"
              : "twice"
            : all.length > 2
              ? "row"
              : "pair";
  const set = kind === "mine" || kind === "wall" || (kind === "drone" && !speed);
  const stays =
    shape !== "fan" && (!!leave || (set && life >= STAYS && !SETTLED.has(look) && !lens));
  const roams = kind === "drone" && speed > 0 && !!child && look !== "float";
  const drifts = shape === "one" && a.glide?.toward === "lever";
  const low = stays || drifts;
  const base = look === "lance" && pierce ? SKEWER : SIGNS[look === "hook" && slow ? "tow" : look];
  const glyph = seated(base, SEATS[shape]);
  const shrunk = low || roams || lens ? 0.8 : 1;
  return [
    ...glyph.map(({ at, ...s }): Stroke => {
      const [x, y, k] = at!;
      return { ...s, at: [x * shrunk, y * shrunk - (low ? 4 : 0), k * shrunk] };
    }),
    ...(FRAMES[shape] ?? []),
    ...(stays ? [GROUND] : []),
    ...(drifts ? DRIFT : []),
    ...(roams ? [ESCORT] : []),
    ...(lens ? [SHELL] : []),
    ...(hit === "stun" && look === "needle" ? [SPARK] : []),
  ];
}

const DRAWN = new Map<string, readonly Stroke[]>();

export function strokesFor(d: ActionDef | MeleeDef): readonly Stroke[] {
  if (isMelee(d)) return SIGNS.slash;
  const sign = signOf(d);
  if (sign !== d.spawns?.[0]?.shot.look) return SIGNS[sign];
  let list = DRAWN.get(d.id);
  if (!list) DRAWN.set(d.id, (list = volley(d)));
  return list;
}

export const signSvg = (d: ActionDef | MeleeDef): string => strokesSvg("sign", strokesFor(d));
export const signPaths = (d: ActionDef | MeleeDef): string => pathsOf(strokesFor(d));
