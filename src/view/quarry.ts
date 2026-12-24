import { errand } from "../errand.ts";
import type { Stage } from "../sim/stage.ts";
import { type Rock, type Slabs, cut, unpack } from "./slabs.ts";

const ready = new Map<string, Rock>();
const coming = new Map<string, Promise<void>>();

export function rockOf(stage: Stage): Rock {
  let r = ready.get(stage.id);
  if (!r) ready.set(stage.id, (r = cut(stage)));
  return r;
}

const send = (stage: Stage): Promise<Rock> => errand<Slabs, Rock>(() => new Worker(new URL("./quarry.worker.ts", import.meta.url), { type: "module" }), stage.id, unpack, () => cut(stage));

export function quarry(stage: Stage): Promise<void> {
  if (ready.has(stage.id) || typeof Worker === "undefined") return Promise.resolve();
  let p = coming.get(stage.id);
  if (!p) {
    p = send(stage).then((rock) => void (ready.has(stage.id) || ready.set(stage.id, rock))).finally(() => coming.delete(stage.id));
    coming.set(stage.id, p);
  }
  return p;
}
