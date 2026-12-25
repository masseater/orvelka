import { mkdirSync, writeFileSync } from "node:fs";
import {
  launch,
  must,
  open,
  runAll,
  type Opened,
  type Scenes,
  type Tab,
} from "#/playtest/index.ts";

const out = process.argv[2] ?? "e2e-out";
const only = process.argv[3]?.split(",");
mkdirSync(out, { recursive: true });
const browser = await launch();

async function fight(
  { page, title, drive }: Tab,
  bot: boolean,
  limit = 22000,
): Promise<{ winner: number; frames: number }> {
  let ran = 0;
  while (ran < limit && !(await title())) {
    ran += await page.evaluate((play) => {
      const o = window.orvelka;
      const key = (down: boolean, code: string): boolean =>
        dispatchEvent(new KeyboardEvent(down ? "keydown" : "keyup", { code }));
      const names = ["KeyJ", "KeyK", "Space", "KeyL", "KeyU", "KeyI", "KeyO", "KeyP", "KeyH"];
      const mind = o.pilot(0, 4, 3);
      let held = new Set<string>();
      let n = 0;
      const t0 = performance.now();
      while (n < 1200 && !o.sheet && performance.now() - t0 < 6000) {
        const next = new Set<string>();
        if (play) {
          const w = mind.think(o.match!.world);
          const [x, y] = [(w & 3) - 1, ((w >> 2) & 3) - 1];
          if (x) next.add(x > 0 ? "KeyD" : "KeyA");
          if (y) next.add(y > 0 ? "KeyW" : "KeyS");
          names.forEach((c, i) => {
            if ((w >> (4 + i)) & 1) next.add(c);
          });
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
  const end = await page.evaluate(() => {
    const ended = window.orvelka.match?.ended;
    return ended ? { winner: ended.winner, frames: ended.frames } : null;
  });
  must(end, "決着しない");
  return end;
}

async function boot(opened: Opened[]) {
  const tab = await open(browser, { cold: true });
  const shot = async (name: string): Promise<void> => {
    await tab.page.evaluate(() => window.orvelka.drive(1));
    await tab.page.screenshot({ timeout: 90000, path: `${out}/${name}.png` });
  };
  const t = Object.assign(tab, {
    shot,
    fail: (name: string) => shot(`fail-${name}`),
    fight: (bot: boolean, limit?: number) => fight(tab, bot, limit),
  });
  opened.push(t);
  await t.press("Enter");
  await t.expect("メニュー", "起動");
  return t;
}

const scenes: Scenes<Awaited<ReturnType<typeof boot>>> = {
  async solo(opened) {
    const t = await boot(opened);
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
    await t.arrive("メニュー");
    await t.choose("リプレイ");
    await t.press("Enter");
    await t.choose("見る");
    await t.inMatch("replay");
    await t.fight(false);
    const odd = await t.page.evaluate(() => document.querySelector(".body .warn")?.textContent);
    if (odd) throw new Error(odd);
    await t.choose("リプレイの一覧へ");
    await t.expect("リプレイ", "一覧へ戻る");
    const kept = await t.page.evaluate(() => window.orvelka.save.replays.map((r) => r.kept).join());
    if (kept !== "false,true") throw new Error(`残した試合の印が ${kept}`);
    return `動かして${v}(${a.frames}F)、放置で${w}(${b.frames}F)、再戦、リプレイが同じ結果になる`;
  },
  async tag(opened) {
    const t = await boot(opened);
    await t.choose("2×2 タッグ");
    await t.choose("シュツゲキ");
    await t.inMatch("battle");
    await t.press("KeyH", "KeyL");
    const a = await t.fight(true);
    const v = (await t.title())!;
    await t.shot("tag-result");
    const scene = await t.page.evaluate(
      () => window.orvelka.sheet!.spec!.rows.find((r) => r.label.includes("被弾"))?.label ?? null,
    );
    if (scene) {
      await t.choose(scene);
      await t.inMatch("replay");
      await t.fight(false, 4000);
      await t.expect(v, "場面を見て結果へ戻る");
    }
    await t.choose("編成を変える");
    await t.arrive("2×2 タッグ");
    await t.press("Escape");
    await t.expect("メニュー", "戻る");
    return `${v}(${a.frames}F)、${scene ?? "被弾なし"}、編成へ戻る`;
  },
  async pair(opened) {
    const t = await boot(opened);
    const done: string[] = [];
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
      const words = await t.page.evaluate(() => window.orvelka.match!.tracks.map((x) => x.at(-3)));
      await t.drive(150);
      await t.shot(`pair-${kind === "対戦" ? "versus" : "coop"}`);
      const a = await t.fight(true);
      done.push(`${kind}: ${await t.title()}(${a.frames}F, 入力 ${words.join("/")})`);
      await t.shot(`pair-result-${kind === "対戦" ? "versus" : "coop"}`);
      await t.choose("メニューへ");
      await t.arrive("メニュー");
    }
    return done.join("、");
  },
  async course(opened) {
    const t = await boot(opened);
    await t.choose("コース");
    await t.expect("コース", "コース");
    await t.shot("course");
    await t.choose("アサセ");
    await t.choose("シュツゲキ");
    const log: string[] = [];
    for (let k = 0; k < 7; k++) {
      await t.inMatch("course");
      if (k === 0) await t.shot("course-leg");
      const a = await t.fight(true);
      const v = await t.title();
      log.push(`${v}(${a.frames}F)`);
      const next = await t.page.evaluate(() => window.orvelka.sheet!.spec!.rows[0]!.label);
      if (next === "コースを終える") {
        await t.choose(next);
        await t.arrive("コース");
        log.push("制覇");
        return log.join("、");
      }
      if (k === 6) break;
      await t.choose(next);
    }
    await t.press("Escape");
    await t.expect("アサセ", "結果から編成へ");
    return log.join("、");
  },
  async drills(opened) {
    const t = await boot(opened);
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
    const id = await t.page.evaluate(() => window.orvelka.match!.drill!.spec.id);
    await t.shot("drill");
    await t.press("Escape");
    await t.choose("ケイコの一覧へ");
    await t.arrive("ケイコ");
    const mark = await t.page.evaluate(() => window.orvelka.sheet!.spec!.rows[0]!.value!());
    if (id !== "land" || mark !== "できた") throw new Error(`${id} ${mark}`);
    return "1つ目を達成、次へ進む、印が残る";
  },
  async training(opened) {
    const t = await boot(opened);
    await t.choose("トレーニング");
    await t.choose("シュツゲキ");
    await t.inMatch("training");
    for (const l of ["入力と技", "硬直", "ブースト残量", "誘導", "当たり判定"]) {
      await t.press("Escape");
      await t.expect("トレーニング", "メニュー");
      const on = await t.page.evaluate(
        (x) => window.orvelka.sheet!.spec!.rows.find((r) => r.label === x)!.value!(),
        l,
      );
      if (on !== "出す") {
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
    const word = await t.page.evaluate(
      () => window.orvelka.match!.tracks[2]!.slice(-40).filter((x) => x !== 5).length,
    );
    if (!word) throw new Error("記録が再生されない");
    await t.press("KeyT", "Escape");
    await t.choose("やめてメニューへ");
    await t.arrive("メニュー");
    return `表示5種、記録と再生(直近40Fのうち${word}Fに入力)、位置戻し`;
  },
  async options(opened) {
    const t = await boot(opened);
    await t.drive(200);
    await t.shot("menu");
    await t.choose("アソビカタ");
    const pages = new Set();
    const count = await t.page.evaluate(() => window.orvelka.sheet!.spec!.rows.length);
    for (let k = 0; k < count; k++) {
      pages.add(await t.page.evaluate(() => document.querySelector(".page")!.textContent));
      if (k === 0) await t.shot("guide");
      await t.press("ArrowDown");
    }
    if (pages.size !== count) throw new Error(`遊び方のページが${pages.size}`);
    await t.press("Escape");
    await t.choose("セッテイ");
    await t.shot("settings");
    for (const l of [
      "描画の細かさ",
      "効果音",
      "音楽",
      "画面の揺れ",
      "攻撃の警告音",
      "fps の表示",
    ]) {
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
    const base = await t.page.evaluate(() => window.orvelka.save.bindings.keysA.shot);
    if (base !== "KeyJ") throw new Error(`初めの配置に戻らず ${base}`);
    await t.press("Escape", "Escape");
    await t.expect("メニュー", "設定から戻る");
    return "設定6項目、配置の変更と初期化";
  },
  async bench(opened) {
    const t = await boot(opened);
    await t.choose("ケイソク");
    await t.until(() => window.orvelka.mode === "bench");
    for (let k = 0; k < 60 && !(await t.title()); k++) await t.drive(10);
    await t.expect("ケイソク", "計測の結果");
    await t.shot("bench");
    const r = await t.page.evaluate(() => window.orvelkaBench);
    await t.drive(30);
    await t.choose("メニューへ");
    await t.arrive("メニュー");
    return `結果まで表示(${r!.adapter})`;
  },
};

const ok = await runAll(scenes, only, 2, (done) =>
  writeFileSync(`${out}/${only ? only.join("-") : "all"}.json`, JSON.stringify(done, null, 1)),
);
await browser.close();
process.exit(ok ? 0 : 1);
