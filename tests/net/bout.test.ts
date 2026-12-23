import { expect, test } from "vitest";
import { Bout, type BoutPlan, STEP } from "../../src/net/bout.ts";
import { Reader, Writer } from "../../src/net/bytes.ts";
import { AUTO, SEATS } from "../../src/net/timeline.ts";

const plan: BoutPlan = {
  id: 7, serial: 1, setup: { stage: 0, seed: 5, slots: [{ machine: 0, burst: 0 }, null, { machine: 1, burst: 0 }, null] }, seats: [1, null, 2, null], hands: [0, 0, 0, 0], levels: [2, 2, 2, 2],
};

const letter = (from: Bout, to: number): Reader => {
  const w = new Writer();
  from.write(w, to);
  const r = new Reader(w.done());
  r.hash();
  return r;
};

test("判定役が代わったら、間が抜けたまま届いていた先のコマも、前の判定役の分は残さない", () => {
  const judge = new Bout(plan, 1, true, 0, () => 2);
  const other = new Bout(plan, 2, false, 0, () => 2);
  for (let f = 1; f <= 700; f++) judge.tick(f * STEP, f, () => AUTO + 2, { witnesses: new Set([1]), alone: true });
  expect(judge.final).toBeGreaterThan(500);
  letter(judge, 2);
  other.read(letter(judge, 2), 1, true, 0, 700 * STEP);
  expect([other.final, other.tape[0]!.at(300)]).toEqual([0, AUTO + 2]);
  other.part(400, false);
  expect(SEATS.map((s) => other.tape[s]!.end)).toEqual([0, 0, 0, 0]);
});

test("決着を見たあとで試合が途中まで戻っても、まとめ役は記録を進め、もう一度決着に着く", () => {
  const judge = new Bout(plan, 1, true, 0, () => 2);
  const court = { witnesses: new Set([1]), alone: true };
  let f = 1;
  for (; f < 30000 && !judge.over; f++) judge.tick(f * STEP, f, () => AUTO + 2, court);
  judge.part(400, true);
  expect([judge.over, judge.final]).toEqual([false, 400]);
  for (let k = 0; k < 1000 && !judge.over; k++) judge.follow((f + k) * STEP, court);
  expect(judge.over).toBe(true);
});
