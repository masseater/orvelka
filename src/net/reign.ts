import type { Reader, Writer } from "./bytes.ts";

export interface Reign {
  host: number;
  weight: number;
  serial: number;
  from: number;
  seal: number;
}

export interface Line {
  opened: number;
  root: number;
  at: number;
  reigns: Reign[];
}

const KEEP = 16;

const stir = (h: number, v: number): number => {
  const x = Math.imul(h ^ v, 0x9e3779b1);
  return (x ^ (x >>> 15)) >>> 0;
};

export const latest = (l: Line): Reign => l.reigns.at(-1)!;

export function found(host: number, opened: number, root: number): Line {
  return { opened, root, at: 0, reigns: [{ host, weight: 1, serial: 0, from: 0, seal: stir(root, opened) || 1 }] };
}

export function extend(l: Line, r: Omit<Reign, "seal">): Line {
  const seal = [r.host, r.weight, r.serial, r.from].reduce(stir, latest(l).seal) || 1;
  const reigns = [...l.reigns, { ...r, seal }];
  const drop = Math.max(0, reigns.length - KEEP);
  return { ...l, at: l.at + drop, reigns: reigns.slice(drop) };
}

function apart(a: Line, b: Line): [Reign[], Reign[]] {
  const least = Math.max(a.at, b.at);
  let i = Math.max(least, Math.min(a.at + a.reigns.length, b.at + b.reigns.length));
  while (i > least && a.reigns[i - 1 - a.at]!.seal !== b.reigns[i - 1 - b.at]!.seal) i--;
  return [a.reigns.slice(i - a.at), b.reigns.slice(i - b.at)];
}

export function heir(a: Line, b: Line): Reign | null {
  if (a.opened !== b.opened || a.root !== b.root) return null;
  const [[x], [y]] = apart(a, b);
  return x && !y ? x : null;
}

export function outranks(a: Line, b: Line): boolean {
  if (a.opened !== b.opened) return a.opened < b.opened;
  if (a.root !== b.root) return a.root < b.root;
  const [xs, ys] = apart(a, b);
  const [[x], [y]] = [xs, ys];
  if (!x || !y) return !!x;
  const [p, q] = [xs, ys].map((r) => Math.max(...r.map((k) => k.weight))) as [number, number];
  if (p !== q) return p > q;
  if (x.host !== y.host) return x.host < y.host;
  return x.seal < y.seal;
}

export function parting(a: Line, b: Line, serial: number): number {
  if (a.opened !== b.opened || a.root !== b.root) return 0;
  const start = (r: Reign): number => (r.serial > serial ? Number.POSITIVE_INFINITY : r.serial < serial ? 0 : r.from);
  return Math.min(...apart(a, b).flat().map(start), Number.POSITIVE_INFINITY);
}

export function writeLine(w: Writer, l: Line): void {
  w.hash(l.opened);
  w.hash(l.root);
  w.count(l.at);
  w.byte(l.reigns.length);
  for (const r of l.reigns) {
    w.count(r.host);
    w.count(r.weight);
    w.count(r.serial);
    w.count(r.from);
    w.hash(r.seal);
  }
}

export function readLine(r: Reader): Line {
  const line: Line = { opened: r.hash(), root: r.hash(), at: r.count(), reigns: [] };
  const n = r.byte();
  if (!n || n > KEEP) throw new RangeError("判定役の記録が読めない");
  for (let i = 0; i < n; i++) line.reigns.push({ host: r.count(), weight: r.count(), serial: r.count(), from: r.count(), seal: r.hash() });
  return line;
}

const whole = (v: unknown): boolean => typeof v === "number" && Number.isInteger(v) && v >= 0 && v < 2 ** 32;

export function soundLine(v: unknown): v is Line {
  const l = v as Line;
  return !!l && whole(l.opened) && whole(l.root) && whole(l.at) && Array.isArray(l.reigns) && l.reigns.length > 0 && l.reigns.length <= KEEP
    && l.reigns.every((r) => r && whole(r.host) && whole(r.weight) && whole(r.serial) && whole(r.from) && whole(r.seal));
}
