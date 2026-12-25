import { settled, type Group, type Sheet, type Values } from "./sheet.ts";

export function unmoved(
  { live, shown, keyOf }: Sheet,
  { knobs }: Group,
  target: number,
  look: (v: Values) => string,
): string[] {
  const usual = look(live);
  return knobs
    .filter((k) =>
      [1, -1].every((way) => {
        const to = settled(k, shown(k.id, live, target) + way * (k.max - k.min) * 0.2);
        return look({ ...live, [keyOf(k.id, target)]: k.from(to, target) }) === usual;
      }),
    )
    .map((k) => k.name);
}
