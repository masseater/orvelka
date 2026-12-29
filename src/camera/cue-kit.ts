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
  duet?: number;
  fill?: number;
  behind?: boolean;
  side?: number;
  beside?: number;
  hit?: boolean;
}

export type Tweak = Partial<CameraCue>;
export type Make = (span: { start: number; total: number }, stage: number) => CameraCue[];

const BEHIND: Tweak = { behind: true, dolly: 1.15, rise: 3, fov: 2 };

export const steer =
  (o: Tweak = {}): Make =>
  ({ total }) => [{ from: 0, to: total - 12, ease: 12, back: 30, ...BEHIND, ...o }];

export const front = (turn: number): CameraCue[] => [
  { from: 0, to: 2, ease: 0, dolly: 0.7, orbit: 166, rise: -8, fov: -8 },
  { from: 2, to: turn, ease: turn * 1.6, dolly: 0.52, orbit: 146, rise: -14, fov: -8 },
];

export const reveal =
  (o: Tweak = {}): Make =>
  ({ start, total }) => {
    const turn = start - 8;
    return [
      ...front(turn),
      { from: turn, to: turn + 2, ease: 0, dolly: 0.74, orbit: 34, rise: -10 },
      {
        from: turn + 2,
        to: total - 14,
        ease: 24,
        back: 40,
        dolly: 1.1,
        orbit: 14,
        rise: -3,
        fov: 7,
        ...o,
      },
    ];
  };

export const unveil =
  (o: Tweak = {}): Make =>
  ({ start, total }) => [
    ...front(start - 8),
    ...steer({ from: start - 8, ease: 0, back: 40, ...o })({ start, total }, 0),
  ];

export const cut =
  (o: Tweak = {}): Make =>
  (_, i) => [
    { from: 0, to: 60, hit: true, ease: 12, back: 26, orbit: 44 + Math.min(i, 2) * 8, ...o },
  ];

export const rally =
  (o: Tweak = {}): Make =>
  (_, i) => [
    {
      from: 0,
      to: 60,
      hit: true,
      ease: 20,
      back: 30,
      orbit: 68,
      dolly: 0.86 - Math.min(i, 6) * 0.045,
      rise: -5 - i,
      fov: -1,
      focus: 0.5,
      ...o,
    },
  ];

export const finish =
  (o: Tweak = {}): Make =>
  ({ total }) => [
    {
      from: 0,
      to: total - 7,
      hit: true,
      ease: 16,
      back: 32,
      orbit: 58,
      dolly: 0.76,
      rise: -5,
      fov: -3,
      focus: 0.5,
      ...o,
    },
  ];

export const pass =
  (o: Tweak = {}): Make =>
  ({ total }) => [
    {
      from: 0,
      to: total - 4,
      hit: true,
      ease: 7,
      back: 30,
      orbit: 66,
      dolly: 1,
      rise: -7,
      fov: 2,
      focus: 0.4,
      ...o,
    },
  ];

export const crush =
  (o: Tweak = {}): Make =>
  ({ start, total }) => [
    {
      from: 0,
      to: start - 3,
      ease: start * 0.8,
      orbit: 54,
      dolly: 0.7,
      rise: -14,
      fov: -6,
      roll: 4,
      focus: 0.35,
      ...o,
    },
    {
      from: start - 3,
      to: total - 6,
      hit: true,
      ease: 5,
      back: 34,
      orbit: o.orbit ?? 46,
      dolly: 1,
      rise: -10,
      fov: 6,
      roll: -3,
      focus: 0.5,
    },
  ];

export const sever =
  (o: Tweak = {}): Make =>
  ({ start, total }) => [
    {
      from: 0,
      to: start - 4,
      ease: start * 0.7,
      orbit: 58,
      dolly: 0.74,
      rise: -8,
      fov: -6,
      focus: 0.3,
      ...o,
    },
    {
      from: start - 4,
      to: total - 4,
      hit: true,
      ease: 8,
      back: 34,
      orbit: 34,
      dolly: 1.1,
      rise: -7,
      fov: 6,
      roll: 3,
      focus: 0.35,
    },
  ];

const staged =
  (wind: Tweak, blow: Tweak) =>
  (o: Tweak = {}, struck: Tweak = {}): Make =>
  ({ start, total }) => [
    { from: 0, to: start - 2, ease: start * 0.7, ...wind, ...o },
    {
      from: start - 2,
      to: total - 6,
      hit: true,
      ease: 5,
      back: 34,
      ...wind,
      ...o,
      ...blow,
      ...struck,
    },
  ];

export const worm = staged(
  { orbit: 62, dolly: 0.84, rise: -36, fov: 8, focus: 0.3 },
  { dolly: 1, fov: 14, roll: -4 },
);
export const facing = staged(
  { orbit: 84, dolly: 0.96, rise: -8, fov: -2 },
  { dolly: 1.02, fov: 6, roll: -5 },
);
export const bore = staged(
  { orbit: 66, dolly: 0.58, rise: -9, fov: -7, focus: 0.5 },
  { dolly: 1, fov: 9, roll: -5 },
);
export const tilt = staged(
  { orbit: 56, dolly: 0.8, rise: -8, roll: 14, focus: 0.4 },
  { dolly: 0.98, roll: -9, fov: 5 },
);
export const scope = staged(
  { orbit: 72, dolly: 1.9, rise: -12, fov: -26, focus: 0.5 },
  { dolly: 1.6, fov: -20 },
);
export const chase = staged(
  { orbit: 32, dolly: 0.8, rise: -10, fov: 10 },
  { orbit: 44, dolly: 1.12, fov: 15, roll: 4 },
);
export const afar = staged({ orbit: 20, dolly: 1.3, rise: 10, fov: 2 }, { dolly: 1.3, fov: 5 });

export const loft = (o: Tweak = {}): Make =>
  finish({ orbit: 40, dolly: 0.88, rise: -14, fov: 2, focus: 0.3, ...o });

export const duet =
  (o: Tweak = {}): Make =>
  () => [{ from: 0, to: 60, hit: true, ease: 22, back: 34, duet: 1, ...o }];

export const both =
  (...all: Make[]): Make =>
  (span, i) =>
    all.flatMap((m) => m(span, i));

export const HEAVY: Bout = { last: finish({ orbit: 40, dolly: 0.8, rise: -13, roll: 4 }) };
export const RAM: Bout = { last: finish({ orbit: 48, dolly: 0.84, fov: 4 }) };
export const BLAST = { ease: 8, orbit: 54, dolly: 0.96, rise: -13, fov: 5 };
export const ABOVE = { dolly: 1.08, rise: 0 };

export interface Bout {
  beside?: number;
  each?: Make;
  last?: Make;
}
