import { afterEach, describe, expect, it, vi } from "vitest";
import { Vigil } from "../src/app/vigil.ts";

afterEach(() => vi.unstubAllGlobals());

function watchman(grants = true) {
  const locks: { released: boolean; release: () => Promise<void> }[] = [];
  let asked = 0;
  vi.stubGlobal("navigator", { wakeLock: { request: () => {
    asked++;
    if (!grants) return Promise.reject(new Error("電池が少ない"));
    const lock = { released: false, release: () => Promise.resolve(void (lock.released = true)) };
    locks.push(lock);
    return Promise.resolve(lock);
  } } });
  const vigil = new Vigil();
  let now = 0;
  const pass = async (ms: number, due = true): Promise<number> => {
    for (const end = now + ms; now < end; now += 1000) {
      vigil.keep(due, now);
      await Promise.resolve();
    }
    return locks.filter((l) => !l.released).length;
  };
  return { pass, locks, touch: () => vigil.touch(now), asked: () => asked };
}

describe("画面を消さない見張り", () => {
  it("部屋か試合が出ているあいだは1つだけ持ち続け、閉じると手放す", async () => {
    const { pass, asked } = watchman();
    expect(await pass(60000)).toBe(1);
    expect(asked()).toBe(1);
    expect(await pass(1000, false)).toBe(0);
    expect(await pass(6000)).toBe(1);
  });

  it("タブを裏へ回してブラウザに取り上げられても、また持つ", async () => {
    const { pass, locks } = watchman();
    await pass(10000);
    locks[0]!.released = true;
    expect(await pass(1000)).toBe(1);
  });

  it("30分だれも触らなければ手放し、触ればまた持つ", async () => {
    const { pass, touch } = watchman();
    expect(await pass(1800000)).toBe(1);
    expect(await pass(2000)).toBe(0);
    touch();
    expect(await pass(1000)).toBe(1);
  });

  it("断られたら5秒おきに頼み直し、頼めないブラウザでは何もしない", async () => {
    const { pass, asked } = watchman(false);
    await pass(60000);
    expect(asked()).toBe(10);
    vi.stubGlobal("navigator", {});
    expect(await pass(10000)).toBe(0);
  });
});
