export const INK = "#0c0d12";
export const SALT = "#ffffff";
export const GOLD = "#ffd21f";
export const SEA = "#62cfa8";
export const ROSE = "#9b51f0";
export const ALERT = "#ff3f58";
export const NEAR = "#7fe85a";
export const SIDES: readonly (readonly [own: string, foe: string])[] = [
  ["#1fc7ff", "#ff3f58"],
  ["#4a8dff", "#ff9a1f"],
  ["#19e0d0", "#ff4fd0"],
];
export const SIDE: [own: string, foe: string] = [...SIDES[0]!];
export const BURST = ["#ff6a3a", "#62cfa8", "#ffb52a", "#d9ccff"] as const;
export const BODY = `"M PLUS 1 Variable","M PLUS 1","Hiragino Sans","Hiragino Kaku Gothic ProN","Yu Gothic UI","Noto Sans JP",sans-serif`;
export const FIGURE = `"Sofia Sans Extra Condensed Variable","Sofia Sans Extra Condensed","Arial Narrow",sans-serif`;
const FADES = Array.from({ length: 256 }, (_, i) => i.toString(16).padStart(2, "0"));
export const alpha = (hex: string, a: number): string => hex + FADES[Math.round(a * 255)];
