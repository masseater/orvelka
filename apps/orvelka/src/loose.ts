type Loose = Record<string, unknown>;
export const loose = (v: unknown): Loose =>
  typeof v === "object" && v !== null && !Array.isArray(v) ? (v as Loose) : {};
export const between = (v: unknown, lo: number, hi: number, or: number): number =>
  typeof v === "number" && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : or;
export const whole = (v: unknown, lo: number, hi: number): v is number =>
  Number.isInteger(v) && (v as number) >= lo && (v as number) <= hi;
export const flag = (v: unknown, or: boolean): boolean => (typeof v === "boolean" ? v : or);
