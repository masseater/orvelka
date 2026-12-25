import { availableParallelism } from "node:os";
import { Worker } from "node:worker_threads";

export class Pool {
  private idle: Worker[] = [];
  private all: Worker[] = [];
  private queue: { id: number; job: unknown }[] = [];
  private wait = new Map<number, { ok: (v: unknown) => void; no: (e: Error) => void }>();
  private next = 0;

  constructor(url: URL, size = availableParallelism()) {
    for (let i = 0; i < size; i++) {
      const w = new Worker(url);
      w.on("message", (m: { id: number; value?: unknown; error?: string }) => {
        const p = this.wait.get(m.id)!;
        this.wait.delete(m.id);
        this.idle.push(w);
        if (m.error) p.no(new Error(m.error));
        else p.ok(m.value);
        this.pump();
      });
      w.on("error", (e) => {
        for (const p of this.wait.values()) p.no(e as Error);
      });
      this.idle.push(w);
      this.all.push(w);
    }
  }

  run<T>(job: unknown): Promise<T> {
    return new Promise((ok, no) => {
      const id = this.next++;
      this.wait.set(id, { ok: ok as (v: unknown) => void, no });
      this.queue.push({ id, job });
      this.pump();
    });
  }

  private pump(): void {
    while (this.idle.length && this.queue.length) this.idle.pop()!.postMessage(this.queue.shift());
  }

  async close(): Promise<void> {
    await Promise.all(this.all.map((w) => w.terminate()));
  }
}
