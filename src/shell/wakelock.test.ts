import { afterEach, describe, expect, it, vi } from "vite-plus/test";
import { ScreenWakeLock } from "./wakelock.ts";

afterEach(() => vi.unstubAllGlobals());

function browser(grants = true) {
  const locks: { released: boolean; release: () => Promise<void> }[] = [];
  let requests = 0;
  vi.stubGlobal("navigator", {
    wakeLock: {
      request: () => {
        requests++;
        if (!grants) return Promise.reject(new Error("電池が少ない"));
        const lock = {
          released: false,
          release: () => Promise.resolve(void (lock.released = true)),
        };
        locks.push(lock);
        return Promise.resolve(lock);
      },
    },
  });
  const wakeLock = new ScreenWakeLock();
  let now = 0;
  const heldAfter = async (
    ms: number,
    inRoom = true,
    evenIfNobodyIsThere = false,
  ): Promise<number> => {
    for (const end = now + ms; now < end; now += 1000) {
      wakeLock.hold(inRoom, now, evenIfNobodyIsThere);
      await Promise.resolve();
    }
    return locks.filter((lock) => !lock.released).length;
  };
  return { heldAfter, locks, touch: () => wakeLock.touch(now), requests: () => requests };
}

describe("PC の画面を消さない", () => {
  it("部屋か試合が出ているあいだは1つだけ持ち続け、閉じると手放す", async () => {
    const { heldAfter, requests } = browser();
    expect(await heldAfter(60000)).toBe(1);
    expect(requests()).toBe(1);
    expect(await heldAfter(1000, false)).toBe(0);
    expect(await heldAfter(6000)).toBe(1);
  });

  it("タブを裏へ回してブラウザに取り上げられても、また持つ", async () => {
    const { heldAfter, locks } = browser();
    await heldAfter(10000);
    locks[0]!.released = true;
    expect(await heldAfter(1000)).toBe(1);
  });

  it("30分だれも触らなければ手放し、触ればまた持つ", async () => {
    const { heldAfter, touch } = browser();
    expect(await heldAfter(1800000)).toBe(1);
    expect(await heldAfter(2000)).toBe(0);
    touch();
    expect(await heldAfter(1000)).toBe(1);
  });

  it("無限CPU戦のあいだは、だれも触らなくても持ち続ける", async () => {
    const { heldAfter, requests } = browser();
    expect(await heldAfter(7200000, true, true)).toBe(1);
    expect(requests()).toBe(1);
  });

  it("断られたら5秒おきに頼み直し、頼めないブラウザでは何もしない", async () => {
    const { heldAfter, requests } = browser(false);
    await heldAfter(60000);
    expect(requests()).toBe(10);
    vi.stubGlobal("navigator", {});
    expect(await heldAfter(10000)).toBe(0);
  });
});
