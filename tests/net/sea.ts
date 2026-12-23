import type { Ears, Probe, Wire } from "../../src/net/wire.ts";

export interface Weather {
  delay: number;
  sway: number;
  loss: number;
  twice: number;
  burst?: { every: number; last: number; delay: number };
}

interface Letter {
  at: number;
  n: number;
  run: () => void;
}

interface Lane {
  queue: { due: number; text: string }[];
  wait: number;
}

const RETRY = { first: 400, most: 3000 };

export class Sea {
  now = 0;
  private n = 0;
  private seed: number;
  private letters: Letter[] = [];
  private readonly ports = new Map<string, { ears: Ears; mates: Set<string>; life: number }>();
  private readonly weather = new Map<string, Weather>();
  private readonly cutUntil = new Map<string, number>();
  private readonly downs = new Map<string, number>();
  mute = false;
  private readonly lanes = new Map<string, Lane>();
  private readonly lines = new Map<string, number>();
  sent = 0;
  bytes = 0;
  largest = 0;
  readonly base: Weather;

  constructor(seed: number, base: Weather) {
    this.seed = seed >>> 0 || 1;
    this.base = base;
  }

  random(): number {
    this.seed = (this.seed + 0x6d2b79f5) >>> 0;
    let t = this.seed;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  at(time: number, run: () => void): void {
    const letter = { at: time, n: this.n++, run };
    let i = this.letters.length;
    this.letters.push(letter);
    while (i > 0) {
      const up = (i - 1) >> 1;
      const p = this.letters[up]!;
      if (p.at < letter.at || (p.at === letter.at && p.n < letter.n)) break;
      this.letters[i] = p;
      i = up;
    }
    this.letters[i] = letter;
  }

  private pop(): Letter {
    const top = this.letters[0]!;
    const last = this.letters.pop()!;
    if (!this.letters.length) return top;
    let i = 0;
    for (;;) {
      let k = i * 2 + 1;
      if (k >= this.letters.length) break;
      const a = this.letters[k]!;
      const b = this.letters[k + 1];
      if (b && (b.at < a.at || (b.at === a.at && b.n < a.n))) k++;
      const c = this.letters[k]!;
      if (last.at < c.at || (last.at === c.at && last.n < c.n)) break;
      this.letters[i] = c;
      i = k;
    }
    this.letters[i] = last;
    return top;
  }

  sail(until: number, stop: () => boolean = () => false): boolean {
    while (this.letters.length && this.letters[0]!.at <= until) {
      const l = this.pop();
      this.now = l.at;
      l.run();
      if (stop()) return true;
    }
    this.now = until;
    return false;
  }

  set(a: string, b: string, w: Partial<Weather>): void {
    this.weather.set(`${a}>${b}`, { ...this.base, ...w });
  }

  cut(a: string, b: string, until: number): void {
    this.block(a, b, until);
    this.block(b, a, until);
  }

  block(from: string, to: string, until: number): void {
    this.cutUntil.set(`${from}>${to}`, Math.max(this.torn(from, to), until));
  }

  isolate(a: string, until: number): void {
    this.fail(a, until);
    for (const b of this.ports.keys()) if (b !== a) this.cut(a, b, until);
  }

  fail(a: string, until: number): void {
    this.downs.set(a, Math.max(this.downs.get(a) ?? 0, until));
  }

  heal(a: string): void {
    this.downs.delete(a);
    for (const way of this.cutUntil.keys()) if (way.split(">").includes(a)) this.cutUntil.delete(way);
  }

  sever(a: string, b: string): void {
    for (const [x, y] of [[a, b], [b, a]] as const) {
      this.lanes.delete(`${x}>${y}`);
      this.lines.set(`${x}>${y}`, this.line(x, y) + 1);
      const p = this.ports.get(x);
      if (p?.mates.delete(y)) p.ears.leave(y);
    }
  }

  private line(a: string, b: string): number {
    return this.lines.get(`${a}>${b}`) ?? 0;
  }

  private carry(from: string, to: string, at: number, give: (ears: Ears) => void): void {
    const line = this.line(from, to);
    this.at(at, () => {
      const p = this.ports.get(to);
      if (p?.mates.has(from) && this.line(from, to) === line) give(p.ears);
    });
  }

  private draw(from: string, to: string, lane: Lane): void {
    if (this.lanes.get(`${from}>${to}`) !== lane) return;
    if (this.now < this.torn(from, to)) {
      this.at(this.now + lane.wait, () => this.draw(from, to, lane));
      lane.wait = Math.min(RETRY.most, lane.wait * 2);
      return;
    }
    lane.wait = RETRY.first;
    const { text } = lane.queue.shift()!;
    const next = lane.queue[0];
    if (next) this.at(Math.max(this.now, next.due), () => this.draw(from, to, lane));
    const p = this.ports.get(to);
    if (p?.mates.has(from)) p.ears.sure(from, text);
  }

  private torn(a: string, b: string): number {
    return this.cutUntil.get(`${a}>${b}`) ?? 0;
  }

  private trip(a: string, b: string): number {
    const w = this.weather.get(`${a}>${b}`) ?? this.base;
    let d = w.delay + w.sway * -Math.log(1 - this.random() * 0.999) * 0.5;
    if (w.burst && this.now % w.burst.every < w.burst.last) d += w.burst.delay * (0.5 + this.random() * 0.5);
    return d;
  }

  port(id: string): Wire {
    const old = this.ports.get(id);
    const life = (old?.life ?? 0) + 1;
    const mates = new Set<string>();
    const live = (): boolean => this.ports.get(id)?.life === life;
    return {
      me: id,
      listen: (ears) => {
        if (old) for (const b of old.mates) this.ports.get(b)?.mates.delete(id);
        this.ports.set(id, { ears, mates, life });
      },
      fast: (to, bytes) => {
        if (!live() || !mates.has(to)) return;
        this.sent++;
        this.bytes += bytes.length;
        this.largest = Math.max(this.largest, bytes.length);
        const w = this.weather.get(`${id}>${to}`) ?? this.base;
        if (this.now < this.torn(id, to)) return;
        for (let k = this.random() < w.twice ? 2 : 1; k > 0; k--) {
          if (this.random() < w.loss) continue;
          this.carry(id, to, this.now + this.trip(id, to), (ears) => ears.fast(id, bytes));
        }
      },
      sure: (to, text) => {
        if (!live() || !mates.has(to)) return;
        const w = this.weather.get(`${id}>${to}`) ?? this.base;
        let due = this.now + this.trip(id, to);
        while (this.random() < w.loss) due += RETRY.first;
        const lane = this.lanes.get(`${id}>${to}`) ?? { queue: [], wait: RETRY.first };
        this.lanes.set(`${id}>${to}`, lane);
        due = Math.max(due, lane.queue.at(-1)?.due ?? 0);
        lane.queue.push({ due, text });
        if (lane.queue.length === 1) this.at(due, () => this.draw(id, to, lane));
      },
      probe: () => {
        const line: Probe = { alive: null };
        const back = Math.max(this.now, this.downs.get(id) ?? 0) + 100;
        const last = this.now + 1500;
        const alive = !this.mute && back < last;
        this.at(alive ? back : last, () => (line.alive = alive));
        return line;
      },
      close: () => {
        if (!live()) return;
        for (const b of mates) {
          this.at(this.now + 40, () => {
            const p = this.ports.get(b);
            if (p?.mates.delete(id)) p.ears.leave(id);
          });
        }
        mates.clear();
        this.ports.delete(id);
      },
    };
  }

  connect(a: string, b: string): void {
    const p = this.ports.get(a);
    const q = this.ports.get(b);
    if (!p || !q) return;
    p.mates.add(b);
    q.mates.add(a);
    p.ears.join(b);
    q.ears.join(a);
  }

  vanish(a: string): void {
    const p = this.ports.get(a);
    if (!p) return;
    const mates = [...p.mates];
    this.ports.delete(a);
    for (const b of mates) {
      this.at(this.now + 5000, () => {
        const q = this.ports.get(b);
        if (!this.ports.get(a)?.mates.has(b) && q?.mates.delete(a)) q.ears.leave(a);
      });
    }
  }
}
