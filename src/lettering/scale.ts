export const LEAN = 0.21;
export const TILT = 0.16;
export const TEXT = [18, 20, 24, 28, 38, 48, 66] as const;
export const FIGURES = [26, 34, 42, 52, 74, 128, 178, 330] as const;
export const SPACE = { gap: 6, edge: 44 } as const;

export type Text = (typeof TEXT)[number];
export type Figure = (typeof FIGURES)[number];

export const LATIN = /^[ -~]+$/;
export const lettered = (s: string): "fig" | "big" => (LATIN.test(s) ? "fig" : "big");
