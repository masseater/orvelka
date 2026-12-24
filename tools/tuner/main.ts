import { InstancedMesh, Matrix4, MeshBasicNodeMaterial, SphereGeometry } from "three/webgpu";
import { Devices, defaultBindings } from "../../src/app/devices.ts";
import { Foundry, crew } from "../../src/app/foundry.ts";
import { restart } from "../../src/app/rerun.ts";
import { BTN, NEUTRAL, packPad } from "../../src/sim/input.ts";
import { STAGES, groundAt } from "../../src/sim/stage.ts";
import { ST, type Fighter, bySlot, createWorld } from "../../src/sim/state.ts";
import { stepWorld } from "../../src/sim/world.ts";
import { MACHINES, SYSTEM } from "../../src/tuning.ts";
import { createRenderer } from "../../src/view/arena.ts";
import { BattleView } from "../../src/view/battle.ts";
import { quarry } from "../../src/view/quarry.ts";
import { parse } from "../../tests/drive.ts";
import { Curve } from "./curve.ts";
import { Field } from "./field.ts";
import { GROUPS, KNOBS, type Knob, LIVE, MARKS, type Values, keyOf, knobOf, raw, shown, stopOf, write } from "./knobs.ts";
import { WALL, type Site } from "./measure.ts";
import { type Study, studyOf } from "./plots.ts";
import "./style.css";

interface Scene {
  id: string;
  name: string;
  group?: string;
  script?: string;
  at?: Site;
}

interface Store {
  doc(path: string): { set(data: object): Promise<unknown> };
}
interface Host {
  use?: (name: string) => Promise<unknown>;
  hot?: { snapshot(f: () => object): void; ready?(f: (d: { state?: Saved }) => void): void; data?: { state?: Saved } };
}
interface Saved {
  form: number;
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

const STORE = "orvelka-tuner";
const FORM = 2;
const $ = <T extends Element = HTMLElement>(q: string): T => document.querySelector<T>(q)!;
const host = (window as unknown as { claude?: Host }).claude;
const FRAME = 1000 / 60;
const HERE: Site = [120, 205, 120, 120];
const LONG: Site = [-236, 205, -236, 120];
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
  { id: "quick", name: "小刻みに出す", group: "dash", script: "5*14 6C 6 6C 6*13 6C 6 6C 6*13 6C 6 6C 6*13 5*80", at: LONG },
  { id: "long", name: "出し続ける", group: "dash", script: "5*14 6C 6 6C 6*150 5*70", at: LONG },
  { id: "round", name: "曲がる", group: "dash", script: "5*14 6C 6 6C 6*12 9*20 8*40 5*70" },
  { id: "away", name: "後ろへ出す", group: "dash", script: "5*14 2C 2 2C 2*30 5*70" },
  { id: "walk", name: "歩く", group: "dash", script: "5*14 6*80 4*80 5*20" },
  { id: "short", name: "20コマ押す", group: "jump", script: "5*14 5C*20 5*96" },
  { id: "tapped", name: "ちょんと押す", group: "jump", script: "5*14 5C*3 5*70 5C*3 5*70" },
  { id: "full", name: "押し続ける", group: "jump", script: "5*14 5C*260 5*90" },
  { id: "free", name: "ダッシュから離して跳ぶ", group: "jump", script: "5*14 6C 6 6C 6*12 5C*20 5*96" },
  { id: "flat", name: "ダッシュから入れて跳ぶ", group: "jump", script: "5*14 6C 6 6C 6*12 6C*20 6*30 5*70" },
  { id: "again", name: "落ちる途中でまた跳ぶ", group: "jump", script: "5*14 5C*40 5*34 5C*24 5*30 5C*20 5*90" },
  { id: "soft", name: "余らせて着地", group: "land", script: "5*14 5C*24 5*110" },
  { id: "tired", name: "残り3割で着地", group: "land", script: "5*14 5C*105 5*160" },
  { id: "empty", name: "使い切って着地", group: "land", script: "5*14 5C*170 5*180" },
];
const PACES = [["1", 1, "等速"], ["2", 0.5, "半分"], ["4", 0.25, "4分の1"]] as const;
const DOTS = 220;

const state: Saved = { form: FORM, mine: { ...LIVE }, machine: 0, tab: "jump", scene: "short" };
const past: Values[] = [];
let other = false;
let pace = 1;

const tabOf = () => GROUPS.find((g) => g.id === state.tab)!;
const now = (): Values => (other ? LIVE : state.mine);
const say = (text: string): void => void ($("#said").textContent = text);

function remember(): void {
  try {
    localStorage.setItem(STORE, JSON.stringify(state));
  } catch {
    return;
  }
}
function recall(from?: Saved): void {
  let had = from;
  try {
    had ??= JSON.parse(localStorage.getItem(STORE) ?? "null") ?? undefined;
  } catch {
    had = undefined;
  }
  if (had?.form !== FORM) return;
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
const curve = new Curve($<SVGSVGElement>("#curve"), (id, v) => change({ [id]: v }));
const field = new Field($<SVGSVGElement>("#field"), (to) => change({ light: to.light * 100, float: to.float * 100 }), (id) => board(id));
let script: number[] = [];
let clock = 0;
let press: { go: string; age: number } | null = null;
let trail: { dots: InstancedMesh; n: number }[] = [];
const REST = { x: 0, y: 0, z: 0, step: 0, total: 0, high: 0, air: 0, down: 0, boost: 1, on: "" as "step" | "drift" | "" };
let mark = { ...REST };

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
  mark = { ...REST };
}

const spot = new Matrix4();
function dot(k: 0 | 1, x: number, y: number, z: number, flat = true): void {
  const t = trail[k];
  if (!t) return;
  spot.makeScale(1, flat ? 0.12 : 1, 1).setPosition(x, y, z);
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
  const text = state.tab === "jump" ? soaring(me) : state.tab === "land" ? landing(me, was) : running(me, was);
  $("#meter").innerHTML = text.map(([v, unit, what], i) => `<b${i ? ' class="drift"' : ""}>${v}</b> ${unit} ${what}`).join("<br>");
}

type Said = [value: string, unit: string, what: string][];
function running(me: Fighter, was: number): Said {
  const main = state.tab === "dash" ? ST.dash : ST.step;
  const v = Math.hypot(me.vx, me.vz);
  const starts = world.events.some((e) => e.a === 0 && e.t === (state.tab === "dash" ? "dash" : "step"));
  const lets = state.tab === "inertia" && me.st !== was && [ST.rise, ST.dashEnd, ST.act].includes(me.st as 1) && v > 1;
  const y = groundAt(world.stage, me.x, me.z, me.y + 2) + 0.35;
  if ((starts && !(state.tab === "dash" && mark.on)) || (lets && mark.on !== "drift")) {
    wipe();
    mark = { ...REST, x: me.x - me.vx, z: me.z - me.vz, on: me.st === main ? "step" : "drift" };
  } else if (starts) mark.on = "step";
  if (mark.on) {
    const far = Math.hypot(me.x - mark.x, me.z - mark.z);
    if (mark.on === "step") {
      if (me.st === main || was === main) {
        mark.step = far;
        dot(0, me.x, y, me.z);
      } else mark.on = "drift";
    }
    if (mark.on === "drift") {
      mark.total = far;
      if (v > 0.08) dot(1, me.x, y, me.z);
      if (v < 0.05 || (me.st === ST.dash && state.tab !== "dash") || (state.tab === "inertia" && was === ST.land && me.st !== ST.land)) mark.on = "";
    }
  }
  const said: Said = [];
  if (mark.step) said.push([mark.step.toFixed(mark.step < 100 ? 1 : 0), "m", state.tab === "dash" ? "ダッシュ" : "ステップ"]);
  if (mark.total > mark.step + 0.4) said.push([(mark.total - mark.step).toFixed(mark.total < 100 ? 1 : 0), "m", mark.step ? "そのあとの慣性" : "勢いで進んだ距離"]);
  return said;
}

function soaring(me: Fighter): Said {
  if (me.st === ST.rise && !mark.on) {
    wipe();
    mark = { ...REST, y: groundAt(world.stage, me.x, me.z, me.y + 2), on: "step" };
  }
  if (mark.on && me.grounded) mark.on = "";
  if (mark.on) {
    mark.high = Math.max(mark.high, me.y - mark.y);
    mark.air++;
    dot(me.st === ST.rise ? 0 : 1, me.x, me.y + 0.8, me.z, false);
  }
  return mark.air ? [[mark.high.toFixed(0), "m", "高さ"], [(mark.air / 60).toFixed(1), "秒", "空中"]] : [];
}

function landing(me: Fighter, was: number): Said {
  if (me.st === ST.land && was !== ST.land) mark = { ...REST, boost: me.boost / SYSTEM.boostMax };
  if (me.st === ST.land) mark.down++;
  if (me.st === ST.rise) mark.down = 0;
  return mark.down ? [[String(mark.down), "コマ", "着地の硬直"], [`${Math.round(mark.boost * 100)}`, "%", "残っていたブースト"]] : [];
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
  script = parse((SCENES.find((s) => s.id === id)!.script ?? "5").replace("5S", `5${stopOf(state.machine).key}`));
  if (id !== "hand") place();
  paint();
}

function keep(): void {
  past.push({ ...state.mine });
  if (past.length > 80) past.shift();
  other = false;
}

let sliding = "";
function change(to: Values): void {
  const ids = Object.keys(to);
  const next = ids.map((id) => {
    const k = knobOf(id);
    return [id, Math.min(k.max, Math.max(k.min, Math.round(to[id]! / k.step) * k.step))] as const;
  });
  if (next.some(([, v]) => !Number.isFinite(v))) return paint();
  if (!other && next.every(([id, v]) => Math.abs(shown(id, state.mine, state.machine) - v) < 1e-6)) return;
  if (sliding !== ids.join() || other) keep();
  sliding = ids.join();
  for (const [id, v] of next) {
    state.mine[keyOf(id, state.machine)] = knobOf(id).from(v, state.machine);
    if (id === "reach" && state.mine["far"]! < v) state.mine["far"] = v;
    if (id === "far" && state.mine["reach"]! > v) state.mine["reach"] = v;
  }
  apply();
}

function apply(): void {
  write(now());
  remember();
  paint();
}

const near = (a: Values, b: Values, knobs: readonly Knob[]): boolean => knobs.every((k) => Math.abs(shown(k.id, a, state.machine) - shown(k.id, b, state.machine)) < k.step * 0.6);
const show = (k: Knob, v: number): string => v.toFixed(k.step < 1 ? 1 : 0);
const swap = (at: Values): void => {
  keep();
  sliding = "";
  Object.assign(state.mine, at);
  apply();
};

function paint(): void {
  const g = tabOf();
  const key = (id: string): string => keyOf(id, state.machine);
  const base = Object.fromEntries(g.knobs.map((k) => [key(k.id), LIVE[key(k.id)]!]));
  const presets = g.presets.map((p) => ({ name: p.name, at: { ...base, ...Object.fromEntries(Object.entries(p.at).map(([id, v]) => [key(id), knobOf(id).from(v, knobOf(id).own ? state.machine : 0)])) } }));
  $("#tabs").querySelectorAll("button").forEach((b) => {
    b.setAttribute("aria-selected", String(b.dataset["id"] === g.id));
    b.classList.toggle("moved", moved().some(([k]) => GROUPS.find((q) => q.id === b.dataset["id"])!.knobs.includes(k)));
  });
  $("#scenes").replaceChildren(...SCENES.filter((s) => !s.group || s.group === g.id).map((s) => button(s.name, state.scene === s.id, () => pick(s.id))));
  $("#versus").replaceChildren(
    ...[{ name: "既定", at: base }, ...presets].map((p) => button(p.name, !other && near(state.mine, { ...LIVE, ...p.at }, g.knobs), () => swap(p.at))),
    button("既定と比べる", other, () => {
      other = !other;
      apply();
    }, "versus"),
    button("戻す", false, () => {
      const back = past.pop();
      if (!back) return;
      other = false;
      sliding = "";
      Object.assign(state.mine, back);
      apply();
    }, "undo"),
  );
  for (const k of g.knobs) {
    const row = $(`#k-${k.id}`);
    const [v, was] = [shown(k.id, now(), state.machine), shown(k.id, LIVE, state.machine)];
    const input = row.querySelector<HTMLInputElement>("input[type=range]")!;
    const box = row.querySelector<HTMLInputElement>("input[type=number]")!;
    const along = (q: number): string => `${Math.min(100, Math.max(0, ((q - k.min) / (k.max - k.min)) * 100))}%`;
    input.value = String(v);
    if (document.activeElement !== box) box.value = show(k, v);
    row.style.setProperty("--at", along(v));
    row.style.setProperty("--was", along(was));
    row.classList.toggle("moved", Math.abs(v - was) > k.step / 2);
    row.hidden = Boolean(k.idle?.(state.machine));
  }
  $("#knobs").querySelectorAll<HTMLElement>("section").forEach((s) => (s.hidden = s.dataset["id"] !== g.id));
  $("#knobs section:not([hidden]) summary").textContent = `細かい値（${g.knobs.filter((k) => k.fine && !k.idle?.(state.machine)).length}）`;
  $("#map").hidden = g.id !== "jump";
  $<HTMLSelectElement>("#machine").value = String(state.machine);
  $("#tags").innerHTML = state.scene === "hand" ? "<b>W A S D</b>レバー（2回押すとステップ）<b>Space</b>跳ぶ（2回押すとダッシュ）<b>J U</b>撃つ<b>K</b>斬る" : "";
  $("aside").classList.toggle("other", other);
  facts();
}

const known = new Map<string, Study>();
function usual(tab: string): Study {
  const key = `${tab} ${state.machine}`;
  if (!known.has(key)) {
    write(LIVE);
    known.set(key, studyOf(tab, state.machine, LIVE));
    write(now());
  }
  return known.get(key)!;
}

let due = false;
function facts(): void {
  if (due) return;
  due = true;
  requestAnimationFrame(() => {
    due = false;
    const [was, is] = [usual(state.tab), studyOf(state.tab, state.machine, now())];
    const plot = is.plot(was);
    curve.draw(plot);
    if (state.tab === "jump") spread();
    $("#note").textContent = `${plot.note}。細い線は既定`;
    const cell = (v: number, digits = 0, unit = ""): string => (Number.isFinite(v) ? `${v.toFixed(digits)} <i>${unit}</i>` : "―");
    $("#facts").innerHTML = `<thead><tr><td></td><th>いま</th><th>既定</th></tr></thead><tbody>${is.rows.map(([name, v, unit, digits], i) => {
      const old = was.rows[i]![1];
      const same = cell(v, digits, unit) === cell(old, digits, unit);
      return `<tr${same ? "" : ' class="moved"'}><th scope="row">${name}</th><td>${cell(v, digits, unit)}</td><td>${cell(old, digits, unit)}</td></tr>`;
    }).join("")}</tbody>`;
  });
}

const poise = (v: Values, m: number) => ({ light: v[keyOf("light", m)]!, float: v[keyOf("float", m)]! });
function spread(): void {
  field.draw({
    dots: MACHINES.flatMap((q, id) => (q.draft ? [] : [{ id, name: q.name, ...poise(now(), id) }])),
    marks: MARKS, mine: state.machine, was: poise(LIVE, state.machine),
  });
}

function board(machine: number): void {
  if (machine === state.machine) return;
  state.machine = machine;
  sliding = "";
  remember();
  pick(state.scene);
  void open();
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
    const rows = (list: readonly Knob[]): string => list.map((k) => `<div class="knob" id="k-${k.id}"><label for="r-${k.id}">${k.name}</label><span class="num"><input type="number" id="n-${k.id}" aria-label="${k.name}" min="${k.min}" max="${k.max}" step="${k.step}" inputmode="decimal"><i>${k.unit}</i></span><input type="range" id="r-${k.id}" min="${k.min}" max="${k.max}" step="${k.step}"><p>${k.help}</p></div>`).join("");
    s.innerHTML = `${rows(g.knobs.filter((k) => !k.fine))}<details><summary></summary><div>${rows(g.knobs.filter((k) => k.fine))}</div></details>`;
    for (const k of g.knobs) {
      const at = (q: string): HTMLInputElement => s.querySelector<HTMLInputElement>(q)!;
      at(`#r-${k.id}`).oninput = (e) => change({ [k.id]: Number((e.target as HTMLInputElement).value) });
      at(`#n-${k.id}`).onchange = (e) => {
        change({ [k.id]: Number((e.target as HTMLInputElement).value) });
        paint();
      };
    }
    return s;
  }));
  const machines = document.createElement("select");
  machines.id = "machine";
  machines.ariaLabel = "機体";
  MACHINES.forEach((m, i) => !m.draft && machines.add(new Option(m.name, String(i), false, i === state.machine)));
  machines.onchange = () => board(Number(machines.value));
  $("#who").replaceChildren(machines);
  const paces = document.createElement("div");
  paces.className = "row";
  const paintPaces = (): void => paces.replaceChildren(...PACES.map(([, k, name]) => button(name, pace === k, () => {
    pace = k;
    paintPaces();
  })));
  paintPaces();
  $("#options").replaceChildren(paces);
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

const ALL = MACHINES.map((_, i) => i);
const moved = (): [Knob, number][] =>
  KNOBS.flatMap((k) => (k.own ? ALL : [state.machine]).filter((m) => Math.abs(shown(k.id, state.mine, m) - shown(k.id, LIVE, m)) >= k.step * 0.6).map((m): [Knob, number] => [k, m]));
const words = (): string => [MACHINES[state.machine]!.name, ...GROUPS.flatMap((g) => {
  const list = moved().filter(([k]) => g.knobs.includes(k));
  return list.length ? [`${g.name}: ${list.map(([k, m]) => `${k.own ? `${MACHINES[m]!.name} ` : ""}${k.name} ${show(k, shown(k.id, state.mine, m))}${k.unit}`).join("、")}`] : [];
})].join("\n");
const changed = (): Values => Object.fromEntries(moved().map(([k, m]) => [keyOf(k.id, m), state.mine[keyOf(k.id, m)]!]));

async function copy(): Promise<void> {
  const text = `${words()}\n${JSON.stringify(changed())}`;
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
  write(state.mine);
  const data = { at: new Date().toISOString(), machine: MACHINES[state.machine]!.name, words: words(), changed: changed(), raw: raw() };
  write(now());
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

let turn = 0;
async function open(): Promise<void> {
  const mine = ++turn;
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
  if (mine !== turn) return;
  view?.dispose();
  view = null;
  world = createWorld(setup());
  fit();
  const next = new BattleView(renderer, world, [{ slot: 0, target: renderer.getCanvasTarget() }], matchMedia("(max-width: 820px)").matches ? "low" : "mid");
  trail = [0xf2a900, 0x35d3e6].map((color, i) => {
    const dots = new InstancedMesh(new SphereGeometry(i ? 0.55 : 0.8, 14, 8), new MeshBasicNodeMaterial({ color, transparent: true, depthWrite: false, opacity: 0.95 }), DOTS);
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
  if (mine !== turn) return next.dispose();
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
  facts();
}).observe($("#view"));
if (host?.hot?.ready) host.hot.ready(start);
else start(host?.hot?.data ?? {});
