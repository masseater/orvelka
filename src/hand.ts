import { parentPort } from "node:worker_threads";
import type { Answer, Order } from "./pool.ts";

async function answer({ id, file, work, job }: Order): Promise<Answer> {
  try {
    const code = (await import(file)) as Record<string, (job: unknown) => unknown>;
    return { id, made: await code[work]!(job) };
  } catch (e) {
    return { id, error: e instanceof Error ? (e.stack ?? e.message) : String(e) };
  }
}

parentPort!.on("message", async (order: Order) => parentPort!.postMessage(await answer(order)));
