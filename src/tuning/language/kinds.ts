export const KIND = {
  melee: { name: "格闘機", lock: 130, stretch: { n: 82, f: 95, s: 76, b: 60, d: 110, fly: 130 } },
  duelist: { name: "格闘寄り万能機", lock: 150, stretch: { n: 70, f: 80, s: 64, b: 52, d: 94, fly: 120 } },
  allround: { name: "万能機", lock: 200, stretch: { n: 60, f: 70, s: 56, b: 46, d: 80, fly: 110 } },
  gunner: { name: "射撃寄り万能機", lock: 225, stretch: { n: 52, f: 58, s: 50, b: 42, d: 68, fly: 90 } },
  artillery: { name: "射撃機", lock: 235, stretch: { n: 48, f: 54, s: 46, b: 38, d: 62, fly: 80 } },
} as const;
export type Kind = keyof typeof KIND;
