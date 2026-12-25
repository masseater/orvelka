import { byMove } from "#/by-move.ts";
import { CARDS, derived, isMelee, type ActionDef, type MeleeDef } from "#/tuning/index.ts";
import {
  BLAST,
  CHOP,
  both,
  crush,
  cut,
  duet,
  finish,
  flank,
  leap,
  loft,
  pass,
  press,
  rally,
  reveal,
  sever,
  type CameraCue,
  type Make,
} from "./cue-kit.ts";
import { CUE_SHEETS } from "./cue-sheets.ts";

const SHOTS = byMove(CUE_SHEETS, (m) => m.shots);

const BOUTS = byMove(CUE_SHEETS, (m) => m.bouts);

const doublesBack = (d: MeleeDef, i: number): boolean =>
  d.stages[i]!.path?.way === "through" && d.stages[i + 1]?.path?.way === "through";
const crosses = (d: MeleeDef, i: number): boolean =>
  d.stages[i]!.path?.way === "over" || doublesBack(d, i);

const WOUND = 20;

const natural = (d: MeleeDef, i: number): Make => {
  const s = d.stages[i]!;
  if (i === d.stages.length - 1 && !s.far && s.start >= WOUND)
    return s.path?.way === "through" || s.path?.way === "over" ? sever() : crush();
  if (d.auto && s.path)
    return i === d.stages.length - 1
      ? duet({ to: s.total - 7, dolly: 0.9, fov: -3, ease: 9, roll: 3 })
      : duet();
  if (crosses(d, i)) return duet({ hit: false, ease: 12, back: 30 });
  if (s.path?.way === "through") return pass();
  if (s.launch[1] > 1.5) return loft();
  if (i === d.stages.length - 1) return finish(d.auto ? BLAST : {});
  return d.auto ? rally() : cut();
};

const chosen = (d: MeleeDef, i: number): Make | undefined => {
  if (i === d.stages.length - 1) return BOUTS[d.id]?.last;
  return crosses(d, i) ? undefined : BOUTS[d.id]?.each;
};

const LONGEST_RUN = 200;
const circles = (d: MeleeDef): boolean => d.around[0] > 0 && !d.brace;
const runIn = (d: MeleeDef): CameraCue[] =>
  d.brace
    ? reveal()({ start: d.brace + 6, total: LONGEST_RUN }, 0)
    : circles(d)
      ? flank()({ start: 0, total: LONGEST_RUN }, 0)
      : [];

function made(d: ActionDef | MeleeDef): (readonly CameraCue[])[] {
  if (isMelee(d))
    return [
      ...d.stages.map((s, i) => [
        ...(i || !circles(d)
          ? []
          : flank({ to: s.start + s.active, ease: 12, orbit: 30, slide: 4 })(s, i)),
        ...(chosen(d, i) ?? natural(d, i))(s, i),
      ]),
      runIn(d),
    ];
  const card = CARDS.get(d.id);
  const own =
    SHOTS[d.id] ??
    (d.dive
      ? both(leap(), CHOP)
      : card && derived(card) && d.weapon === "shot"
        ? press()
        : undefined);
  return [own?.(d, 0) ?? []];
}

const MADE = new WeakMap<ActionDef | MeleeDef, (readonly CameraCue[])[]>();

export function cuesOf(d: ActionDef | MeleeDef): readonly (readonly CameraCue[])[] {
  let had = MADE.get(d);
  if (!had) MADE.set(d, (had = made(d)));
  return had;
}

export const CUED: readonly string[] = [...Object.keys(SHOTS), ...Object.keys(BOUTS)];
