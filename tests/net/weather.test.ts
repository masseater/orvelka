import { describe, expect, test } from "vitest";
import { SEATS } from "../../src/net/timeline.ts";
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

  test("光回線では巻き戻しがほとんど起きず、入力は1つも捨てられない", () => {
    const v = voyage(3, fibre, 4, { delay: 2 });
    finish(v);
    const back = v.crew.flatMap((c) => c.back);
    expect(back.filter((n) => n > 0).length / back.length).toBeLessThan(0.002);
    for (const c of v.crew) expect(dropped(c, seatOf(c))).toBe(0);
  });

  test("1人だけ回線がひどいとき、ほかの3人どうしの操作は遅れない", () => {
    const v = voyage(5, fibre, 4, { delay: 2 });
    for (const c of ["a", "b", "c"]) {
      v.sea.set(c, "d", awful);
      v.sea.set("d", c, awful);
    }
    finish(v);
    alike(v.crew);
    for (const c of v.crew.slice(0, 3)) {
      const b = c.bouts[0]!;
      for (const s of SEATS) if (s !== seatOf(v.crew[3]!) && s !== seatOf(c)) expect(b.late[s]!).toBeLessThan(0.5);
    }
  });
});
