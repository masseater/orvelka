import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { askShore, shoreTime } from "../../src/net/shore.ts";

const MINUTES = 60000;

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"], now: Date.UTC(2027, 0, 1) });
  vi.stubGlobal("location", { href: "https://example.com/" });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const answer = (headers: Record<string, string> | null): Promise<boolean> => {
  vi.stubGlobal("fetch", () => (headers ? Promise.resolve(new Response(null, { headers })) : Promise.reject(new Error("届かない"))));
  return askShore();
};
const behind = (): number => shoreTime() - Date.now();

describe("PC の時計", () => {
  it.each([["遅れた", 47], ["進んだ", -47]])("%s PC でも、ページの置き場所の時刻で話す", async (_, minutes) => {
    expect(await answer({ date: new Date(Date.now() + minutes * MINUTES).toUTCString() })).toBe(true);
    expect(behind()).toBe(minutes * MINUTES);
  });

  it("時刻が返らなければ、前に合わせたままにする", async () => {
    await answer({ date: new Date(Date.now() + 5 * MINUTES).toUTCString() });
    expect(await answer({})).toBe(true);
    expect(await answer(null)).toBe(false);
    expect(behind()).toBe(5 * MINUTES);
  });
});
