import { createRequire } from "node:module";
import { ALL_FORMATS, BufferSource, Input } from "mediabunny";
import type { Locator, Page } from "playwright-core";
import type { Action, DeviceId } from "#/controls/index.ts";
import {
  URL,
  differs,
  endless,
  launch,
  must,
  open,
  runAll,
  type Opened,
  type Opening,
  type Scenes,
} from "#/playtest/index.ts";
import type { LogEntry } from "#/records/index.ts";
import { packWords, type SavedReplay } from "#/replay/index.server.ts";
import type { MatchConfig } from "#/sortie/index.ts";
import { BURSTS, MACHINES, STAGES, type BurstId } from "#/tuning/index.ts";

declare global {
  interface Window {
    padOn: (i: number, id?: string) => void;
    padOff: (i: number) => void;
    padPress: (i: number, button: number, on: boolean) => void;
    felt: [pad: number, how: { strongMagnitude: number }][];
    gpuHeld?: () => [textures: number, buffers: number];
    late: string[];
    blank: boolean;
    blind?: number;
    code: { text: string; sent: string };
    bar: number[];
  }
}

const only = process.argv[2]?.split(",");
const SIZES = (process.argv[3] ?? "1280x595,1280x720,1024x768,1920x950,820x1100")
  .split(",")
  .map((s) => s.split("x").map(Number) as [number, number]);
const KEY = "orvelka.save.v1";
const BROAD = '"IPAGothic"';
const MECH = /\.bin$/;
const EVERYONE = MACHINES.map((_, i) => i);
const browser = await launch(["--font-render-hinting=full"]);
const fileFrom = async (
  page: Page,
  act: () => Promise<unknown>,
  timeout = 240000,
): Promise<{ name: string; bytes: Buffer }> => {
  const [file] = await Promise.all([page.waitForEvent("download", { timeout }), act()]);
  const chunks: Buffer[] = [];
  for await (const c of await file.createReadStream()) chunks.push(c as Buffer);
  return { name: file.suggestedFilename(), bytes: Buffer.concat(chunks) };
};
const textOf = async (page: Page, act: () => Promise<unknown>): Promise<string> =>
  String((await fileFrom(page, act)).bytes);

const PADS = `(() => {
  const list = [null, null, null, null];
  window.padOn = (i, id = "Xbox Wireless Controller (STANDARD GAMEPAD Vendor: 045e Product: 0b13)") => { list[i] = { id, index: i, connected: true, mapping: "standard", timestamp: 1, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, touched: false, value: 0 })), vibrationActuator: { playEffect: (_, how) => Promise.resolve(window.felt.push([i, how])) } }; };
  window.felt = [];
  window.padOff = (i) => { list[i] = null; };
  window.padPress = (i, b, on) => { list[i].buttons[b] = { pressed: on, touched: on, value: on ? 1 : 0 }; };
  navigator.getGamepads = () => list.slice();
})()`;

const holding = (page: Page) =>
  page.evaluate(() => window.gpuHeld?.() ?? ([0, 0] as [number, number]));
const levelled = (laps: readonly (readonly [number, number])[], doing: string): string => {
  must(
    laps[1]![0] === laps[2]![0] && Math.abs(laps[1]![1] - laps[2]![1]) < 8,
    `${doing}たびに GPU の持ち物が増える ${JSON.stringify(laps)}`,
  );
  return laps.map((h) => h.join("/")).join("、");
};

const COUNT = `(() => {
  if (!window.GPUDevice) return;
  const textures = new Set(), buffers = new Set();
  const wrap = (proto, make, set) => { const f = proto[make]; proto[make] = function (d) { const x = f.call(this, d); set.add(x); return x; }; };
  wrap(GPUDevice.prototype, "createTexture", textures);
  wrap(GPUDevice.prototype, "createBuffer", buffers);
  for (const [p, set] of [[GPUTexture.prototype, textures], [GPUBuffer.prototype, buffers]]) { const f = p.destroy; p.destroy = function () { set.delete(this); return f.call(this); }; }
  window.gpuHeld = () => [textures.size, buffers.size];
})()`;

const LATE = `(() => {
  window.late = [];
  window.blank = false;
  if (!window.GPUDevice) return;
  const make = GPUDevice.prototype.createRenderPipeline;
  GPUDevice.prototype.createRenderPipeline = function (d) {
    if (!document.querySelector("#boot, .load, #stage.dim")) window.late.push(d.label);
    return make.call(this, d);
  };
  const submit = GPUQueue.prototype.submit;
  GPUQueue.prototype.submit = function (list) {
    submit.call(this, window.blank ? [] : list);
  };
})()`;

const DARKROOM = `(() => {
  if (window.top === window || !window.GPUQueue) return;
  const { submit } = GPUQueue.prototype;
  GPUQueue.prototype.submit = function () { submit.call(this, []); };
})()`;

const played = (count: number, rev: number): SavedReplay[] =>
  Array.from({ length: count }, (_, i) => ({
    name: "",
    at: Date.UTC(2026, 10, 30) - i * 4e7,
    setup: {
      stage: i % STAGES.length,
      seed: 1,
      slots: [0, 1, 2, 3].map((k) =>
        i % 4 === 3 && k % 2
          ? null
          : { machine: (i * 5 + k) % MACHINES.length, burst: ((i + k) % BURSTS.length) as BurstId },
      ),
    },
    words: packWords([[5], [5], [5], [5]]),
    frames: 7200,
    hash: i,
    winner: i % 3,
    seat: i % 5 ? 0 : 2,
    rev: i === 2 ? 0 : rev,
    kept: i > 8 || i % 3 === 0,
    names: { 0: "ガギグゲゴザジズ", 3: "WWWWWWWW" },
  }));

async function begin(opened: Opened[], more: Opening = {}) {
  const t = await open(browser, { size: [1280, 720], ...more });
  opened.push(t);
  const settle = () =>
    t.page.evaluate(() => {
      window.orvelka.drive(2, false);
      for (const a of document.getAnimations()) a.finish();
      window.orvelka.drive(1, false);
    });
  const faults = async (): Promise<string[]> => {
    if (await t.page.evaluate(() => !!window.orvelka.shell.menu.spec!.view)) {
      await settle();
      return (await t.page.evaluate(auditDrawn)).map((b) => `: ${b}`);
    }
    const bad: string[] = [];
    for (const font of [BROAD, ""]) {
      await t.page.evaluate((name) => {
        document.documentElement.style.setProperty("--body", name);
        dispatchEvent(new Event("resize"));
      }, font);
      await settle();
      for (const b of await t.page.evaluate(audit)) bad.push(`${font && "（全角幅の字）"}: ${b}`);
    }
    return bad;
  };
  return Object.assign(t, {
    settle,
    faults,
    fits: async (where: string) => {
      const bad: string[] = [];
      for (const [width, height] of SIZES) {
        await t.page.setViewportSize({ width, height });
        for (const b of await faults()) bad.push(`${where} ${width}x${height}${b}`);
      }
      must(!bad.length, bad.slice(0, 12).join("\n"));
    },
    tap: async (i: number, b: number) => {
      await t.page.evaluate(([p, n]) => window.padPress(p, n, true), [i, b] as const);
      await t.drive(2);
      await t.page.evaluate(([p, n]) => window.padPress(p, n, false), [i, b] as const);
      await t.drive(2);
    },
    shown: async () => {
      await t.until(() => {
        const { room, wanted } = window.orvelka.shell;
        return room?.lit && !room.work && (room.machine ?? -1) === wanted;
      });
      await t.page.evaluate(() => window.orvelka.drive(2));
    },
  });
}

const auditDrawn = (): string[] => {
  const bad: string[] = [];
  const screen = document.querySelector<HTMLElement>(".screen:not(.veil)")!;
  const name = (e: Element) =>
    `${e.tagName.toLowerCase()}${e.className && `.${e.className}`}「${e.textContent.trim().slice(0, 18)}」`;
  const outside = (r: Edges) =>
    r.left < -1 || r.right > innerWidth + 1 || r.top < -1 || r.bottom > innerHeight + 1;
  const pen = document.createElement("canvas").getContext("2d")!;
  const inkOf = (e: Element, text: string, r: Edges): Edges => {
    const style = getComputedStyle(e);
    pen.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    const m = pen.measureText(style.textTransform === "uppercase" ? text.toUpperCase() : text);
    const line = r.top + m.fontBoundingBoxAscent;
    return {
      left: r.left,
      right: r.right,
      top: line - m.actualBoundingBoxAscent,
      bottom: line + m.actualBoundingBoxDescent,
    };
  };
  const texts: [Element, Edges][] = [];
  const walker = document.createTreeWalker(screen, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const e = n.parentElement!;
    const range = document.createRange();
    range.selectNodeContents(n);
    const r = range.getBoundingClientRect();
    const { fontSize, visibility } = getComputedStyle(e);
    if (!n.textContent!.trim() || !r.width || visibility === "hidden" || e.closest("svg")) continue;
    const lines = [...range.getClientRects()].map((q) => inkOf(e, n!.textContent!.trim(), q));
    if (parseFloat(fontSize) < 9.5) bad.push(`文字が小さい ${name(e)}`);
    if (lines.some(outside)) bad.push(`窓の外 ${name(e)}`);
    for (let p = e as HTMLElement; p !== screen; p = p.parentElement!) {
      const { overflowX, clipPath } = getComputedStyle(p);
      const b = p.getBoundingClientRect();
      if (
        (overflowX !== "visible" || clipPath !== "none") &&
        (r.left < b.left - 2 ||
          r.right > b.right + 2 ||
          (p === e && p.scrollWidth > p.clientWidth + 2))
      )
        bad.push(`文字が切れる ${name(e)}`);
    }
    texts.push(...lines.map((q): [Element, Edges] => [e, q]));
  }
  texts.forEach(([p, a], i) => {
    for (const [q, b] of texts.slice(i + 1)) {
      const wide = Math.min(a.right, b.right) - Math.max(a.left, b.left);
      const high = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
      if (p !== q && wide > 3 && high > 1) bad.push(`文字が重なる ${name(p)} ${name(q)}`);
    }
  });
  const { spec } = window.orvelka.shell.menu;
  for (const id of spec!.lines?.().flat() ?? spec!.rows.map((r) => r.id)) {
    const e = screen.querySelector(`[data-id="${id}"]`);
    if (!e) bad.push(`行が画面に無い ${id}`);
    else if (!e.closest(".scroll")) {
      const { left, right, top, bottom } = e.getBoundingClientRect();
      const [x, y] = [(left + right) / 2, (top + bottom) / 2];
      if (x < 0 || x > innerWidth || y < 0 || y > innerHeight) bad.push(`行が窓の外 ${id}`);
    }
  }
  if (!screen.querySelector('[aria-selected="true"]')) bad.push("選んでいる所が見えない");
  return [...new Set(bad)];
};

interface Edges {
  readonly left: number;
  readonly right: number;
  readonly top: number;
  readonly bottom: number;
}

const audit = (): string[] => {
  const bad: string[] = [];
  const box = (e: Element) => e.getBoundingClientRect();
  const root = document.querySelector("#ui > div")!;
  const [sheet, panel, fleet, rows, ink] = [".sheet", ".panel", ".fleet", ".rows", ".ink"].map(
    (s) => root.querySelector(s)!,
  ) as [Element, Element, Element, Element, Element];
  const seen = (e: Element) => box(e).width > 0 && box(e).height > 0;
  const name = (e: Element) => `${e.tagName}「${e.textContent.trim().slice(0, 18)}」`;
  const text = (e: Element) => {
    const r = document.createRange();
    r.selectNodeContents(e);
    return r.getBoundingClientRect();
  };
  for (const e of root.querySelectorAll(".sheet *, .panel *, .fleet *")) {
    if (!seen(e) || (e.closest("svg") && e.tagName !== "svg")) continue;
    const r = box(e);
    const listed = e.closest(".rows");
    if (
      r.right > innerWidth + 1 ||
      r.left < -1 ||
      (!listed && (r.bottom > innerHeight + 1 || r.top < -1))
    )
      bad.push(`窓の外 ${name(e)}`);
    if (
      !e.children.length &&
      e.textContent.trim() &&
      parseFloat(getComputedStyle(e).fontSize) < 9.5
    )
      bad.push(`文字が小さい ${name(e)}`);
  }
  const tips = [...root.querySelectorAll(".help span")];
  if (tips.some((e) => box(e).top > box(tips[0]!).top + 2))
    bad.push(`操作の案内が折れる ${name(root.querySelector(".help")!)}`);
  for (const e of panel.querySelectorAll("header b"))
    if (text(e).height > parseFloat(getComputedStyle(e).fontSize) * 1.8)
      bad.push(`見出しが折れる ${name(e)}`);
  if (panel.scrollHeight > panel.clientHeight + 2) bad.push("右の説明が下で切れる");
  if (panel.scrollWidth > panel.clientWidth + 2) bad.push("右の説明が横で切れる");
  if (rows.scrollHeight > rows.clientHeight + 2) bad.push("行が収まらない");
  for (const li of rows.children) {
    const [b, v] = [li.querySelector("b"), li.querySelector(".value, small")];
    if (b && v?.textContent && text(b).right > box(v).left + 1)
      bad.push(`名前と値が重なる ${name(li)}`);
    if (b && text(b).height > parseFloat(getComputedStyle(b).fontSize) * 2.2)
      bad.push(`行が折れる ${name(li)}`);
  }
  const chart = panel.querySelector(".routes");
  if (chart) {
    const glyphs = (e: SVGGraphicsElement): Edges => {
      const { left, right, top, bottom } = box(e);
      const half = parseFloat(getComputedStyle(e).fontSize) * e.getScreenCTM()!.a;
      if (half < 8) bad.push(`図の文字が小さい ${name(e)}`);
      return {
        left,
        right,
        top: (top + bottom) / 2 - half * 0.45,
        bottom: (top + bottom) / 2 + half * 0.45,
      };
    };
    const hit = (p: Edges, q: Edges) =>
      p.right > q.left + 1 && p.left < q.right - 1 && p.bottom > q.top + 1 && p.top < q.bottom - 1;
    const all = [...chart.querySelectorAll<SVGGraphicsElement>("text, .wind")]
      .filter((e) => !e.closest(".chip"))
      .map((e): [string, Edges] => [name(e), e.matches("text") ? glyphs(e) : box(e)]);
    for (const e of chart.querySelectorAll(".chip")) {
      const [r, t] = [box(e.querySelector("path")!), glyphs(e.querySelector("text")!)];
      if (t.left < r.left + 1 || t.right > r.right - 1) bad.push(`札から文字がはみ出す ${name(e)}`);
      all.push([name(e), r]);
    }
    all.forEach(([p, a], i) =>
      all.slice(i + 1).forEach(([q, b]) => hit(a, b) && bad.push(`図の中で重なる ${p} ${q}`)),
    );
    const edge = box(chart);
    for (const [p, a] of all)
      if (
        a.left < edge.left - 1 ||
        a.right > edge.right + 1 ||
        a.top < edge.top - 1 ||
        a.bottom > edge.bottom + 1
      )
        bad.push(`図の外 ${p}`);
    if (
      box(panel.querySelector("header")!).bottom > edge.top + 1 ||
      edge.bottom > box(panel.querySelector(".part")!).top + 1
    )
      bad.push("図が上下の説明に重なる");
    for (const e of panel.querySelectorAll(".part li, .part h3 + p, .pace"))
      if (text(e).bottom > box(root.querySelector(".help")!).top + 1)
        bad.push(`下の案内に当たる ${name(e)}`);
    for (const e of panel.querySelectorAll("header p"))
      if (
        text(e).bottom > edge.top + 1 ||
        [...panel.querySelectorAll(".spacing > *")].some((q) => hit(text(e), box(q)))
      )
        bad.push(`上の説明が図に当たる ${name(e)}`);
    if (text(panel.querySelector("h1 span")!).right > box(panel.querySelector("h1 .less")!).left)
      bad.push(`名前が矢印に当たる ${name(panel.querySelector("h1")!)}`);
  }
  const parts = [...sheet.children].filter((e) => seen(e) && e.textContent.trim());
  parts.forEach((p, i) =>
    parts
      .slice(i + 1)
      .forEach(
        (q) =>
          box(p).bottom > box(q).top + 1 &&
          box(p).top < box(q).bottom - 1 &&
          bad.push(`上下が重なる ${name(p)} ${name(q)}`),
      ),
  );
  const slant = (parseFloat(getComputedStyle(root.querySelector(".help")!).columnGap) / 2.4) * 12;
  for (const e of sheet.querySelectorAll("h1, .lead, .rows b, .value, .rows small, kbd, td")) {
    if (
      seen(e) &&
      e.textContent.trim() &&
      text(e).right > box(ink).right - (text(e).bottom / innerHeight) * slant
    )
      bad.push(`地の外へ出る ${name(e)}`);
  }
  const cross = (p: Element, q: Element, slack = 0) =>
    seen(p) &&
    seen(q) &&
    p.textContent &&
    q.textContent &&
    box(p).right > box(q).left + slack &&
    box(p).left < box(q).right &&
    box(p).bottom > box(q).top + 1 &&
    box(p).top < box(q).bottom - 1;
  if (cross(fleet, panel, slant)) bad.push("一覧が右の説明に重なる");
  for (const e of [rows, root.querySelector(".help")])
    if (cross(e!, fleet)) bad.push(`一覧が左に重なる ${name(e!)}`);
  return [...new Set(bad)];
};

const scenes: Scenes<Opened> = {
  async mouse(opened) {
    const t = await begin(opened);
    const { page } = t;
    const spot = async (place: string, across = 0.5) => {
      await t.settle();
      const { x, y, width, height } = (await page.locator(place).first().boundingBox())!;
      await page.mouse.move(x + width * across, y + height / 2);
      return [x, y, width, height] as const;
    };
    const click = async (place: string, across?: number) => {
      await spot(place, across);
      await page.mouse.down();
      await page.mouse.up();
      await t.drive(3);
    };
    const at = (id: string) => `.screen [data-id="${id}"]`;
    const form = () => page.evaluate(() => window.orvelka.shell.form);
    await page.mouse.click(640, 300);
    await t.drive(3);
    await t.expect("home", "題名をクリック");
    await page.mouse.move(5, 5);
    await spot(at("settings"));
    await t.drive(1);
    must((await t.row())!.id === "settings", "マウスを乗せても選ばれない");
    await click(`${at("versus")} [data-pick="1"]`);
    must((await form()).spread === 1 && (await t.on()) === "home", "1 ON 1 を押しても替わらない");
    await click(`${at("versus")} [data-pick="0"]`);
    const { me } = await form();
    await spot(at("versus"));
    await page.mouse.down();
    await page.mouse.up();
    await t.drive(2);
    await page.mouse.down({ clickCount: 2 });
    await page.mouse.up({ clickCount: 2 });
    await t.drive(2);
    await t.expect("setup", "二度押しで1つだけ進む");
    must(
      (await form()).me === me && (await t.row())!.id.startsWith("machine:"),
      "二度押しの2回目が次の画面に当たった",
    );
    await click(at("machine:5"));
    must(
      (await form()).me === 5 && (await t.row())!.id.startsWith("burst:me:"),
      "機体の絵を押しても決まらない",
    );
    await click(at("burst:me:2"));
    must((await form()).meBurst === 2, "覚醒を押しても決まらない");
    const level = async (across: number) => {
      await spot(at("level:foeA"));
      await t.drive(1);
      await click(`${at("level:foeA")} [data-gauge]`, across);
      return (await form()).foeALevel;
    };
    must((await level(0.96)) === 5 && (await level(0.04)) === 0, "CPU の強さの目盛りが合わない");
    await click(`${at("stage")} .more`);
    must((await form()).stage === 1, "ステージの矢印で替わらない");
    await click(`${at("stage")} .view`);
    await t.expect("grounds", "ステージの絵を押す");
    await click(at("ground:2"));
    must((await form()).stage === 2, "ステージの絵を選べない");
    for (let k = 0; k < 4 && (await t.on()) === "setup"; k++) {
      await page.mouse.click(300, 700, { button: "right" });
      await t.drive(2);
    }
    await t.expect("home", "右クリックで戻る");
    await click(at("settings"));
    await click(at("tab:sound"));
    const gauge = `${at("sfx")} .bars`;
    const sfx = () => page.evaluate(() => window.orvelka.save.settings.sfx);
    const [x, y, width, height] = await spot(gauge, 0.25);
    await page.mouse.down();
    await t.drive(1);
    const quarter = await sfx();
    await page.mouse.move(x + width * 2, y + height / 2, { steps: 4 });
    await t.drive(1);
    const full = await sfx();
    await page.mouse.up();
    must(Math.abs(quarter - 0.25) < 0.06 && full === 1, `音量の目盛りが ${quarter} と ${full}`);
    await click(at("tab:looks"));
    await click(`${at("size")} [data-pick="2"]`);
    must(
      (await page.evaluate(() => window.orvelka.save.settings.size)) === 1.2,
      "文字の大きさを押しても替わらない",
    );
    for (let k = 0; k < 2 && (await t.on()) === "settings"; k++)
      await click(".screen [data-on=back]");
    await t.expect("home", "左上の「戻る」を押す");
    return "選ぶ、二度押し、機体、覚醒、強さ、ステージ、右クリック、目盛り、戻る";
  },

  async dossier(opened) {
    const t = await begin(opened, { init: PADS });
    const { page } = t;
    const me = () => page.evaluate(() => window.orvelka.shell.form.me);
    const on = () =>
      page.evaluate(
        () =>
          window.orvelka.shell.menu.page === "dossier" &&
          document.querySelector(".dossier header b")!.textContent,
      );
    const combo = () =>
      page.evaluate(() => document.querySelector(".dossier .arms")!.classList.contains("combos"));
    const click = async (place: Locator) => {
      await t.settle();
      const { x, y, width, height } = (await place.boundingBox())!;
      await page.mouse.move(x + width / 2, y + height / 2);
      await page.mouse.down();
      await page.mouse.up();
      await t.drive(3);
    };
    await t.press("KeyZ");
    await t.muster("tag");
    await t.press("ArrowRight", "KeyL");
    const was = await me();
    const first = await on();
    must(first, "機体を選んでいる途中で L を押しても、技の画面が開かない");
    await t.press("ArrowRight");
    must(
      (await on()) && (await on()) !== first && (await me()) === was,
      "左右で、見る機体だけを変えられない",
    );
    const second = await on();
    await t.press("KeyL");
    must(
      (await combo()) && (await on()) === second,
      "もう一度 L を押しても、コンボの一覧に替わらない",
    );
    await t.press("KeyL");
    must(!(await combo()) && (await on()) === second, "L で、技の一覧に戻らない");
    const from = (await page.evaluate(() => window.orvelka.shell.menu.path)).length;
    await t.press("Escape");
    must((await t.on()) === "setup" && from === 3 && (await me()) === was, "閉じても元へ戻らない");
    await t.press("KeyL", "ArrowRight", "Enter");
    const seen = await me();
    must(
      (await t.on()) === "setup" && seen !== was && (await t.row())!.id === `machine:${seen}`,
      "決めた機体に替わらない",
    );
    await click(page.locator('.tile[aria-selected="true"] .moves'));
    const shown = await on();
    await click(page.locator(".dossier .slope > .more"));
    must(shown && (await on()) !== shown, "マウスで開くか、次の機体へ送ることができない");
    const lit = () =>
      page.evaluate(
        () =>
          [
            document.querySelectorAll('.arms [aria-selected="true"]').length,
            document.querySelector(".strip")!.textContent,
          ] as const,
      );
    await click(page.locator(".arms li[data-id]").nth(1));
    const upper = await lit();
    await click(page.locator(".arms li[data-id]").nth(3));
    const lower = await lit();
    must(
      upper[0] === 1 && lower[0] === 1 && upper[1] !== lower[1] && (await on()),
      `技を押して選べない ${upper} ${lower}`,
    );
    const acting = await page
      .waitForFunction(() => {
        window.orvelka.drive(1, false);
        const { room } = window.orvelka.shell;
        return room && room.machine === null && !room.work;
      })
      .then(
        () => true,
        () => false,
      );
    must(acting, "選んだ技を機体が実演しない");
    await click(page.locator(".tabs [data-on=more]"));
    await click(page.locator(".arms li[data-id]").nth(2));
    const chain = await lit();
    must((await combo()) && chain[0] === 1, `コンボを押して選べない ${chain}`);
    await page.evaluate(() => window.padOn(0));
    await t.tap(0, 3);
    must(
      !(await combo()) && (await page.locator(".sides > kbd").innerText()) === "Y",
      "パッドの上のボタンで、一覧が替わらない",
    );
    await t.tap(0, 1);
    must(!(await on()), "パッドで閉じない");
    await t.choose("go");
    await t.inMatch("battle");
    await t.press("Escape", "KeyL");
    const crew = await page.evaluate(
      () => new Set(window.orvelka.match!.cfg.setup.slots.map((s) => s!.machine)).size,
    );
    const round = new Set<string | false | null>();
    for (let i = 0; i < crew; i++) {
      round.add(await on());
      await t.press("ArrowRight");
    }
    must(
      round.size === crew && round.has(await on()) && (await page.locator(".take").count()) === 0,
      `ポーズから、試合に出ている${crew}機を一回りできない ${[...round]}`,
    );
    await t.press("Escape");
    await t.expect("pause", "技の画面を閉じる");
    return "選ぶ途中、決める、マウス、パッド、ポーズから開き、技とコンボを切り替え、元の場所へ戻る";
  },

  async saves(opened) {
    const t = await begin(opened);
    const { page } = t;
    const again = async () => {
      await t.reload();
      await t.press("KeyZ");
    };
    await t.press("KeyZ");
    await t.muster("solo");
    await t.press("ArrowRight", "Enter");
    await t.reload();
    await t.press("KeyZ");
    await t.choose("settings");
    await t.turnTo("sound", "sfx");
    await t.press("ArrowLeft");
    await t.turnTo("hands", "keysA");
    await t.press("Enter");
    await t.choose("shot");
    await t.press("KeyG");
    await t.drive(40);
    const read = () =>
      page.evaluate(() => ({
        me: window.orvelka.shell.form.me,
        sfx: window.orvelka.save.settings.sfx,
        shot: window.orvelka.save.bindings.keysA.shot,
      }));
    const before = await read();
    await again();
    const after = await read();
    must(
      JSON.stringify(before) === JSON.stringify(after) &&
        after.shot === "KeyG" &&
        after.sfx === 0.7 &&
        after.me !== 0,
      `読み直すと ${JSON.stringify(before)} が ${JSON.stringify(after)}`,
    );
    return "機体、音量、キーの割り当てが、読み直しても残る";
  },

  async broken(opened) {
    const t = await begin(opened);
    const { page } = t;
    const broken = [
      "{",
      '{"settings":{"sfx":1e9,"scale":"a","quality":"z"},"last":{"me":999,"stage":-7,"level":2.5},"bindings":{"keysA":{"shot":"KeyW","up":"KeyW"}},"replays":[{"setup":{}},{"words":"@@"}],"training":{"dummy":"none"}}',
    ];
    for (const raw of broken) {
      await page.evaluate(
        ([k, v]) => {
          window.orvelka.shell.stay = true;
          localStorage.setItem(k, v);
        },
        [KEY, raw] as const,
      );
      await t.reload();
      await t.press("KeyZ");
      await t.expect("home", `保存が「${raw.slice(0, 24)}」のとき`);
      await t.muster("tag");
      const v = await page.evaluate(() => {
        const { save, shell } = window.orvelka;
        return (
          save.settings.sfx >= 0 &&
          save.settings.sfx <= 1 &&
          [0, 0.5, 0.7, 0.85, 1].includes(save.settings.scale) &&
          new Set(Object.values(save.bindings.keysA)).size ===
            Object.keys(save.bindings.keysB).length &&
          shell.form.me < 12 &&
          save.replays.length === 0
        );
      });
      must(v, `壊れた保存がそのまま使われた ${raw.slice(0, 40)}`);
    }
    return `壊れた保存${broken.length}通りで起動する`;
  },

  async wipe(opened) {
    const t = await begin(opened, {
      init: `localStorage.getItem("other.app") ?? (localStorage.setItem("other.app", "1"), localStorage.setItem("${KEY}", '{"settings":{"sfx":0.3}}'))`,
    });
    const { page } = t;
    await t.press("KeyZ");
    must(
      (await page.evaluate(() => window.orvelka.save.settings.sfx)) === 0.3,
      "保存を読んでいない",
    );
    await t.choose("settings");
    await t.turnTo("data", "wipe");
    await t.press("Enter");
    await t.drive(24);
    await Promise.all([
      page.waitForEvent("load"),
      page.keyboard
        .press("Enter")
        .then(() => page.evaluate(() => setTimeout(() => window.orvelka.drive(2, false)))),
    ]);
    await t.until(() => window.orvelka);
    must(
      await page.evaluate(
        (k) =>
          localStorage.getItem("other.app") === "1" &&
          JSON.parse(localStorage.getItem(k)!).settings.sfx === 0.8,
        KEY,
      ),
      "消したあとの保存が違う",
    );
    return "全て消すと初めの設定に戻り、他のページの保存は残る";
  },

  async assign(opened) {
    const t = await begin(opened, { init: PADS });
    const { page } = t;
    const bound = (id: DeviceId, a: Action) =>
      page.evaluate(([d, x]) => window.orvelka.save.bindings[d][x], [id, a] as const);
    await t.press("KeyZ");
    await t.choose("settings");
    await t.turnTo("hands", "keysA");
    await t.press("Enter");
    await t.choose("shot");
    must((await page.locator(".binds .ask").count()) === 1, "待っている表示が出ない");
    await t.press("Escape");
    must(
      (await bound("keysA", "shot")) === "KeyJ" &&
        !(await page.evaluate(() => window.orvelka.shell.devices.waiting)),
      "Esc でやめられない",
    );
    await t.expect("binds", "Esc で画面まで戻った");
    await t.press("Enter");
    await t.press("KeyK");
    must(
      (await bound("keysA", "shot")) === "KeyK" && (await bound("keysA", "melee")) === "KeyJ",
      "使用中のキーが入れ替わらない",
    );
    await t.press("Enter");
    await t.press("F5");
    must((await t.said()).includes("ブラウザ"), "ブラウザのキーを断らない");
    const other = await page.locator('.screen [data-id="search"]').boundingBox();
    const quit: Record<string, () => Promise<unknown>> = {
      別の行のクリック: () => page.mouse.click(other!.x + 4, other!.y + 4),
      右クリック: () => page.mouse.click(700, 660, { button: "right" }),
      左上のキー: () => page.locator(".screen [data-on=back]").click(),
      ブラウザの戻る: () => page.goBack().catch(() => undefined),
    };
    for (const [how, act] of Object.entries(quit)) {
      await t.press("Enter");
      await t.settle();
      await act();
      await t.drive(2);
      await t.expect("binds", `${how}で画面ごと戻った`);
      const now = await page.evaluate(() => ({
        asking: !!window.orvelka.shell.devices.waiting,
        row: window.orvelka.sheet!.row!.id,
      }));
      must(
        !(await t.said()) && !now.asking && now.row === "shot",
        `${how}でやめるだけにならない ${JSON.stringify(now)}`,
      );
      await page.mouse.move(5, 5);
    }
    await t.choose("pause");
    await t.press("KeyG");
    must((await bound("keysA", "pause")) === "KeyG", "ポーズを変えられない");
    await t.press("Escape");
    await t.expect("settings", "ポーズのキーを変えたあとの Esc");
    await t.choose("pad0");
    await t.press("Enter");
    must((await t.said()).includes("つないで"), "つながっていないパッドの理由が出ない");
    await page.evaluate(() => window.padOn(0));
    await t.tap(0, 3);
    await t.choose("shot");
    await t.tap(0, 0);
    must((await bound("pad0", "shot")) === "b0", "決定のボタンを割り当てられない");
    await t.expect("binds", "割り当てに使ったボタンが決定にもなった");
    await t.press("Enter");
    await page.evaluate(() => window.padOff(0));
    await t.drive(2);
    must((await t.said()).includes("切れた"), "抜けたパッドを待ち続ける");
    await page.evaluate(() =>
      window.padOn(0, "Pro Controller (STANDARD GAMEPAD Vendor: 057e Product: 2009)"),
    );
    await t.tap(0, 3);
    must(
      (await page.locator(".screen [data-on=back]").textContent()) === "B" &&
        (await page.evaluate(() => window.orvelka.shell.devices.prompt().ok)) === "A",
      "任天堂のパッドで決定と戻るの表記が違う",
    );
    await t.press("Escape");
    await t.pick("rumble");
    for (let i = 0; i < 5; i++) await t.press("ArrowLeft");
    const strong = await page.evaluate(() => window.orvelka.save.settings.rumble);
    must(strong === 0.5, `振動の強さが ${strong}`);
    const felt = await page.evaluate(() => window.felt.map(([i, how]) => [i, how.strongMagnitude]));
    must(
      felt.length === 5 &&
        felt.every(([i]) => i === 0) &&
        Math.abs(felt[4]![1]! / felt[0]![1]! - 0.5 / 0.9) < 1e-6,
      `強さを変えても、手元のパッドがその強さで震えない ${felt.join(" ")}`,
    );
    return "やめる、入れ替え、断る、ポーズの変更、パッドの割り当てと切断、振動の強さ";
  },

  async tune(opened) {
    const t = await begin(opened, {
      init: `localStorage.setItem("${KEY}", '{"last":{"stage":1}}')`,
    });
    const { page } = t;
    const plays = (name: string) =>
      t.until(
        (k) => window.orvelka.sound.music.name === k && window.orvelka.sound.music.deck?.track.loop,
        name,
      );
    await t.press("KeyZ");
    await plays("menu");
    await t.choose("settings");
    await t.turnTo("sound", "tune");
    for (const name of ["塩の原", "逃げ水", "船渠"]) {
      await t.press("ArrowRight");
      must((await t.row())!.value === name, `曲の名前が ${(await t.row())!.value}`);
    }
    await plays("drydock");
    await t.press("ArrowLeft");
    await plays("mirage");
    await t.press("Escape", "Escape");
    await plays("menu");
    await t.muster("solo");
    await t.choose("go");
    await t.inMatch("battle");
    await plays("mirage");
    must(
      await page.evaluate(
        () => window.orvelka.match!.cfg.setup.stage === 1 && window.orvelka.sound.music.key === 0,
      ),
      "船渠の試合で、選んだ曲の調に合わせていない",
    );
    await t.press("Escape");
    await t.choose("settings");
    await t.turnTo("sound", "tune");
    await t.press("ArrowLeft", "ArrowLeft");
    must((await t.row())!.value === "ステージごと", `曲の名前が ${(await t.row())!.value}`);
    await t.until(
      () =>
        ["drydock", "rivet"].includes(window.orvelka.sound.music.name) &&
        window.orvelka.sound.music.deck,
    );
    return "選んだ曲がその場で流れ、出るとメニューの曲に戻り、試合とポーズの中でも替わる";
  },

  async files(opened) {
    const t = await begin(opened);
    const { page } = t;
    await t.press("KeyZ");
    await t.muster("solo");
    await t.pick("level:foeA");
    await t.press("ArrowLeft", "ArrowLeft");
    await t.choose("go");
    await t.inMatch("battle");
    for (let k = 0; k < 40 && !(await t.on()); k++) await t.drive(600);
    await t.drive(45);
    await t.fits("試合の結果");
    await t.choose("home");
    await t.arrive("home");
    await t.choose("replays");
    const text = await textOf(page, () => t.choose("write"));
    const replay = JSON.parse(text) as SavedReplay;
    await t.choose("drop");
    await t.drive(2);
    must(
      (await page.evaluate(() => window.orvelka.save.replays.length)) === 0,
      "リプレイを消せない",
    );
    const hand = async (body: string) => {
      const [chooser] = await Promise.all([page.waitForEvent("filechooser"), t.choose("file")]);
      await page.evaluate(() => (window.orvelka.shell.menu.word = ""));
      await chooser.setFiles({
        name: "x.json",
        mimeType: "application/json",
        buffer: Buffer.from(body),
      });
    };
    const give = async (body: string) => {
      await hand(body);
      await t.until(() => window.orvelka.shell.menu.word);
      await t.drive(3);
      return t.said();
    };
    for (const body of [
      "x",
      "{}",
      '{"setup":{}}',
      JSON.stringify({ ...replay, words: "@" }),
      JSON.stringify({ ...replay, setup: { ...replay.setup, stage: 99 } }),
    ])
      must(
        (await give(body)).includes("ではない"),
        `違うファイルを受け取った ${body.slice(0, 20)}`,
      );
    must(
      (await give(JSON.stringify({ ...replay, rev: 0 }))).includes("前のバージョン"),
      "前のバージョンのファイルの説明が無い",
    );
    for (const time of ["1", "2"]) {
      await hand(text);
      await t.until((n) => {
        window.orvelka.drive(1);
        const tile = document.querySelector('.tile[aria-selected="true"]');
        return tile?.getAttribute("data-now") === n;
      }, time);
      must(
        (await page.evaluate(() => window.orvelka.save.replays.length)) === 1,
        `${time}回目に読んだあとの件数が合わない`,
      );
    }
    await t.choose("see");
    await t.inMatch("replay");
    await t.press("Enter");
    const at = await page.evaluate(() => window.orvelka.match!.world.frame);
    await t.drive(30);
    must(
      (await page.evaluate(() => window.orvelka.match!.world.frame)) === at,
      "再生を止められない",
    );
    await t.press("ArrowRight");
    must(
      (await page.evaluate(() => window.orvelka.match!.world.frame)) === at + 1,
      "1コマ進まない",
    );
    await page.keyboard.down("ArrowRight");
    await t.drive(60);
    await page.keyboard.up("ArrowRight");
    must(
      (await page.evaluate(() => window.orvelka.match!.world.frame)) > at + 4,
      "押し続けてもコマ送りが続かない",
    );
    await t.press("Escape");
    await t.choose("quit");
    await t.arrive("replays");
    return `書き出し(${(text.length / 1024).toFixed(1)}KB)、消す、違うファイル5通り、前のバージョン、二重、再生を止めてコマ送り、押し続けて連続`;
  },

  async film(opened) {
    const BOUT = 30;
    const t = await begin(opened, { init: DARKROOM });
    const { page } = t;
    const kept = () => page.evaluate((key) => localStorage.getItem(key), KEY);
    const rolling = () => t.until(() => window.orvelka.shell.studio.part > 0);
    await page.evaluate((frames) => {
      const { shell } = window.orvelka;
      const play = shell.play.bind(shell);
      shell.play = (cfg) => play({ ...cfg, setup: { ...cfg.setup, frames } });
    }, BOUT);
    await t.press("KeyZ");
    await t.muster("tag");
    await t.choose("go");
    await t.inMatch("battle");
    while (!(await t.on())) await t.drive(60);
    await t.choose("film");
    await t.arrive("film");
    await t.fits("動画");
    const before = await kept();

    await t.choose("view:0");
    await rolling();
    await t.setHidden(true);
    await t.until(() => {
      const { part } = window.orvelka.shell.studio;
      return part > 0.02 && document.title === `${Math.floor(part * 100)}% ORVELKA`;
    });
    await t.setHidden(false);
    await t.fits("録画中");
    await t.press("Escape");
    await t.expect("film", "録っている間に戻る");
    await t.choose("stop");
    await t.drive(2);
    must(
      (await t.row())!.id === "view:0" &&
        (await page.evaluate(
          () => !window.orvelka.shell.studio.busy && !document.querySelector("iframe"),
        )),
      "録画をやめられない",
    );

    const { name, bytes } = await fileFrom(page, () => t.choose("view:1"), 720000);
    await t.drive(2);
    must((await t.said())!.includes("書き出した"), `知らせが「${await t.said()}」`);
    must((await kept()) === before, "録画が、遊ぶ人の設定を書き換えた");
    const film = new Input({ formats: ALL_FORMATS, source: new BufferSource(bytes) });
    const [picture, voice] = await Promise.all([
      film.getPrimaryVideoTrack(),
      film.getPrimaryAudioTrack(),
    ]);
    const [size, shots, heard, length] = await Promise.all([
      Promise.all([picture!.getDisplayWidth(), picture!.getDisplayHeight()]),
      picture!.computePacketStats(),
      voice!.computePacketStats(),
      voice!.computeDuration(),
    ]);
    must(
      /^orvelka-\d{8}-\d{4}\.mp4$/.test(name) &&
        size.join("x") === "1920x1080" &&
        shots.packetCount > BOUT + 300 &&
        Math.abs(shots.averagePacketRate - 60) < 0.1 &&
        Math.abs(shots.packetCount / 60 - length) < 0.1 &&
        heard.averageBitrate > 50_000,
      `${name} ${size.join("x")} ${JSON.stringify(shots)} 音 ${length}秒 ${JSON.stringify(heard)}`,
    );
    const again = await fileFrom(page, () => t.choose("view:1"));
    must(again.bytes.equals(bytes), "録ってある動画を、もう一度保存できない");
    await t.press("Escape");
    await t.expect("result", "動画の画面から戻る");
    return `試合の結果から、途中でやめ、相方の視点で録り直して${shots.packetCount}コマの mp4 を保存。音も同じ長さで入る`;
  },

  async watch(opened) {
    const t = await begin(opened, { size: [844, 390], context: { hasTouch: true } });
    const { page } = t;
    const tap = async (label: string) => {
      await page.touchscreen.tap(422, 150);
      await t.drive(2);
      await page.evaluate(() => {
        for (const a of document.getAnimations()) a.finish();
      });
      const [x, y] = await page.evaluate((l) => {
        const { left, top, width, height } = [...document.querySelectorAll(".booth.open span")]
          .find((e) => e.textContent.includes(l))!
          .getBoundingClientRect();
        return [left + width / 2, top + height / 2] as const;
      }, label);
      await page.touchscreen.tap(x, y);
      await t.drive(2);
    };
    const seen = () =>
      page.evaluate(() => {
        const {
          auto,
          speed,
          paused,
          huds: [h],
          view,
          world,
          cfg,
        } = window.orvelka.match!;
        return {
          auto,
          speed,
          paused,
          slot: h!.slot,
          same: view.viewers[0]!.slot === h!.slot,
          frame: world.frame,
          crew: cfg.setup.slots.map((s) => s!.machine).join(),
        };
      });
    await t.press("KeyZ");
    await t.muster("watch");
    await t.choose("go");
    await t.inMatch("battle");
    must(
      (await page.evaluate(() => window.orvelka.match!.cfg.humans.length)) === 0,
      "人が乗っている",
    );
    const views: (string | number)[] = [];
    for (let k = 0; k < 5; k++) {
      await tap("視点");
      const { auto, slot, same } = await seen();
      must(same, "画面の表示とカメラが別の機体を見ている");
      views.push(auto ? "自動" : slot);
    }
    must(views.join() === "0,1,2,3,自動", `視点が ${views} と替わる`);
    await tap("速さ");
    must((await seen()).speed === 2, "速くならない");
    await tap("止める");
    const { frame } = await seen();
    await t.drive(20);
    must((await seen()).paused && (await seen()).frame === frame, "止まらない");
    await tap("1コマ");
    must((await seen()).frame === frame + 1, "1コマ進まない");
    await tap("再開");
    await t.drive(300);
    must(
      await page.evaluate(
        () =>
          !document.querySelector(".booth.open") &&
          document.documentElement.classList.contains("playing"),
      ),
      "操作の帯が消えない",
    );
    await tap("メニュー");
    await t.expect("pause", "帯のメニュー");
    await t.press("Escape");
    const over = async () => {
      for (let k = 0; k < 60 && !(await t.on()); k++) await t.drive(600);
      await t.expect("result", "試合が終わる");
      return (await t.row())!.value;
    };
    must(/^\d+$/.test(await over()), "次の試合までの秒が出ない");
    const { crew } = await seen();
    await t.drive(740);
    await t.inMatch("battle");
    const next = await seen();
    must(next.crew !== crew && next.auto, `次の試合が ${next.crew}、前の試合が ${crew}`);
    await over();
    await t.press("ArrowDown", "ArrowUp");
    must((await t.row())!.value === "", "操作しても秒が進む");
    await t.drive(900);
    await t.expect("result", "選んでいる間に次の試合が始まった");
    await t.choose("home");
    await t.arrive("home");
    must(
      (await page.evaluate(() => window.orvelka.save.replays.length)) === 0,
      "見ただけの試合がリプレイに残る",
    );
    return `視点 ${views}、速さ、停止、コマ送り、メニューをタップで。${crew} の次に ${next.crew}`;
  },

  endless: async (opened) =>
    endless(await begin(opened, { init: COUNT, query: "?manual&short&seed=11&warp=30" }), textOf),

  async log(opened) {
    const past = {
      name: "前の版",
      at: 7,
      setup: {
        stage: 0,
        seed: 1,
        slots: [{ machine: 0, burst: 0 }, null, { machine: 1, burst: 0 }, null],
      },
      words: packWords([
        [5, 21],
        [5, 5],
        [5, 5],
        [5, 5],
      ]),
      frames: 2,
      hash: 1,
      winner: 0,
      seat: 0,
      rev: 1,
      kept: true,
    };
    const t = await begin(opened, {
      init: [
        PADS,
        `localStorage.getItem("${KEY}") ?? localStorage.setItem("${KEY}", '${JSON.stringify({ replays: [past] })}')`,
      ],
    });
    const hands = async (n: number, ...keys: string[]) => {
      for (const k of keys) await t.page.keyboard.down(k);
      await t.drive(n);
      for (const k of keys) await t.page.keyboard.up(k);
      await t.drive(2);
    };
    const quit = async () => {
      await t.press("Escape");
      await t.choose("quit");
      await t.arrive("home");
    };
    await t.press("KeyZ");
    await t.until(() => window.orvelka.shell.logbook.count === 1);
    await t.muster("solo");
    await t.choose("go");
    await t.inMatch("battle");
    await hands(90, "KeyD", "Space");
    await t.press("KeyM");
    must(
      await t.page.evaluate(() =>
        window.orvelka.match!.huds[0]!.hints.some((h) => h.text.includes("印")),
      ),
      "印を付けたことが見えない",
    );
    await t.drive(60);
    must(
      await t.page.evaluate(() => !window.orvelka.match!.huds[0]!.hints.length),
      "印の知らせが消えない",
    );
    await t.page.evaluate(() => window.padOn(0));
    await t.tap(0, 11);
    await hands(60, "KeyJ");
    await quit();
    await t.muster("training");
    await t.choose("go");
    await t.inMatch("training");
    await hands(70, "KeyW", "KeyJ");
    await t.press("KeyT");
    await hands(40, "KeyA");
    await t.press("Escape");
    await t.choose("dummy:walk");
    await t.press("Escape");
    await hands(200, "KeyK");
    await quit();
    await t.until(() => window.orvelka.shell.logbook.count === 3);
    await t.muster("solo");
    await t.choose("go");
    await t.inMatch("battle");
    await hands(700, "KeyA");
    const frame = await t.page.evaluate(() => window.orvelka.match!.world.frame);
    t.page.on("dialog", (d) => d.accept());
    await Promise.all([t.page.waitForEvent("close"), t.page.close({ runBeforeUnload: true })]);
    const next = await begin(opened, { beside: t });
    await next.press("KeyZ");
    await next.choose("replays");
    await next.until(() => window.orvelka.shell.logbook.count === 4);
    await next.drive(2);
    const text = await textOf(next.page, () => next.choose("log"));
    const [old, given, training, solo, ...more] = JSON.parse(text) as [
      SavedReplay,
      LogEntry,
      LogEntry,
      LogEntry,
      ...unknown[],
    ];
    must(
      !more.length &&
        old.name === past.name &&
        given.mode === "solo" &&
        training.mode === "training" &&
        solo.mode === "solo",
      `中身が違う ${text.slice(0, 300)}`,
    );
    must(
      given.marks.length === 2 && !given.over && given.own.join() === "0",
      `途中でやめた試合の記録が違う ${JSON.stringify({ ...given, words: "" })}`,
    );
    must(
      training.turns.map((n) => Object.keys(n).at(-1)).join() === "options,reset,options",
      `トレーニングの記録が違う ${JSON.stringify(training.turns)}`,
    );
    must(
      solo.frames === frame,
      `タブを閉じた試合が ${frame}コマのうち ${solo.frames}コマしか残っていない`,
    );
    for (const e of [given, training, solo])
      must(!(await differs(e)), `${e.mode} を再計算すると違う結果になる`);
    const shut = await begin(opened, {
      init: `IDBFactory.prototype.open = () => { throw new DOMException("no", "InvalidStateError"); }`,
    });
    await shut.press("KeyZ");
    await shut.muster("solo");
    await shut.choose("go");
    await shut.inMatch("battle");
    await shut.drive(700);
    await shut.press("Escape");
    await shut.choose("quit");
    await shut.arrive("home");
    await shut.choose("replays");
    await shut.pick("log");
    must((await shut.row())!.off.includes("記録できない"), "記録できないことが分からない");
    return `前の版のリプレイ、途中でやめた試合と印2つ、位置を戻して設定を変えたトレーニング、${frame}コマでタブを閉じた試合を書き出し(${(text.length / 1024).toFixed(1)}KB)、同じ結果に再計算。記録できないブラウザでも遊べる`;
  },

  async interrupt(opened) {
    const t = await begin(opened, { init: PADS });
    const { page } = t;
    await t.press("KeyZ");
    await t.muster("tag");
    await t.choose("go");
    await t.inMatch("battle");
    const why = () =>
      page.evaluate(() => document.querySelector(".pause .told")?.textContent ?? "");
    const paused = async (what: string, word = "") => {
      await t.drive(2);
      await t.expect("pause", what);
      must((await why()) === word, `${what}: 理由が「${await why()}」`);
      const at = await page.evaluate(() => window.orvelka.match!.world.frame);
      await t.drive(20);
      must(
        (await page.evaluate(() => window.orvelka.match!.world.frame)) === at,
        `${what}: 止まっていない`,
      );
      await t.press("Escape");
      must((await t.on()) === null, `${what}: 続けられない`);
      await t.drive(4);
    };
    await page.evaluate(() => dispatchEvent(new Event("blur")));
    await paused("別の窓へ移る");
    await t.setHidden(true);
    await t.setHidden(false);
    await paused("タブを隠す");
    await page.evaluate(() => document.dispatchEvent(new Event("fullscreenchange")));
    await paused("全画面を抜ける");
    await page.goBack().catch(() => undefined);
    await paused("ブラウザの戻る");
    await page.evaluate(() => window.padOn(0));
    await t.tap(0, 2);
    await page.evaluate(() => window.padOff(0));
    await paused("パッドが抜ける", "パッド 1の接続が切れた");
    await t.press("Escape");
    await page.setViewportSize({ width: 900, height: 700 });
    await page.evaluate(() => window.orvelka.drive(1));
    must(
      await page.evaluate(() =>
        [...document.querySelectorAll("canvas")].every(
          (c) => c.style.width === "900px" && c.style.height === "700px",
        ),
      ),
      "止めている間に窓を変えると絵が合わない",
    );
    await t.press("Enter");
    const words = await page.evaluate(() => {
      window.orvelka.drive(1, false);
      return window.orvelka.match!.tracks[0]!.at(-1);
    });
    must(words === 5, `再開の決定が攻撃になった ${words}`);
    await t.press("Escape");
    await t.choose("settings");
    await t.expect("settings", "試合中に設定を開く");
    await t.press("Escape");
    await t.pick("quit");
    await t.press("Enter", "Enter");
    await t.expect("pause", "連打で試合を捨てた");
    await t.drive(24);
    await t.press("Enter");
    await t.arrive("home");
    return "窓、タブ、全画面、ブラウザの戻る、パッド、止めている間の窓の大きさ、連打での中断";
  },

  async pair(opened) {
    const t = await begin(opened, { init: PADS });
    const { page } = t;
    await t.press("KeyZ");
    await t.muster("pair");
    const hands = () =>
      page.evaluate(() =>
        window.orvelka
          .sheet!.spec!.rows.filter((r) => r.id.startsWith("hand:"))
          .map((r) => r.label)
          .join("、"),
      );
    const go = async () => {
      await t.pick("go");
      return t.row();
    };
    must((await hands()) === "WASD、矢印とテンキー", `初めの割り当てが ${await hands()}`);
    await t.pick("hand:mate");
    await t.press("ArrowLeft");
    must(
      (await hands()) === "矢印とテンキー、WASD",
      `同じものを選んでも入れ替わらず ${await hands()}`,
    );
    await t.press("ArrowLeft");
    must((await hands()) === "矢印とテンキー、パッド 2", `一周せず ${await hands()}`);
    must((await page.locator(".pad.off").count()) === 1, "つながっていないことが見えない");
    must((await go())!.off.includes("パッド 2"), "つながっていないパッドで始められる");
    await t.press("Enter");
    await t.expect("setup", "つながっていないのに始まった");
    must((await t.said()).includes("パッド 2"), "始められない理由が出ない");
    await page.evaluate(() => (window.padOn(0), window.padOn(1)));
    await t.tap(0, 5);
    await t.tap(1, 5);
    must(
      (await hands()) === "矢印とテンキー、パッド 2" && !(await go())!.off,
      `つないでも始められない ${await hands()}`,
    );
    await page.evaluate(() => window.padOff(1));
    await t.drive(2);
    must((await go())!.off !== "", "編成の途中で抜いても始められる");
    await page.evaluate(() => window.padOn(1));
    await t.tap(1, 5);
    await t.choose("go");
    await t.inMatch("battle");
    const words = async () => {
      await t.drive(3);
      return page.evaluate(() => [0, 1].map((k) => window.orvelka.match!.tracks[k]!.at(-1)));
    };
    await page.keyboard.down("ArrowUp");
    must((await words()).join() === "9,5", `1P のキーが ${await words()}`);
    await page.keyboard.up("ArrowUp");
    await page.evaluate(() => window.padPress(1, 13, true));
    must((await words()).join() === "5,1", `2P のパッドが ${await words()}`);
    await page.evaluate(() => window.padPress(1, 13, false));
    await page.evaluate(() => window.padPress(0, 13, true));
    must((await words()).join() === "5,5", `使わないパッドが ${await words()}`);
    const felt = await page.evaluate(() => {
      const { match } = window.orvelka;
      const [me, mate] = match!.cfg.humans.map((h) => h.slot);
      window.felt.length = 0;
      for (const a of [me!, mate!])
        match!.hear({
          ...match!.world,
          events: [{ t: "kill", a, b: -1, x: 0, y: 0, z: 0, v: 0, s: "" }],
        });
      return window.felt.map(([i]) => i);
    });
    must(felt.join() === "1", `2P のパッドだけが震えるはずが ${felt}`);
    await page.evaluate(() => window.padOff(1));
    await t.drive(2);
    await t.expect("pause", "片方のパッドが抜けても止まらない");
    const why = await page.evaluate(() => document.querySelector(".pause .told")?.textContent);
    must(why === "パッド 2の接続が切れた", `理由が「${why}」`);
    return "操作の入れ替え、つながっていないパッド、抜き差し、二人の入力と振動が混ざらない";
  },

  async lots(opened) {
    const t = await begin(opened);
    const { page } = t;
    const slot = () =>
      page.evaluate(() => window.orvelka.match!.cfg.setup.slots.map((s) => s!.machine));
    const finish = async () => {
      for (let i = 0; i < 30 && !(await t.on()); i++) await t.drive(600);
      await t.drive(60);
    };
    await t.press("KeyZ");
    await t.muster("tag");
    for (const seat of ["me", "mate", "foeA", "foeB"]) {
      await t.choose(`slot:${seat}`);
      await t.choose("machine:-1");
    }
    must(
      (await page.locator(".slot .any").count()) === 4 &&
        !(await page.locator(".slot img").count()),
      "選ぶ前に機体が見える",
    );
    await t.choose("go");
    await t.inMatch("battle");
    const first = await slot();
    must(new Set(first).size === 4 && first.every((m) => m >= 0), `4機が重なる ${first}`);
    await finish();
    must((await t.row())!.id === "anew", `結果の先頭が ${(await t.row())!.id}`);
    await t.press("Enter");
    await t.arrive("setup");
    must((await t.row())!.id === "go", "引き直したあと、出撃を選んでいない");
    await t.press("Enter");
    await t.inMatch("battle");
    const second = await slot();
    must(
      second.every((m, i) => m !== first[i]) && new Set(second).size === 4,
      `引き直した組が ${first} から ${second}`,
    );
    await t.press("Escape");
    await t.choose("setup");
    await t.arrive("setup");
    await t.reload();
    await t.press("KeyZ");
    await t.muster("tag");
    must((await page.locator(".slot .any").count()) === 4, "読み直すとランダムの枠が消える");
    return `4機とも伏せたまま選び、${first} で始まり、再戦で ${second} に替わる`;
  },

  async mash(opened) {
    const t = await begin(opened, { init: PADS, size: [640, 360] });
    const { page } = t;
    const seen = new Set<string>();
    const keys = [
      "ArrowDown",
      "ArrowDown",
      "ArrowDown",
      "ArrowUp",
      "ArrowLeft",
      "ArrowRight",
      "ArrowRight",
      "Enter",
      "Enter",
      "Enter",
      "Escape",
      "Space",
      "KeyJ",
      "KeyK",
      "Tab",
      "KeyT",
      "KeyR",
      "KeyL",
      "KeyG",
      "Backspace",
    ];
    let n = 5;
    const random = () =>
      ((n = (Math.imul(n ^ (n >>> 15), 0x2c1b3c6d) + 0x297a2d39) | 0) >>> 0) / 2 ** 32;
    await page.evaluate(() => {
      window.orvelka.shell.wipe = () => undefined;
      window.orvelka.shell.desk.fullscreen = () => undefined;
      window.orvelka.shell.desk.pickFile = (done) => done("{}");
      window.orvelka.shell.desk.download = () => undefined;
    });
    const t0 = Date.now();
    let steps = 0;
    while (steps < 800 && (seen.size < 8 || Date.now() - t0 < 120000)) {
      const list = Array.from({ length: 40 }, (): [code: string, much: number, hold?: boolean] =>
        random() < 0.4
          ? ["row", random()]
          : [
              keys[Math.floor(random() * keys.length)]!,
              1 + Math.floor(random() * 9),
              random() < 0.2,
            ],
      );
      const out = await page.evaluate(async (todo) => {
        const { drive } = window.orvelka;
        const tap = (code: string, frames: number) => {
          dispatchEvent(new KeyboardEvent("keydown", { code }));
          drive(frames, false);
          dispatchEvent(new KeyboardEvent("keyup", { code }));
          drive(1, false);
        };
        const pages: string[] = [];
        for (const [code, much, hold] of todo) {
          const rows = window.orvelka.sheet?.spec!.rows.length ?? 0;
          if (code !== "row") tap(code, hold ? much * 6 : much);
          else if (rows) {
            const to = Math.floor(much * rows);
            for (let k = 0; k < rows && window.orvelka.sheet?.at !== to; k++) tap("ArrowDown", 1);
            tap("Enter", 1);
          }
          if (["battle", "course"].includes(window.orvelka.mode) && !window.orvelka.sheet)
            drive(400, false);
          await new Promise((r) => setTimeout(r));
          window.blind = document.querySelector(".load") ? (window.blind ?? 0) + 1 : 0;
          while (window.blind > 3 && document.querySelector(".load"))
            await new Promise((r) => setTimeout(r, 20));
          pages.push(window.orvelka.shell.menu.page ?? window.orvelka.mode);
          if (document.querySelector(".fatal")) return ["fatal"];
        }
        return pages;
      }, list);
      for (const p of out) seen.add(p);
      steps += list.length;
      must(!seen.has("fatal") && !t.errors.length, `${steps}回目あたりで止まった`);
    }
    for (
      let k = 0;
      k < 30 && (await page.evaluate(() => window.orvelka.shell.menu.page)) !== "title";
      k++
    ) {
      await t.until(() => !document.querySelector(".load"));
      if (await page.evaluate(() => ["pause", "drilled"].includes(window.orvelka.shell.menu.page!)))
        await t.choose(
          await page.evaluate(() => {
            const { rows } = window.orvelka.sheet!.spec!;
            return (rows.find((r) => r.id === "quit") ?? rows.at(-1)!).id;
          }),
        );
      else await t.press("Escape");
      await t.drive(24);
    }
    must(
      (await page.evaluate(() => window.orvelka.shell.menu.page)) === "title",
      "題名まで戻れない",
    );
    must(seen.size > 7, `${seen.size}種の画面にしか届かない`);
    return `${steps}回押して${seen.size}種の画面(${[...seen].join(" ")})を通り、題名まで戻れた`;
  },

  async ready(opened) {
    const t = await begin(opened, { init: LATE, size: [320, 180] });
    const { page } = t;
    const clean = async (where: string) => {
      const list = await page.evaluate(() => window.late.splice(0));
      must(
        !list.length,
        `${where}で、幕が消えたあとに描画の準備が${list.length}回走る ${list.slice(0, 4).join("、")}`,
      );
    };
    const fight = async (
      slots: readonly number[],
      stage: number,
      humans: MatchConfig["humans"] = [],
    ) => {
      const cfg: MatchConfig = {
        setup: {
          stage,
          seed: 5,
          slots: slots.map((machine, i) => ({ machine, burst: (i % 3) as BurstId })),
        },
        humans,
        levels: [4, 4, 4, 4],
        mode: "battle",
      };
      await page.evaluate((c) => window.orvelka.shell.play(c), cfg);
      await t.until(() => window.orvelka.match && !document.querySelector(".load"));
      return page.evaluate(async () => {
        const { drive, match } = window.orvelka;
        window.blank = true;
        for (let i = 0; i < 400 && !match!.ended; i++) {
          for (const { pipe } of match!.view.viewers) pipe.scale = i % 40 < 20 ? 1 : 0.7;
          drive(8);
          if (i % 10 === 9) await new Promise((r) => setTimeout(r));
        }
        window.blank = false;
        return match!.world.frame;
      });
    };
    await t.shown();
    await clean("題名");
    await t.press("KeyZ");
    const flip = async (list: readonly number[]) => {
      for (const machine of list) {
        await page.evaluate((i) => window.orvelka.shell.show(i), machine);
        await t.shown();
      }
    };
    await flip(EVERYONE);
    await clean("機体の見比べ");
    await page.evaluate(() => (window.orvelka.shell.room!.frame = () => undefined));
    await flip(EVERYONE.slice(0, 3));
    await page.evaluate(() => Reflect.deleteProperty(window.orvelka.shell.room!, "frame"));
    await flip(EVERYONE.slice(3, 4));
    await clean("描く間もなく送った機体の見比べ");
    const frames: number[] = [];
    for (let i = 0; i < EVERYONE.length; i += 4) {
      const four = [0, 1, 2, 3].map((k) => EVERYONE[(i + k) % EVERYONE.length]!);
      frames.push(await fight(four, (i / 4) % 3));
      await clean(`機体 ${four} の試合`);
    }
    frames.push(
      await fight(EVERYONE.slice(0, 4), 1, [
        { slot: 0, devices: ["keysA"] },
        { slot: 2, devices: ["keysB"] },
      ]),
    );
    await clean("フタリの試合");
    await page.evaluate(async () => {
      const { shell, drive } = window.orvelka;
      shell.leave("home");
      await shell.room!.ready;
      drive(2);
    });
    await t.shown();
    await clean("メニューへ戻った所");
    return `題名、${EVERYONE.length}機の見比べ、${frames.join("、")}フレームの試合で、幕が消えたあとの準備は無い`;
  },

  async memory(opened) {
    const t = await begin(opened, { init: COUNT, size: [480, 270] });
    const { page } = t;
    await t.press("KeyZ");
    const told: string[] = [];
    for (const kind of ["tag", "pair"] as const) {
      const held: [number, number][] = [];
      for (let i = 0; i < 3; i++) {
        await t.muster(kind);
        await t.choose("go");
        await t.inMatch("battle");
        await page.evaluate(() => window.orvelka.drive(2));
        await t.press("Escape");
        await t.choose("quit");
        await t.arrive("home");
        await t.until(() => window.orvelka.shell.room?.stocked);
        held.push(await holding(page));
      }
      told.push(`${kind} ${levelled(held, `${kind}の試合の`)}`);
    }
    return `3往復ずつして画像とバッファが ${told.join("、")}`;
  },

  async backdrop(opened) {
    const t = await begin(opened, { init: COUNT, size: [480, 270], cold: true });
    const { page } = t;
    const cdp = await t.ctx.newCDPSession(page);
    await cdp.send("Performance.enable");
    const worked = async () =>
      (await cdp.send("Performance.getMetrics")).metrics.find((m) => m.name === "ThreadTime")!
        .value;
    const reach = (n: number) =>
      t.until(
        (k) =>
          window.orvelka.shell.room?.stage === k &&
          window.orvelka.shell.room.lit &&
          !window.orvelka.shell.room.work,
        n,
      );
    const stand = (n: number) =>
      page.evaluate((k) => {
        window.orvelka.shell.stand(k);
        window.orvelka.drive(2, false);
      }, n);
    const spent: [number[], number[], number[]] = [[], [], []];
    const move = async (n: 0 | 1 | 2) => {
      const from = await worked();
      await stand(n);
      await reach(n);
      spent[n].push((await worked()) - from);
    };
    await t.press("KeyZ");
    await reach(0);
    await move(1);
    const held: [number, number][] = [];
    for (let lap = 0; lap < 3; lap++) {
      await move(2);
      await move(0);
      await move(1);
      await t.until(() => window.orvelka.shell.room?.stocked);
      await page.evaluate(() => window.orvelka.drive(2));
      held.push(await holding(page));
    }
    const kept = levelled(held, "背景を替える");
    for (const list of spent.slice(1))
      must(
        list[0]! < list.at(-1)! * 4,
        `初めてのステージに替えると、画面を動かす側の計算が ${list.map((v) => v.toFixed(2)).join("、")}秒かかる`,
      );
    await t.muster("solo");
    await t.pick("stage");
    await t.press("ArrowRight", "ArrowRight");
    must(
      (await page.evaluate(() => window.orvelka.shell.form.stage)) === 2,
      "左右でステージが替わらない",
    );
    await t.choose("go");
    await t.inMatch("battle");
    must(
      (await page.evaluate(() => window.orvelka.match!.world.stage.id)) === "whalefall",
      "選んだステージで始まらない",
    );
    await t.press("Escape");
    await t.choose("quit");
    await t.arrive("home");
    await reach(2);
    return `替えるときの計算は ${spent.map((l) => l.map((v) => v.toFixed(1)).join("、")).join(" / ")}秒、3周しても画像とバッファは ${kept}`;
  },

  async live(opened) {
    const t = await open(browser, { query: "?short&seed=11", size: [480, 270] });
    opened.push(t);
    const { page } = t;
    const on = () => page.evaluate(() => window.orvelka.shell.menu.page);
    must((await on()) === "title" && !(await page.locator("#boot").count()), "題名が出ない");
    await page.evaluate(() => (location.hash = "room"));
    await page.waitForTimeout(200);
    must(
      page.url().endsWith("#room") && (await on()) === "title",
      "URL の # を変えると、前のページへ戻ってしまう",
    );
    await page.keyboard.press("KeyZ");
    await t.until(() => window.orvelka.shell.menu.page === "home");
    await page.keyboard.down("ArrowDown");
    const lowest = () =>
      window.orvelka.shell.menu.spec!.lines!().at(-1)!.includes(window.orvelka.shell.menu.row!.id);
    await t.until(lowest);
    await page.waitForTimeout(600);
    must(await page.evaluate(lowest), "押し続けると端を越えて回る");
    await page.keyboard.up("ArrowDown");
    await page.goBack();
    await t.until(() => window.orvelka.shell.menu.page === "title");
    await page.keyboard.press("KeyZ");
    await t.until(() => window.orvelka.shell.menu.page === "home");
    await t.reload();
    await t.until(() => window.orvelka.shell.menu.page === "title");
    await page.goBack();
    await page.waitForURL("about:blank", { timeout: 240000 });
    return "起動、押し続け、ブラウザの戻る(題名からは1回でページを出る)";
  },

  async code(opened) {
    const t = await begin(opened, {
      init: PADS,
      context: { permissions: ["clipboard-read", "clipboard-write"] },
    });
    const { page } = t;
    const code = () => page.evaluate(() => window.code);
    const type = async (text: Iterable<string>) => {
      for (const c of text) await page.keyboard.press(c);
      await t.drive(2);
    };
    await t.press("KeyZ");
    await page.evaluate(() => {
      const code = (window.code = { text: "", sent: "" });
      window.orvelka.shell.menu.open({
        id: "room",
        make: () => ({
          title: "部屋",
          rows: [
            { id: "make", label: "部屋を作る", act: () => undefined },
            {
              id: "code",
              label: "部屋のコード",
              entry: {
                at: () => code.text,
                set: (v) => (code.text = v),
                size: 6,
                letters: "23456789ABCDEFGHJKLMNPQRSTUVWXYZ",
              },
              act: () => (code.sent = code.text),
            },
          ],
        }),
      });
    });
    await t.drive(2);
    await t.choose("code");
    await type("kw7js");
    must(
      (await code()).text === "KW7JS" && (await t.row())!.id === "code",
      `打った文字が ${JSON.stringify(await code())}`,
    );
    await type(["Backspace", "Backspace"]);
    await t.press("Enter");
    must((await code()).sent === "KW7", "Enter で決まらない");
    await page.evaluate(() => window.padOn(0));
    for (const b of [0, 12, 12, 15, 13, 0]) await t.tap(0, b);
    must((await code()).sent === "KW73Z", `パッドで打つと ${JSON.stringify(await code())}`);
    await t.press("ArrowUp");
    await page.evaluate(() => navigator.clipboard.writeText(" abcd-23 "));
    await page.keyboard.press("Control+V");
    await t.drive(2);
    must(
      (await code()).text === "ABCD23" && (await page.locator(".code .on").count()) === 1,
      `貼ると ${JSON.stringify(await code())}`,
    );
    await t.press("Escape");
    must((await code()).text === "KW73Z", "貼ったあと元に戻せない");
    return "キーボード、パッド、貼り付けで打つ";
  },

  async name(opened) {
    const t = await begin(opened, { init: PADS });
    const { page } = t;
    const cdp = await t.ctx.newCDPSession(page);
    const name = () => page.evaluate(() => window.orvelka.save.online.name);
    const field = () =>
      page.evaluate(() => {
        const e = document.querySelector("input");
        return (
          e &&
          ([
            e.value,
            e === document.activeElement,
            e.value.slice(e.selectionStart!, e.selectionEnd!),
          ] as const)
        );
      });
    const convert = async (kana: string, kanji: string) => {
      await cdp.send("Input.imeSetComposition", {
        text: kana,
        selectionStart: kana.length,
        selectionEnd: kana.length,
      });
      for (const key of ["Enter", "Escape"]) {
        await cdp.send("Input.dispatchKeyEvent", {
          type: "rawKeyDown",
          key,
          code: key,
          windowsVirtualKeyCode: 229,
        });
        await t.drive(2);
        await cdp.send("Input.dispatchKeyEvent", { type: "keyUp", key, code: key });
      }
      must((await field())?.[0].endsWith(kana), "変換を決める Enter か、やめる Esc で欄が閉じた");
      await cdp.send("Input.insertText", { text: kanji });
      await t.drive(2);
    };
    await t.press("KeyZ");
    await t.choose("online");
    await t.choose("name");
    must((await field())?.[1], "欄に入っても、打てる状態にならない");
    await convert("みなみ", "南");
    await page.keyboard.type("Kaze");
    await t.drive(2);
    must((await name()) === "南Kaze", `変換と直接の入力で ${await name()}`);
    await convert("しおのはらから", "塩の原から");
    must(
      (await name()) === "南Kaze塩の原" && (await field())![0] === "南Kaze塩の原",
      `8文字で切ると ${await name()}`,
    );
    await t.press("Escape");
    must((await name()) === "" && (await field()) === null, "Esc で打つ前に戻らない");
    await t.press("Enter");
    await convert("しお", "塩");
    await page.locator("input.field").click();
    await t.drive(2);
    must((await field())?.[1], "欄をクリックすると閉じる");
    await page.evaluate(() => window.padOn(0));
    for (const b of [12, 15, 12, 12]) await t.tap(0, b);
    must(
      (await name()) === "塩アイ" && (await field())![2] === "イ",
      `パッドで足すと ${await name()} ${await field()}`,
    );
    must(
      !(await page.locator('[data-key="back"]').innerText()).includes("Esc"),
      "パッドの案内にならない",
    );
    await t.tap(0, 0);
    must((await field()) === null && (await t.row())!.id === "name", "パッドの決めるで閉じない");
    await t.press("ArrowDown", "ArrowUp", "Enter", "Enter");
    must((await name()) === "塩アイ", `開いて閉じただけで ${await name()}`);
    return "日本語の変換、直接、パッドで名前を打つ";
  },

  async slow(opened) {
    const { promise: gate, resolve: arrive } = Promise.withResolvers<void>();
    const { promise: sortie, resolve: depart } = Promise.withResolvers<void>();
    let late = 0;
    const t = await begin(opened, {
      route: [
        MECH,
        async (r) => {
          const name = r.request().url();
          if (/\/bollard(-[^/.]+)?\.bin$/.test(name)) await gate;
          if (name.includes(".fine"))
            await sortie.then(() => new Promise((done) => setTimeout(done, 700 * ++late)));
          await r.continue();
        },
      ],
    });
    const { page } = t;
    const stands = () => page.evaluate(() => window.orvelka.shell.room!.machine);
    await t.press("KeyZ");
    await t.muster("tag");
    await t.choose("machine:2");
    await t.press("Escape", "Escape");
    await t.expect("home", "機体を決めて戻る");
    must((await stands()) !== 2, "選んだ機体がもう届いている");
    await t.until(() => window.orvelka.shell.room!.machine === null);
    await page.waitForTimeout(300);
    must((await stands()) === null, `届くのを待つ間、違う機体(${await stands()})が立っている`);
    arrive();
    await t.until(() => window.orvelka.shell.room!.machine === 2);
    await t.muster("tag");
    await page.evaluate(() => {
      window.bar = [];
      new MutationObserver(() => {
        const v = parseFloat(
          document.querySelector<HTMLElement>(".load .bar")?.style.getPropertyValue("--v") ?? "",
        );
        if (v >= 0 && window.bar.at(-1) !== v) window.bar.push(v);
      }).observe(document.body, {
        subtree: true,
        childList: true,
        attributes: true,
        attributeFilter: ["style"],
      });
    });
    await t.choose("go");
    depart();
    await t.inMatch("battle");
    const bar = await page.evaluate(() => window.bar);
    must(
      bar.length >= 6 && bar.every((v, i) => !i || v > bar[i - 1]!) && bar.at(-1)! > 99.9,
      `読み込みの棒の進みが ${bar.map(Math.round)}`,
    );
    await t.press("Escape");
    await t.choose("quit");
    await t.arrive("home");
    await t.choose("settings");
    await t.turnTo("video", "bench");
    await t.press("Enter");
    await t.until(() => window.orvelka.mode === "bench" && !document.querySelector(".load"));
    await page.goBack().catch(() => undefined);
    await t.arrive("settings");
    must((await t.row())!.id === "bench", "計測をやめると、違う行へ戻る");
    return `届くまでステージだけを見せ、読み込みの棒は${bar.length}段で進む。計測はブラウザの戻るでもやめられる`;
  },
  async lost(opened) {
    const t = await begin(opened, { route: [/\.fine(-[^/.]+)?\.bin$/, (r) => r.abort()] });
    await t.press("KeyZ");
    await t.muster("tag");
    await t.choose("go");
    await t.inMatch("battle");
    const ctx = await browser.newContext();
    const page = await ctx.newPage();
    await page.route(MECH, (r) => r.abort());
    await page.goto(URL, { waitUntil: "commit" });
    await page.locator(".fatal button").waitFor({ timeout: 240000 });
    const text = await page.locator(".fatal").textContent();
    await page.unroute(MECH);
    await page.locator(".fatal button").click();
    await page.waitForFunction(() => window.orvelka, null, { timeout: 240000 });
    await ctx.close();
    must(text!.includes("読み込めなかった"), `説明が「${text}」`);
    t.errors.splice(
      0,
      t.errors.length,
      ...t.errors.filter((e) => !e.includes("Failed to load resource")),
    );
    return "細かい形が届かなくても出撃でき、起動に要る物が届かなければ読み込み直せる";
  },

  async nogpu(opened) {
    const CURE = "アクセラレーションを有効にする";
    const { chromium } = createRequire("/")("playwright") as typeof import("playwright-core");
    const bare = await chromium.launch({
      args: ["--disable-gpu", "--disable-3d-apis", "--disable-software-rasterizer"],
    });
    const page = await bare.newPage();
    await page.goto(URL, { waitUntil: "commit" });
    await page.locator(".fatal").waitFor({ timeout: 240000 });
    const text = await page.locator(".fatal").textContent();
    await bare.close();
    must(text!.includes(CURE) && text!.includes("読み込み直す"), `対処が「${text!.slice(0, 60)}」`);
    for (const [name, query] of [
      ["WebGPU", "?manual"],
      ["WebGL2", "?manual&gl"],
    ] as const) {
      const t = await begin(opened, { query });
      await t.press("KeyZ");
      const said = await t.page.evaluate(() => document.querySelector(".notes")?.textContent ?? "");
      must(said.includes(CURE), `${name} を CPU が描いているのに、対処が「${said}」`);
    }
    return "描けないブラウザと、GPU を使えていないブラウザに、直し方を出す";
  },
};

for (const size of SIZES)
  scenes[`layout${size.join("x")}`] = async (opened) => {
    const t = await begin(opened, { size, init: PADS });
    const found = new Map<string, string[]>();
    let count = 0;
    const look = async (where: string) => {
      count++;
      for (const fault of await t.faults()) found.set(fault, [...(found.get(fault) ?? []), where]);
    };
    const walk = async (where: string) => {
      const ids = await t.page.evaluate(() => window.orvelka.sheet!.spec!.rows.map((r) => r.id));
      for (const id of ids) {
        await t.pick(id);
        await look(`${where}/${id}`);
      }
    };
    const home = async () => {
      for (let k = 0; k < 5 && (await t.on()) !== "home"; k++) await t.press("Escape");
      await t.expect("home", "入口へ戻る");
    };
    await t.press("KeyZ");
    await walk("入口");
    for (const kind of ["tag", "solo", "pair", "training", "watch", "endless"] as const) {
      await t.muster(kind);
      await walk(kind);
      if (kind === "tag") {
        await t.choose("stage");
        await walk("ステージ");
        await t.press("Escape");
        await t.pick(`machine:${EVERYONE[0]}`);
        await t.press("KeyL");
        for (const view of ["技", "コンボ"]) {
          for (const _ of EVERYONE) {
            const { title, rows } = await t.page.evaluate(() => ({
              title: window.orvelka.sheet!.spec!.title,
              rows: window.orvelka.sheet!.spec!.rows.length,
            }));
            for (let i = 0; i < rows; i++) {
              await look(`${view} ${title} ${(await t.row())!.label}`);
              await t.press("ArrowDown");
            }
            await t.press("ArrowRight");
          }
          await t.press("KeyL");
        }
      }
      await home();
    }
    await t.choose("courses");
    await walk("コース");
    await t.press("Enter");
    await walk("コースの編成");
    await home();
    await t.choose("practice");
    await walk("レッスン");
    await home();
    for (const page of ["replays", "guide", "online"]) {
      await t.choose(page);
      await walk(page);
      if (page === "guide") {
        await t.choose("tab:screen");
        await walk("guide 画面");
      }
      await home();
    }
    for (const count of [4, 60]) {
      const list = played(count, await t.page.evaluate(() => window.orvelka.REV));
      await t.page.evaluate((all) => void (window.orvelka.save.replays = all), list);
      await t.choose("replays");
      await walk(`リプレイ ${count}試合`);
      await t.pick(await t.page.evaluate(() => window.orvelka.sheet!.spec!.rows[0]!.id));
      await t.choose("film");
      await walk("動画の視点");
      await home();
    }
    await t.choose("settings");
    for (const tab of ["video", "sound", "hands", "looks", "data"]) {
      await t.choose(`tab:${tab}`);
      await walk(`設定 ${tab}`);
    }
    await t.page.evaluate(() => window.padOn(0));
    for (const device of ["keysA", "keysB", "pad0"]) {
      await t.turnTo("hands", device);
      await t.press("Enter");
      await walk(device);
      await t.press("Escape");
    }
    await home();
    await t.choose("online");
    await t.choose("make");
    await t.until(() => window.orvelka.shell.party!.stage === "in");
    const crowd = (names: readonly string[]) =>
      t.page.evaluate((list) => {
        const { room } = window.orvelka.shell.party!;
        for (const [i, name] of list.entries())
          room!.admitOrRefuse({
            k: "hello",
            id: `${name}${room!.table!.revision}`,
            hops: 0,
            rev: room!.options.rev,
            name,
            hands: [{ machine: i, burst: 0 }],
          });
      }, names);
    await walk("部屋 ひとり");
    await crowd([
      "ガギグゲゴザジズ",
      "WWWWWWWW",
      "ヴヴヴヴヴヴヴヴ",
      "カワセミ",
      "ツバメ",
      "モズ",
      "シジュウカラ",
    ]);
    await t.drive(2);
    await walk("部屋 満員");
    const told = [...found].map(
      ([fault, [first, ...more]]) =>
        `${first}${more.length ? ` ほか${more.length}か所` : ""}${fault}`,
    );
    must(!told.length, `${told.length}種類\n${told.slice(0, 60).join("\n")}`);
    return `${count}か所を点検`;
  };

const ok = await runAll(scenes, only, 2, () => undefined);
await browser.close();
process.exit(ok ? 0 : 1);
