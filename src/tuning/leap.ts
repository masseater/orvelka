import type { ActionDef } from "./moves.ts";

export interface Leaping {
  at: number;
  vy: number;
}

const between = (a: number, b: number, k: number): number => a + (b - a) * k;

export function leapStep({ glide, dive }: ActionDef, q: Leaping, share = 1): number {
  const { from, over, speed, sink, gather } = dive!;
  q.at++;
  if (glide && q.at <= glide.to) {
    const k = (q.at - glide.from) / (glide.to - glide.from);
    q.vy = glide.lift * (1 - k);
    const go = between(glide.speed, over, k);
    return go > 0 ? go * share : go;
  }
  if (q.at < from) {
    q.vy = 0;
    return over * share;
  }
  q.vy = Math.max(-sink, Math.min(0, q.vy) - sink / gather);
  return between(over, speed, -q.vy / sink) * share;
}

export function leapFrames(
  a: ActionDef,
  high: number,
  y = 0,
  now: Leaping = { at: 0, vy: 0 },
): number {
  const q = { ...now };
  for (; q.at < a.dive!.from || y > high; y += q.vy) leapStep(a, q);
  return q.at - now.at;
}

export function leapShare(
  a: ActionDef,
  now: Leaping,
  ahead: number,
  above: number,
  rate: number,
): number {
  const q = { ...now };
  let [fore, back, y] = [0, 0, above];
  do {
    const go = leapStep(a, q) * rate;
    y += q.vy;
    if (go > 0) fore += go;
    else back -= go;
  } while (q.at < a.dive!.from || y > 0);
  return fore > 0 ? Math.min(1, Math.max(0, (ahead + back) / fore)) : 1;
}
