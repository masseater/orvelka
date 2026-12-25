import { ST, alive, bySlot, cloneWorld, isReacting, stepWorld, type World } from "#/sim/index.ts";

const AHEAD = 300;
const UNIT = 10;
const LEAST = 18;
const SETTLE = 6;
const CUT = 6;
const [LEAD, TAIL] = [2, 4];
const GRIEF = 4;
const NEAR = 70;
const WORTH = {
  hit: 2,
  damage: 1 / 20,
  hurt: 0.2,
  kill: 24,
  burst: 6,
  near: 0.12,
  duel: 0.05,
  gone: -2,
};

interface Path {
  slot: number;
  held: number;
  sum: number;
  first: number;
}

const unitOf = (w: World): number => Math.floor(w.frame / UNIT);

export class Director {
  private slot: number;
  private readonly words: (w: World) => readonly number[];
  private readonly far: World;
  private readonly worth = new Map<number, number[]>();
  private readonly gone = new Map<number, number>();
  private held = 0;
  private unit: number;

  constructor(slot: number, now: World, words: (w: World) => readonly number[]) {
    this.slot = slot;
    this.words = words;
    this.far = cloneWorld(now);
    this.unit = unitOf(now);
    for (const f of now.fighters) this.worth.set(f.slot, []);
    this.scout(now);
  }

  scout(now: World): void {
    const { far } = this;
    while (far.frame < now.frame + AHEAD && !far.over) {
      stepWorld(far, this.words(far));
      this.read(far);
    }
  }

  sit(slot: number): void {
    this.slot = slot;
    this.held = 0;
  }

  follow(w: World): number {
    const u = unitOf(w);
    if (w.over) this.crown(w);
    else if (u !== this.unit) {
      this.unit = u;
      this.held++;
      const next = this.plan(u);
      if (next !== this.slot) this.sit(next);
    }
    return this.slot;
  }

  private crown(w: World): void {
    const won = w.fighters.filter((f) => f.team === w.winner);
    if (!won.length || won.some((f) => f.slot === this.slot)) return;
    const last = w.events.find((e) => e.t === "kill")?.b;
    this.sit((won.find((f) => f.slot === last) ?? won.find(alive) ?? won[0]!).slot);
  }

  private read(w: World): void {
    const u = unitOf(w);
    const add = (slot: number, v: number, from = u, to = u): void => {
      const list = this.worth.get(slot);
      for (let k = Math.max(0, from); list && k <= to; k++)
        list[k] = (list[k] ?? 0) + v / (to - from + 1);
    };
    const show = (slot: number, v: number): void => add(slot, v, u - LEAD, u + TAIL);
    for (const e of w.events) {
      if (e.t === "hit") {
        const v = WORTH.hit + e.v * WORTH.damage;
        show(e.b, v);
        show(e.a, v * WORTH.hurt);
      } else if (e.t === "kill") show(e.b, WORTH.kill);
      else if (e.t === "burst") show(e.a, WORTH.burst);
    }
    if (w.frame % UNIT) return;
    for (const f of w.fighters) {
      const out = f.state === ST.dead ? (this.gone.get(f.slot) ?? 0) + 1 : 0;
      this.gone.set(f.slot, out);
      const foe = bySlot(w, f.target);
      if (out) add(f.slot, out > GRIEF ? WORTH.gone : 0);
      else if (foe && alive(foe) && !isReacting(f))
        add(
          f.slot,
          (Math.hypot(foe.x - f.x, foe.z - f.z) < NEAR ? WORTH.near : 0) +
            (foe.target === f.slot ? WORTH.duel : 0),
        );
    }
  }

  private plan(from: number): number {
    const seats = [...this.worth.keys()];
    const at = (slot: number, u: number): number => this.worth.get(slot)![u] ?? 0;
    let paths: Path[] = [
      { slot: this.slot, held: Math.min(this.held, LEAST), sum: 0, first: this.slot },
    ];
    for (let u = from; u <= unitOf(this.far) + TAIL; u++) {
      const next = new Map<number, Path>();
      for (const p of paths) {
        const free = p.held >= LEAST || at(p.slot, u) < 0;
        for (const slot of seats) {
          const cut = slot !== p.slot;
          if (cut && !free) continue;
          const held = cut ? 1 : Math.min(LEAST, p.held + 1);
          const v = at(slot, u);
          const sum = p.sum + (v > 0 ? v * Math.min(1, held / SETTLE) : v) - (cut ? CUT : 0);
          const id = slot * 100 + held;
          if (sum > (next.get(id)?.sum ?? Number.NEGATIVE_INFINITY))
            next.set(id, { slot, held, sum, first: u === from ? slot : p.first });
        }
      }
      paths = [...next.values()];
    }
    return paths.reduce((a, b) => (b.sum > a.sum ? b : a)).first;
  }
}
