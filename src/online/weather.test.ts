import { describe, expect, test } from "vite-plus/test";
import {
  abroad,
  awful,
  expectSameResult,
  fibre,
  finish,
  framesPlayedByCpu,
  lostInputs,
  onlineMatch,
  phone,
  slotOf,
  wifi,
  type Quality,
} from "#/loopback/index.ts";
import { fairInputDelay } from "./party.ts";

describe("回線の条件", () => {
  const lines: [string, Quality, number][] = [
    ["光回線", fibre, 2],
    ["WiFi", wifi, 2],
    ["スマホ回線", phone, 3],
    ["海外", abroad, 4],
    ["ひどい回線", awful, 3],
  ];
  test.each([
    ...lines.map(([name, quality, inputDelay]) => [name, 4, quality, inputDelay] as const),
    ...[2, 3].flatMap((n) =>
      [lines[1]!, lines[3]!].map(
        ([name, quality, inputDelay]) => [name, n, quality, inputDelay] as const,
      ),
    ),
  ])("%s で%i人が戦い、全員の画面で同じ結果になる", (_, n, quality, inputDelay) => {
    const match = onlineMatch(n * 7, quality, n, { inputDelay });
    finish(match);
    expectSameResult(match.players);
    for (const p of match.players) expect(framesPlayedByCpu(match.players[0]!, slotOf(p))).toBe(0);
  });

  test.each([
    ["片道8ms", { delay: 8, jitter: 2, loss: 0.001, duplicated: 0 }, 2, 0.02, 0.05],
    ["片道20ms", { delay: 20, jitter: 5, loss: 0.005, duplicated: 0 }, 3, 0.1, 0.2],
    ["片道50ms", { delay: 50, jitter: 25, loss: 0.03, duplicated: 0 }, 4, 6, 7],
    [
      "片道60msで途切れがち",
      {
        delay: 60,
        jitter: 40,
        loss: 0.1,
        duplicated: 0,
        burst: { every: 3000, last: 250, delay: 250 },
      },
      4,
      12,
      27,
    ],
  ] as [string, Quality, number, number, number][])(
    "%s の回線では、入力の遅れが決まりどおりになり、計算し直しが増えすぎない",
    (_, quality, inputDelay, timesPerSecond, framesPerSecond) => {
      const players = [3].flatMap((seed) => {
        const match = onlineMatch(seed, quality, 3);
        for (const p of match.players) p.room.options.inputDelay = fairInputDelay;
        finish(match);
        expectSameResult(match.players);
        return match.players;
      });
      const redone = players.flatMap((p) => p.rewinds.filter((n) => n > 0));
      const seconds = players.reduce((n, p) => n + p.endings[0]!.frames / 60, 0);
      expect(new Set(players.map((p) => p.bouts[0]!.inputDelay))).toEqual(new Set([inputDelay]));
      expect(redone.length / seconds).toBeLessThan(timesPerSecond);
      expect(redone.reduce((sum, n) => sum + n, 0) / seconds).toBeLessThan(framesPerSecond);
      if (inputDelay < 4) for (const p of players) expect(lostInputs(p)).toBe(0);
    },
  );

  test("1人だけ回線がひどいとき、ほかの3人どうしの操作は遅れない", () => {
    const match = onlineMatch(5, fibre, 4, { inputDelay: 2 });
    for (const id of ["a", "b", "c"]) {
      match.network.setQuality(id, "d", awful);
      match.network.setQuality("d", id, awful);
    }
    const framesLate: number[] = [];
    const others = match.players.slice(0, 3);
    for (let at = 0; at < 20000; at += 70)
      match.afterStart(at, () => {
        for (const p of others) {
          const bout = p.bouts[0]!;
          for (const other of others)
            if (other !== p)
              framesLate.push(bout.frameAt(p.clock()) - bout.pressedUntil(slotOf(other)));
        }
      });
    finish(match);
    expectSameResult(match.players);
    expect(framesLate.length).toBeGreaterThan(1500);
    expect(framesLate.filter((n) => n > 0.5).length / framesLate.length).toBeLessThan(0.01);
  });
});
