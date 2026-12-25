import { afterEach, beforeEach, describe, expect, it, vi } from "vite-plus/test";
import { reachSite, siteTime } from "./site.ts";

const MINUTES = 60000;

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"], now: Date.UTC(2027, 0, 1) });
  vi.stubGlobal("location", { href: "https://example.com/" });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const askSite = (headers: Record<string, string> | null): Promise<boolean> => {
  vi.stubGlobal("fetch", () =>
    headers
      ? Promise.resolve(new Response(null, { headers }))
      : Promise.reject(new Error("届かない")),
  );
  return reachSite();
};
const pcIsBehindBy = (): number => siteTime() - Date.now();

describe("PC の時計", () => {
  it.each([
    ["遅れた", 47],
    ["進んだ", -47],
  ])("%s PC でも、ページの置き場所の時刻で話す", async (_, minutes) => {
    expect(await askSite({ date: new Date(Date.now() + minutes * MINUTES).toUTCString() })).toBe(
      true,
    );
    expect(pcIsBehindBy()).toBe(minutes * MINUTES);
  });

  it("時刻が返らなければ、前に合わせたままにする", async () => {
    await askSite({ date: new Date(Date.now() + 5 * MINUTES).toUTCString() });
    expect(await askSite({})).toBe(true);
    expect(await askSite(null)).toBe(false);
    expect(pcIsBehindBy()).toBe(5 * MINUTES);
  });
});
