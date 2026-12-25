const STAY = 8000;
const MOST = Math.max(1, (globalThis.navigator?.hardwareConcurrency ?? 4) - 1);

const answerOf = <Sent>(worker: Worker, order: unknown): Promise<Sent> =>
  new Promise((done, fail) => {
    worker.onmessage = ({ data }: MessageEvent<Sent>) => done(data);
    worker.onerror = (e) => {
      e.preventDefault();
      fail(new Error(e.message));
    };
    Promise.resolve(order)
      .then((o) => worker.postMessage(o))
      .catch(fail);
  });

export class Errands {
  private readonly hire: () => Worker;
  private busy = 0;
  private readonly idle: Worker[] = [];
  private readonly queue: (() => void)[] = [];
  private leaving: ReturnType<typeof setTimeout> | undefined;

  constructor(hire: () => Worker) {
    this.hire = hire;
  }

  async run<Sent, Made>(
    order: unknown,
    open: (sent: Sent) => Made,
    here: () => Made | Promise<Made>,
  ): Promise<Made> {
    if (typeof Worker === "undefined") return here();
    if (this.busy >= MOST) await new Promise<void>((go) => this.queue.push(go));
    try {
      return open(await this.send<Sent>(order));
    } catch (e) {
      console.warn(e);
      return here();
    }
  }

  private async send<Sent>(order: unknown): Promise<Sent> {
    clearTimeout(this.leaving);
    this.busy++;
    let worker: Worker | undefined;
    try {
      worker = this.idle.pop() ?? this.hire();
      const sent = await answerOf<Sent>(worker, order);
      this.idle.push(worker);
      return sent;
    } catch (e) {
      worker?.terminate();
      throw e;
    } finally {
      this.busy--;
      this.queue.shift()?.();
      if (!this.busy)
        this.leaving = setTimeout(() => this.idle.splice(0).forEach((w) => w.terminate()), STAY);
    }
  }
}
