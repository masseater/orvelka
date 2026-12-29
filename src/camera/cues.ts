import { byMove } from "#/by-move.ts";
import { CARDS, beamOf, derived, isMelee, type ActionDef, type MeleeDef } from "#/tuning/index.ts";
import {
  ABOVE,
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
  steer,
  type CameraCue,
  type Make,
} from "./cue-kit.ts";
import { CUE_SHEETS } from "./cue-sheets.ts";

const SHOTS = byMove(CUE_SHEETS, (m) => m.shots);

const BOUTS = byMove(CUE_SHEETS, (m) => m.bouts);

const waysOf = (d: MeleeDef, i: number): string | undefined => d.stages[i]?.path?.way;
const sideOn = (d: MeleeDef, i: number): boolean =>
  waysOf(d, i) === "over" ||
  (waysOf(d, i) === "through" &&
    (waysOf(d, i + 1) === "through" || (i > 0 && i < d.stages.length - 1)));

const WOUND = 20;
const LEAPT = 15;
const leapt = ({ path }: MeleeDef["stages"][number]): boolean =>
  path?.keys.some(([at, , , up]) => at < 0 && up > LEAPT) ?? false;

const natural = (d: MeleeDef, i: number): Make => {
  const s = d.stages[i]!;
  if (sideOn(d, i)) return duet({ hit: false, ease: 12, back: 30 });
  if (i && sideOn(d, i - 1))
    return duet({ hit: false, to: s.total - 4, ease: 10, dolly: 0.86, fov: -3, roll: 3 });
  if (i === d.stages.length - 1 && !s.far && s.start >= WOUND)
    return s.path?.way === "through" ? sever() : crush(leapt(s) ? ABOVE : {});
  if (d.auto && s.path)
    return i === d.stages.length - 1
      ? duet({ to: s.total - 7, dolly: 0.9, fov: -3, ease: 9, roll: 3 })
      : duet();
  if (s.path?.way === "through") return pass();
  if (s.launch[1] > 1.5) return loft();
  if (i === d.stages.length - 1) return finish(d.auto ? BLAST : {});
  return d.auto ? rally() : cut();
};

const chosen = (d: MeleeDef, i: number): Make | undefined => {
  if (i === d.stages.length - 1) return BOUTS[d.id]?.last;
  return sideOn(d, i) ? undefined : BOUTS[d.id]?.each;
};

export const rooted = (d: ActionDef): boolean => d.move === "stop" && beamOf(d) !== undefined;

const LONGEST_RUN = 200;
const circles = (d: MeleeDef): boolean => d.around[0] > 0 && !d.brace;
const runIn = (d: MeleeDef): CameraCue[] =>
  d.brace
    ? reveal()({ start: d.brace + 6, total: LONGEST_RUN }, 0)
    : circles(d)
      ? flank()({ start: 0, total: LONGEST_RUN }, 0)
      : [];

const awaited = (cues: CameraCue[], contact: number): CameraCue[] =>
  cues.every((c) => c.hit)
    ? [{ ...cues[0]!, hit: false, from: 0, to: contact + 6 }, ...cues]
    : cues;

const sided = (d: MeleeDef, stages: CameraCue[][]): CameraCue[][] => {
  const beside = BOUTS[d.id]?.beside;
  if (!beside) return stages;
  const { start } = d.stages[0]!;
  const lead: CameraCue = {
    from: 0,
    to: start + 2,
    ease: start,
    orbit: 56,
    dolly: 0.72,
    rise: -6,
    focus: 0.4,
  };
  return stages.map((cues, i) =>
    [...cues, ...(i || cues.some((c) => !c.hit) ? [] : [lead])].map((c) => ({ ...c, beside })),
  );
};

function made(d: ActionDef | MeleeDef): (readonly CameraCue[])[] {
  if (isMelee(d))
    return sided(d, [
      ...d.stages.map((s, i) => {
        const cues = (chosen(d, i) ?? natural(d, i))(s, i);
        return [
          ...(i || !circles(d)
            ? []
            : flank({ to: s.start + s.active, ease: 12, orbit: 30, slide: 4 })(s, i)),
          ...(i === d.stages.length - 1 ? awaited(cues, s.start) : cues),
        ];
      }),
      runIn(d),
    ]);
  const card = CARDS.get(d.id);
  const own =
    SHOTS[d.id] ??
    (d.dive
      ? both(leap(), CHOP)
      : rooted(d)
        ? steer()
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
