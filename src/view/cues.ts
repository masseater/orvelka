import { type ActionDef, CARDS, type MeleeDef, derived, isMelee } from "../tuning.ts";

export interface CameraCue {
  from: number;
  to: number;
  ease?: number;
  back?: number;
  dolly?: number;
  orbit?: number;
  rise?: number;
  fov?: number;
  roll?: number;
  focus?: number;
  hang?: number;
  duet?: number;
  slide?: number;
  flank?: boolean;
  hit?: boolean;
}

type Tweak = Partial<CameraCue>;
type Make = (span: { start: number; total: number }, stage: number) => CameraCue[];

const snipe = (o: Tweak = {}): Make => ({ start }) => [
  { from: 2, to: start, ease: start, dolly: 0.8, orbit: 10, rise: -3, fov: -7, ...o },
  { from: start, to: start + 12, ease: 5, back: 30, dolly: 1.1, orbit: 5, fov: 5 },
];

const beam = (o: Tweak = {}): Make => ({ start, total }) => [
  { from: 2, to: start, ease: start - 4, dolly: 0.76, orbit: 24, rise: -8, fov: -6, focus: 0.3, ...o },
  { from: start, to: total - 12, ease: 6, back: 36, dolly: 1, orbit: o.orbit ?? 24, rise: -4, fov: 6, focus: 0.4 },
];

const burst = (o: Tweak = {}): Make => ({ start }) => [
  { from: 1, to: start, ease: start, dolly: 0.86, rise: -3, fov: -4 },
  { from: start, to: start + 14, ease: 4, back: 28, dolly: 1.16, fov: 6, ...o },
];

const wide = (o: Tweak = {}): Make => ({ total }) => [{ from: 2, to: total - 10, ease: 12, back: 28, dolly: 1.15, fov: 3, ...o }];

const charge = (o: Tweak = {}): Make => ({ total }) => [{ from: 2, to: total - 10, ease: 9, back: 24, dolly: 0.86, rise: -6, fov: 8, ...o }];

const pose = (o: Tweak = {}): Make => ({ total }) => [{ from: 1, to: total - 4, ease: 8, back: 24, dolly: 0.7, orbit: 36, rise: -12, fov: -4, ...o }];

const front = (turn: number): CameraCue[] => [
  { from: 0, to: 2, ease: 0, dolly: 0.7, orbit: 166, rise: -8, fov: -8 },
  { from: 2, to: turn, ease: turn * 1.6, dolly: 0.52, orbit: 146, rise: -14, fov: -8 },
];

const reveal = (o: Tweak = {}): Make => ({ start, total }) => {
  const turn = start - 8;
  return [...front(turn), { from: turn, to: turn + 2, ease: 0, dolly: 0.74, orbit: 34, rise: -10 }, { from: turn + 2, to: total - 14, ease: 24, back: 40, dolly: 1.1, orbit: 14, rise: -3, fov: 7, ...o }];
};

const press = (o: Tweak = {}): Make => ({ start }) => [
  { from: 0, to: start, ease: 9, back: 26, orbit: 44, dolly: 0.8, rise: -7, fov: -4, focus: 0.4, ...o },
  { from: start, to: start + 18, ease: 4, back: 30, orbit: 38, dolly: 1.04, rise: -5, fov: 6, focus: 0.3 },
];

const leap = (o: Tweak = {}): Make => ({ start }) => [{ from: 1, to: start + 24, ease: 8, back: 26, orbit: 18, dolly: 1, rise: -5, fov: 8, hang: 1.8, ...o }];

const cut = (o: Tweak = {}): Make => (_, i) => [{ from: 0, to: 60, hit: true, ease: 12, back: 26, orbit: 44 + Math.min(i, 2) * 8, ...o }];

const rally = (o: Tweak = {}): Make => (_, i) => [{ from: 0, to: 60, hit: true, ease: 20, back: 30, orbit: 68, dolly: 0.86 - Math.min(i, 6) * 0.045, rise: -5 - i, fov: -1, focus: 0.5, ...o }];

const finish = (o: Tweak = {}): Make => ({ total }) => [{ from: 0, to: total - 7, hit: true, ease: 16, back: 32, orbit: 58, dolly: 0.76, rise: -5, fov: -3, focus: 0.5, ...o }];

const pass = (o: Tweak = {}): Make => ({ total }) => [{ from: 0, to: total - 4, hit: true, ease: 12, back: 30, orbit: 34, dolly: 1.06, rise: -7, fov: 5, focus: 0.3, ...o }];

const loft = (o: Tweak = {}): Make => finish({ orbit: 40, dolly: 0.88, rise: -14, fov: 2, focus: 0.3, ...o });

const duet = (o: Tweak = {}): Make => () => [{ from: 0, to: 60, hit: true, ease: 22, back: 34, duet: 1, ...o }];

const whip = (o: Tweak = {}): Make => () => [{ from: 0, to: 60, hit: true, ease: 16, back: 34, orbit: 14, dolly: 1.25, rise: 14, fov: 4, ...o }];

const flank = (o: Tweak = {}): Make => ({ total }) => [{ from: 1, to: total, ease: 16, back: 26, orbit: 14, slide: 6, rise: -2, roll: -3, flank: true, ...o }];

const both = (...all: Make[]): Make => (span, i) => all.flatMap((m) => m(span, i));

const HEAVY = { orbit: 40, dolly: 0.8, rise: -13, roll: 4 };
const RAM = { orbit: 48, dolly: 0.84, fov: 4 };
const DASH = { ease: 6, back: 18, dolly: 0.94, rise: -2, fov: 6 };
const KIT = { ease: 6, back: 18, dolly: 0.84, rise: -5, fov: 0 };
const BLAST = { ease: 8, orbit: 54, dolly: 0.96, rise: -13, fov: 5 };
const CHOP = finish({ orbit: 40, dolly: 0.92, rise: -9, hang: 0.5 });

const SHOTS: Record<string, Make> = {
  "halyard.sub": wide(),
  "halyard.sub.sail": wide({ dolly: 1.2 }),
  "halyard.spshot": beam(),
  "halyard.spshot.side": wide(),
  "halyard.spmelee": wide({ rise: -4 }),
  "halyard.spmelee.sail": charge(DASH),
  "halyard.cs": snipe(),
  "halyard.cm": pose({ to: 24 }),
  "halyard.super": reveal({ orbit: 28, focus: 0.4 }),
  "cutwater.sub": snipe({ dolly: 0.88, orbit: 6, fov: -4 }),
  "cutwater.spshot": wide({ dolly: 1.2, rise: -5 }),
  "cutwater.spshot.back": wide(),
  "cutwater.spshot.side": wide(),
  "cutwater.spmelee": charge(),
  "cutwater.spmelee.side": charge({ dolly: 0.94, rise: -3 }),
  "cutwater.cs": burst(),
  "cutwater.cm": both(charge({ to: 30, ease: 18, orbit: 26, dolly: 0.78, rise: -10, fov: 0 }), finish({ orbit: 66, dolly: 0.8, rise: -10, roll: 5 })),
  "bollard.brace": snipe({ dolly: 0.84, orbit: -9 }),
  "bollard.sub": wide({ rise: -4 }),
  "bollard.spshot": beam({ dolly: 0.72, rise: -9 }),
  "bollard.spshot.side": wide({ rise: 5 }),
  "bollard.spshot.back": burst({ rise: 7 }),
  "bollard.spmelee": wide({ dolly: 1.08 }),
  "bollard.spmelee.back": wide({ dolly: 1.25 }),
  "bollard.cs": snipe({ dolly: 0.86, orbit: 0, fov: -8 }),
  "bollard.super": reveal({ dolly: 1.2, fov: 9 }),
  "kedge.main.b": snipe({ dolly: 0.86, orbit: 8, fov: -9 }),
  "kedge.second": snipe({ dolly: 0.84, orbit: 8, fov: -9 }),
  "kedge.sub.a": wide(),
  "kedge.sub.b": burst(),
  "kedge.spshot": wide({ rise: 5, dolly: 1.12 }),
  "kedge.spshot.back": wide({ dolly: 1.25 }),
  "kedge.spmelee": pose({ ...KIT, orbit: 16 }),
  "kedge.cs": wide(),
  "kedge.super": reveal({ dolly: 1.22 }),
  "fresnel.sub": wide({ dolly: 1.2 }),
  "fresnel.sub.fore": wide(),
  "fresnel.spshot": beam({ orbit: 14, dolly: 0.74 }),
  "fresnel.spmelee": burst(),
  "fresnel.spmelee.side": wide({ dolly: 1.1 }),
  "fresnel.cs": snipe(),
  "fresnel.super": reveal({ orbit: 26, focus: 0.4 }),
  "fid.sub": snipe({ dolly: 0.88, orbit: 0, fov: -5 }),
  "fid.spshot": wide(),
  "fid.spshot.back": wide({ dolly: 1.08 }),
  "fid.spmelee": charge(DASH),
  "fid.spmelee.back": wide({ dolly: 1.1 }),
  "fid.cs": snipe(),
  "fid.drop": both(charge({ to: 18, orbit: 30, rise: -9 }), finish()),
  "sextant.main": snipe({ dolly: 0.9, orbit: 8, fov: -6 }),
  "sextant.spshot": wide({ dolly: 1.08 }),
  "sextant.spmelee": wide({ rise: 4, dolly: 1.1 }),
  "sextant.spmelee.fore": wide({ rise: 5, dolly: 1.14 }),
  "sextant.spmelee.back": burst({ rise: 6 }),
  "sextant.cs": beam({ orbit: 15 }),
  "sextant.super": reveal({ dolly: 1.22 }),
  "harpoon.sub.a": burst(),
  "harpoon.sub.b": charge(),
  "harpoon.spshot": snipe({ dolly: 0.74, orbit: 20, rise: -8 }),
  "harpoon.spshot.back": snipe({ dolly: 0.8, orbit: 16, rise: -12 }),
  "harpoon.spmelee.a": wide(),
  "harpoon.cs": wide({ rise: 4 }),
  "harpoon.super": both(({ start }) => [...front(14), { from: 14, to: 16, ease: 0, dolly: 1, orbit: 30, rise: -10 }, { from: 16, to: start, ease: 24, dolly: 1.2, orbit: 40, rise: -4 }], finish({ orbit: 62, dolly: 0.95, rise: -10, roll: 4 })),
  "davit.sub": wide({ dolly: 1.1 }),
  "davit.spshot": wide({ rise: 5, dolly: 1.14 }),
  "davit.spshot.back": wide(),
  "davit.spmelee": charge(),
  "davit.spmelee.side": wide({ dolly: 1.12 }),
  "davit.cs": wide({ dolly: 1.1 }),
  "davit.super": reveal({ dolly: 1.24, fov: 9 }),
  "fender.sub": wide(),
  "fender.spshot": wide({ dolly: 1.1 }),
  "fender.spmelee": wide({ ease: 10, back: 20, dolly: 0.86, orbit: 14, rise: -5, fov: 0 }),
  "fender.spmelee.fore": both(charge(), finish({ orbit: 48 })),
  "fender.spmelee.back": wide({ dolly: 1.25 }),
  "fender.cs": wide({ dolly: 1.12 }),
  "fender.super": reveal({ dolly: 1.22 }),
  "fender.back": both(({ start }) => [{ from: 0, to: start, ease: 9, orbit: 48, dolly: 0.76, rise: -9, focus: 0.5 }], finish({ ease: 6, orbit: 60, dolly: 0.96, fov: 5, rise: -9, roll: 4 })),
  "foghorn.sub": wide({ dolly: 1.22 }),
  "foghorn.sub.fore": wide(),
  "foghorn.sub.back": wide({ dolly: 1.25 }),
  "foghorn.spshot": beam({ orbit: 13, rise: -9 }),
  "foghorn.spshot.side": wide(),
  "foghorn.spmelee": burst({ dolly: 1.22 }),
  "foghorn.cs": beam({ dolly: 0.82, orbit: 9, rise: -3 }),
  "foghorn.super": reveal({ dolly: 1.18 }),
  "limpet.mouth": snipe({ dolly: 0.86, orbit: 0, fov: -5 }),
  "limpet.sub": wide({ rise: 5, dolly: 1.08 }),
  "limpet.sub.back": wide({ rise: 4, dolly: 1.06 }),
  "limpet.spshot": wide({ rise: 5 }),
  "limpet.spmelee": wide({ ease: 14, back: 24, dolly: 0.92, rise: -3, fov: 0 }),
  "limpet.cs": wide({ dolly: 1.06 }),
  "limpet.super": reveal({ dolly: 1.22 }),
  "semaphore.sub": wide({ rise: -5 }),
  "semaphore.sub.side": wide(),
  "semaphore.sub.back": wide(),
  "semaphore.spshot": wide({ rise: 4 }),
  "semaphore.spmelee": both(charge(), finish({ orbit: 44 })),
  "semaphore.spshot.back": pose({ ease: 12, dolly: 0.82, orbit: 24, rise: -7 }),
  "semaphore.cs": wide({ rise: -5 }),
  "semaphore.super": reveal({ dolly: 1.25, rise: -7 }),
  "semaphore.again": wide({ dolly: 1.2 }),
  "ballast.sub": wide({ dolly: 1.12 }),
  "ballast.spshot": pose({ ...KIT, orbit: -18 }),
  "ballast.spshot.back": burst(),
  "ballast.spmelee": both(charge(), finish({ orbit: 48 })),
  "ballast.cs": burst(),
  "ballast.super": reveal({ dolly: 1.24, rise: -6 }),
  "ballast.fly.melee": wide({ dolly: 1.12 }),
  "skipjack.sub": wide({ dolly: 1.12 }),
  "skipjack.spshot": wide({ dolly: 1.1, rise: -5 }),
  "skipjack.spshot.side": wide({ dolly: 1.14, rise: -4 }),
  "skipjack.spshot.back": wide({ dolly: 1.08 }),
  "skipjack.spmelee": wide({ dolly: 1.1 }),
  "skipjack.super": reveal({ dolly: 1.24, rise: -8 }),
  "skipjack.b": both(wide({ dolly: 1.06 }), cut({ orbit: 40 })),
  "outrigger.sub": wide(),
  "outrigger.spshot": wide({ dolly: 1.2 }),
  "outrigger.spshot.fore": beam({ orbit: 8, dolly: 1.12 }),
  "outrigger.spmelee": wide({ dolly: 1.06 }),
  "outrigger.cs": burst(),
  "outrigger.super": reveal({ dolly: 1.3 }),
  "capstan.sub": wide({ dolly: 1.08 }),
  "capstan.sub.back": wide({ dolly: 1.12 }),
  "capstan.spmelee": wide({ dolly: 1.1 }),
  "capstan.cs": snipe(),
  "capstan.super": reveal({ orbit: 18 }),
};

interface Bout {
  each?: Make;
  last?: Make;
}

const BOUTS: Record<string, Bout> = {
  "halyard.f": { each: cut({ orbit: 47, dolly: 0.84 }), last: finish({ orbit: 48, dolly: 0.78, fov: -7 }) },
  "cutwater.n": { last: finish({ orbit: 66, dolly: 0.74, rise: -11, roll: 5 }) },
  "cutwater.f": { each: cut({ ease: 14, orbit: 60, dolly: 0.86, rise: -5, focus: 0.4 }), last: finish({ ease: 7, orbit: 46, dolly: 0.98, fov: 6 }) },
  "cutwater.s": { last: finish({ roll: 4 }) },
  "bollard.n": { each: cut({ rise: -5 }), last: finish({ rise: -9 }) },
  "bollard.f": { last: finish({ orbit: 44, dolly: 0.8, rise: -9 }) },
  "bollard.s": { each: cut({ rise: -6 }), last: finish({ orbit: 52, rise: -8 }) },
  "bollard.b": { last: finish(HEAVY) },
  "bollard.d": { last: finish(RAM) },
  "kedge.f": { last: finish({ orbit: 50, dolly: 0.84 }) },
  "kedge.s": { last: finish({ orbit: 56, dolly: 0.84, fov: 0 }) },
  "kedge.b": { last: loft() },
  "fresnel.f": { last: finish({ orbit: 50, dolly: 0.84 }) },
  "fresnel.b": { last: loft() },
  "fid.n": { each: cut({ dolly: 1 }), last: finish({ ease: 8, orbit: 44, dolly: 0.98, fov: 6 }) },
  "fid.f": { each: cut({ orbit: 48, dolly: 0.9 }), last: pass({ orbit: 48, dolly: 0.96, fov: 2 }) },
  "fid.b": { last: loft() },
  "sextant.f": { last: finish({ orbit: 48, dolly: 0.8, fov: -6 }) },
  "sextant.b": { last: loft() },
  "harpoon.n": { last: finish({ rise: -8 }) },
  "harpoon.f": { last: finish({ dolly: 0.84, fov: -5 }) },
  "harpoon.s": { last: finish({ dolly: 0.84 }) },
  "harpoon.deep": { each: cut({ ease: 20, orbit: 64, dolly: 0.74, rise: -10, focus: 0.4 }), last: finish({ ease: 6, orbit: 50, dolly: 1.02, rise: -13, fov: 7, roll: 4 }) },
  "davit.n": { each: cut({ dolly: 0.92 }), last: finish({ dolly: 0.8, rise: -9 }) },
  "davit.f": { last: finish({ orbit: 48, dolly: 0.8 }) },
  "davit.s": { last: finish({ orbit: 54, dolly: 0.84 }) },
  "davit.b": { last: finish(HEAVY) },
  "davit.d": { last: finish(RAM) },
  "davit.slam": { each: whip(), last: whip({ to: 50 }) },
  "fender.n": { each: cut({ dolly: 0.88 }), last: finish({ dolly: 0.74, rise: -9 }) },
  "fender.f": { last: finish({ orbit: 46, dolly: 0.74 }) },
  "fender.s": { last: finish({ orbit: 56, dolly: 0.84, fov: 0 }) },
  "fender.b": { last: finish(HEAVY) },
  "fender.d": { last: finish(RAM) },
  "fender.slam": { last: finish(HEAVY) },
  "fender.throw": { each: cut({ orbit: 50, dolly: 0.8, rise: -8 }), last: finish({ ease: 14, orbit: 70, dolly: 0.92, rise: -13, fov: 4 }) },
  "foghorn.n": { each: cut({ rise: -5 }), last: finish({ rise: -9 }) },
  "foghorn.f": { last: finish({ orbit: 46, dolly: 0.74, rise: -8 }) },
  "foghorn.s": { each: cut({ rise: -6 }), last: finish({ orbit: 52, rise: -8 }) },
  "foghorn.b": { last: finish(HEAVY) },
  "foghorn.d": { last: finish(RAM) },
  "limpet.n": { last: finish({ rise: -8 }) },
  "limpet.f": { last: finish({ orbit: 46, dolly: 0.74 }) },
  "limpet.s": { last: finish({ orbit: 52 }) },
  "limpet.b": { last: finish({ orbit: 40, dolly: 0.84, rise: -12 }) },
  "limpet.d": { last: finish(RAM) },
  "semaphore.f": { last: finish({ orbit: 50, dolly: 0.74, fov: -5 }) },
  "semaphore.s": { last: finish({ dolly: 0.84, fov: 0 }) },
  "semaphore.b": { last: loft() },
  "ballast.n": { last: finish({ dolly: 0.84 }) },
  "ballast.f": { last: finish({ orbit: 48, dolly: 0.8 }) },
  "skipjack.f": { last: finish({ orbit: 50, dolly: 0.8 }) },
  "outrigger.f": { last: finish({ orbit: 48 }) },
  "outrigger.b": { last: finish({ orbit: 36, dolly: 0.9, rise: -10 }) },
  "capstan.f": { last: finish({ orbit: 48, dolly: 0.82 }) },
  "capstan.b": { last: finish({ orbit: 40, dolly: 0.86, rise: -12 }) },
};

const doublesBack = (d: MeleeDef, i: number): boolean => d.stages[i]!.path?.way === "through" && d.stages[i + 1]?.path?.way === "through";
const crosses = (d: MeleeDef, i: number): boolean => d.stages[i]!.path?.way === "over" || doublesBack(d, i);

const natural = (d: MeleeDef, i: number): Make => {
  const s = d.stages[i]!;
  if (d.auto && s.path) return i === d.stages.length - 1 ? duet({ to: s.total - 7, dolly: 0.9, fov: -3, ease: 9, roll: 3 }) : duet();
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
const runIn = (d: MeleeDef): CameraCue[] => (d.brace ? reveal()({ start: d.brace + 6, total: LONGEST_RUN }, 0) : circles(d) ? flank()({ start: 0, total: LONGEST_RUN }, 0) : []);

function made(d: ActionDef | MeleeDef): (readonly CameraCue[])[] {
  if (isMelee(d)) return [...d.stages.map((s, i) => [...(i || !circles(d) ? [] : flank({ to: s.start + s.active, ease: 12, orbit: 30, slide: 4 })(s, i)), ...(chosen(d, i) ?? natural(d, i))(s, i)]), runIn(d)];
  const card = CARDS.get(d.id);
  const own = SHOTS[d.id] ?? (d.dive ? both(leap(), CHOP) : card && derived(card) && d.weapon === "shot" ? press() : undefined);
  return [own?.(d, 0) ?? []];
}

const MADE = new WeakMap<ActionDef | MeleeDef, (readonly CameraCue[])[]>();

export function cuesOf(d: ActionDef | MeleeDef): readonly (readonly CameraCue[])[] {
  let had = MADE.get(d);
  if (!had) MADE.set(d, (had = made(d)));
  return had;
}

export const CUED: readonly string[] = [...Object.keys(SHOTS), ...Object.keys(BOUTS)];
