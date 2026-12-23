import { describe, expect, test } from "vitest";
import { fairDelay } from "../../src/app/party.ts";
import type { Weather } from "./sea.ts";
import { abroad, alike, autos, awful, dropped, fibre, finish, phone, seatOf, voyage, wifi } from "./voyage.ts";

describe("回線の条件", () => {
  const seas: [string, Weather, number][] = [["光回線", fibre, 2], ["WiFi", wifi, 2], ["スマホ回線", phone, 3], ["海外", abroad, 4], ["ひどい回線", awful, 3]];
  test.each(seas.flatMap(([name, w, d]) => [2, 3, 4].map((n) => [name, n, w, d] as const)))("%s で%i人が戦い、全員の画面で同じ結果になる", (_, n, weather, delay) => {
    const v = voyage(n * 7, weather, n, { delay });
    finish(v);
    alike(v.crew);
    for (const c of v.crew) expect(autos(v.crew[0]!, seatOf(c))).toBe(0);
  });

  test.each([
    ["片道8ms", { delay: 8, sway: 2, loss: 0.001, twice: 0 }, 2, 0.02, 1],
    ["片道20ms", { delay: 20, sway: 5, loss: 0.005, twice: 0 }, 3, 0.1, 1],
    ["片道50ms", { delay: 50, sway: 25, loss: 0.03, twice: 0 }, 4, 6, 3],
    ["片道60msで途切れがち", { delay: 60, sway: 40, loss: 0.1, twice: 0, burst: { every: 3000, last: 250, delay: 250 } }, 4, 12, 8],
  ] as [string, Weather, number, number, number][])("%s の回線では、入力の遅れが決まりどおりになり、計算し直しが増えすぎない", (_, weather, delay, often, far) => {
    const crew = [3, 4].flatMap((seed) => {
      const v = voyage(seed, weather, 3);
      for (const c of v.crew) c.room.options.delay = fairDelay;
      finish(v);
      alike(v.crew);
      return v.crew;
    });
    const redone = crew.flatMap((c) => c.back.filter((n) => n > 0)).sort((a, b) => a - b);
    const seconds = crew.reduce((n, c) => n + c.endings[0]!.frames / 60, 0);
    expect(new Set(crew.map((c) => c.bouts[0]!.delay))).toEqual(new Set([delay]));
    expect(redone.length / seconds).toBeLessThan(often);
    expect(redone[Math.floor(redone.length * 0.95)] ?? 0).toBeLessThanOrEqual(far);
    if (delay < 4) for (const c of crew) expect(dropped(c, seatOf(c))).toBe(0);
  });

  test("1人だけ回線がひどいとき、ほかの3人どうしの操作は遅れない", () => {
    const v = voyage(5, fibre, 4, { delay: 2 });
    for (const c of ["a", "b", "c"]) {
      v.sea.set(c, "d", awful);
      v.sea.set("d", c, awful);
    }
    const wait: number[] = [];
    const near = v.crew.slice(0, 3);
    for (let at = 0; at < 20000; at += 70) v.underway(at, () => {
      for (const c of near) {
        const b = c.bouts[0]!;
        for (const o of near) if (o !== c) wait.push(b.phase(c.clock()) - b.known(seatOf(o)));
      }
    });
    finish(v);
    alike(v.crew);
    expect(wait.length).toBeGreaterThan(1500);
    expect(wait.filter((w) => w > 0.5).length / wait.length).toBeLessThan(0.01);
  });
});
