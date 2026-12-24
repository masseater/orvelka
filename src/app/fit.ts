const STEPS = [1, 0.85, 0.7, 0.6, 0.5] as const;
const LEAST = STEPS.at(-1)!;
const WINDOW = { ms: 700, frames: 8 };
const REST = 8;
const SMOOTH = 1000 / 60;
const SLOW = 17.3;
const TWICE = 2;
const BUSY = 0.8;
const WORTH = 0.95;
const REACH = 1.5;
const ROUNDING = 1.01;

interface Trial {
  most: number;
  mean: number;
  back: boolean;
}

const empty = () => ({ frames: 0, gap: 0, work: 0, worst: { gap: 0, work: 0 } });

export class Fit {
  at = 1;
  private most: number;
  private proven = false;
  private vain = false;
  private full = 0;
  private wait = REST;
  private late = 0;
  private sum = empty();
  private trial: Trial | null = null;

  constructor(private readonly saved: number) {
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
    this.vain = false;
    this.trial = null;
    this.set(Infinity);
  }

  rest(): void {
    this.wait = REST;
    this.late = 0;
    this.sum = empty();
  }

  feed(gap: number, work: number): boolean {
    if (this.vain || gap <= 0 || this.wait-- > 0) return false;
    this.wait = 0;
    const { sum } = this;
    sum.frames++;
    sum.gap += gap;
    sum.work += work;
    if (gap > sum.worst.gap) sum.worst = { gap, work };
    const [ms, frames] = [sum.gap - sum.worst.gap, sum.frames - 1];
    if (ms < WINDOW.ms || frames < WINDOW.frames) return false;
    this.sum = empty();
    return this.judge(ms / frames, (sum.work - sum.worst.work) / ms);
  }

  private set(most: number): true {
    this.most = most;
    this.rest();
    return true;
  }

  private judge(mean: number, busy: number): boolean {
    const { trial } = this;
    const slow = mean > SLOW;
    this.trial = null;
    if (trial?.back && slow) {
      if (trial.mean <= mean * WORTH) return this.set(trial.most);
      this.vain = true;
      return false;
    }
    if (trial && slow && mean > trial.mean * WORTH) {
      this.trial = { most: this.most, mean, back: true };
      return this.set(trial.most);
    }
    this.proven = true;
    this.late = slow && busy < BUSY ? this.late + 1 : 0;
    if (this.late < TWICE || this.at === LEAST) return false;
    const want = this.at * Math.sqrt(SMOOTH / mean);
    const next = STEPS.find((s) => s < this.at && s <= want) ?? LEAST;
    this.trial = { most: this.most, mean, back: false };
    return this.set(this.full * next * next);
  }
}
