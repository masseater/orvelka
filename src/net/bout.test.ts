import { expect, test } from "vite-plus/test";
import { Bout, FRAME_MS } from "./bout.ts";
import { Reader, Writer } from "./bytes.ts";
import type { BoutPlan } from "./table.ts";
import { CPU_PLAYS, SEATS } from "./timeline.ts";

const plan: BoutPlan = {
  id: 7,
  nthBout: 1,
  setup: {
    stage: 0,
    seed: 5,
    slots: [{ machine: 0, burst: 0 }, null, { machine: 1, burst: 0 }, null],
  },
  seats: [1, null, 2, null],
  hands: [0, 0, 0, 0],
  cpuLevels: [2, 2, 2, 2],
};

const packet = (from: Bout, to: number): Reader => {
  const w = new Writer();
  from.write(w, to);
  const r = new Reader(w.done());
  r.hash();
  return r;
};

test("まとめ役が代わったら、間が抜けたまま届いていた先のコマも、前のまとめ役の分は残さない", () => {
  const host = new Bout(plan, 1, true, 0, () => 2);
  const other = new Bout(plan, 2, false, 0, () => 2);
  for (let f = 1; f <= 700; f++)
    host.advance(f * FRAME_MS, f, () => CPU_PLAYS + 2, {
      witnesses: new Set([1]),
      hostIsAlone: true,
    });
  expect(host.decidedUntil).toBeGreaterThan(500);
  packet(host, 2);
  other.read(packet(host, 2), 1, true, 0, 700 * FRAME_MS);
  expect([other.decidedUntil, other.decided[0]!.at(300)]).toEqual([0, CPU_PLAYS + 2]);
  other.rewindTo(400, false);
  expect(SEATS.map((s) => other.decided[s]!.end)).toEqual([0, 0, 0, 0]);
});

test("決着を見たあとで試合が途中まで戻っても、まとめ役は記録を進め、もう一度決着に着く", () => {
  const host = new Bout(plan, 1, true, 0, () => 2);
  const jury = { witnesses: new Set([1]), hostIsAlone: true };
  let f = 1;
  for (; f < 30000 && !host.over; f++) host.advance(f * FRAME_MS, f, () => CPU_PLAYS + 2, jury);
  host.rewindTo(400, true);
  expect([host.over, host.decidedUntil]).toEqual([false, 400]);
  for (let k = 0; k < 1000 && !host.over; k++) host.settle((f + k) * FRAME_MS, jury);
  expect(host.over).toBe(true);
});
