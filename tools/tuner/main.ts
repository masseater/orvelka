import { CircleGeometry, InstancedMesh, Matrix4, MeshBasicNodeMaterial } from "three/webgpu";
import { Devices, defaultBindings } from "../../src/app/devices.ts";
import { Foundry, crew } from "../../src/app/foundry.ts";
import { restart } from "../../src/app/rerun.ts";
import { BTN, NEUTRAL, packPad } from "../../src/sim/input.ts";
import { STAGES, groundAt } from "../../src/sim/stage.ts";
import { ST, bySlot, createWorld } from "../../src/sim/state.ts";
import { stepWorld } from "../../src/sim/world.ts";
import { MACHINES, SYSTEM } from "../../src/tuning.ts";
import { createRenderer } from "../../src/view/arena.ts";
import { BattleView } from "../../src/view/battle.ts";
import { quarry } from "../../src/view/quarry.ts";
import { parse } from "../../tests/drive.ts";
import { Curve } from "./curve.ts";
import { GROUPS, KNOBS, LIVE, type Values, raw, write } from "./knobs.ts";
import { type Slip, leap, slip } from "./measure.ts";
import "./style.css";

interface Scene {
  id: string;
  name: string;
  group?: string;
  script?: string;
  at?: [number, number, number, number];
}

interface Store {
  doc(path: string): { set(data: object): Promise<unknown> };
}
interface Host {
  use?: (name: string) => Promise<unknown>;
  hot?: { snapshot(f: () => object): void; ready?(f: (d: { state?: Saved }) => void): void; data?: { state?: Saved } };
}
interface Saved {
  mine: Values;
  machine: number;
  tab: string;
  scene: string;
}

if (import.meta.env.PROD) {
  const plain = globalThis.fetch;
  globalThis.fetch = async (from, how) => {
    const url = from instanceof Request ? from.url : String(from);
    if (!url.endsWith(".bin")) return plain(from, how);
    const packed = await plain(`${url}.txt`, how);
    return packed.ok ? new Response(Uint8Array.from(atob(await packed.text()), (c) => c.charCodeAt(0))) : packed;
  };
}

const $ = <T extends Element = HTMLElement>(q: string): T => document.querySelector<T>(q)!;
const host = (window as unknown as { claude?: Host }).claude;
const FRAME = 1000 / 60;
const HERE: [number, number, number, number] = [120, 205, 120, 120];
const WALL: [number, number, number, number] = [120, 40, 120, -50];
const SCENES: readonly Scene[] = [
  { id: "hand", name: "自分で動かす" },
  { id: "tap", name: "離す", group: "step", script: "5*14 6 5 6 5*74 4 5 4 5*60" },
  { id: "hold", name: "入れっぱなし", group: "step", script: "5*14 6 5 6*46 5*44 4 5 4*46 5*30" },
  { id: "chain", name: "左右に続ける", group: "step", script: "5*14 6 5 6*9 4 5 4*9 6 5 6*9 4 5 4*9 5*50" },
  { id: "air", name: "空中で", group: "step", script: "5*14 5C*40 5*3 6 5 6 5*90 5*30" },
  { id: "hop", name: "ステップから跳ぶ", group: "step", script: "5*14 6 5 6 5*6 5C*22 5*80 5*20" },
  { id: "soar", name: "ダッシュから跳ぶ", group: "inertia", script: "5*14 6C 6 6C 6*12 5C*20 5*76 5*24" },
  { id: "turn", name: "跳んで曲がる", group: "inertia", script: "5*14 6C 6 6C 6*12 5C*4 8C*16 8*60 5*30" },
  { id: "stop", name: "ダッシュを離す", group: "inertia", script: "5*14 5C*34 5 6C 6 6C 6*16 5*76 5*20" },
  { id: "shot", name: "ダッシュから撃つ", group: "inertia", script: "5*14 5C*34 5 6C 6 6C 6*14 5S 5*96 5*20" },
  { id: "wall", name: "壁にぶつかる", group: "inertia", script: "5*14 6C 6 6C 6*10 5C*46 5*70 5*20", at: WALL },
];
const PACES = [["1", 1, "等速"], ["2", 0.5, "半分"], ["4", 0.25, "4分の1"]] as const;
const DOTS = 220;

const state: Saved = { mine: { ...LIVE }, machine: 0, tab: "step", scene: "tap" };
const past: Values[] = [];
let other = false;
let pace = 1;

const tabOf = () => GROUPS.find((g) => g.id === state.tab)!;
const say = (text: string): void => void ($("#said").textContent = text);

function remember(): void {
  try {
    localStorage.setItem("orvelka-tuner", JSON.stringify(state));
  } catch {
    return;
  }
}
function recall(from?: Saved): void {
  let had = from;
  try {
    had ??= JSON.parse(localStorage.getItem("orvelka-tuner") ?? "null") ?? undefined;
  } catch {
    had = undefined;
  }
  if (!had) return;
  Object.assign(state.mine, had.mine);
  if (MACHINES[had.machine]) state.machine = had.machine;
  if (GROUPS.some((g) => g.id === had.tab)) state.tab = had.tab;
  if (SCENES.some((s) => s.id === had.scene)) state.scene = had.scene;
}

let view: BattleView | null = null;
let world = createWorld(setup());
const devices = new Devices(defaultBindings());
const foundry = new Foundry();
const renderer = await createRenderer();
const canvas = renderer.getCanvasTarget().domElement as HTMLCanvasElement;
$("#view").prepend(canvas);
const curve = new Curve($<SVGSVGElement>("#curve"), (id, v) => change(id, v));
let script: number[] = [];
let clock = 0;
let press: { go: string; age: number } | null = null;
let trail: { dots: InstancedMesh; n: number }[] = [];
let mark: { x: number; z: number; step: number; total: number; on: "step" | "drift" | "" ; end: [number, number, number] | null } = { x: 0, z: 0, step: 0, total: 0, on: "", end: null };

function setup() {
  return { stage: 0, seed: 7, training: true, slots: [{ machine: state.machine, burst: 0 as const }, null, { machine: 0, burst: 0 as const }, null] };
}

function place(): void {
  restart(world);
  const [x, z, tx, tz] = SCENES.find((s) => s.id === state.scene)!.at ?? HERE;
  const [me, foe] = [bySlot(world, 0)!, bySlot(world, 2)!];
  const yaw = Math.atan2(tx - x, tz - z);
  Object.assign(me, { x, z, y: groundAt(world.stage, x, z, 0), yaw });
  Object.assign(foe, { x: tx, z: tz, y: groundAt(world.stage, tx, tz, 0), yaw: yaw + Math.PI });
  clock = 0;
  wipe();
  if (!view) return;
  view.effects.clear();
  for (const a of view.actors) a.snap(bySlot(world, a.slot)!);
}

function wipe(): void {
  for (const t of trail) t.dots.count = t.n = 0;
  $("#meter").textContent = "";
  mark = { x: 0, z: 0, step: 0, total: 0, on: "", end: null };
}

const spot = new Matrix4();
function dot(k: 0 | 1, x: number, y: number, z: number): void {
  const t = trail[k];
  if (!t) return;
  spot.makeTranslation(x, y, z);
  t.dots.setMatrixAt(t.n % DOTS, spot);
  t.n++;
  t.dots.count = Math.min(DOTS, t.n);
  t.dots.instanceMatrix.needsUpdate = true;
}

const LEAN: Record<string, [-1 | 0 | 1, -1 | 0 | 1]> = { "8": [0, 1], "2": [0, -1], "4": [-1, 0], "6": [1, 0] };
function touched(): number {
  if (!press) return NEUTRAL;
  const n = press.age++;
  const way = LEAN[press.go];
  if (way) return n === 1 ? NEUTRAL : packPad({ x: way[0], y: way[1], btn: 0 });
  if (press.go === "jump") return packPad({ x: 0, y: 0, btn: BTN.jump });
  return packPad({ x: 0, y: 1, btn: n === 1 ? 0 : BTN.jump });
}

function tick(): void {
  const me = bySlot(world, 0)!;
  const own = devices.read(["keysA", "pad0"]);
  if (state.scene !== "hand" && (own !== NEUTRAL || press)) pick("hand");
  let word = press ? touched() : own;
  if (state.scene !== "hand") {
    if (clock >= script.length) place();
    word = script[clock++] ?? NEUTRAL;
  }
  const was = me.st;
  stepWorld(world, [word, NEUTRAL, NEUTRAL, NEUTRAL]);
  world.fighters.forEach((f) => (f.hp = f.hpMax));
  me.ammo = me.ammo.map((n) => Math.max(1, n));
  measure(was);
  view?.staging.watch(world);
  view?.tick();
}

function measure(was: number): void {
  const me = bySlot(world, 0)!;
  const v = Math.hypot(me.vx, me.vz);
  const begins = world.events.some((e) => e.a === 0 && e.t === "step") || (state.tab === "inertia" && me.st !== was && [ST.rise, ST.dashEnd, ST.act].includes(me.st as 1) && v > 1);
  const y = groundAt(world.stage, me.x, me.z, me.y + 2) + 0.35;
  if (begins) {
    if (world.events.some((e) => e.a === 0 && e.t === "step") || mark.on !== "drift") {
      wipe();
      mark = { x: me.x - me.vx, z: me.z - me.vz, step: 0, total: 0, on: me.st === ST.step ? "step" : "drift", end: null };
    }
  }
  if (!mark.on) return;
  const far = Math.hypot(me.x - mark.x, me.z - mark.z);
  if (mark.on === "step") {
    if (me.st === ST.step || was === ST.step) {
      mark.step = far;
      dot(0, me.x, y, me.z);
    } else {
      mark.on = "drift";
      mark.end = [me.x - me.vx, y, me.z - me.vz];
    }
  }
  if (mark.on === "drift") {
    mark.total = far;
    if (v > 0.08) dot(1, me.x, y, me.z);
    if (v < 0.05 || me.st === ST.dash || (state.tab === "inertia" && was === ST.land && me.st !== ST.land)) mark.on = "";
  }
  const parts = [];
  if (mark.step) parts.push(`<b>${mark.step.toFixed(1)}</b> m ステップ`);
  if (mark.total > mark.step + 0.4) parts.push(`<b class="drift">${(mark.total - mark.step).toFixed(1)}</b> m ${mark.step ? "そのあとの慣性" : "勢いで進んだ距離"}`);
  $("#meter").innerHTML = parts.join("<br>");
}

let last = 0;
let bank = 0;
let slow = 0;
let ratio = 0;
function frame(now: number): void {
  requestAnimationFrame(frame);
  if (!view) return;
  const gap = Math.min(80, now - last || FRAME);
  last = now;
  devices.poll(now);
  if (pace === 1 && Math.abs(gap - FRAME) < 2.5) {
    tick();
    bank = FRAME;
  } else {
    bank += gap * pace;
    while (bank >= FRAME) {
      bank -= FRAME;
      tick();
    }
  }
  devices.settle();
  slow = gap > 24 ? slow + 1 : Math.max(0, slow - 0.25);
  if (slow > 40 && ratio > 0.6) {
    ratio *= 0.8;
    slow = 0;
    fit();
  }
  const { clientWidth: w, clientHeight: h } = $("#view");
  view.frame(pace === 1 && bank === FRAME ? 1 : bank / FRAME, () => w / Math.max(1, h));
}

function fit(): void {
  const { clientWidth: w, clientHeight: h } = $("#view");
  if (!w || !h) return;
  ratio ||= Math.min(devicePixelRatio, 1.5, Math.max(1, 1080 / h));
  renderer.setPixelRatio(ratio);
  renderer.setSize(w, h, false);
}

function pick(id: string): void {
  state.scene = id;
  script = parse(SCENES.find((s) => s.id === id)!.script ?? "5");
  if (id !== "hand") place();
  paint();
}

function change(id: string, v: number): void {
  const k = KNOBS.find((q) => q.id === id)!;
  const at = Math.min(k.max, Math.max(k.min, Math.round(v / k.step) * k.step));
  if (state.mine[id] === at && !other) return;
  if (past.at(-1)?.[id] !== state.mine[id] || past.length === 0) past.push({ ...state.mine });
  if (past.length > 60) past.shift();
  other = false;
  state.mine[id] = at;
  if (id === "reach" && state.mine["far"]! < at) state.mine["far"] = at;
  if (id === "far" && state.mine["reach"]! > at) state.mine["reach"] = at;
  apply();
}

function apply(): void {
  write(other ? LIVE : state.mine);
  remember();
  paint();
}

const near = (a: Values, b: Values, ids: readonly string[]): boolean => ids.every((i) => Math.abs(a[i]! - b[i]!) < 0.6);
const show = (k: { step: number }, v: number): string => (k.step < 1 ? v.toFixed(1) : String(Math.round(v)));

function paint(): void {
  const g = tabOf();
  const now = other ? LIVE : state.mine;
  $("#tabs").querySelectorAll("button").forEach((b) => b.setAttribute("aria-selected", String(b.dataset["id"] === g.id)));
  $("#scenes").replaceChildren(...SCENES.filter((s) => !s.group || s.group === g.id).map((s) => button(s.name, state.scene === s.id, () => pick(s.id))));
  $("#versus").replaceChildren(
    ...[{ name: "公開中", at: Object.fromEntries(g.knobs.map((k) => [k.id, LIVE[k.id]!])) }, ...g.presets].map((p) => button(p.name, !other && near(state.mine, p.at, g.knobs.map((k) => k.id)), () => {
      past.push({ ...state.mine });
      other = false;
      Object.assign(state.mine, p.at);
      apply();
    })),
    button("公開中と見比べる", other, () => {
      other = !other;
      apply();
    }, "versus"),
    button("1つ戻す", false, () => {
      const back = past.pop();
      if (!back) return;
      other = false;
      Object.assign(state.mine, back);
      apply();
    }, "undo"),
  );
  for (const k of g.knobs) {
    const row = $(`#k-${k.id}`);
    const v = now[k.id]!;
    const input = row.querySelector<HTMLInputElement>("input[type=range]")!;
    const box = row.querySelector<HTMLInputElement>("input[type=number]")!;
    input.value = String(v);
    if (document.activeElement !== box) box.value = show(k, v);
    row.style.setProperty("--at", `${((v - k.min) / (k.max - k.min)) * 100}%`);
    row.classList.toggle("moved", Math.abs(v - LIVE[k.id]!) > k.step / 2);
  }
  $("#knobs").querySelectorAll<HTMLElement>("section").forEach((s) => (s.hidden = s.dataset["id"] !== g.id));
  $("#chart").hidden = g.id !== "step";
  $("#tags").innerHTML = state.scene === "hand" ? "<b>W A S D</b>レバー（2回押すとステップ）<b>Space</b>跳ぶ（2回押すとダッシュ）<b>J U</b>撃つ<b>K</b>斬る" : "";
  $("aside").classList.toggle("other", other);
  facts();
}

let known: { m: number; tap: Slip; hold: Slip } | null = null;
function live(m: number): { tap: Slip; hold: Slip } {
  if (known?.m === m) return known;
  write(LIVE);
  known = { m, tap: slip(m, false), hold: slip(m, true) };
  write(other ? LIVE : state.mine);
  return known;
}

function facts(): void {
  const m = state.machine;
  const t = $<HTMLTableElement>("#facts");
  const row = (name: string, ...cells: string[]): string => `<tr><th scope="row">${name}</th>${cells.map((c) => `<td>${c}</td>`).join("")}</tr>`;
  if (state.tab === "step") {
    const [tap, hold, up] = [slip(m, false), slip(m, true), slip(m, false, true)];
    curve.draw({ tap, hold, was: live(m), now: other ? LIVE : state.mine, end: SYSTEM.step.end });
    const line = (n: string, s: typeof tap): string => row(n, `${s.step.toFixed(0)} m`, `${(s.frames / 60).toFixed(2)} 秒`, `${s.total.toFixed(0)} m`);
    t.innerHTML = `<thead><tr><td></td><th>ステップ</th><th>時間</th><th>止まるまで</th></tr></thead><tbody>${line("地上で離す", tap)}${line("地上で入れっぱなし", hold)}${line("空中で離す", up)}</tbody>`;
    return;
  }
  const [free, on, back, off, low] = [leap(m, "ground", "5C*20", "5"), leap(m, "ground", "5C*4 6C*16", "6"), leap(m, "ground", "5C*4 4C*16", "4"), leap(m, "air", "5", "5"), leap(m, "ground", "5", "5")];
  t.innerHTML = `<thead><tr><td></td><th>進む距離</th><th>1秒後の勢い</th></tr></thead><tbody>${row("ダッシュから跳ぶ（離す）", `${free.far.toFixed(0)} m`, `${free.after.toFixed(0)}%`)}${row("進む向きへ入れる", `${on.far.toFixed(0)} m`, `${on.after.toFixed(0)}%`)}${row("逆へ入れる", `${back.far.toFixed(0)} m`, `${back.after.toFixed(0)}%`)}${row("空中でダッシュを離す", `${off.far.toFixed(0)} m`, "")}${row("地面の近くで離す", `${low.far.toFixed(0)} m`, "")}</tbody>`;
}

function button(text: string, on: boolean, go: () => void, cls = ""): HTMLButtonElement {
  const b = document.createElement("button");
  b.type = "button";
  b.textContent = text;
  b.className = cls;
  b.setAttribute("aria-pressed", String(on));
  b.onclick = go;
  return b;
}

function build(): void {
  $("#tabs").replaceChildren(...GROUPS.map((g) => {
    const b = button(g.name, false, () => {
      state.tab = g.id;
      pick(SCENES.find((s) => s.group === g.id)!.id);
    });
    b.dataset["id"] = g.id;
    b.setAttribute("role", "tab");
    b.removeAttribute("aria-pressed");
    return b;
  }));
  $("#knobs").replaceChildren(...GROUPS.map((g) => {
    const s = document.createElement("section");
    s.dataset["id"] = g.id;
    s.innerHTML = g.knobs.map((k) => `<div class="knob" id="k-${k.id}"><label for="r-${k.id}">${k.name}</label><span class="num"><input type="number" id="n-${k.id}" aria-label="${k.name}" min="${k.min}" max="${k.max}" step="${k.step}" inputmode="decimal"><i>${k.unit}</i></span><input type="range" id="r-${k.id}" min="${k.min}" max="${k.max}" step="${k.step}" style="--was:${((LIVE[k.id]! - k.min) / (k.max - k.min)) * 100}%"><p>${k.help}</p></div>`).join("");
    for (const k of g.knobs) {
      const at = (q: string): HTMLInputElement => s.querySelector<HTMLInputElement>(q)!;
      at(`#r-${k.id}`).oninput = (e) => change(k.id, Number((e.target as HTMLInputElement).value));
      at(`#n-${k.id}`).onchange = (e) => {
        change(k.id, Number((e.target as HTMLInputElement).value));
        paint();
      };
    }
    return s;
  }));
  const machines = document.createElement("select");
  machines.id = "machine";
  machines.ariaLabel = "機体";
  MACHINES.forEach((m, i) => !m.draft && machines.add(new Option(m.name, String(i), false, i === state.machine)));
  machines.onchange = () => {
    state.machine = Number(machines.value);
    remember();
    void open();
  };
  const paces = document.createElement("div");
  paces.className = "row";
  const paintPaces = (): void => paces.replaceChildren(...PACES.map(([, k, name]) => button(name, pace === k, () => {
    pace = k;
    paintPaces();
  })));
  paintPaces();
  $("#options").replaceChildren(machines, paces);
  document.querySelectorAll<HTMLElement>("[data-go]").forEach((b) => {
    const go = b.dataset["go"]!;
    b.onpointerdown = (e) => {
      e.preventDefault();
      b.setPointerCapture(e.pointerId);
      press = { go, age: 0 };
    };
    b.onpointerup = b.onpointercancel = b.onlostpointercapture = () => (press = null);
  });
  $("#copy").onclick = () => void copy();
  $("#fix").onclick = () => void decide();
}

const words = (): string => GROUPS.map((g) => `${g.name}: ${g.knobs.map((k) => `${k.name} ${show(k, state.mine[k.id]!)}${k.unit}`).join("、")}`).join("\n");

async function copy(): Promise<void> {
  const text = `${words()}\n${JSON.stringify(state.mine)}`;
  try {
    await navigator.clipboard.writeText(text);
    say("コピーした。チャットに貼れば、ゲームに入れる");
  } catch {
    prompter(text);
  }
}

function prompter(text: string): void {
  const box = document.createElement("textarea");
  box.value = text;
  box.readOnly = true;
  $("#said").replaceChildren("この文字をチャットへ貼る", box);
  box.select();
}

async function decide(): Promise<void> {
  const held = other;
  write(state.mine);
  const data = { at: new Date().toISOString(), machine: MACHINES[state.machine]!.name, values: { ...state.mine }, raw: raw() };
  if (held) write(LIVE);
  say("保存している");
  try {
    const db = (await Promise.race([host?.use?.("db"), new Promise((r) => setTimeout(() => r(null), 12000))])) as Store | null | undefined;
    if (!db) throw new Error("db");
    await db.doc(`picks/${data.at.replaceAll(/[^0-9]/g, "")}`).set(data);
    say("保存した。チャットで一言くれれば、すぐゲームに入れる");
  } catch {
    await copy();
  }
}

async function open(): Promise<void> {
  $("#boot").hidden = false;
  const list = crew([state.machine, 0]);
  let n = 0;
  const step = (): void => void ($("#load").textContent = `${Math.round((++n / (list.length + 2)) * 100)}%`);
  await quarry(STAGES[0]!);
  step();
  for (const i of list) {
    await foundry.make(i);
    step();
  }
  view?.dispose();
  view = null;
  world = createWorld(setup());
  fit();
  const next = new BattleView(renderer, world, [{ slot: 0, target: renderer.getCanvasTarget() }], matchMedia("(max-width: 820px)").matches ? "low" : "mid");
  trail = [0xf2a900, 0x35d3e6].map((color, i) => {
    const dots = new InstancedMesh(new CircleGeometry(i ? 0.55 : 0.8, 20).rotateX(-Math.PI / 2), new MeshBasicNodeMaterial({ color, transparent: true, depthWrite: false, opacity: 0.95 }), DOTS);
    dots.frustumCulled = false;
    dots.renderOrder = 2;
    dots.count = 0;
    next.arena.scene.add(dots);
    return { dots, n: 0 };
  });
  place();
  next.tick();
  await next.rehearse();
  step();
  view = next;
  place();
  $("#boot").hidden = true;
}

function start(d: { state?: Saved }): void {
  recall(d.state);
  host?.hot?.snapshot(() => ({ state }));
  write(state.mine);
  build();
  pick(state.scene);
  void open().then(() => requestAnimationFrame(frame), (e: unknown) => ($("#boot").textContent = `読み込めなかった: ${e instanceof Error ? e.message : String(e)}`));
}

new ResizeObserver(() => {
  ratio = 0;
  fit();
  if (state.tab === "step") facts();
}).observe($("#view"));
if (host?.hot?.ready) host.hot.ready(start);
else start(host?.hot?.data ?? {});
