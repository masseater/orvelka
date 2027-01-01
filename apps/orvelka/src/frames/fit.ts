const STEPS = [1, 0.85, 0.7, 0.6, 0.5] as const;
const LEAST = STEPS.at(-1)!;
const WINDOW = { ms: 700, frames: 8 };
const REST = 8;
const SMOOTH = 1000 / 60;
const SLOW = 17.3;
const HEAVY = 14;
const BUSY = 0.8;
const WORTH = { paint: 0.35, pace: 0.5 };
const REACH = 1.5;
const ROUNDING = 1.01;

interface Pace {
  gap: number;
  busy: number;
  paint: number;
}
type Course<T> = Generator<undefined, T, Pace>;

const empty = () => ({
  frames: 0,
  gap: 0,
  work: 0,
  worst: { gap: 0, work: 0 },
  paints: [] as number[],
});
export const middle = (list: number[]): number =>
  list.sort((a, b) => a - b)[list.length >> 1] ?? Number.NaN;
const both = (a: Pace, b: Pace): Pace => ({
  gap: (a.gap + b.gap) / 2,
  busy: (a.busy + b.busy) / 2,
  paint: Number.isNaN(a.paint) ? b.paint : (a.paint + b.paint) / 2,
});
const slow = ({ gap }: Pace): boolean => gap > SLOW;
const heavy = (p: Pace): boolean => slow(p) && p.busy < BUSY && !(p.paint <= HEAVY);

function helped(from: Pace, to: Pace, ratio: number): boolean {
  if (!slow(to)) return true;
  const share = (was: number, now: number, goal: number): number => (was - now) / (was - goal);
  const pace = share(from.gap, to.gap, Math.max(SMOOTH, from.gap * ratio));
  const paint = share(from.paint, to.paint, from.paint * ratio);
  return pace > WORTH.pace && !(paint <= WORTH.paint);
}

export class Fit {
  private readonly saved: number;
  at = 1;
  blind = true;
  timed = false;
  private most: number;
  private proven = false;
  private full = 0;
  private wait = REST;
  private sum = empty();
  private course = this.begin();

  constructor(saved: number) {
    this.saved = saved;
    this.most = saved > 0 ? saved * REACH : Infinity;
  }

  get kept(): number {
    const most = this.proven ? this.most : this.saved;
    return Number.isFinite(most) ? Math.round(most) : 0;
  }

  scale(full: number): number {
    this.full = full;
    return (this.at = STEPS.find((s) => full * s * s <= this.most * ROUNDING) ?? LEAST);
  }

  forget(): void {
    this.proven = true;
    this.set(Infinity);
    this.course = this.begin();
  }

  rest(): void {
    this.wait = REST;
    this.sum = empty();
  }

  paint(ms: number): void {
    if (!this.wait) this.sum.paints.push(ms);
  }

  feed(gap: number, work: number): boolean {
    if (gap <= 0 || this.wait-- > 0) return false;
    this.wait = 0;
    const { sum } = this;
    sum.frames++;
    sum.gap += gap;
    sum.work += work;
    if (gap > sum.worst.gap) sum.worst = { gap, work };
    const [ms, frames] = [sum.gap - sum.worst.gap, sum.frames - 1];
    if (ms < WINDOW.ms || frames < WINDOW.frames) return false;
    this.sum = empty();
    const { most } = this;
    this.course.next({
      gap: ms / frames,
      busy: (sum.work - sum.worst.work) / ms,
      paint: middle(sum.paints),
    });
    return this.most !== most;
  }

  private set(most: number): void {
    this.most = most;
    this.rest();
  }

  private begin(): Course<void> {
    const course = this.steer();
    course.next();
    return course;
  }

  private *steer(): Course<void> {
    for (;;) {
      const was = yield* this.lag();
      const { most, at, full } = this;
      const want = at * Math.sqrt(Number.isNaN(was.paint) ? SMOOTH / was.gap : HEAVY / was.paint);
      const next = STEPS.find((s) => s < at && s <= want) ?? LEAST;
      const less = full * next * next;
      const ratio = (next / at) ** 2;
      this.set(less);
      let now = yield;
      if (!helped(was, now, ratio)) now = both(now, yield);
      if (helped(was, now, ratio)) continue;
      this.set(most);
      if (helped(both(yield, yield), now, ratio)) this.set(less);
      else return void (this.timed = false);
    }
  }

  private *lag(): Course<Pace> {
    for (;;) {
      const one = yield;
      this.proven = true;
      this.timed = !this.blind && heavy(one) && this.at > LEAST;
      if (!heavy(one) || this.at === LEAST) continue;
      const two = yield;
      if (heavy(two)) return both(one, two);
      this.timed = false;
    }
  }
}
