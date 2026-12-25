import { afterEach, expect, it, vi } from "vite-plus/test";
import { isOutdated } from "../src/app/edition.ts";

const page = (name: string): string => `<script type="module" src="./assets/${name}"></script>`;
const visit = (answer: () => Promise<unknown>): void => {
  vi.stubGlobal("document", { querySelector: () => ({ getAttribute: () => "./assets/index-old.js" }) });
  vi.stubGlobal("fetch", answer);
};

afterEach(() => vi.unstubAllGlobals());

it("公開ページの版が、開いている版と違うときだけ古いとみなす", async () => {
  visit(async () => new Response(page("index-new.js")));
  expect(await isOutdated()).toBe(true);
  visit(async () => new Response(page("index-old.js")));
  expect(await isOutdated()).toBe(false);
});

it("公開ページの版を確かめられなくても、部屋づくりを止めない", async () => {
  visit(() => Promise.reject(new DOMException("", "TimeoutError")));
  expect(await isOutdated()).toBe(false);
  visit(async () => ({ ok: true, text: () => Promise.reject(new DOMException("", "AbortError")) }));
  expect(await isOutdated()).toBe(false);
});
