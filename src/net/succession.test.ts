import { describe, expect, test } from "vite-plus/test";
import { Reader, Writer } from "./bytes.ts";
import {
  currentReign,
  firstSuccession,
  frameOfSplit,
  isSuccession,
  outranks,
  readSuccession,
  succeededBy,
  writeSuccession,
  type Succession,
} from "./succession.ts";

function dice(seed: number): (n: number) => number {
  let s = seed;
  return (n) => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return Math.floor((s / 2 ** 32) * n);
  };
}

function randomSuccessions(seed: number): Succession[] {
  const roll = dice(seed);
  const all = [firstSuccession(1, 100, 7), firstSuccession(1, 100, 8), firstSuccession(1, 90, 9)];
  for (let i = 0; i < 40; i++) {
    const l = all[roll(all.length)]!;
    all.push(
      succeededBy(l, {
        host: 1 + roll(4),
        support: 1 + roll(4),
        nthBout: currentReign(l).nthBout + (roll(4) ? 0 : 1),
        fromFrame: roll(2000),
      }),
    );
  }
  return all;
}

describe("まとめ役の交代の記録", () => {
  test("どの2つを比べても、どちらか一方だけが上に立つ", () => {
    for (let seed = 1; seed < 40; seed++) {
      const all = randomSuccessions(seed);
      for (const a of all)
        for (const b of all)
          expect(Number(outranks(a, b)) + Number(outranks(b, a))).toBe(
            currentReign(a).id === currentReign(b).id ? 0 : 1,
          );
    }
  });

  test("3つを比べて堂々巡りしない", () => {
    for (let seed = 1; seed < 12; seed++) {
      const all = randomSuccessions(seed);
      for (const a of all)
        for (const b of all)
          if (outranks(a, b))
            for (const c of all) if (outranks(b, c)) expect(outranks(a, c)).toBe(true);
    }
  });

  test("交代を1つ足した記録は、足す前より上に立つ", () => {
    for (const l of randomSuccessions(3))
      expect(outranks(succeededBy(l, { host: 2, support: 1, nthBout: 9, fromFrame: 0 }), l)).toBe(
        true,
      );
  });

  test("大勢に支えられたまとめ役が、1人で名乗ったまとめ役に勝ち、あとからもっと大勢に支えられたまとめ役には負ける", () => {
    const old = firstSuccession(1, 5, 5);
    const many = succeededBy(old, { host: 3, support: 3, nthBout: 1, fromFrame: 979 });
    const alone = succeededBy(old, { host: 2, support: 1, nthBout: 1, fromFrame: 940 });
    const later = succeededBy(
      succeededBy(alone, { host: 2, support: 1, nthBout: 1, fromFrame: 1200 }),
      { host: 2, support: 4, nthBout: 1, fromFrame: 1300 },
    );
    expect(outranks(many, alone)).toBe(true);
    expect(outranks(many, later)).toBe(false);
    expect(frameOfSplit(alone, many, 1)).toBe(940);
    expect(frameOfSplit(old, many, 1)).toBe(979);
    expect(frameOfSplit(old, many, 2)).toBe(Number.NEGATIVE_INFINITY);
    expect(frameOfSplit(old, many, 0)).toBe(Number.POSITIVE_INFINITY);
  });

  test("支えが同じなら、前のまとめ役に最後まで従っていた側が勝つ。前のまとめ役が続けていれば、その側が勝つ", () => {
    const old = firstSuccession(1, 5, 5);
    const claimedBy = (host: number, fromFrame: number, nthBout = 1): Succession =>
      succeededBy(old, { host, support: 16, nthBout, fromFrame });
    expect(outranks(claimedBy(3, 900), claimedBy(2, 300))).toBe(true);
    expect(outranks(claimedBy(1, 300), claimedBy(2, 900))).toBe(true);
    expect(outranks(claimedBy(3, 0, 2), claimedBy(2, 900))).toBe(true);
    expect(outranks(claimedBy(2, 300), claimedBy(3, 300))).toBe(true);
  });

  test("分かれる前のまとめ役を片方だけが忘れていても、どちらから比べても同じ側が勝つ", () => {
    const old = succeededBy(firstSuccession(1, 5, 5), {
      host: 1,
      support: 16,
      nthBout: 1,
      fromFrame: 200,
    });
    for (const host of [1, 2, 3]) {
      let long = old;
      for (let i = 0; i < 20; i++) {
        long = succeededBy(long, { host, support: 16, nthBout: 1, fromFrame: 300 + i });
        for (const rival of [1, 2, 3])
          for (const fromFrame of [100, 300, 900]) {
            const short = succeededBy(old, { host: rival, support: 16, nthBout: 1, fromFrame });
            expect(Number(outranks(long, short)) + Number(outranks(short, long))).toBe(
              currentReign(long).id === currentReign(short).id ? 0 : 1,
            );
          }
      }
    }
  });

  test("続けて代わったまとめ役が、前のまとめ役より早いコマから決め直していたら、そこまで戻る", () => {
    const old = firstSuccession(1, 5, 5);
    const first = succeededBy(old, { host: 1, support: 1, nthBout: 1, fromFrame: 909 });
    const second = succeededBy(first, { host: 3, support: 1, nthBout: 1, fromFrame: 392 });
    expect([
      frameOfSplit(old, second, 1),
      frameOfSplit(first, second, 1),
      frameOfSplit(second, first, 1),
    ]).toEqual([392, 392, 392]);
  });

  test("古い交代を忘れても、同じ記録として続く", () => {
    let l = firstSuccession(1, 5, 5);
    const early = l;
    for (let i = 0; i < 50; i++)
      l = succeededBy(l, { host: 1 + (i % 4), support: 2, nthBout: 1, fromFrame: i * 10 });
    expect(l.reigns.length).toBe(16);
    expect(outranks(l, early)).toBe(true);
    const next = succeededBy(l, { host: 1, support: 1, nthBout: 1, fromFrame: 600 });
    expect(outranks(next, l)).toBe(true);
    expect(frameOfSplit(l, next, 1)).toBe(600);
    const w = new Writer();
    writeSuccession(w, next);
    expect(readSuccession(new Reader(w.done()))).toEqual(next);
    expect(isSuccession(JSON.parse(JSON.stringify(next)))).toBe(true);
    expect(isSuccession({ ...next, reigns: [] })).toBe(false);
  });
});
