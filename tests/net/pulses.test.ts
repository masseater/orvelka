import { expect, test } from "vite-plus/test";
import { Reader, Writer } from "../../src/net/bytes.ts";
import { type Beat, Pulses } from "../../src/net/pulses.ts";
import type { Member } from "../../src/net/table.ts";

const REIGN = 9;
const HOST_BEAT = 5;

const member = (id: string, no: number): Member => ({ id, no, name: id, hands: [], wins: 0, losses: 0, grantedUntil: 0 });
const listeningTo = (others: readonly Member[], now: number, pageOpenedAt = 0): Pulses => {
  const pulses = new Pulses(pageOpenedAt);
  pulses.listenTo(others, now);
  return pulses;
};
const beatOf = (pulses: Pulses, now: number, relayed: readonly Member[] = []): Reader => {
  const w = new Writer();
  pulses.write(w, now, true, relayed, (id) => pulses.hasHeardHost(id, REIGN, HOST_BEAT));
  return new Reader(w.done());
};
const from = (sender: string, knownByNumber: readonly Member[] = []): Beat => ({ sender, isNewest: true, knownByNumber, reign: REIGN, hostBeat: HOST_BEAT });

const far = member("far", 7);
const between = member("between", 2);

test("直接の声が届かない人の脈は、同じ部屋の人を通して数え、古い知らせでは若返らない", () => {
  const [ours, theirs] = [listeningTo([between, far], 0), listeningTo([far], 0)];
  theirs.read(beatOf(new Pulses(0), 20000), 1000, from("far"));
  ours.read(beatOf(theirs, 50000, [far]), 1100, from("between", [between, far]));
  expect([ours.heardAt("far"), ours.hasHeardHost("far", REIGN, HOST_BEAT)]).toEqual([1100, true]);
  ours.read(beatOf(theirs, 50200, [far]), 1300, from("between", [between, far]));
  ours.read(beatOf(new Pulses(0), 19900), 1400, { ...from("far"), isNewest: false });
  expect(ours.heardAt("far")).toBe(1100);
});

test("直接の声が届かない人がページを読み直して、その時計が0に戻っても、脈は新しいものとして数える", () => {
  const [ours, theirs] = [listeningTo([between, far], 0), listeningTo([far], 0)];
  const relay = (now: number): void => ours.read(beatOf(theirs, now, [far]), now, from("between", [between, far]));
  theirs.read(beatOf(new Pulses(1.8e12), 3600000), 1000, from("far"));
  relay(1000);
  theirs.read(beatOf(new Pulses(1.8e12 + 3603000), 500), 5000, from("far"));
  relay(5000);
  expect(ours.heardAt("far")).toBe(5000);
});

test("2030年までは、いつ遊んでいても、脈の数が途中で0に戻らない", () => {
  const months = Array.from({ length: 49 }, (_, n) => Date.UTC(2026, 11 + n, 24));
  const counts = months.map((at) => beatOf(new Pulses(at), 0).count());
  expect(counts).toEqual([...counts].sort((a, b) => a - b));
});

test("部屋を移って、同じ番号が別の人のものになっても、その人の脈として数える", () => {
  const newcomer = member("newcomer", far.no);
  const [ours, theirs] = [listeningTo([between, far], 0), listeningTo([newcomer], 0)];
  ours.read(beatOf(new Pulses(0), 90000), 1000, from("far"));
  ours.listenTo([between, newcomer], 2000);
  theirs.read(beatOf(new Pulses(0), 20000), 2000, from("newcomer"));
  ours.read(beatOf(theirs, 50000, [newcomer]), 3000, from("between", [between, newcomer]));
  expect([ours.heardAt("newcomer"), ours.heardAt("far")]).toEqual([3000, Number.NEGATIVE_INFINITY]);
});
