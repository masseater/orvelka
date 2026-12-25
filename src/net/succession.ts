import type { Reader, Writer } from "./bytes.ts";

export interface Reign {
  host: number;
  support: number;
  nthBout: number;
  fromFrame: number;
  id: number;
}

export interface Succession {
  roomOpenedAt: number;
  roomId: number;
  forgotten: number;
  reigns: Reign[];
}

const REIGNS_KEPT = 16;

const mix = (h: number, v: number): number => {
  const x = Math.imul(h ^ v, 0x9e3779b1);
  return (x ^ (x >>> 15)) >>> 0;
};

export const currentReign = (s: Succession): Reign => s.reigns.at(-1)!;

export function firstSuccession(host: number, roomOpenedAt: number, roomId: number): Succession {
  return {
    roomOpenedAt,
    roomId,
    forgotten: 0,
    reigns: [{ host, support: 1, nthBout: 0, fromFrame: 0, id: mix(roomId, roomOpenedAt) || 1 }],
  };
}

export function succeededBy(s: Succession, next: Omit<Reign, "id">): Succession {
  const id =
    [next.host, next.support, next.nthBout, next.fromFrame].reduce(mix, currentReign(s).id) || 1;
  const reigns = [...s.reigns, { ...next, id }];
  const surplus = Math.max(0, reigns.length - REIGNS_KEPT);
  return { ...s, forgotten: s.forgotten + surplus, reigns: reigns.slice(surplus) };
}

interface Split {
  lastShared: Reign | undefined;
  own: Reign[];
  other: Reign[];
}

function split(own: Succession, other: Succession): Split {
  const bothRememberFrom = Math.max(own.forgotten, other.forgotten);
  let at = Math.max(
    bothRememberFrom,
    Math.min(own.forgotten + own.reigns.length, other.forgotten + other.reigns.length),
  );
  while (
    at > bothRememberFrom &&
    own.reigns[at - 1 - own.forgotten]!.id !== other.reigns[at - 1 - other.forgotten]!.id
  )
    at--;
  return {
    lastShared: at > bothRememberFrom ? own.reigns[at - 1 - own.forgotten] : undefined,
    own: own.reigns.slice(at - own.forgotten),
    other: other.reigns.slice(at - other.forgotten),
  };
}

export const bestSupportSinceSplit = (own: Succession, other: Succession): number =>
  Math.max(...split(own, other).own.map((r) => r.support));

export function onlyRenewsReign(claim: Succession, current: Succession): boolean {
  const { own: added, other: replaced } = split(claim, current);
  return !replaced.length && added.every((r) => r.host === currentReign(current).host);
}

export function outranks(a: Succession, b: Succession): boolean {
  if (a.roomOpenedAt !== b.roomOpenedAt) return a.roomOpenedAt < b.roomOpenedAt;
  if (a.roomId !== b.roomId) return a.roomId < b.roomId;
  const {
    lastShared,
    own: [x],
    other: [y],
  } = split(a, b);
  if (!x || !y) return !!x;
  const [supportOfA, supportOfB] = [bestSupportSinceSplit(a, b), bestSupportSinceSplit(b, a)];
  if (supportOfA !== supportOfB) return supportOfA > supportOfB;
  if (x.nthBout !== y.nthBout) return x.nthBout > y.nthBout;
  const followedOldHostUntil = (r: Reign): number =>
    r.host === lastShared?.host ? Number.POSITIVE_INFINITY : r.fromFrame;
  if (followedOldHostUntil(x) !== followedOldHostUntil(y))
    return followedOldHostUntil(x) > followedOldHostUntil(y);
  if (x.host !== y.host) return x.host < y.host;
  return x.id < y.id;
}

export function frameOfSplit(a: Succession, b: Succession, nthBout: number): number {
  if (a.roomOpenedAt !== b.roomOpenedAt || a.roomId !== b.roomId) return Number.NEGATIVE_INFINITY;
  const { own, other } = split(a, b);
  const startsAt = (r: Reign): number =>
    r.nthBout > nthBout
      ? Number.POSITIVE_INFINITY
      : r.nthBout < nthBout
        ? Number.NEGATIVE_INFINITY
        : r.fromFrame;
  return Math.min(...[...own, ...other].map(startsAt), Number.POSITIVE_INFINITY);
}

export function writeSuccession(w: Writer, s: Succession): void {
  w.hash(s.roomOpenedAt);
  w.hash(s.roomId);
  w.count(s.forgotten);
  w.byte(s.reigns.length);
  for (const r of s.reigns) {
    w.count(r.host);
    w.count(r.support);
    w.count(r.nthBout);
    w.count(r.fromFrame);
    w.hash(r.id);
  }
}

export function readSuccession(r: Reader): Succession {
  const s: Succession = {
    roomOpenedAt: r.hash(),
    roomId: r.hash(),
    forgotten: r.count(),
    reigns: [],
  };
  const n = r.byte();
  if (!n || n > REIGNS_KEPT) throw new RangeError("まとめ役の記録が読めない");
  for (let i = 0; i < n; i++)
    s.reigns.push({
      host: r.count(),
      support: r.count(),
      nthBout: r.count(),
      fromFrame: r.count(),
      id: r.hash(),
    });
  return s;
}

const isUint32 = (v: unknown): boolean =>
  typeof v === "number" && Number.isInteger(v) && v >= 0 && v < 2 ** 32;
const isReign = (r: Reign | null): boolean =>
  !!r && [r.host, r.support, r.nthBout, r.fromFrame, r.id].every(isUint32);

export function isSuccession(v: unknown): v is Succession {
  const s = v as Succession;
  return (
    !!s &&
    [s.roomOpenedAt, s.roomId, s.forgotten].every(isUint32) &&
    Array.isArray(s.reigns) &&
    s.reigns.length > 0 &&
    s.reigns.length <= REIGNS_KEPT &&
    s.reigns.every(isReign)
  );
}
