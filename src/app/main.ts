import { Cpu } from "../ai/cpu.ts";
import { hasMech, mechOf, refine } from "../mech/index.ts";
import { STAGES } from "../sim/stage.ts";
import { type Slot, actionsOf } from "../sim/state.ts";
import type { Mood } from "../audio/music.ts";
import { Sound } from "../audio/sound.ts";
import { BURSTS, CPU, MACHINES, SYSTEM, type BurstId } from "../tuning.ts";
import { Sheet, type SheetSpec } from "../ui/sheet.ts";
import { loadTypeface } from "../ui/typeface.ts";
import { whyHtml } from "../ui/why.ts";
import "../ui/style.css";
import { createRenderer } from "../view/arena.ts";
import { Bench } from "./bench.ts";
import { COURSES } from "./course.ts";
import { ACTIONS, ACTION_NAME, type DeviceId, DEVICE_NAME, Devices, defaultBindings, labelOf } from "./devices.ts";
import { DRILLS } from "./drill.ts";
import { guidePages } from "./guide.ts";
import { CAUSE, type Wound, clock, lessonOf } from "./ledger.ts";
import { Match, type MatchConfig, type Mode } from "./match.ts";
import { REV } from "./rev.ts";
import { type SavedReplay, load, store } from "./save.ts";
import { Showroom } from "./showroom.ts";
import { DUMMY } from "./training.ts";

const save = load();
const devices = new Devices(save.bindings);
const sound = new Sound();
sound.volume = { sfx: save.settings.sfx, music: save.settings.music };
const ui = document.querySelector<HTMLElement>("#ui")!;
const host = document.querySelector<HTMLElement>("#stage")!;
const ROSTER = MACHINES.map((m, i) => ({ m, i })).filter(({ m }) => hasMech(m.id)).sort((p, q) => q.m.cost - p.m.cost || p.i - q.i).map(({ i }) => i);
const COSTS = [...new Set(ROSTER.map((i) => MACHINES[i]!.cost))];
const q = new URLSearchParams(location.search);

let sheet: Sheet | null = null;
let room: Showroom | null = null;
let match: Match | null = null;
let course: { id: string; leg: number } | null = null;
let form = { me: 0, meBurst: 0, mate: 1, mateBurst: 1, foeA: 1, foeB: 0, foeABurst: 0, foeBBurst: 1, stage: 0, level: 2, splice: 1, two: 0, devA: 0, devB: 1 };
form = { ...form, ...(save.last as Partial<typeof form>) };
for (const k of Object.keys(form) as (keyof typeof form)[]) if (q.has(k)) form[k] = Number(q.get(k));
for (const k of ["me", "mate", "foeA", "foeB"] as const) if (!ROSTER.includes(form[k])) form[k] = ROSTER[0]!;

const renderer = await createRenderer(false, q.has("gl"));
renderer.domElement.className = "world";

const blip = (k: "move" | "ok" | "back"): void => sound.blip(k);
function open(spec: SheetSpec, extra = ""): Sheet {
  sheet = new Sheet(spec, blip);
  ui.replaceChildren(sheet.el);
  if (extra) sheet.el.insertAdjacentHTML("afterend", extra);
  return sheet;
}
const keep = (): void => {
  save.last = { ...form };
  store(save);
};

function specHtml(i: number): string {
  const m = MACHINES[i]!;
  const names = ["A", "", "A+B", "", "A+C", "B+C", "A 長押し", "B 長押し"];
  const seen = actionsOf(m);
  const rows = seen.map((a, k) => (a && names[k] !== undefined ? `<dt>${names[k] || m.modes[1]!.name}</dt><dd>${a.label}<small>${a.help}</small></dd>` : "")).join("");
  const bar = (label: string, v: number): string => `<div style="--v:${Math.round(v * 100)}%">${label}</div>`;
  return `<aside class="spec"><header><b class="draft">${m.name}</b><span class="draft">${m.cost}</span><small>${m.role}</small></header><p>${m.creed}</p><div class="bars">${bar(`耐久 ${m.hp}`, m.hp / 860)}${bar(`速度`, (m.dash - 2.9) / 0.8)}${bar(`赤ロック ${m.lock}`, m.lock / 215)}${bar(`ダッシュ ${m.dashes}回`, m.dashes / 9)}</div><dl>${rows}</dl></aside>`;
}
function showMachine(i: number, pick?: (i: number) => void): void {
  room?.show(i);
  ui.querySelector(".spec")?.remove();
  sheet?.el.insertAdjacentHTML("afterend", specHtml(i));
  ui.querySelector(".fleet")?.remove();
  if (!pick) return;
  const el = document.createElement("div");
  el.className = "fleet";
  el.innerHTML = COSTS.map((c) => `<ul><li class="draft">${c}</li>${ROSTER.filter((k) => MACHINES[k]!.cost === c).map((k) => `<li data-m="${k}"${k === i ? ' aria-current="true"' : ""}>${MACHINES[k]!.kana}</li>`).join("")}</ul>`).join("");
  el.addEventListener("click", (e) => {
    const m = (e.target as HTMLElement).closest<HTMLElement>("[data-m]")?.dataset["m"];
    if (m === undefined) return;
    pick(Number(m));
    sheet?.paint();
    sound.blip("move");
    showMachine(Number(m), pick);
  });
  ui.append(el);
}

async function enterRoom(): Promise<void> {
  if (match) {
    match.dispose();
    match = null;
  }
  host.replaceChildren(renderer.domElement);
  if (!room) {
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2) * save.settings.scale);
    room = new Showroom(renderer, save.settings.quality);
  }
  room.show(form.me);
  sound.music.play("menu");
}
function leaveRoom(): void {
  room?.dispose();
  room = null;
}

function title(): void {
  sheet = null;
  room!.shift = 0.2;
  room!.near = 60;
  ui.innerHTML = `<div class="title"><h1 class="draft">ORVELKA</h1><p>何かキーかボタンを押す</p></div>`;
  waiting = () => {
    waiting = null;
    sound.start();
    sound.music.play("menu");
    sound.blip("go");
    main();
    warm();
  };
}
let waiting: (() => void) | null = null;

function main(start = 0): void {
  course = null;
  room!.shift = 0.21;
  room!.near = 62;
  room!.rise = 0;
  room!.show(form.me);
  open({
    title: "メニュー", start, rows: [
      { label: "2×2 タッグ", sub: "CPU戦", lead: "相方の CPU と組んで、二人の相手と戦う", act: () => sortie("tag") },
      { label: "1×1", sub: "CPU戦", lead: "一騎打ち。操作と読み合いだけに集中する", act: () => sortie("solo") },
      { label: "コース", sub: "段階的に強くなる", lead: "浅瀬、外洋、深みの3本", act: () => courses() },
      { label: "フタリ", sub: "同じ画面で協力と対戦", lead: "画面を左右に分けて二人で遊ぶ", act: () => sortie("pair") },
      { label: "ケイコ", sub: `${DRILLS.filter((d) => save.lessons[d.id]).length} / ${DRILLS.length}`, lead: "動きの一つひとつを、条件を満たすまで試す", act: () => drills() },
      { label: "トレーニング", sub: "硬直と誘導を見る", lead: "相手の行動を記録して、何度でも再生できる", act: () => sortie("training") },
      { label: "リプレイ", sub: `${save.replays.length}件`, lead: "保存した試合を見直す", act: () => replays() },
      { label: "アソビカタ", sub: "操作と規則", act: () => guide() },
      { label: "セッテイ", sub: "画質、音、配置", act: () => settings() },
      { label: "ケイソク", sub: "1440p の速さを測る", lead: "約40秒。終わると平均と下位1%が出る", act: () => bench() },
    ], back: () => title(),
  });
}

type Kind = "tag" | "solo" | "pair" | "training" | "course";
const cycle = (list: readonly number[], v: number, d: number): number => list[(list.indexOf(v) + d + list.length) % list.length]!;
const range = (n: number): number[] => Array.from({ length: n }, (_, i) => i);
const DEV: DeviceId[] = ["keysA", "keysB", "pad0", "pad1"];

function sortie(kind: Kind, courseId?: string): void {
  const machine = (k: "me" | "mate" | "foeA" | "foeB", label: string) => ({
    label, value: () => `${MACHINES[form[k]]!.kana} ${MACHINES[form[k]]!.cost}`, change: (d: 1 | -1) => (form[k] = cycle(ROSTER, form[k], d)), focus: () => showMachine(form[k], (i) => (form[k] = i)), lead: "機体。戦力ゲージは撃墜されるたびにコスト分だけ減る",
  });
  const burst = (k: "meBurst" | "mateBurst", label: string) => {
    const row = { label, value: () => `${BURSTS[form[k]]!.name} ${BURSTS[form[k]]!.reading}`, change: (d: 1 | -1) => { form[k] = cycle([0, 1, 2, 3], form[k], d); row.lead = BURSTS[form[k]]!.note; }, lead: BURSTS[form[k]]!.note };
    return row;
  };
  const dev = (k: "devA" | "devB", label: string) => ({ label, value: () => DEVICE_NAME[DEV[form[k]]!], change: (d: 1 | -1) => (form[k] = cycle(range(4), form[k], d)), lead: "パッドは、つないでから一度ボタンを押すと使える" });
  const stage = { label: "ステージ", value: () => STAGES[form.stage]!.kana, change: (d: 1 | -1) => { form.stage = cycle(range(3), form.stage, d); stage.lead = STAGES[form.stage]!.note; }, lead: STAGES[form.stage]!.note };
  const level = { label: "CPU の強さ", value: () => CPU.levels[form.level]!.name, change: (d: 1 | -1) => (form.level = cycle(range(5), form.level, d)), lead: "反応の遅れと、着地を狙う確かさが変わる。人の入力は読まない" };
  const go = { label: "シュツゲキ", go: true, act: () => { keep(); launch(kind, courseId); } };
  const versus = (): boolean => form.two === 1;
  const rows = kind === "pair"
    ? [
        { label: "遊び方", value: () => (versus() ? "対戦" : "協力"), change: () => { form.two = 1 - form.two; sortie("pair"); }, lead: "協力は二人で CPU と、対戦は敵味方に分かれて戦う" },
        dev("devA", "1P の操作"), machine("me", "1P の機体"), burst("meBurst", "1P の覚醒"), dev("devB", "2P の操作"), machine("mate", "2P の機体"), burst("mateBurst", "2P の覚醒"),
        machine("foeA", versus() ? "1P の相方" : "敵 1"), machine("foeB", versus() ? "2P の相方" : "敵 2"), stage, level, go,
      ]
    : kind === "course" ? [machine("me", "自分の機体"), burst("meBurst", "自分の覚醒"), machine("mate", "相方の機体"), burst("mateBurst", "相方の覚醒"), go]
    : kind === "tag" ? [machine("me", "自分の機体"), burst("meBurst", "自分の覚醒"), machine("mate", "相方の機体"), burst("mateBurst", "相方の覚醒"), machine("foeA", "敵 1"), machine("foeB", "敵 2"), stage, level, go]
    : [machine("me", "自分の機体"), burst("meBurst", "自分の覚醒"), machine("foeA", "相手の機体"), stage, ...(kind === "solo" ? [level] : []), go];
  open({ title: { tag: "2×2 タッグ", solo: "1×1", pair: "フタリ", training: "トレーニング", course: "コース" }[kind], rows, fine: true, back: () => (kind === "course" ? courses() : main({ tag: 0, solo: 1, pair: 3, training: 5 }[kind])) });
  room!.shift = 0.04;
  room!.near = 68;
  room!.rise = 0.085;
  sheet!.spec.rows[sheet!.at]?.focus?.();
  if (!ui.querySelector(".spec")) showMachine(form.me);
}

const slot = (machine: number, burst: number): Slot => ({ machine, burst: burst as BurstId });
const any = (...ids: DeviceId[]): DeviceId[] => ids;

function launch(kind: Kind, courseId?: string): void {
  const seed = q.has("seed") ? Number(q.get("seed")) : (Math.random() * 1e9) | 0;
  const me = slot(form.me, form.meBurst);
  const mate = slot(form.mate, form.mateBurst);
  const solo = any("keysA", "pad0");
  if (kind === "pair") {
    const versus = form.two === 1;
    const slots = versus ? [me, slot(form.foeA, 1), mate, slot(form.foeB, 1)] : [me, mate, slot(form.foeA, 0), slot(form.foeB, 1)];
    void start({ setup: { stage: form.stage, seed, slots }, humans: [{ slot: 0, devices: [DEV[form.devA]!] }, { slot: versus ? 2 : 1, devices: [DEV[form.devB]!] }], levels: [2, 3, 2, 3].map((v, i) => (versus ? 3 : i < 2 ? v : form.level)), mode: "battle" });
    return;
  }
  if (kind === "course") {
    course = { id: courseId!, leg: course?.leg ?? 0 };
    const leg = COURSES.find((c) => c.id === courseId)!.legs[course.leg]!;
    const ok = (i: number): number => (ROSTER.includes(i) ? i : ROSTER[i % ROSTER.length]!);
    void start({ setup: { stage: leg.stage, seed, slots: [me, mate, slot(ok(leg.foes[0]), 0), slot(ok(leg.foes[1]), 1)] }, humans: [{ slot: 0, devices: solo }], levels: [2, 3, leg.level, leg.level], mode: "course", title: leg.note });
    return;
  }
  const slots = kind === "tag" ? [me, mate, slot(form.foeA, 0), slot(form.foeB, 1)] : [me, null, slot(form.foeA, 1), null];
  void start({ setup: { stage: form.stage, seed, slots, training: kind === "training" }, humans: q.has("cpu") ? [] : [{ slot: 0, devices: solo }], levels: [q.has("cpu") ? form.level : 2, Math.max(2, form.level), form.level, form.level], mode: kind === "training" ? "training" : "battle" });
}

const loaded = new Set<number>();
let loading = false;
async function prepare(list: number[], label: string): Promise<void> {
  loading = true;
  const need = [...new Set(list)].filter((i) => !loaded.has(i));
  const el = document.createElement("div");
  el.className = "load";
  el.innerHTML = `<b class="draft">${label}</b><i></i>`;
  ui.replaceChildren(el);
  const bar = el.querySelector("i")!;
  for (const [k, i] of need.entries()) {
    bar.style.setProperty("--v", `${((k + 0.4) / (need.length + 1)) * 100}%`);
    await new Promise((r) => setTimeout(r, 20));
    mechOf(MACHINES[i]!.id);
    await refine(MACHINES[i]!.id);
    loaded.add(i);
  }
  bar.style.setProperty("--v", "90%");
  await new Promise((r) => setTimeout(r, 20));
  loading = false;
}

function warm(): void {
  const next = ROSTER.find((i) => !loaded.has(i));
  if (next === undefined) return;
  setTimeout(() => {
    if (!match && !loading && !loaded.has(next)) {
      mechOf(MACHINES[next]!.id);
      void refine(MACHINES[next]!.id);
      loaded.add(next);
    }
    warm();
  }, match || loading ? 4000 : 900);
}

let current: MatchConfig | null = null;
async function start(cfg: MatchConfig): Promise<void> {
  if (loading) return;
  sheet = null;
  current = cfg;
  await prepare(cfg.setup.slots.filter((s): s is Slot => s !== null).map((s) => s.machine), "シュツゲキ");
  leaveRoom();
  match?.dispose();
  match = new Match(renderer, cfg, devices, sound, save, host);
  sound.music.play(cfg.mode === "training" ? "menu" : (`battle${cfg.setup.stage}` as Mood));
  sound.blip("go");
  ui.replaceChildren();
  if (cfg.drill) match.huds[0]!.hint = "T 位置を戻す";
  else if (cfg.mode === "training") match.huds[0]!.hint = "ポーズで相手の行動と表示を選ぶ   R 記録の開始と終了   T 位置を戻す";
  if (cfg.mode === "replay") match.huds[0]!.hint = cfg.clip ? "←→ 速さ   ポーズで結果へ戻る" : "←→ 速さ   サーチ 視点を変える   ポーズで終わる";
  if (cfg.clip) match.speed = 0.5;
  if (cfg.title) match.huds[0]!.notice(`ダイ${(course?.leg ?? 0) + 1}セン`, cfg.title, "#f1e9da", 150);
  menuHold = 12;
}

function pause(): void {
  const m = match!;
  m.paused = true;
  sound.quiet();
  if (m.cfg.clip && report) return report();
  const resume = (): void => {
    m.paused = false;
    sheet = null;
    ui.replaceChildren();
    menuHold = 8;
  };
  const quit = { label: m.cfg.drill ? "ケイコの一覧へ" : "やめてメニューへ", act: () => { void enterRoom().then(() => (m.cfg.drill ? drills(DRILLS.findIndex((d) => d.id === m.cfg.drill)) : main())); } };
  const t = m.training;
  if (t) {
    const flag = (k: "stun" | "boost" | "homing" | "boxes" | "heal" | "ex", label: string, lead: string) => ({ label, value: () => (t.options[k] ? "表示する" : "しない").replace(k === "heal" || k === "ex" ? "表示" : "表示", k === "heal" || k === "ex" ? "" : "表示"), change: () => (t.options[k] = !t.options[k]), lead });
    open({
      title: "トレーニング", fine: true, back: resume, rows: [
        { label: "続ける", act: resume },
        { label: "相手の行動", value: () => DUMMY.find((d) => d.id === t.options.dummy)!.name, change: (d) => { const i = DUMMY.findIndex((x) => x.id === t.options.dummy); t.options.dummy = DUMMY[(i + d + DUMMY.length) % DUMMY.length]!.id; } },
        { label: t.recording ? "記録を終える" : "相手の行動を記録する", lead: "記録中は自分の操作が相手の機体に入る。終えるとくり返し再生する", act: () => { t.toggleRecord(); resume(); } },
        flag("stun", "硬直の表示", "1コマ1マスで、両者の状態を並べる"), flag("boost", "ブースト残量の表示", "相手のブーストとダウン値、威力の補正も出る"),
        flag("homing", "誘導の表示", "飛んでいる弾が誘導しているかを出す"), flag("boxes", "当たり判定の表示", "機体の円柱、弾の球、格闘の届く扇形"),
        flag("heal", "耐久を戻す", "のけぞりが終わるたびに満タンに戻る"), flag("ex", "覚醒を満タンにする", "使い終わるとすぐに溜まる"),
        { label: "位置を戻す", act: () => { m.resetTraining(); resume(); } }, quit,
      ],
    });
    return;
  }
  open({ title: "ポーズ", back: resume, fine: true, rows: [{ label: "続ける", act: resume }, ...(m.cfg.mode === "replay" ? [] : [{ label: "最初からやり直す", act: () => void start(current!) }]), quit] });
}

let report: (() => void) | null = null;
function result(): void {
  const m = match!;
  const r = m.ended!;
  if (m.cfg.clip && report) return report();
  if (m.cfg.drill) return drilled(m.cfg.drill);
  const cfg = current!;
  const mine = m.world.fighters.find((f) => f.slot === m.huds[0]!.slot)!.team;
  const pair = m.huds.length > 1 && m.world.fighters.find((f) => f.slot === m.huds[1]!.slot)!.team !== mine;
  const word = r.winner === 2 ? "ヒキワケ" : pair ? (r.winner === 0 ? "1P ノ カチ" : "2P ノ カチ") : r.winner === mine ? "カチ" : "マケ";
  const cls = r.winner === 2 ? "" : pair || r.winner === mine ? "win" : "lose";
  const who = (s: number): string => (m.huds.some((h) => h.slot === s) && m.cfg.mode !== "replay" ? (m.huds.length > 1 ? `${m.huds.findIndex((h) => h.slot === s) + 1}P` : "自分") : r.fighters.find((f) => f.slot === s)!.team === mine ? "相方" : "敵");
  const body = `<table><tr><th>機体</th><th></th><th>与えたダメージ</th><th>撃墜</th><th>被撃墜</th></tr>${r.fighters.map((f) => `<tr><td><span class="draft">${MACHINES[f.machine]!.name}</span></td><td>${who(f.slot)}</td><td><span class="draft">${f.dealt}</span></td><td><span class="draft">${f.kills}</span></td><td><span class="draft">${f.deaths}</span></td></tr>`).join("")}</table>`;
  let saved = false;
  const keepReplay = { label: "リプレイを残す", value: () => (saved ? "残した" : ""), act: () => {
    if (saved) return;
    saved = true;
    save.replays.unshift(r.replay);
    save.replays.length = Math.min(save.replays.length, 8);
    store(save);
    sheet?.paint();
  } };
  const rows: SheetSpec["rows"] = [];
  if (course) {
    const c = COURSES.find((x) => x.id === course!.id)!;
    const won = r.winner === mine;
    if (won) {
      save.course[c.id] = Math.max(save.course[c.id] ?? 0, course.leg + 1);
      store(save);
    }
    const id = c.id;
    if (won && course.leg + 1 < c.legs.length) rows.push({ label: "次の戦いへ", lead: c.legs[course.leg + 1]!.note, act: () => { course!.leg++; launch("course", id); } });
    else if (won) rows.push({ label: "コースを終える", lead: "全ての戦いに勝った", act: () => { void enterRoom().then(() => courses()); } });
    else rows.push({ label: "もう一度挑む", act: () => launch("course", id) });
    rows.push(keepReplay, { label: "メニューへ", act: () => { void enterRoom().then(() => main(2)); } });
  } else if (m.cfg.mode === "replay") {
    const same = r.hash === m.cfg.replay!.hash;
    rows.push({ label: "もう一度見る", lead: same ? "再生の結果は、記録した試合と最後まで一致した" : "再生の結果が、記録した試合と一致しなかった", act: () => void start(cfg) }, { label: "メニューへ", act: () => { void enterRoom().then(() => replays()); } });
  } else {
    rows.push({ label: "同じ組で再戦", act: () => void start({ ...cfg, setup: { ...cfg.setup, seed: (Math.random() * 1e9) | 0 } }) });
    rows.push({ label: "編成を変える", act: () => { const k: Kind = m.huds.length > 1 ? "pair" : m.world.fighters.length === 2 ? "solo" : "tag"; void enterRoom().then(() => { sortie(k); }); } });
    rows.push(keepReplay, { label: "メニューへ", act: () => { void enterRoom().then(() => main()); } });
  }
  const seen = m.huds[0]!.slot;
  const lesson = lessonOf(m.ledger, m.world, seen);
  const scene = (o: Wound) => ({
    label: `${clock(o.frame)} の被弾を見る`, value: () => `${CAUSE[o.cause].name} ${o.damage}`, lead: o.savable ? "相方が綱で引ける状態だった" : o.blind ? "狙っていない敵からの攻撃" : "狙っていた敵からの攻撃",
    act: () => void start({ setup: r.replay.setup, humans: [], levels: [], mode: "replay", replay: r.replay, clip: { from: Math.max(1, o.frame - 170), until: Math.min(r.frames + 140, o.last + 70), slot: seen } }),
  });
  if (!pair && m.cfg.mode !== "bench") rows.splice(rows.length - 1, 0, ...lesson.scenes.map(scene));
  const show = (): void => {
    open({ title: word, head: `<h1 class="draft verdict ${cls}">${word}</h1>`, lead: `${Math.floor(r.frames / 3600)}分${String(Math.floor(r.frames / 60) % 60).padStart(2, "0")}秒`, body, rows, fine: true }, pair ? "" : whyHtml(m.ledger, m.world, seen, lesson));
    current = cfg;
  };
  report = show;
  show();
  sound.quiet();
}

function drills(at?: number): void {
  const next = DRILLS.findIndex((d) => !save.lessons[d.id]);
  open({
    title: "ケイコ", fine: true, start: at ?? Math.max(0, next), back: () => main(4),
    rows: DRILLS.map((d) => ({ label: d.name, value: () => (save.lessons[d.id] ? "できた" : ""), lead: d.why, act: () => practice(d.id) })),
  });
}
function practice(id: string): void {
  const d = DRILLS.find((x) => x.id === id)!;
  void start({ setup: { stage: 0, seed: 11, slots: d.slots.map((m, i) => (m === null ? null : slot(m, i % 2))), training: true }, humans: [{ slot: 0, devices: any("keysA", "pad0") }], levels: [], mode: "training", drill: id });
}
function drilled(id: string): void {
  const at = DRILLS.findIndex((d) => d.id === id);
  save.lessons[id] = 1;
  store(save);
  const left = DRILLS.findIndex((d, i) => i > at && !save.lessons[d.id]);
  const to = left >= 0 ? left : DRILLS.findIndex((d) => !save.lessons[d.id]);
  const go = to >= 0 ? [{ label: `次へ: ${DRILLS[to]!.name}`, lead: DRILLS[to]!.why, act: () => practice(DRILLS[to]!.id) }] : [];
  open({ title: "デキタ", lead: to < 0 ? "全てのケイコを終えた" : "", fine: true, rows: [...go, { label: "もう一度", act: () => practice(id) }, { label: "一覧へ", act: () => { void enterRoom().then(() => drills(at)); } }] });
  sound.quiet();
}

function courses(): void {
  course = null;
  open({
    title: "コース", back: () => main(2), rows: COURSES.map((c) => {
      const done = save.course[c.id] ?? 0;
      return { label: c.name, sub: done >= c.legs.length ? `${c.sub} 制覇` : done ? `${c.sub} ${done}戦突破` : c.sub, lead: done > 0 && done < c.legs.length ? `第${done + 1}戦から続ける` : "第1戦から始める", act: () => { course = { id: c.id, leg: done < c.legs.length ? done : 0 }; const leg = course.leg; sortie("course", c.id); course = { id: c.id, leg }; } };
    }),
  });
}

function replays(): void {
  const label = (r: SavedReplay): string => `${r.name} ${r.setup.slots.filter((s) => s).map((s) => MACHINES[s!.machine]!.kana).join("・")}`;
  const file = { label: "ファイルから読む", act: () => {
    const i = document.createElement("input");
    i.type = "file";
    i.accept = ".json";
    i.onchange = () => void i.files?.[0]?.text().then((t) => {
      const r = JSON.parse(t) as SavedReplay;
      save.replays.unshift(r);
      store(save);
      replays();
    }).catch(() => undefined);
    i.click();
  } };
  open({
    title: "リプレイ", fine: true, back: () => main(6), lead: save.replays.length ? "" : "試合の結果画面で残せる",
    rows: [...save.replays.map((r, k) => ({ label: label(r), value: () => `${Math.floor(r.frames / 60)}秒`, lead: `${new Date(r.at).toLocaleString("ja-JP")}${r.rev === REV ? "" : "  前の版の試合なので再生できない"}`, act: () => replayMenu(k) })), file],
  });
}
function replayMenu(k: number): void {
  const r = save.replays[k]!;
  open({
    title: "リプレイ", fine: true, back: () => replays(), lead: r.name, rows: [
      { label: "見る", off: r.rev !== REV, act: () => void start({ setup: r.setup, humans: [], levels: [], mode: "replay", replay: r }) },
      { label: "ファイルに書き出す", act: () => {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(new Blob([JSON.stringify(r)], { type: "application/json" }));
        a.download = `orvelka-${r.at}.json`;
        a.click();
      } },
      { label: "消す", act: () => { save.replays.splice(k, 1); store(save); replays(); } },
    ],
  });
}

function guide(): void {
  const pages = guidePages(devices);
  const turn = (i: number): void => {
    const el = ui.querySelector(".page");
    if (el) el.innerHTML = `<h2>${pages[i]!.name}</h2>${pages[i]!.html}`;
  };
  open({
    title: "アソビカタ", wide: true, fine: true, back: () => main(7), body: `<article class="page"></article>`, keys: "<span><kbd>↑↓</kbd>ページを選ぶ</span><span><kbd>Esc</kbd>戻る</span>",
    rows: [...pages.map((x, i) => ({ label: x.name, focus: () => turn(i) })), { label: "戻る", act: () => main(7) }],
  });
  turn(0);
}

function settings(at = 0): void {
  const s = save.settings;
  const pct = (k: "sfx" | "music" | "shake", label: string, lead: string) => ({ label, value: () => `${Math.round(s[k] * 100)}%`, lead, change: (d: 1 | -1) => { s[k] = Math.min(1, Math.max(0, Math.round((s[k] + d * 0.1) * 10) / 10)); sound.volume = { sfx: s.sfx, music: s.music }; sound.apply(); store(save); } });
  const Q = ["low", "mid", "high"] as const;
  open({
    title: "セッテイ", fine: true, start: at, back: () => main(8), rows: [
      { label: "画質", value: () => ({ low: "軽い", mid: "標準", high: "高い" })[s.quality], lead: "軽いは接地の影を省く。変えると背景を作り直す", change: (d) => { s.quality = Q[(Q.indexOf(s.quality) + d + 3) % 3]!; store(save); leaveRoom(); void enterRoom(); } },
      { label: "描画の細かさ", value: () => `${Math.round(s.scale * 100)}%`, lead: "重いときは下げる", change: (d) => { s.scale = [1, 0.85, 0.7, 0.5][(([1, 0.85, 0.7, 0.5].indexOf(s.scale) - d + 4) % 4)]!; store(save); } },
      pct("sfx", "効果音", "警告音もこの音量で鳴る"), pct("music", "音楽", ""), pct("shake", "画面の揺れ", "0% で揺れなくなる"),
      { label: "攻撃の警告音", value: () => (s.alerts ? "鳴らす" : "鳴らさない"), change: () => { s.alerts = !s.alerts; store(save); } },
      { label: "速さの表示", value: () => (s.fps ? "出す" : "出さない"), change: () => { s.fps = !s.fps; store(save); } },
      ...DEV.map((d, i) => ({ label: `${DEVICE_NAME[d]}の配置`, value: () => "", act: () => binds(d, 7 + i) })),
      { label: "保存した内容を全て消す", lead: "設定、コースの進み、リプレイが消える", act: () => confirmWipe() },
    ],
  });
}
function confirmWipe(): void {
  open({ title: "セッテイ", fine: true, back: () => settings(11), lead: "設定、コースの進み、リプレイを全て消す。元に戻せない", rows: [{ label: "やめる", act: () => settings(11) }, { label: "消す", act: () => { localStorage.clear(); location.reload(); } }] });
}
function binds(d: DeviceId, from: number, at = 0): void {
  const b = save.bindings[d];
  const pad = d.startsWith("pad");
  open({
    title: DEVICE_NAME[d].includes("パッド") ? "パッド" : "キーボード", fine: true, start: at, back: () => { devices.release(); settings(from); }, lead: "選んで、割り当てたいボタンを押す",
    rows: [...ACTIONS.map((a, i) => ({ label: ACTION_NAME[a], value: () => (grabbing === a ? "押す…" : labelOf(b[a])), act: () => {
      if (pad && !devices.pads()[d === "pad0" ? 0 : 1]) return;
      grabbing = a;
      sheet!.paint();
      const grab = (): void => devices.grab(pad ? "pad" : "keys", d === "pad1" ? 1 : 0, (code) => {
        const other = ACTIONS.find((x) => b[x] === code);
        if (other) b[other] = b[a];
        b[a] = code;
        grabbing = null;
        store(save);
        menuHold = 14;
        binds(d, from, i);
      });
      if (pad) setTimeout(grab, 160);
      else grab();
    } })), { label: "初めの配置に戻す", act: () => { Object.assign(b, defaultBindings()[d]); store(save); binds(d, from); } }],
  });
}
let grabbing: string | null = null;

async function bench(): Promise<void> {
  await prepare([0, 1, 2, 3], "ケイソク");
  leaveRoom();
  const cfg: MatchConfig = { setup: { stage: 0, seed: 7, slots: [slot(0, 0), slot(1, 1), slot(2, 1), slot(3, 2)] }, humans: [{ slot: 0, devices: [] }], levels: [3, 3, 3, 3], mode: "bench" };
  match = new Match(renderer, cfg, devices, sound, save, host);
  sheet = null;
  ui.innerHTML = `<p class="note"><span>1440p で測っている</span></p>`;
  probe = new Bench(renderer, q.has("short") ? 6 : 2400);
}
let probe: Bench | null = null;
function benchDone(b: Bench): void {
  const r = b.report();
  (window as unknown as { orvelkaBench: unknown }).orvelkaBench = r;
  probe = null;
  open({
    title: "ケイソク", lead: r.verdict, back: () => { void enterRoom().then(() => main(9)); }, fine: true,
    body: `<table><tr><th>2560×1440 画質 高い</th><th></th></tr>${r.rows.map(([k, v]) => `<tr><td>${k}</td><td><span class="draft">${v}</span></td></tr>`).join("")}</table>`,
    rows: [{ label: "結果を写す", act: () => void navigator.clipboard?.writeText(JSON.stringify(r, null, 1)) }, { label: "メニューへ", act: () => { void enterRoom().then(() => main(9)); } }],
  });
}

let menuHold = 0;
let held = new Map<string, number>();
function menuKeys(): void {
  const now = devices.menu();
  if (menuHold > 0) {
    menuHold--;
    held = new Map([...now].map((k) => [k, 1]));
    return;
  }
  const next = new Map<string, number>();
  for (const k of now) {
    const n = (held.get(k) ?? 0) + 1;
    next.set(k, n);
    if (n !== 1 && !(["up", "down", "left", "right"].includes(k) && n > 22 && n % 5 === 0)) continue;
    if (waiting) {
      waiting();
      break;
    }
    if (!sheet || grabbing) continue;
    if (k === "up") sheet.move(-1);
    if (k === "down") sheet.move(1);
    if (k === "left") sheet.turn(-1);
    if (k === "right") sheet.turn(1);
    if (k === "ok") sheet.ok();
    if (k === "back" || k === "pause") sheet.back();
  }
  held = next;
}

let pauseWas = false;
const prints = document.createElement("div");
prints.className = "fps";
const times: number[] = [];
let failed = 0;
const manual = q.has("manual");
let mute = false;
let fake = 0;
function drive(n: number, show = true): void {
  for (let i = 0; i < n; i++) {
    mute = !show || i < n - 1;
    fake += 1000 / 60;
    loop(fake);
  }
}
function loop(now: number): void {
  if (!manual) requestAnimationFrame(loop);
  try {
    devices.poll();
    if (loading) {
      devices.clearFresh();
      return;
    }
    if (match && !sheet) {
      if (probe) {
        if (probe.tick(match, now)) benchDone(probe);
      } else {
        const p = devices.paused();
        if (p && !pauseWas && menuHold <= 0 && !match.ended) {
          pause();
          held = new Map([["back", 9], ["pause", 9]]);
        } else {
          const warp = Number(q.get("warp") ?? 0);
          for (let i = 0; i < warp && !match.ended; i++) match.step(false);
          if (match.cfg.mode === "replay") replayKeys();
          match.frame(now, mute);
        }
        pauseWas = p;
        if (menuHold > 0) menuHold--;
      }
      if (match?.ended && !sheet) {
        menuHold = 30;
        result();
      }
    } else {
      menuKeys();
      pauseWas = true;
      if (mute) void 0;
      else if (match) {
        if (match.cfg.mode !== "bench") match.draw(1);
      }
      else if (room) {
        const w = innerWidth;
        const h = innerHeight;
        const c = renderer.domElement;
        const ratio = Math.min(devicePixelRatio, 2) * save.settings.scale;
        if (c.width !== Math.floor(w * ratio) || c.height !== Math.floor(h * ratio)) {
          renderer.setPixelRatio(ratio);
          renderer.setSize(w, h, false);
          c.style.cssText = `left:0;width:${w}px;height:${h}px`;
        }
        room.frame(now, w, h);
      }
    }
    devices.clearFresh();
  } catch (e) {
    if (failed++ < 3) console.error(e);
  }
  if (save.settings.fps) {
    times.push(now);
    if (times.length > 61) times.shift();
    const ms = (now - times[0]!) / Math.max(1, times.length - 1);
    if (!prints.isConnected) document.body.append(prints);
    if (times.length % 20 === 1 || Math.round(now / 16) % 20 === 0) prints.textContent = `${(1000 / ms).toFixed(0)} fps  ${ms.toFixed(1)} ms`;
  } else if (prints.isConnected) prints.remove();
}

function replayKeys(): void {
  const m = match!;
  const now = devices.menu();
  for (const k of now) {
    if (held.has(k)) continue;
    if (k === "left") m.speed = Math.max(0.25, m.speed / 2);
    if (k === "right") m.speed = Math.min(4, m.speed * 2);
    if (k === "alt") {
      const s = m.world.fighters;
      const h = m.huds[0] as unknown as { slot: number };
      const i = s.findIndex((f) => f.slot === h.slot);
      h.slot = s[(i + 1) % s.length]!.slot;
      m.view.viewers[0]!.slot = h.slot;
    }
    m.huds[0]!.hint = `速さ ×${m.speed}   ←→ 速さ   U 視点を変える   ポーズで終わる`;
  }
  held = new Map([...now].map((k) => [k, 1]));
}

addEventListener("keydown", (e) => {
  if (e.repeat || !(match?.training || match?.drill) || sheet) return;
  if (e.code === "KeyR") match.training?.toggleRecord();
  if (e.code === "KeyT") match.resetTraining();
});
addEventListener("pointerdown", () => {
  sound.start();
  if (waiting) waiting();
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden && match && !sheet && !loading && !probe && !match.ended) pause();
});

await loadTypeface();
await prepare([form.me], "ORVELKA");
await enterRoom();
if (q.has("auto")) {
  const kind = q.get("auto") as Kind;
  sortie(kind, "shoal");
  launch(kind, "shoal");
} else title();
(window as unknown as { orvelka: unknown }).orvelka = {
  get match() { return match; }, get sheet() { return sheet; }, get mode(): Mode | "menu" { return match?.cfg.mode ?? "menu"; }, sound, save, SYSTEM, drive, pilot: (slot: number, level: number, seed: number) => new Cpu(slot, level, seed),
};
if (manual) drive(2);
else requestAnimationFrame(loop);
