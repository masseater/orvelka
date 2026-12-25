import { STAGES } from "../sim/stage.ts";
import { quarry } from "../view/quarry.ts";
import { ANY, type Form, formOf } from "./form.ts";
import { Foundry } from "./foundry.ts";
import { Lots } from "./lots.ts";
import { type SaveData, load } from "./save.ts";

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
  readonly save: SaveData = load();
  readonly form: Form;
  readonly lots: Lots;
  readonly foundry = new Foundry();

  constructor(readonly q: URLSearchParams) {
    this.form = formOf({ ...this.save.last, ...Object.fromEntries([...q].map(([k, v]) => [k, Number(v)])) });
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
