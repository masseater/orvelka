import { mkdirSync, readdirSync, unlinkSync, writeFileSync } from "node:fs";
import type { Page } from "playwright-core";
import { bytesOf, textOf } from "#/base64.ts";
import { BURSTS, MACHINES, STAGES } from "#/tuning/index.ts";
import { launch } from "./browser.ts";
import { open } from "./driver.ts";
import { runGallery } from "./gallery.ts";
import { serve } from "./serve.ts";

const ASSET_GROUPS = ["munitions", "shots", "effects", "supers", "stages"] as const;

interface SceneSpec {
  id: string;
  label: string;
  kind: "app" | "dom" | "bench";
}

function sceneSpecs(): SceneSpec[] {
  return [
    { id: "title", label: "TITLE", kind: "dom" },
    { id: "select", label: "SELECT  2 ON 2", kind: "app" },
    { id: "versus", label: "VERSUS", kind: "dom" },
    { id: "dossier", label: "DOSSIER", kind: "app" },
    ...BURSTS.map((b): SceneSpec => ({
      id: `burst-${b.id}`,
      label: `BURST  ${b.name} ${b.reading}`,
      kind: "bench",
    })),
    { id: "burst-aura", label: "BURST AURA", kind: "bench" },
    { id: "opening", label: "OPENING", kind: "bench" },
    ...STAGES.map((s): SceneSpec => ({
      id: `battle-${s.id}`,
      label: `BATTLE  ${s.name}`,
      kind: "bench",
    })),
    { id: "finish", label: "FINISH", kind: "bench" },
    { id: "victory", label: "VICTORY", kind: "bench" },
  ];
}

async function pngShotToWebp(page: Page, converter: Page): Promise<string> {
  const png = await page.screenshot({ type: "png", timeout: 120000 });
  return converter.evaluate((b64) => window.benchPngToWebp!(b64), textOf(new Uint8Array(png)));
}

async function saveMerged(
  page: Page,
  out: string,
  tag: string,
  ordered: { label: string; file: string }[],
): Promise<void> {
  const merged = await page.evaluate((list) => window.benchMerge!(list), ordered);
  const picture = bytesOf(merged);
  writeFileSync(`${out}all.webp`, picture);
  console.log(`${tag}/all`, `${Math.round(picture.length / 1000)} KB`);
}

async function captureAppScenes(
  wanted: readonly SceneSpec[],
  url: string,
  out: string,
  converter: Page,
  saved: Map<string, string>,
): Promise<void> {
  const browser = converter.context().browser()!;
  const save = async (page: Page, id: string) => {
    const file = await pngShotToWebp(page, converter);
    writeFileSync(`${out}${id}.webp`, bytesOf(file));
    saved.set(id, file);
    console.log(`scenes/${id}`, `${Math.round(bytesOf(file).length / 1000)} KB`);
  };
  if (wanted.some((s) => s.kind === "app")) {
    const t = await open(browser, {
      url,
      query: "?seed=11",
      size: [1280, 720],
      relays: null,
    });
    try {
      await t.page.evaluate(() => document.fonts.ready);
      const waitLit = async () => {
        await t.page.waitForFunction(
          () => {
            const room = window.orvelka.shell.room;
            return (
              !!room &&
              room.machine !== null &&
              !document.querySelector("#stage")?.classList.contains("dim")
            );
          },
          null,
          { timeout: 60000 },
        );
        await t.page.waitForTimeout(900);
        await t.page.evaluate(
          () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))),
        );
      };
      await t.press("KeyZ");
      await t.muster("tag");
      if (wanted.some((s) => s.id === "select")) {
        await waitLit();
        await save(t.page, "select");
      }
      if (wanted.some((s) => s.id === "dossier")) {
        await t.press("KeyL");
        await t.page.waitForTimeout(700);
        await save(t.page, "dossier");
      }
    } finally {
      await t.ctx.close();
    }
  }
  for (const id of ["title", "versus"]) {
    if (!wanted.some((s) => s.id === id)) continue;
    const page = await browser.newPage({
      viewport: { width: 1280, height: 720 },
      deviceScaleFactor: 1,
    });
    try {
      await page.goto(`${url}bench.html?mode=scenes&scene=${id}`);
      await page.waitForFunction(() => window.benchReady, null, { timeout: 120000 });
      await page.waitForTimeout(600);
      await save(page, id);
    } finally {
      await page.close();
    }
  }
}

async function runMechs(filter: readonly string[], outRoot: string): Promise<void> {
  const known = [...MACHINES].sort((a, b) => b.cost - a.cost).map((m) => m.id);
  const strange = filter.filter((name) => !known.includes(name));
  if (strange.length) throw new Error(`${strange.join()} はない。選べるのは ${known.join()}`);
  const items = filter.length ? filter : known;
  const out = `${outRoot}mechs/`;
  const saved = new Map<string, string>();
  mkdirSync(out, { recursive: true });
  await runGallery({
    mode: "views",
    items,
    pages: Number(process.env.PAGES ?? 2),
    onPicture: (name, { file }) => {
      const picture = bytesOf(file);
      writeFileSync(`${out}${name}.webp`, picture);
      saved.set(name, file);
      console.log(`mechs/${name}`, `${Math.round(picture.length / 1000)} KB`);
    },
    after: async (page) => {
      if (items.length <= 1) return;
      const ordered = items.map((id) => {
        const spec = MACHINES.find((m) => m.id === id)!;
        return { label: `${spec.name}  ${spec.cost}`, file: saved.get(id)! };
      });
      await saveMerged(page, out, "mechs", ordered);
    },
  });
}

async function runScenes(filter: readonly string[], outRoot: string): Promise<void> {
  const all = sceneSpecs();
  const known = all.map((s) => s.id);
  const strange = filter.filter((name) => !known.includes(name));
  if (strange.length) throw new Error(`${strange.join()} はない。選べるのは ${known.join()}`);
  const wanted = filter.length ? all.filter((s) => filter.includes(s.id)) : all;
  const benchItems = wanted.filter((s) => s.kind === "bench").map((s) => s.id);
  const out = `${outRoot}scenes/`;
  const saved = new Map<string, string>();
  mkdirSync(out, { recursive: true });
  const [browser, server] = await Promise.all([launch(), serve()]);
  try {
    const page = await browser.newPage({
      viewport: { width: 1280, height: 720 },
      deviceScaleFactor: 1,
    });
    page.on("console", (m) => m.type() === "error" && console.log(m.text()));
    page.on("pageerror", (e) => console.log(String(e)));
    await page.goto(`${server.url}bench.html?mode=scenes`);
    await page.waitForFunction(() => window.benchReady, null, { timeout: 150000 });
    await captureAppScenes(wanted, server.url, out, page, saved);
    for (const id of benchItems) {
      const { file } = await page.evaluate((n) => window.benchPicture!(n), id);
      const picture = bytesOf(file);
      writeFileSync(`${out}${id}.webp`, picture);
      saved.set(id, file);
      console.log(`scenes/${id}`, `${Math.round(picture.length / 1000)} KB`);
    }
    if (wanted.length > 1) {
      const ordered = wanted.map((s) => ({ label: s.label, file: saved.get(s.id)! }));
      await saveMerged(page, out, "scenes", ordered);
    }
  } finally {
    await browser.close();
    await server.close();
  }
}

async function runAssets(filter: readonly string[], outRoot: string): Promise<void> {
  const known: readonly string[] = ASSET_GROUPS;
  const strange = filter.filter((name) => !known.includes(name));
  if (strange.length) throw new Error(`${strange.join()} はない。選べるのは ${known.join()}`);
  const items = filter.length ? filter : [...ASSET_GROUPS];
  const out = `${outRoot}assets/`;
  mkdirSync(out, { recursive: true });
  await runGallery({
    mode: "assets",
    items,
    pages: 1,
    onPicture: (name, { file, items }) => {
      const picture = bytesOf(file);
      writeFileSync(`${out}${name}.webp`, picture);
      if (items?.length) {
        const dir = `${out}${name}/`;
        mkdirSync(dir, { recursive: true });
        const keep = new Set(items.map((x) => `${x.id}.webp`));
        for (const old of readdirSync(dir)) {
          if (old.endsWith(".webp") && !keep.has(old)) unlinkSync(`${dir}${old}`);
        }
        for (const item of items) {
          writeFileSync(`${dir}${item.id}.webp`, bytesOf(item.file));
        }
        console.log(
          `assets/${name}`,
          `${Math.round(picture.length / 1000)} KB (${items.length} singles)`,
        );
      } else {
        console.log(`assets/${name}`, `${Math.round(picture.length / 1000)} KB`);
      }
    },
  });
}

export async function drawCatalog(args: readonly string[], outRoot: string): Promise<void> {
  const [group, ...filter] = args;
  if (!group) {
    await runMechs([], outRoot);
    await runScenes([], outRoot);
    await runAssets([], outRoot);
    return;
  }
  if (group === "mechs") return runMechs(filter, outRoot);
  if (group === "scenes") return runScenes(filter, outRoot);
  if (group === "assets") return runAssets(filter, outRoot);
  throw new Error(`${group} はない。選べるのは mechs / scenes / assets`);
}
