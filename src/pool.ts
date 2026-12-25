import { availableParallelism } from "node:os";
import { Worker } from "node:worker_threads";

type Work<Job, Made> = (job: Job) => Made | Promise<Made>;

export interface Order {
  id: number;
  file: string;
  work: string;
  job: unknown;
}

export interface Answer {
  id: number;
  made?: unknown;
  error?: string;
}

export class Pool {
  private readonly hands: Worker[];
  private readonly idle: Worker[];
  private readonly queue: Order[] = [];
  private readonly waiting = new Map<number, (answer: Answer) => void>();
  private orders = 0;

  constructor(size = availableParallelism()) {
    this.hands = Array.from({ length: size }, () => this.hire());
    this.idle = [...this.hands];
  }

  run<Job, Made>(file: string, work: Work<Job, Made>, job: Job): Promise<Made> {
    return new Promise((done, fail) => {
      const id = this.orders++;
      this.waiting.set(id, ({ made, error }) =>
        error ? fail(new Error(error)) : done(made as Made),
      );
      this.queue.push({ id, file, work: work.name, job });
      this.pass();
    });
  }

  async [Symbol.asyncDispose](): Promise<void> {
    await Promise.all(this.hands.map((hand) => hand.terminate()));
  }

  private hire(): Worker {
    const hand = new Worker(new URL("./hand.ts", import.meta.url));
    hand.on("message", (answer: Answer) => {
      this.idle.push(hand);
      this.settle(answer);
      this.pass();
    });
    hand.on("error", (e) => {
      for (const id of this.waiting.keys()) this.settle({ id, error: String(e) });
    });
    return hand;
  }

  private settle(answer: Answer): void {
    this.waiting.get(answer.id)!(answer);
    this.waiting.delete(answer.id);
  }

  private pass(): void {
    while (this.idle.length && this.queue.length) this.idle.pop()!.postMessage(this.queue.shift());
  }
}

export async function share<Job, Made>(
  file: string,
  work: Work<Job, Made>,
  jobs: readonly Job[],
): Promise<Made[]> {
  await using pool = new Pool(Math.min(jobs.length, availableParallelism()));
  return await Promise.all(jobs.map((job) => pool.run(file, work, job)));
}
