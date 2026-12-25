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
  { page, on, drive }: Tab,
  bot: boolean,
  limit = 22000,
): Promise<{ winner: number; frames: number }> {
  let ran = 0;
  while (ran < limit && !(await on())) {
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
  await t.expect("home", "起動");
  return t;
}

const scenes: Scenes<Awaited<ReturnType<typeof boot>>> = {
  async solo(opened) {
    const t = await boot(opened);
    await t.muster("solo");
    await t.pick("level:foeA");
    await t.press("ArrowLeft", "ArrowLeft");
    await t.shot("solo-setup");
    await t.choose("go");
    await t.inMatch("battle");
    await t.press("Escape");
    await t.expect("pause", "ポーズ");
    await t.choose("resume");
    const a = await t.fight(true);
    const v = await t.title();
    await t.shot("solo-result");
    await t.choose("keep");
    await t.choose("again");
    await t.inMatch("battle");
    const b = await t.fight(false);
    const w = await t.title();
    await t.choose("home");
    await t.arrive("home");
    await t.choose("replays");
    await t.press("Enter");
    await t.choose("see");
    await t.inMatch("replay");
    await t.fight(false);
    const odd = await t.page.evaluate(() => document.querySelector(".strayed")?.textContent);
    if (odd) throw new Error(odd);
    await t.choose("list");
    await t.expect("replays", "一覧へ戻る");
    const kept = await t.page.evaluate(() => window.orvelka.save.replays.map((r) => r.kept).join());
    if (kept !== "false,true") throw new Error(`残した試合の印が ${kept}`);
    return `動かして${v}(${a.frames}F)、放置で${w}(${b.frames}F)、再戦、リプレイが同じ結果になる`;
  },
  async tag(opened) {
    const t = await boot(opened);
    await t.muster("tag");
    await t.choose("go");
    await t.inMatch("battle");
    await t.press("KeyH", "KeyL");
    const a = await t.fight(true);
    const v = (await t.title())!;
    await t.shot("tag-result");
    const find = (id: string) =>
      t.page.evaluate(
        (to) => window.orvelka.sheet!.spec!.rows.find((r) => r.id.startsWith(to))?.id ?? null,
        id,
      );
    const looked = await find("review");
    if (looked) {
      await t.choose(looked);
      await t.expect("review", "振り返り");
      await t.shot("tag-review");
      await t.choose((await find("scene")) ?? (await find("best"))!);
      await t.inMatch("replay");
      await t.fight(false, 4000);
      await t.expect("review", "場面を見て振り返りへ戻る");
      await t.press("Escape");
      await t.expect("result", "振り返りから結果へ戻る");
    }
    await t.choose("setup");
    await t.arrive("setup");
    for (let k = 0; k < 4 && (await t.on()) === "setup"; k++) await t.press("Escape");
    await t.expect("home", "戻る");
    return `${v}(${a.frames}F)、${looked ? "場面を見る" : "被弾なし"}、編成へ戻る`;
  },
  async pair(opened) {
    const t = await boot(opened);
    const done: string[] = [];
    for (const kind of ["協力", "対戦"]) {
      await t.muster("pair");
      await t.pick("two");
      if (kind === "対戦") await t.press("ArrowRight");
      await t.shot(`pair-setup-${kind === "対戦" ? "versus" : "coop"}`);
      await t.choose("go");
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
      await t.choose("home");
      await t.arrive("home");
    }
    return done.join("、");
  },
  async course(opened) {
    const t = await boot(opened);
    await t.choose("courses");
    await t.expect("courses", "コース");
    await t.shot("course");
    await t.choose("shoal");
    await t.choose("go");
    const log: string[] = [];
    for (let k = 0; k < 7; k++) {
      await t.inMatch("course");
      if (k === 0) await t.shot("course-leg");
      const a = await t.fight(true);
      const v = await t.title();
      log.push(`${v}(${a.frames}F)`);
      const next = await t.page.evaluate(() => window.orvelka.sheet!.spec!.rows[0]!.id);
      if (next === "end") {
        await t.choose(next);
        await t.arrive("courses");
        log.push("制覇");
        return log.join("、");
      }
      if (k === 6) break;
      await t.choose(next);
    }
    await t.press("Escape");
    await t.expect("setup", "結果から編成へ");
    return log.join("、");
  },
  async drills(opened) {
    const t = await boot(opened);
    await t.choose("practice");
    await t.expect("drills", "一覧");
    await t.choose("dash");
    await t.inMatch("training");
    for (let k = 0; k < 12 && !(await t.on()); k++) {
      await t.page.keyboard.down("KeyW");
      await t.press("Space", "Space");
      await t.drive(12);
      await t.page.keyboard.up("KeyW");
      await t.drive(k > 3 ? 60 : 40);
    }
    await t.expect("drilled", "1つ目を終える");
    await t.shot("drill-done");
    await t.choose("next");
    await t.inMatch("training");
    const id = await t.page.evaluate(() => window.orvelka.match!.drill!.spec.id);
    await t.shot("drill");
    await t.press("Escape");
    await t.choose("quit");
    await t.arrive("drills");
    const marks = await t.page.locator('.practice [data-id="dash"] .icon').count();
    if (id !== "land" || marks !== 1) throw new Error(`${id} ${marks}`);
    return "1つ目を達成、次へ進む、印が残る";
  },
  async training(opened) {
    const t = await boot(opened);
    await t.muster("training");
    await t.choose("go");
    await t.inMatch("training");
    for (const k of ["keys", "stun", "boost", "homing", "boxes"] as const) {
      await t.press("Escape");
      await t.expect("pause", "練習のポーズ");
      if (!(await t.page.evaluate((x) => window.orvelka.match!.training!.options[x], k))) {
        await t.pick(k);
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
    await t.choose("quit");
    await t.arrive("home");
    return `表示5種、記録と再生(直近40Fのうち${word}Fに入力)、位置戻し`;
  },
  async options(opened) {
    const t = await boot(opened);
    await t.drive(200);
    await t.shot("menu");
    await t.choose("guide");
    const pages = new Set();
    const count = await t.page.evaluate(() => window.orvelka.sheet!.spec!.rows.length);
    for (let k = 0; k < count; k++) {
      pages.add(await t.page.evaluate(() => document.querySelector(".page")!.textContent));
      if (k === 0) await t.shot("guide");
      await t.press("ArrowDown");
    }
    if (pages.size !== count) throw new Error(`遊び方のページが${pages.size}`);
    await t.press("Escape");
    await t.choose("settings");
    await t.shot("settings");
    for (const [tab, id] of [
      ["video", "scale"],
      ["sound", "sfx"],
      ["sound", "music"],
      ["sound", "alerts"],
      ["looks", "shake"],
      ["looks", "fps"],
    ] as const) {
      await t.turnTo(tab, id);
      await t.press("ArrowLeft");
    }
    await t.turnTo("video", "quality");
    await t.press("ArrowRight");
    await t.page.waitForTimeout(500);
    await t.drive(4);
    await t.turnTo("hands", "keysA");
    await t.press("Enter");
    await t.choose("shot");
    await t.press("KeyG");
    await t.drive(20);
    const v = await t.page.evaluate(() => window.orvelka.save.bindings.keysA.shot);
    if (v !== "KeyG") throw new Error(`割り当てが ${v}`);
    await t.shot("binds");
    await t.choose("reset");
    const base = await t.page.evaluate(() => window.orvelka.save.bindings.keysA.shot);
    if (base !== "KeyJ") throw new Error(`初めの配置に戻らず ${base}`);
    await t.press("Escape", "Escape", "Escape");
    await t.expect("home", "設定から戻る");
    return "設定6項目、配置の変更と初期化";
  },
  async bench(opened) {
    const t = await boot(opened);
    await t.choose("settings");
    await t.turnTo("video", "bench");
    await t.press("Enter");
    await t.until(() => window.orvelka.mode === "bench");
    for (let k = 0; k < 60 && !(await t.on()); k++) await t.drive(10);
    await t.expect("bench", "計測の結果");
    await t.shot("bench");
    const r = await t.page.evaluate(() => window.orvelkaBench);
    await t.drive(30);
    await t.choose("home");
    await t.arrive("settings");
    return `結果まで表示(${r!.adapter})`;
  },
};

const ok = await runAll(scenes, only, 2, (done) =>
  writeFileSync(`${out}/${only ? only.join("-") : "all"}.json`, JSON.stringify(done, null, 1)),
);
await browser.close();
process.exit(ok ? 0 : 1);
