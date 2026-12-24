const post = <Sent>(worker: Worker, order: unknown): Promise<Sent> => new Promise((done, fail) => {
  worker.onmessage = ({ data }: MessageEvent<Sent>) => {
    done(data);
    worker.terminate();
  };
  worker.onerror = (e) => {
    e.preventDefault();
    fail(new Error(e.message));
    worker.terminate();
  };
  worker.postMessage(order);
});

export async function errand<Sent, Made>(hire: () => Worker, order: unknown, open: (sent: Sent) => Made, here: () => Made | Promise<Made>): Promise<Made> {
  if (typeof Worker === "undefined") return here();
  try {
    return open(await post<Sent>(hire(), order));
  } catch (e) {
    console.warn(e);
    return here();
  }
}
