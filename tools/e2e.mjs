import { mkdirSync, writeFileSync } from "node:fs";
import { launch } from "./browser.mjs";

const URL = process.env.URL ?? "http://localhost:5199/";
const out = process.argv[2] ?? "e2e-out";
const only = process.argv[3]?.split(",");
mkdirSync(out, { recursive: true });
const browser = await launch();
const report = [];

async function open(query = "?manual&short&seed=11") {
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
  const errors = [];
  page.on("console", (m) => m.type() === "error" && errors.push(m.text().slice(0, 300)));
  page.on("pageerror", (e) => errors.push(String(e.stack ?? e).slice(0, 400)));
  await page.goto(URL + query);
  await page.waitForFunction(() => window.orvelka, null, { timeout: 240000 });
  const drive = (n) => page.evaluate((k) => window.orvelka.drive(k, false), n);
  const press = async (...codes) => {
    for (const c of codes) {
      await page.keyboard.down(c);
      await drive(2);
      await page.keyboard.up(c);
      await drive(2);
    }
  };
  const title = () => page.evaluate(() => window.orvelka.sheet?.spec.title ?? null);
  const pick = async (label) => {
    const i = await page.evaluate((l) => window.orvelka.sheet.spec.rows.findIndex((r) => r.label.startsWith(l)), label);
    if (i < 0) throw new Error(`「${label}」が無い (${await title()})`);
    for (let k = 0; k < 40 && (await page.evaluate(() => window.orvelka.sheet.at)) !== i; k++) await press("ArrowDown");
  };
  const choose = async (label) => {
    await pick(label);
    await press("Enter");
  };
  const expect = async (want, what) => {
    const got = await title();
    if (got !== want) throw new Error(`${what}: 「${want}」のはずが「${got}」`);
  };
  const inMatch = async (mode) => {
    await page.waitForFunction((m) => window.orvelka.mode === m && !window.orvelka.sheet && window.orvelka.match && !window.orvelka.match.ended && !document.querySelector(".load"), mode, { timeout: 240000 });
    await drive(16);
  };
  const shot = async (name) => {
    await page.evaluate(() => window.orvelka.drive(1));
    await page.screenshot({ timeout: 90000, path: `${out}/${name}.png` });
  };
  const fight = async (bot, limit = 22000) => {
    let ran = 0;
    while (ran < limit && !(await title())) {
      ran += await page.evaluate((play) => {
        const o = window.orvelka;
        const key = (down, code) => dispatchEvent(new KeyboardEvent(down ? "keydown" : "keyup", { code }));
        const names = ["KeyJ", "KeyK", "Space", "KeyL", "KeyU", "KeyI", "KeyO", "KeyP", "KeyH", "Semicolon"];
        const mind = o.pilot(0, 4, 3);
        let held = new Set();
        let n = 0;
        const t0 = performance.now();
        while (n < 1200 && !o.sheet && performance.now() - t0 < 6000) {
          const next = new Set();
          if (play) {
            const w = mind.think(o.match.world);
            const [x, y] = [(w & 3) - 1, ((w >> 2) & 3) - 1];
            if (x) next.add(x > 0 ? "KeyD" : "KeyA");
            if (y) next.add(y > 0 ? "KeyW" : "KeyS");
            names.forEach((c, i) => (w >> (4 + i)) & 1 && next.add(c));
          }
          for (const c of held) if (!next.has(c)) key(false, c);
          for (const c of next) if (!held.has(c)) key(true, c);
          held = next;
          o.drive(1, false);
          n++;
        }
        for (const c of held) key(false, c);
        return n;
      }, bot);
    }
    await drive(40);
    const r = await page.evaluate(() => ({ winner: window.orvelka.match?.ended?.winner, frames: window.orvelka.match?.ended?.frames }));
    if (r.winner === undefined) throw new Error("決着しない");
    return r;
  };
  return { page, errors, drive, press, title, pick, choose, expect, inMatch, shot, fight };
}

const boot = async (t) => {
  await t.press("Enter");
  await t.expect("メニュー", "起動");
};

const scenes = {
  async solo(t) {
    await boot(t);
    await t.choose("1×1");
    await t.expect("1×1", "1対1の編成");
    await t.pick("CPU の強さ");
    await t.press("ArrowLeft", "ArrowLeft");
    await t.shot("solo-setup");
    await t.choose("シュツゲキ");
    await t.inMatch("battle");
    await t.press("Escape");
    await t.expect("ポーズ", "ポーズ");
    await t.choose("続ける");
    const a = await t.fight(true);
    const v = await t.title();
    await t.shot("solo-result");
    await t.choose("リプレイを残す");
    await t.choose("同じ組で再戦");
    await t.inMatch("battle");
    const b = await t.fight(false);
    const w = await t.title();
    await t.choose("メニューへ");
    await t.page.waitForFunction(() => window.orvelka.sheet?.spec.title === "メニュー", null, { timeout: 240000 });
    await t.choose("リプレイ");
    await t.press("Enter");
    await t.choose("見る");
    await t.inMatch("replay");
    await t.fight(false);
    const lead = await t.page.evaluate(() => window.orvelka.sheet.spec.rows[0].lead);
    if (!lead.includes("一致した")) throw new Error(lead);
    await t.choose("メニューへ");
    return `動かして${v}(${a.frames}F)、放置で${w}(${b.frames}F)、再戦、${lead}`;
  },
  async tag(t) {
    await boot(t);
    await t.choose("2×2 タッグ");
    await t.choose("シュツゲキ");
    await t.inMatch("battle");
    await t.press("KeyH", "KeyL");
    const a = await t.fight(true);
    const v = await t.title();
    await t.shot("tag-result");
    const scene = await t.page.evaluate(() => window.orvelka.sheet.spec.rows.find((r) => r.label.includes("被弾"))?.label ?? null);
    if (scene) {
      await t.choose(scene);
      await t.inMatch("replay");
      await t.fight(false, 4000);
      await t.expect(v, "場面を見て結果へ戻る");
    }
    await t.choose("編成を変える");
    await t.page.waitForFunction(() => window.orvelka.sheet?.spec.title === "2×2 タッグ");
    await t.press("Escape");
    await t.expect("メニュー", "戻る");
    return `${v}(${a.frames}F)、${scene ?? "被弾なし"}、編成へ戻る`;
  },
  async pair(t) {
    await boot(t);
    const done = [];
    for (const kind of ["協力", "対戦"]) {
      await t.choose("フタリ");
      if (kind === "対戦") {
        await t.pick("遊び方");
        await t.press("ArrowRight");
      }
      await t.shot(`pair-setup-${kind === "対戦" ? "versus" : "coop"}`);
      await t.choose("シュツゲキ");
      await t.inMatch("battle");
      await t.page.keyboard.down("KeyD");
      await t.page.keyboard.down("ArrowLeft");
      await t.drive(30);
      await t.page.keyboard.up("KeyD");
      await t.page.keyboard.up("ArrowLeft");
      const words = await t.page.evaluate(() => window.orvelka.match.tracks.map((x) => x.at(-3)));
      await t.drive(150);
      await t.shot(`pair-${kind === "対戦" ? "versus" : "coop"}`);
      const a = await t.fight(true);
      done.push(`${kind}: ${await t.title()}(${a.frames}F, 入力 ${words.join("/")})`);
      await t.shot(`pair-result-${kind === "対戦" ? "versus" : "coop"}`);
      await t.choose("メニューへ");
      await t.page.waitForFunction(() => window.orvelka.sheet?.spec.title === "メニュー", null, { timeout: 240000 });
    }
    return done.join("、");
  },
  async course(t) {
    await boot(t);
    await t.choose("コース");
    await t.expect("コース", "コース");
    await t.shot("course");
    await t.choose("アサセ");
    await t.choose("シュツゲキ");
    const log = [];
    for (let k = 0; k < 7; k++) {
      await t.inMatch("course");
      if (k === 0) await t.shot("course-leg");
      const a = await t.fight(true);
      const v = await t.title();
      log.push(`${v}(${a.frames}F)`);
      const next = await t.page.evaluate(() => window.orvelka.sheet.spec.rows[0].label);
      if (next === "コースを終える") {
        await t.choose(next);
        await t.page.waitForFunction(() => window.orvelka.sheet?.spec.title === "コース");
        log.push("制覇");
        return log.join("、");
      }
      if (k === 6) break;
      await t.choose(next);
    }
    await t.choose("メニューへ");
    return log.join("、");
  },
  async drills(t) {
    await boot(t);
    await t.choose("ケイコ");
    await t.expect("ケイコ", "一覧");
    await t.choose("ブーストダッシュ");
    await t.inMatch("training");
    for (let k = 0; k < 12 && !(await t.title()); k++) {
      await t.page.keyboard.down("KeyW");
      await t.press("Space", "Space");
      await t.drive(12);
      await t.page.keyboard.up("KeyW");
      await t.drive(k > 3 ? 60 : 40);
    }
    await t.expect("デキタ", "1つ目を終える");
    await t.shot("drill-done");
    await t.choose("次へ");
    await t.inMatch("training");
    const id = await t.page.evaluate(() => window.orvelka.match.drill.spec.id);
    await t.shot("drill");
    await t.press("Escape");
    await t.choose("ケイコの一覧へ");
    await t.page.waitForFunction(() => window.orvelka.sheet?.spec.title === "ケイコ", null, { timeout: 240000 });
    const mark = await t.page.evaluate(() => window.orvelka.sheet.spec.rows[0].value());
    if (id !== "land" || mark !== "できた") throw new Error(`${id} ${mark}`);
    return "1つ目を達成、次へ進む、印が残る";
  },
  async training(t) {
    await boot(t);
    await t.choose("トレーニング");
    await t.choose("シュツゲキ");
    await t.inMatch("training");
    for (const l of ["硬直の表示", "ブースト残量の表示", "誘導の表示", "当たり判定の表示"]) {
      await t.press("Escape");
      await t.expect("トレーニング", "メニュー", null, { timeout: 240000 });
      const on = await t.page.evaluate((x) => window.orvelka.sheet.spec.rows.find((r) => r.label === x).value(), l);
      if (on !== "表示する") {
        await t.pick(l);
        await t.press("ArrowRight");
      }
      await t.press("Escape");
      await t.drive(10);
    }
    await t.press("KeyR");
    await t.page.keyboard.down("KeyD");
    await t.drive(20);
    await t.press("KeyJ");
    await t.drive(30);
    await t.page.keyboard.up("KeyD");
    await t.press("KeyR");
    await t.drive(24);
    await t.press("KeyJ");
    await t.drive(18);
    await t.shot("training");
    const word = await t.page.evaluate(() => window.orvelka.match.tracks[2].slice(-40).filter((x) => x !== 5).length);
    if (!word) throw new Error("記録が再生されない");
    await t.press("KeyT", "Escape");
    await t.choose("やめてメニューへ");
    await t.page.waitForFunction(() => window.orvelka.sheet?.spec.title === "メニュー", null, { timeout: 240000 });
    return `表示4種、記録と再生(直近40Fのうち${word}Fに入力)、位置戻し`;
  },
  async options(t) {
    await boot(t);
    await t.drive(200);
    await t.shot("menu");
    await t.choose("アソビカタ");
    const pages = new Set();
    const count = await t.page.evaluate(() => window.orvelka.sheet.spec.rows.length - 1);
    for (let k = 0; k < count; k++) {
      pages.add(await t.page.evaluate(() => document.querySelector(".page").textContent));
      if (k === 0) await t.shot("guide");
      await t.press("ArrowDown");
    }
    if (pages.size !== count) throw new Error(`遊び方のページが${pages.size}`);
    await t.press("Escape");
    await t.choose("セッテイ");
    await t.shot("settings");
    for (const l of ["描画の細かさ", "効果音", "音楽", "画面の揺れ", "攻撃の警告音", "速さの表示"]) {
      await t.pick(l);
      await t.press("ArrowLeft");
    }
    await t.pick("画質");
    await t.press("ArrowRight");
    await t.page.waitForTimeout(500);
    await t.drive(4);
    await t.choose("キーボード 左");
    await t.pick("射撃 A");
    await t.press("Enter");
    await t.press("KeyG");
    await t.drive(20);
    const v = await t.page.evaluate(() => window.orvelka.save.bindings.keysA.shot);
    if (v !== "KeyG") throw new Error(`割り当てが ${v}`);
    await t.shot("binds");
    await t.choose("初めの配置に戻す");
    await t.press("Escape", "Escape");
    await t.expect("メニュー", "設定から戻る");
    return "設定6項目、画質の作り直し、配置変更と初期化";
  },
  async bench(t) {
    await boot(t);
    await t.choose("ケイソク");
    await t.page.waitForFunction(() => window.orvelka.mode === "bench", null, { timeout: 240000 });
    for (let k = 0; k < 60 && !(await t.title()); k++) await t.drive(10);
    await t.expect("ケイソク", "計測の結果");
    await t.shot("bench");
    const r = await t.page.evaluate(() => window.orvelkaBench);
    await t.drive(30);
    await t.choose("メニューへ");
    await t.page.waitForFunction(() => window.orvelka.sheet?.spec.title === "メニュー", null, { timeout: 240000 });
    return `結果まで表示(${r.adapter})`;
  },
};

const names = Object.keys(scenes).filter((n) => !only || only.includes(n));
const queue = [...names];
const run = async (name) => {
  const t0 = Date.now();
  const t = await open();
  let note;
  let ok = true;
  try {
    note = await scenes[name](t);
  } catch (e) {
    ok = false;
    note = String(e).slice(0, 300);
    await t.shot(`fail-${name}`).catch(() => undefined);
  }
  if (t.errors.length) ok = false;
  report.push({ name, ok, note, errors: t.errors, seconds: Math.round((Date.now() - t0) / 1000) });
  console.log(ok ? "OK" : "NG", name, `${report.at(-1).seconds}s`, note, t.errors.join("\n"));
  await t.page.close();
};
await Promise.all([0, 1].map(async () => {
  while (queue.length) await run(queue.shift());
}));
writeFileSync(`${out}/${only ? only.join("-") : "all"}.json`, JSON.stringify(report, null, 1));
await browser.close();
process.exit(report.every((r) => r.ok) ? 0 : 1);
