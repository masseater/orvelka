export const SLIDES = {
  halt: { name: "止まる", coast: 2.6 },
  plant: { name: "踏ん張る", coast: 7 },
  brake: { name: "短く滑る", coast: 10 },
  skid: { name: "滑る", coast: 15 },
  flow: { name: "流れる", coast: 24 },
  drift: { name: "滑り撃ち", coast: 52 },
} as const satisfies Record<string, { name: string; coast: number }>;
export type SlideKind = keyof typeof SLIDES;
