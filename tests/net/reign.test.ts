import { describe, expect, test } from "vitest";
import { Reader, Writer } from "../../src/net/bytes.ts";
import { type Line, extend, found, latest, outranks, parting, readLine, soundLine, writeLine } from "../../src/net/reign.ts";

function dice(seed: number): (n: number) => number {
  let s = seed;
  return (n) => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return Math.floor((s / 2 ** 32) * n);
  };
}

function family(seed: number): Line[] {
  const roll = dice(seed);
  const all = [found(1, 100, 7), found(1, 100, 8), found(1, 90, 9)];
  for (let i = 0; i < 40; i++) {
    const l = all[roll(all.length)]!;
    all.push(extend(l, { host: 1 + roll(4), weight: 1 + roll(4), serial: latest(l).serial + (roll(4) ? 0 : 1), from: roll(2000) }));
  }
  return all;
}

describe("判定役の系譜", () => {
  test("どの2つを比べても、どちらか一方だけが上に立つ", () => {
    for (let seed = 1; seed < 40; seed++) {
      const all = family(seed);
      for (const a of all) for (const b of all) expect(Number(outranks(a, b)) + Number(outranks(b, a))).toBe(latest(a).seal === latest(b).seal ? 0 : 1);
    }
  });

  test("3つを比べて堂々巡りしない", () => {
    for (let seed = 1; seed < 12; seed++) {
      const all = family(seed);
      for (const a of all) for (const b of all) if (outranks(a, b)) for (const c of all) if (outranks(b, c)) expect(outranks(a, c)).toBe(true);
    }
  });

  test("続きを足した系譜は、足す前より上に立つ", () => {
    for (const l of family(3)) expect(outranks(extend(l, { host: 2, weight: 1, serial: 9, from: 0 }), l)).toBe(true);
  });

  test("大勢に支えられた判定役が、1人で名乗った判定役に勝ち、あとからもっと大勢に支えられた判定役には負ける", () => {
    const old = found(1, 5, 5);
    const many = extend(old, { host: 3, weight: 3, serial: 1, from: 979 });
    const alone = extend(old, { host: 2, weight: 1, serial: 1, from: 940 });
    const later = extend(extend(alone, { host: 2, weight: 1, serial: 1, from: 1200 }), { host: 2, weight: 4, serial: 1, from: 1300 });
    expect(outranks(many, alone)).toBe(true);
    expect(outranks(many, later)).toBe(false);
    expect(parting(alone, many, 1)).toBe(940);
    expect(parting(old, many, 1)).toBe(979);
    expect(parting(old, many, 2)).toBe(Number.NEGATIVE_INFINITY);
    expect(parting(old, many, 0)).toBe(Number.POSITIVE_INFINITY);
  });

  test("支えが同じなら、前の判定役に最後まで従っていた側が勝つ。前の判定役が続けていれば、その側が勝つ", () => {
    const old = found(1, 5, 5);
    const claim = (host: number, from: number, serial = 1): Line => extend(old, { host, weight: 16, serial, from });
    expect(outranks(claim(3, 900), claim(2, 300))).toBe(true);
    expect(outranks(claim(1, 300), claim(2, 900))).toBe(true);
    expect(outranks(claim(3, 0, 2), claim(2, 900))).toBe(true);
    expect(outranks(claim(2, 300), claim(3, 300))).toBe(true);
  });

  test("分かれる前の判定役を片方だけが忘れていても、どちらから比べても同じ側が勝つ", () => {
    const old = extend(found(1, 5, 5), { host: 1, weight: 16, serial: 1, from: 200 });
    for (const host of [1, 2, 3]) {
      let long = old;
      for (let i = 0; i < 20; i++) {
        long = extend(long, { host, weight: 16, serial: 1, from: 300 + i });
        for (const rival of [1, 2, 3]) for (const from of [100, 300, 900]) {
          const short = extend(old, { host: rival, weight: 16, serial: 1, from });
          expect(Number(outranks(long, short)) + Number(outranks(short, long))).toBe(latest(long).seal === latest(short).seal ? 0 : 1);
        }
      }
    }
  });

  test("続けて代わった判定役が、前の判定役より早いコマから決め直していたら、そこまで戻る", () => {
    const old = found(1, 5, 5);
    const first = extend(old, { host: 1, weight: 1, serial: 1, from: 909 });
    const second = extend(first, { host: 3, weight: 1, serial: 1, from: 392 });
    expect([parting(old, second, 1), parting(first, second, 1), parting(second, first, 1)]).toEqual([392, 392, 392]);
  });

  test("古い分を落としても、同じ系譜として続く", () => {
    let l = found(1, 5, 5);
    const early = l;
    for (let i = 0; i < 50; i++) l = extend(l, { host: 1 + (i % 4), weight: 2, serial: 1, from: i * 10 });
    expect(l.reigns.length).toBe(16);
    expect(outranks(l, early)).toBe(true);
    const next = extend(l, { host: 1, weight: 1, serial: 1, from: 600 });
    expect(outranks(next, l)).toBe(true);
    expect(parting(l, next, 1)).toBe(600);
    const w = new Writer();
    writeLine(w, next);
    expect(readLine(new Reader(w.done()))).toEqual(next);
    expect(soundLine(JSON.parse(JSON.stringify(next)))).toBe(true);
    expect(soundLine({ ...next, reigns: [] })).toBe(false);
  });
});
