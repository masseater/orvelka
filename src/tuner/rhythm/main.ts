import { Sound } from "#/audio/index.ts";
import { Devices, defaultBindings } from "#/controls/index.ts";
import { replot } from "#/sim/index.ts";
import { createRenderer } from "#/stage/index.ts";
import { CARDS, MACHINES, isMelee, type MeleeStage, type MoveCard } from "#/tuning/index.ts";
import { Keep, copyOut, settle, unpack } from "../host.ts";
import { Theatre } from "../theatre.ts";
import { Bout } from "./bout.ts";
import { TALL, glyph, sheet } from "./draw.ts";
import {
  DIALS,
  STYLES,
  beatOf,
  fit,
  scoreOf,
  tune,
  type Beat,
  type Dial,
  type Score,
} from "./score.ts";
import "../base.css";
import "./style.css";

interface Saved {
  form: number;
  machine: number;
  card: string;
  stage: number;
  whole: number;
  mine: Record<string, Beat[]>;
}

unpack();
const FORM = 1;
const PAD = 18;
const MINI = { base: 27, tall: 24 };
const NAMES: Record<string, string> = {
  "melee.n": "N格闘",
  "melee.f": "前格闘",
  "melee.s": "横格闘",
  "melee.b": "後格闘",
  "melee.d": "BD格闘",
};
const DIAL_NAMES: Record<Dial, string> = {
  start: "溜め",
  stop: "止まる",
  freeze: "相手だけ止まる",
  leave: "次へ移るまで",
  rest: "終わりの隙",
};
const PACES = [
  [1, "等速"],
  [0.5, "2分の1"],
  [0.2, "5分の1"],
] as const;

const $ = <T extends Element = HTMLElement>(q: string): T => document.querySelector<T>(q)!;
const melees = (machine: number): MoveCard[] =>
  [...CARDS.values()].filter(
    (c) => c.machine === machine && isMelee(c.def) && c.weapon !== "super" && !c.fly,
  );
const stagesOf = (id: string): MeleeStage[] => {
  const { def } = CARDS.get(id)!;
  return isMelee(def) ? def.stages : [];
};
const nameOf = (c: MoveCard): string => NAMES[c.key] ?? c.def.label;
const ALL = MACHINES.flatMap((_, m) => melees(m));
const GAME = new Map(ALL.map((c) => [c.id, structuredClone(stagesOf(c.id))]));
const gameBeats = (id: string): Beat[] => GAME.get(id)!.map(beatOf);

const state: Saved = {
  form: FORM,
  machine: 0,
  card: melees(0)[0]!.id,
  stage: 0,
  whole: 1,
  mine: {},
};
const past: string[] = [];
let versus = false;
const keep = new Keep<Saved>("orvelka-rhythm", () => state);
const theatre = new Theatre(await createRenderer(), $("#view"));
const bout = new Bout(theatre.renderer);
const devices = new Devices(defaultBindings());
let sound: Sound | null = null;

const beatsOf = (id: string): Beat[] => state.mine[id] ?? gameBeats(id);

function lay(id: string): void {
  const def = CARDS.get(id)!.def;
  if (!isMelee(def)) return;
  GAME.get(id)!.forEach((s, i) => {
    const stage = def.stages[i]!;
    Object.assign(stage, { freeze: 0 }, structuredClone(s));
    if (versus) return;
    const b = beatsOf(id)[i]!;
    const long = (v: number): number => Math.round(v * state.whole);
    tune(stage, { ...b, stop: long(b.stop), freeze: long(b.freeze) });
  });
  replot(def);
}
const layAll = (): void => ALL.forEach((c) => lay(c.id));

function remember(): void {
  past.push(JSON.stringify({ mine: state.mine, whole: state.whole }));
  if (past.length > 100) past.shift();
}

let holding = "";
function change(i: number, dial: Dial, v: number): void {
  const id = state.card;
  const stage = GAME.get(id)![i]!;
  const beats = beatsOf(id).map((b) => ({ ...b }));
  const next = fit(stage, dial, v);
  if (beats[i]![dial] === next) return;
  if (holding !== `${id}${i}${dial}`) remember();
  holding = `${id}${i}${dial}`;
  beats[i]![dial] = next;
  put(id, beats);
}
function put(id: string, beats: Beat[]): void {
  const game = gameBeats(id);
  if (beats.every((b, i) => DIALS.every((d) => b[d] === game[i]![d]))) delete state.mine[id];
  else state.mine[id] = beats;
  lay(id);
  keep.remember();
  paint();
}

function choose(id: string, play = true): void {
  const c = CARDS.get(id)!;
  const moved = c.machine !== state.machine;
  Object.assign(state, { card: id, machine: c.machine, stage: 0 });
  holding = "";
  keep.remember();
  paint();
  if (moved) return void open();
  if (play) bout.play(id);
}

function button(text: string, on: boolean | null, go: () => void): HTMLButtonElement {
  const b = document.createElement("button");
  b.type = "button";
  b.textContent = text;
  if (on !== null) b.setAttribute("aria-pressed", String(on));
  b.onclick = go;
  return b;
}

const scoreNow = (id: string): Score => scoreOf(stagesOf(id));

function paintAxis(): void {
  const mine = scoreNow(state.card);
  const game = scoreOf(GAME.get(state.card)!);
  const long = Math.max(mine.total, game.total, 90);
  const px = Math.max(3.2, ($("#roll").clientWidth - PAD * 2) / long);
  const svg = $<SVGSVGElement>("#axis");
  svg.setAttribute("width", String(Math.ceil(long * px + PAD * 2)));
  svg.setAttribute("height", String(TALL.all));
  svg.setAttribute("viewBox", `${-PAD} 0 ${Math.ceil(long * px + PAD * 2)} ${TALL.all}`);
  svg.dataset["px"] = String(px);
  svg.innerHTML = sheet({ mine, game, px, picked: state.stage, broken: bout.broken });
}

function paintDials(): void {
  const beats = beatsOf(state.card);
  const i = Math.min(state.stage, beats.length - 1);
  const [b, was] = [beats[i]!, gameBeats(state.card)[i]!];
  const last = i === beats.length - 1;
  const shown = DIALS.filter((d) => (last ? d !== "leave" : d !== "rest"));
  const box = $("#dials");
  const key = `${state.card}${i}`;
  if (box.dataset["key"] !== key) {
    box.dataset["key"] = key;
    box.innerHTML = `<b>${beats.length > 1 ? `${i + 1}段目` : "1段だけ"}</b>${shown
      .map(
        (d) =>
          `<label data-dial="${d}"><span>${DIAL_NAMES[d]}</span><input type="number" id="n-${d}" inputmode="numeric" min="0" max="80"><i></i></label>`,
      )
      .join("")}`;
    box
      .querySelectorAll("input")
      .forEach(
        (n) =>
          (n.onchange = () => change(state.stage, n.id.slice(2) as Dial, Math.round(+n.value))),
      );
  }
  for (const d of shown) {
    const row = box.querySelector(`[data-dial=${d}]`)!;
    const n = row.querySelector("input")!;
    if (document.activeElement !== n || +n.value !== b[d]) n.value = String(b[d]);
    row.querySelector("i")!.textContent = b[d] === was[d] ? "" : `変更前 ${was[d]}`;
  }
}

function paintStrings(): void {
  const box = $("#strings");
  if (!box.childElementCount)
    box.replaceChildren(
      ...MACHINES.map((m, i) => {
        const part = document.createElement("section");
        part.dataset["machine"] = String(i);
        const title = document.createElement("h2");
        title.textContent = m.name;
        part.append(
          title,
          ...melees(i).map((c) => {
            const b = button("", null, () => choose(c.id));
            b.dataset["card"] = c.id;
            const name = document.createElement("span");
            name.textContent = nameOf(c);
            const roll = document.createElementNS("http://www.w3.org/2000/svg", "svg");
            roll.setAttribute("aria-hidden", "true");
            b.append(name, roll);
            return b;
          }),
        );
        return part;
      }),
    );
  const longest = Math.max(...ALL.map((c) => scoreNow(c.id).total));
  const px = Math.max(0.6, (box.clientWidth - 168) / longest);
  box.querySelectorAll<HTMLElement>("[data-card]").forEach((b) => {
    const id = b.dataset["card"]!;
    const score = scoreNow(id);
    const roll = b.querySelector("svg")!;
    const key = JSON.stringify([px, score]);
    b.setAttribute("aria-current", String(id === state.card));
    b.classList.toggle("moved", id in state.mine);
    if (roll.dataset["key"] === key) return;
    roll.dataset["key"] = key;
    roll.setAttribute("width", String(Math.ceil(score.total * px + 2)));
    roll.setAttribute("height", String(MINI.base + 3));
    roll.innerHTML = glyph(score, { ...MINI, px });
  });
}

function paint(): void {
  paintAxis();
  paintDials();
  paintStrings();
  $("#hands").replaceChildren(
    button("繰り返す", !bout.hand, () => bout.play(state.card)),
    button("自分で動かす", bout.hand, () => bout.take()),
  );
  $("#tags").hidden = !bout.hand;
  $("#eyes").replaceChildren(
    ...(
      [
        [false, "試合の視点"],
        [true, "横から"],
      ] as const
    ).map(([side, name]) =>
      button(name, bout.side === side, () => {
        bout.look(side);
        paint();
      }),
    ),
  );
  $("#paces").replaceChildren(
    ...PACES.map(([k, name]) =>
      button(name, theatre.pace === k, () => {
        theatre.pace = k;
        paint();
      }),
    ),
  );
  $("#styles").replaceChildren(
    ...STYLES.map((s) =>
      button(s.name, null, () => {
        remember();
        const beats = beatsOf(state.card);
        put(
          state.card,
          beats.map((b, i) => {
            const told = { ...b, ...s.beat(i, i === beats.length - 1) };
            const stage = GAME.get(state.card)![i]!;
            for (const d of DIALS) told[d] = fit(stage, d, told[d]);
            return told;
          }),
        );
      }),
    ),
  );
  $("#versus").setAttribute("aria-pressed", String(versus));
  $("#sound").setAttribute("aria-pressed", String(sound?.playing ?? false));
  $<HTMLInputElement>("#scale").value = String(state.whole);
  $("#times").textContent = `${Math.round(state.whole * 100)}%`;
  $<HTMLSelectElement>("#machine").value = String(state.machine);
  $<HTMLButtonElement>("#undo").disabled = !past.length;
}

const words = (): string =>
  [
    ...(state.whole === 1 ? [] : [`全機の止まる長さ ${Math.round(state.whole * 100)}%`]),
    ...Object.entries(state.mine).map(([id, beats]) => {
      const c = CARDS.get(id)!;
      const rows = beats.map((b, i) => {
        const was = gameBeats(id)[i]!;
        const moved = DIALS.filter((d) => b[d] !== was[d]);
        return moved.length
          ? `${i + 1}段目 ${moved.map((d) => `${DIAL_NAMES[d]} ${was[d]}→${b[d]}`).join("、")}`
          : "";
      });
      return `${MACHINES[c.machine]!.name} ${nameOf(c)}: ${rows.filter(Boolean).join("。")}`;
    }),
  ].join("\n");

const told = (): string =>
  `${words()}\n${JSON.stringify({ whole: state.whole, mine: state.mine })}`;

function drag(e: PointerEvent): void {
  const svg = $<SVGSVGElement>("#axis");
  const spot = (e.target as Element).closest<SVGElement>("[data-stage]");
  if (!spot) return;
  const i = Number(spot.dataset["stage"]);
  const dial = spot.dataset["dial"] as Dial | undefined;
  state.stage = i;
  paint();
  if (!dial) return;
  e.preventDefault();
  const px = Number(svg.dataset["px"]);
  const from = e.clientX;
  const was = beatsOf(state.card)[i]![dial];
  const scale = dial === "stop" || dial === "freeze" ? state.whole : 1;
  const move = (q: PointerEvent): void => change(i, dial, was + (q.clientX - from) / px / scale);
  const stop = (): void => {
    holding = "";
    removeEventListener("pointermove", move);
    removeEventListener("pointerup", stop);
    removeEventListener("pointercancel", stop);
  };
  addEventListener("pointermove", move);
  addEventListener("pointerup", stop);
  addEventListener("pointercancel", stop);
}

function wire(): void {
  const machines = $<HTMLSelectElement>("#machine");
  MACHINES.forEach((m, i) => machines.add(new Option(m.name, String(i))));
  machines.onchange = () => {
    choose(melees(Number(machines.value))[0]!.id);
    $(`[data-machine="${machines.value}"]`).scrollIntoView({ block: "start" });
  };
  $("#axis").addEventListener("pointerdown", (e) => drag(e as PointerEvent));
  $("#versus").onclick = () => {
    versus = !versus;
    layAll();
    paint();
  };
  $("#sound").onclick = () => {
    if (sound) sound.rest(sound.playing);
    else {
      sound = new Sound(false);
      sound.volume = { sfx: 0.8, music: 0 };
      sound.start();
    }
    setTimeout(paint, 200);
  };
  const scale = $<HTMLInputElement>("#scale");
  scale.onpointerdown = scale.onkeydown = remember;
  scale.oninput = () => {
    state.whole = Number(scale.value);
    layAll();
    keep.remember();
    paint();
  };
  $("#undo").onclick = () => {
    const back = past.pop();
    if (!back) return;
    Object.assign(state, JSON.parse(back) as Pick<Saved, "mine" | "whole">);
    holding = "";
    layAll();
    keep.remember();
    paint();
  };
  $("#copy").onclick = () => void copyOut(told(), $("#said"));
  $("#fix").onclick = () => {
    const { whole, mine } = state;
    void settle({ words: words(), whole, mine }, told(), $("#said"));
  };
  new ResizeObserver(() => {
    paintAxis();
    paintStrings();
  }).observe($("#roll"));
}

async function open(): Promise<void> {
  $("#boot").hidden = false;
  const shown = await bout.open(
    state.machine,
    () => theatre.fit(),
    (part) => void ($("#load").textContent = `${Math.round(part * 100)}%`),
  );
  if (!shown) return;
  bout.play(state.card);
  $("#boot").hidden = true;
}

function show(alpha: number): void {
  devices.settle();
  if (!bout.view) return;
  bout.view.frame(alpha, () => theatre.aspect);
  const mark = document.querySelector<SVGPathElement>("#now");
  const px = Number($<SVGSVGElement>("#axis").dataset["px"]);
  mark?.setAttribute("transform", `translate(${Math.max(0, bout.at) * px} 0)`);
  mark?.classList.toggle("off", bout.at < 0 || bout.key !== state.card);
}

let broken = -1;
function tick(): void {
  if (!bout.view) return;
  bout.tick(devices.read(["keysA", "pad0"]));
  const { follow } = bout.view.viewers[0]!;
  sound?.battle(
    bout.world,
    [{ slot: 0, heading: follow.heading, bias: 0 }],
    [[]],
    bout.view.bodies(),
  );
  if (bout.key === state.card && bout.broken !== broken && bout.at > 0) {
    broken = bout.broken;
    paintAxis();
  }
}

keep.boot((had) => {
  if (had?.form === FORM && CARDS.has(had.card)) {
    Object.assign(state, had);
    state.mine = Object.fromEntries(
      Object.entries(had.mine).filter(([id, b]) => GAME.get(id)?.length === b.length),
    );
  }
  layAll();
  wire();
  paint();
  $(`[data-machine="${state.machine}"]`).scrollIntoView({ block: "start" });
  bout.onString = (id) => {
    if (GAME.has(id) && id !== state.card) choose(id, false);
  };
  bout.onHand = paint;
  void open().then(
    () =>
      theatre.run({
        poll: (now) => devices.poll(now),
        tick,
        show,
      }),
    (e: unknown) =>
      void ($("#boot").textContent =
        `読み込めなかった: ${e instanceof Error ? e.message : String(e)}`),
  );
});
