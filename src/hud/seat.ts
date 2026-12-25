import { INK, SALT, type Brush } from "#/lettering/index.ts";

export const SEAT = 50;

export const isSeat = (tag: string): boolean => /^[12]P$/.test(tag);

export function seat(b: Brush, tag: string, x: number, y: number, tall: number): void {
  b.slab(x, y, SEAT, tall, SALT);
  b.figure(tag, x + SEAT / 2 + tall / 9, y + tall / 2 + 12, 34, INK, { align: "center" });
}
