import { afterEach, expect, it, vi } from "vite-plus/test";
import { Desk } from "./desk.ts";

afterEach(() => vi.unstubAllGlobals());

it("鳴らす番が来るまで、音を1つも読み始めない", async () => {
  const asked: string[] = [];
  vi.stubGlobal("fetch", (url: string) => {
    asked.push(url);
    return new Promise(() => undefined);
  });
  let go = (): void => undefined;
  new Desk(true, new Promise<void>((ready) => (go = ready)));
  await new Promise((later) => setTimeout(later));
  expect(asked).toEqual([]);
  go();
  await vi.waitFor(() => expect(asked).toHaveLength(3));
});
