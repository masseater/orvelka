import type { Pairing, Verdict } from "../src/app/endless.ts";

export function referee(rule: (o: Pairing) => Verdict) {
  const orders: Pairing[] = [];
  const worker: { onmessage: (e: { data: Verdict }) => void; onerror: (e: { message: string; preventDefault: () => void }) => void } & Pick<Worker, "postMessage" | "terminate"> = { onmessage: () => undefined, onerror: () => undefined, postMessage: (o: Pairing) => void orders.push(o), terminate: () => void orders.splice(0) };
  const judge = (bouts: number): void => {
    for (let i = 0; i < bouts; i++) worker.onmessage({ data: rule(orders.shift()!) });
  };
  const collapse = (message: string): void => worker.onerror({ message, preventDefault: () => undefined });
  return { hire: () => worker as unknown as Worker, judge, collapse, orders };
}
