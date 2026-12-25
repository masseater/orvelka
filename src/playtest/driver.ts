import type { Browser, BrowserContext, BrowserContextOptions, Page } from "playwright-core";
import type { Kind } from "#/sortie/index.ts";
import { LocalRelays } from "./localrelays.ts";

export const URL = process.env.URL ?? "http://localhost:5199/";

type Script = Parameters<Page["addInitScript"]>[0];
type Routing = [url: Parameters<Page["route"]>[0], answer: Parameters<Page["route"]>[1]];

export interface Opening {
  url?: string;
  query?: string;
  size?: readonly [number, number];
  init?: Script | readonly Script[];
  route?: Routing;
  context?: BrowserContextOptions;
  relays?: LocalRelays | null;
  cold?: boolean;
  patience?: number;
  beside?: { readonly ctx: BrowserContext };
}

export interface Opened {
  readonly ctx: BrowserContext;
  readonly page: Page;
  readonly errors: string[];
  readonly hints?: readonly string[];
  fail?: (scene: string) => Promise<unknown>;
}

export type Tab = Awaited<ReturnType<typeof open>>;
export type Scenes<T extends Opened> = Record<string, (opened: T[]) => Promise<string>>;

interface Outcome {
  name: string;
  ok: boolean;
  note: string;
  errors: string[];
  seconds: number;
}

export function must(ok: unknown, why: string): asserts ok {
  if (!ok) throw new Error(why);
}

export const waitOn =
  (page: Page, timeout: number) =>
  <A = null>(f: Parameters<typeof page.waitForFunction<unknown, A>>[0], arg: A = null as A) =>
    page.waitForFunction(f, arg, { timeout, polling: 50 });

export async function open(
  browser: Browser,
  {
    url = URL,
    query = "?manual&short&seed=11",
    size = [960, 540],
    init,
    route,
    context = {},
    relays = new LocalRelays(),
    cold = false,
    patience = 240000,
    beside,
  }: Opening = {},
) {
  const ctx =
    beside?.ctx ??
    (await browser.newContext({ viewport: { width: size[0], height: size[1] }, ...context }));
  if (!beside) await relays?.standInForPublicRelays(ctx);
  const page = await ctx.newPage();
  const errors: string[] = [];
  const hints: string[] = [];
  page.on("console", (m) =>
    (m.type() === "error" ? errors : m.type() === "warning" ? hints : []).push(
      m.text().slice(0, 300),
    ),
  );
  page.on("pageerror", (e) => errors.push(String(e.stack || e).slice(0, 400)));
  for (const s of [init ?? []].flat()) await page.addInitScript(s);
  if (route) await page.route(...route);
  await page.goto(url + query, { waitUntil: "commit" });
  await page.waitForFunction(() => window.orvelka, null, { timeout: 240000 });
  if (cold)
    await page.evaluate(() => {
      window.orvelka.shell.foundry.warm = () => new Promise(() => undefined);
    });
  const drive = (n: number) => page.evaluate((k) => window.orvelka.drive(k, false), n);
  const press = async (...codes: string[]) => {
    for (const c of codes) {
      await page.keyboard.down(c);
      await drive(2);
      await page.keyboard.up(c);
      await drive(2);
    }
  };
  const title = () => page.evaluate(() => window.orvelka.sheet?.spec?.title ?? null);
  const row = () =>
    page.evaluate(() => {
      const r = window.orvelka.sheet?.row;
      return r
        ? { id: r.id, label: r.label, value: r.value?.() ?? "", off: r.off ?? "", sure: !!r.sure }
        : null;
    });
  const said = () => page.evaluate(() => window.orvelka.shell.menu.word);
  const on = () => page.evaluate(() => window.orvelka.shell.menu.page);
  const pick = async (id: string) => {
    const lacking = await page.evaluate((to) => {
      const { menu } = window.orvelka.shell;
      const ids = menu.spec?.rows.map((r) => r.id) ?? [];
      if (!ids.includes(to)) return ids;
      menu.hover(ids.indexOf(to));
      return null;
    }, id);
    must(!lacking, `「${id}」の行が無い ${await on()} ${lacking?.join(" ")}`);
    await drive(2);
  };
  const choose = async (id: string) => {
    await pick(id);
    const { sure } = (await row())!;
    await press("Enter");
    if (!sure) return;
    await drive(24);
    await press("Enter");
  };
  const expect = async (id: string, what: string) => {
    const got = await on();
    must(got === id, `${what}: 「${id}」のはずが「${got}」`);
  };
  const turnTo = async (tab: string, id: string) => {
    await choose(`tab:${tab}`);
    await pick(id);
  };
  const muster = async (kind: Exclude<Kind, "course">) => {
    if (kind === "training") {
      await choose("practice");
      await choose("free");
    } else if (kind === "watch" || kind === "endless") {
      await choose("watch");
      if (kind === "endless") {
        await pick("run");
        await press("ArrowRight");
      }
    } else {
      await pick("versus");
      for (let k = 0; k < 3 && (await spread()) !== kind; k++) await press("ArrowRight");
      await press("Enter");
    }
    await expect("setup", kind);
  };
  const spread = () =>
    page.evaluate(() => ["tag", "solo", "pair"][window.orvelka.shell.form.spread]);
  const until = waitOn(page, patience);
  const arrive = (id: string) => until((n) => window.orvelka.shell.menu.page === n, id);
  const reload = async () => {
    await page.reload({ waitUntil: "commit", timeout: patience });
    await until(() => window.orvelka);
  };
  const setHidden = (hidden: boolean) =>
    page.evaluate((value) => {
      Object.defineProperty(document, "hidden", { configurable: true, value });
      document.dispatchEvent(new Event("visibilitychange"));
    }, hidden);
  const inMatch = async (mode: string) => {
    await until(
      (m) =>
        window.orvelka.mode === m &&
        !window.orvelka.sheet &&
        window.orvelka.match &&
        !window.orvelka.match.ended &&
        !document.querySelector(".load"),
      mode,
    );
    await page.evaluate(() => {
      const { match, drive: run } = window.orvelka;
      while (match!.view.staging!.phase === "open") run(10, false);
    });
    await drive(16);
  };
  return {
    ctx,
    page,
    errors,
    hints,
    drive,
    press,
    title,
    row,
    said,
    on,
    pick,
    choose,
    turnTo,
    muster,
    expect,
    until,
    arrive,
    reload,
    setHidden,
    inMatch,
  };
}

export async function runAll<T extends Opened>(
  scenes: Scenes<T>,
  only: readonly string[] | undefined,
  width: number,
  report: (done: readonly Outcome[]) => void,
): Promise<boolean> {
  const lacking = only?.filter((n) => !(n in scenes)) ?? [];
  if (lacking.length)
    throw new Error(
      `${lacking.join("、")} という場面は無い。あるのは ${Object.keys(scenes).join("、")}`,
    );
  const [part, parts] = (process.env.SHARD || "1/1").split("/").map(Number) as [number, number];
  const queue = (only ?? Object.keys(scenes)).filter((_, i) => i % parts === part - 1);
  const done: Outcome[] = [];
  const run = async (name: string): Promise<void> => {
    const t0 = Date.now();
    const opened: T[] = [];
    let note: string;
    let ok = true;
    try {
      note = await scenes[name]!(opened);
    } catch (e) {
      ok = false;
      const at = await Promise.all(
        opened.map(({ page }) =>
          page
            .evaluate(() => {
              const { menu, loading, party } = window.orvelka.shell;
              return `${menu.page ?? "試合"}${loading ? " 読み込み中" : ""} ${party?.displayState ?? ""}`;
            })
            .catch((x: unknown) => String(x).slice(0, 80)),
        ),
      );
      note = [
        (e instanceof Error ? e.message : String(e)).slice(0, 4000),
        ...at,
        ...opened.flatMap((t) => t.hints ?? []).slice(-4),
      ].join("\n");
      await opened
        .at(-1)
        ?.fail?.(name)
        .catch(() => undefined);
    }
    const errors = opened.flatMap((t) => t.errors);
    if (errors.length) ok = false;
    const seconds = Math.round((Date.now() - t0) / 1000);
    done.push({ name, ok, note, errors, seconds });
    console.log(ok ? "OK" : "NG", name, `${seconds}s`, note, errors.slice(0, 5).join("\n"));
    for (const t of opened) await t.ctx.close();
  };
  await Promise.all(
    Array.from({ length: width }, async () => {
      for (let name = queue.shift(); name !== undefined; name = queue.shift()) await run(name);
    }),
  );
  report(done);
  return done.every((r) => r.ok);
}
