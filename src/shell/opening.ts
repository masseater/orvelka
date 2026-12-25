import { Foundry } from "#/mech/index.ts";
import { ANY } from "#/net/index.ts";
import { load, type SaveData } from "#/save/index.ts";
import { Lots, formOf, type Form } from "#/sortie/index.ts";
import { quarry } from "#/stage/index.ts";
import { STAGES } from "#/tuning/index.ts";

function dice(seed: string | null): () => number {
  if (seed === null) return Math.random;
  let s = Number(seed) | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    const t = Math.imul(s ^ (s >>> 15), 1 | s);
    const u = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((u ^ (u >>> 14)) >>> 0) / 2 ** 32;
  };
}

export class Opening {
  readonly q: URLSearchParams;
  readonly save: SaveData = load();
  readonly form: Form;
  readonly lots: Lots;
  readonly foundry = new Foundry();

  constructor(q: URLSearchParams) {
    this.q = q;
    this.form = formOf({
      ...this.save.last,
      ...Object.fromEntries([...q].map(([k, v]) => [k, Number(v)])),
    });
    this.lots = new Lots(() => this.save.lots, dice(q.get("seed")));
    void quarry(STAGES[this.scene]!);
    this.foundry.make(this.own).catch(() => undefined);
  }

  get scene(): number {
    return Math.max(0, this.form.stage);
  }

  get own(): number {
    return this.form.me === ANY ? this.lots.of("me") : this.form.me;
  }
}
