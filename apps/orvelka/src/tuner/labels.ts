export type Box = readonly [x: number, y: number, w: number, h: number];

export const wide = (text: string, size: number): number =>
  Array.from(text).reduce((n, c) => n + (c.charCodeAt(0) > 255 ? size : size * 0.74), 0);

const shared = ([ax, ay, aw, ah]: Box, [bx, by, bw, bh]: Box): number =>
  Math.max(0, Math.min(ax + aw, bx + bw) - Math.max(ax, bx)) *
  Math.max(0, Math.min(ay + ah, by + bh) - Math.max(ay, by));

export function clearest(
  spots: readonly Box[],
  taken: readonly Box[],
  [w, h]: readonly [number, number],
): Box {
  const cost = (q: Box, i: number): number =>
    i * 0.01 +
    taken.reduce((n, t) => n + shared(q, t), 0) +
    (q[0] < 2 || q[0] + q[2] > w - 2 || q[1] < 2 || q[1] + q[3] > h - 2 ? 900 : 0);
  return spots.map((q, i) => [q, cost(q, i)] as const).toSorted((a, b) => a[1] - b[1])[0]![0];
}
