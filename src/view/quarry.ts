import type { Stage } from "../sim/stage.ts";
import { type Rock, type Slabs, cut, unpack } from "./slabs.ts";

const ready = new Map<string, Rock>();
const coming = new Map<string, Promise<void>>();

export function rockOf(stage: Stage): Rock {
  let r = ready.get(stage.id);
  if (!r) ready.set(stage.id, (r = cut(stage)));
  return r;
}

const send = (id: string): Promise<Slabs> => new Promise((done, fail) => {
  const w = new Worker(new URL("./quarry.worker.ts", import.meta.url), { type: "module" });
  w.onmessage = ({ data }: MessageEvent<Slabs>) => {
    done(data);
    w.terminate();
  };
  w.onerror = (e) => {
    e.preventDefault();
    fail(new Error(`stage ${id}: ${e.message}`));
    w.terminate();
  };
  w.postMessage(id);
});

export function quarry(stage: Stage): Promise<void> {
  if (ready.has(stage.id) || typeof Worker === "undefined") return Promise.resolve();
  let p = coming.get(stage.id);
  if (!p) {
    p = send(stage.id).then((s) => void (ready.has(stage.id) || ready.set(stage.id, unpack(s)))).catch((e: unknown) => console.warn(e)).finally(() => coming.delete(stage.id));
    coming.set(stage.id, p);
  }
  return p;
}
