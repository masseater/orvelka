import { Curve, type Plot } from "./curve.ts";
import { Keep, copyOut, settle } from "./host.ts";
import { settled, type Group, type Knob, type Sheet, type Values } from "./sheet.ts";
import type { Theatre } from "./theatre.ts";
import "./base.css";
import "./style.css";

export type Row = readonly [name: string, value: number, unit: string, digits?: number];
export type Said = readonly (readonly [value: string, unit: string, what: string])[];
export interface Study {
  rows: readonly Row[];
  plot: (was: Study) => Plot;
  lines: Readonly<Record<string, readonly (readonly [number, number])[]>>;
}
interface Saved {
  form: number;
  mine: Values;
  live?: Values;
  rider: number;
  tab: string;
  scene: string;
}
interface Subject {
  store: string;
  form: number;
  sheet: Sheet;
  theatre: Theatre;
  names: readonly string[];
  offered: readonly number[];
  scenes: readonly { id: string; name: string; group?: string }[];
  first: Pick<Saved, "tab" | "scene">;
  ranks?: true;
  study: (tab: string, target: number, now: Values) => Study;
  raw: () => object;
  play: (scene: string) => void;
  board: (target: number, was: number) => void;
  follow?: (mine: Values, id: string, v: number) => void;
  drawn?: () => void;
}

export const $ = <T extends Element = HTMLElement>(q: string): T => document.querySelector<T>(q)!;
const PACES = [
  [1, "等速"],
  [0.5, "半分"],
  [0.25, "4分の1"],
] as const;
const STEPS_BACK = 80;
const STUDIES_KEPT = 800;

const show = (k: Knob, v: number): string => v.toFixed(k.step < 1 ? 1 : 0);
const cell = (v: number, digits = 0, unit = ""): string =>
  Number.isFinite(v) ? `${v.toFixed(digits)} <i>${unit}</i>` : "―";
const over = (base: Values, at: Partial<Values>): Values =>
  Object.fromEntries(
    Object.entries({ ...base, ...at }).filter((q): q is [string, number] => q[1] !== undefined),
  );
function button(text: string, on: boolean, go: () => void, cls = ""): HTMLButtonElement {
  const b = document.createElement("button");
  b.type = "button";
  b.textContent = text;
  b.className = cls;
  b.setAttribute("aria-pressed", String(on));
  b.onclick = go;
  return b;
}

export class Panel {
  readonly state: Saved;
  private readonly subject: Subject;
  private readonly store: Keep<Saved>;
  private readonly curve: Curve;
  private readonly known = new Map<string, Study>();
  private readonly past: Values[] = [];
  private other = false;
  private sliding = "";
  private spoken = "";
  private due = false;
  private ranking = 0;

  constructor(subject: Subject) {
    this.subject = subject;
    const { store, form, sheet, offered, first } = subject;
    this.state = { form, mine: { ...sheet.live }, live: sheet.live, rider: offered[0]!, ...first };
    this.store = new Keep(store, () => this.state);
    this.curve = new Curve($<SVGSVGElement>("#curve"), (id, v) => this.change({ [id]: v }));
  }

  get tab(): Group {
    return this.subject.sheet.groups.find((g) => g.id === this.state.tab)!;
  }

  get now(): Values {
    return this.other ? this.subject.sheet.live : this.state.mine;
  }

  begin(open: () => void): void {
    this.store.boot((had) => {
      this.recall(had);
      this.subject.sheet.write(this.state.mine);
      this.build();
      this.pick(this.state.scene);
      open();
      new ResizeObserver(() => this.facts()).observe(this.subject.theatre.holder);
    });
  }

  private recall(had?: Saved): void {
    const { form, sheet, offered, scenes } = this.subject;
    const { state } = this;
    if (had?.form !== form) return;
    state.mine = { ...had.mine };
    for (const [id, v] of Object.entries(sheet.live))
      if (had.live?.[id] === had.mine[id]) state.mine[id] = v;
    if (offered.includes(had.rider)) state.rider = had.rider;
    if (sheet.groups.some((g) => g.id === had.tab)) state.tab = had.tab;
    if (scenes.some((s) => s.id === had.scene)) state.scene = had.scene;
  }

  pick(scene: string): void {
    this.state.scene = scene;
    this.subject.play(scene);
    this.paint();
  }

  board(target: number): void {
    const was = this.state.rider;
    if (target === was) return;
    this.state.rider = target;
    this.sliding = "";
    this.store.remember();
    this.pick(this.state.scene);
    this.subject.board(target, was);
  }

  meter(said: Said): void {
    const text = said
      .map(([v, unit, what], i) => `<b${i ? ' class="drift"' : ""}>${v}</b> ${unit} ${what}`)
      .join("<br>");
    if (text !== this.spoken) $("#meter").innerHTML = this.spoken = text;
  }

  private mark(): void {
    this.past.push({ ...this.state.mine });
    if (this.past.length > STEPS_BACK) this.past.shift();
    this.other = false;
  }

  change(to: Values): void {
    const { state } = this;
    const { sheet, follow } = this.subject;
    const ids = Object.keys(to);
    const next = ids.map((id) => [id, settled(sheet.knobOf(id), to[id]!)] as const);
    if (next.some(([, v]) => !Number.isFinite(v))) return this.paint();
    if (
      !this.other &&
      next.every(([id, v]) => Math.abs(sheet.shown(id, state.mine, state.rider) - v) < 1e-6)
    )
      return;
    if (this.sliding !== ids.join() || this.other) this.mark();
    this.sliding = ids.join();
    for (const [id, v] of next) {
      state.mine[sheet.keyOf(id, state.rider)] = sheet.knobOf(id).from(v, state.rider);
      follow?.(state.mine, id, v);
    }
    this.apply();
  }

  private swap(to: Values): void {
    this.mark();
    this.sliding = "";
    this.state.mine = to;
    this.apply();
  }

  private apply(): void {
    $("#said").textContent = "";
    this.subject.sheet.write(this.now);
    this.store.remember();
    this.paint();
  }

  private paint(): void {
    const g = this.tab;
    const { scene } = this.state;
    const { scenes } = this.subject;
    const moved = new Set(this.moved().map(([k]) => k));
    for (const b of $("#tabs").querySelectorAll("button")) {
      const { id, knobs } = this.subject.sheet.groups.find((q) => q.id === b.dataset["id"])!;
      b.setAttribute("aria-selected", String(id === g.id));
      b.classList.toggle(
        "moved",
        knobs.some((k) => moved.has(k)),
      );
    }
    $("#scenes").replaceChildren(
      ...scenes
        .filter((s) => !s.group || s.group === g.id)
        .map((s) => button(s.name, scene === s.id, () => this.pick(s.id))),
    );
    this.paintVersus(g);
    this.paintKnobs(g);
    $<HTMLSelectElement>("#machine").value = String(this.state.rider);
    $("#tags").hidden = scene !== "hand";
    $("aside").classList.toggle("other", this.other);
    this.facts();
  }

  private paintVersus(g: Group): void {
    const { live, keyOf, knobOf, shown } = this.subject.sheet;
    const { rider, mine } = this.state;
    const base = Object.fromEntries(
      g.knobs.map((k) => [keyOf(k.id, rider), live[keyOf(k.id, rider)]]),
    );
    const choices = [
      { name: "既定", at: base },
      ...g.presets.map(({ name, at }) => ({
        name,
        at: {
          ...base,
          ...Object.fromEntries(
            Object.entries(at).map(([id, v]) => [keyOf(id, rider), knobOf(id).from(v, rider)]),
          ),
        },
      })),
    ];
    const isOn = (at: Partial<Values>): boolean =>
      !this.other &&
      g.knobs.every(
        (k) =>
          Math.abs(shown(k.id, mine, rider) - shown(k.id, over(live, at), rider)) < k.step * 0.6,
      );
    $("#versus").replaceChildren(
      ...choices.map(({ name, at }) => button(name, isOn(at), () => this.swap(over(mine, at)))),
      button(
        "既定と比べる",
        this.other,
        () => {
          this.other = !this.other;
          this.apply();
        },
        "versus",
      ),
      button("戻す", false, () => this.undo(), "undo"),
    );
  }

  private undo(): void {
    const back = this.past.pop();
    if (!back) return;
    this.other = false;
    this.sliding = "";
    this.state.mine = back;
    this.apply();
  }

  private paintKnobs(g: Group): void {
    const { live, shown } = this.subject.sheet;
    const { rider } = this.state;
    for (const k of g.knobs) {
      const row = $(`#k-${k.id}`);
      const [v, was] = [shown(k.id, this.now, rider), shown(k.id, live, rider)];
      const input = row.querySelector<HTMLInputElement>("input[type=range]")!;
      const box = row.querySelector<HTMLInputElement>("input[type=number]")!;
      const along = (q: number): string =>
        `${Math.min(100, Math.max(0, ((q - k.min) / (k.max - k.min)) * 100))}%`;
      input.value = String(v);
      if (document.activeElement !== box) box.value = show(k, v);
      row.style.setProperty("--at", along(v));
      row.style.setProperty("--was", along(was));
      row.classList.toggle("moved", Math.abs(v - was) > k.step / 2);
      row.hidden = Boolean(k.idle?.(rider));
    }
    for (const s of $("#knobs").querySelectorAll<HTMLElement>("section"))
      s.hidden = s.dataset["id"] !== g.id;
    for (const h of document.querySelectorAll("#knobs section:not([hidden]) .mine"))
      h.textContent = `${this.subject.names[rider]!} だけ`;
    const fine = g.knobs.filter((k) => k.fine && !k.idle?.(rider));
    const whose = fine.some((k) => k.own) ? `${this.subject.names[rider]!} だけ` : "全機";
    for (const h of document.querySelectorAll("#knobs section:not([hidden]) summary"))
      h.textContent = `${whose}の細かい値（${fine.length}）`;
  }

  private keyFor(target: number, v: Values): string {
    const { knobs, shown } = this.subject.sheet;
    return [this.state.tab, target, ...knobs.map((k) => shown(k.id, v, target))].join();
  }

  private studyOf(target: number, v: Values): Study {
    const { sheet, study } = this.subject;
    const key = this.keyFor(target, v);
    const had = this.known.get(key);
    if (had) return had;
    if (this.known.size > STUDIES_KEPT) this.known.clear();
    sheet.write(v);
    const got = study(this.state.tab, target, v);
    sheet.write(this.now);
    this.known.set(key, got);
    return got;
  }

  private facts(): void {
    if (this.due) return;
    this.due = true;
    requestAnimationFrame(() => {
      this.due = false;
      const { rider } = this.state;
      const { sheet, ranks, drawn } = this.subject;
      const [was, is] = [this.studyOf(rider, sheet.live), this.studyOf(rider, this.now)];
      const plot = is.plot(was);
      this.curve.draw(plot);
      drawn?.();
      $("#note").textContent = `${plot.note}。細い線は既定`;
      $("#facts").innerHTML =
        `<thead><tr><td></td><th>いま</th><th>既定</th>${ranks ? "<th>全機の中で</th>" : ""}</tr></thead><tbody>${is.rows
          .map(([name, v, unit, digits], i) => {
            const old = was.rows[i]![1];
            const same = cell(v, digits, unit) === cell(old, digits, unit);
            return `<tr${same ? "" : ' class="moved"'}><th scope="row">${name}</th><td>${cell(v, digits, unit)}</td><td>${cell(old, digits, unit)}</td>${ranks ? '<td class="rank"></td>' : ""}</tr>`;
          })
          .join("")}</tbody>`;
      if (ranks) this.rank();
    });
  }

  private rank(): void {
    clearTimeout(this.ranking);
    const { offered, names } = this.subject;
    const { rider } = this.state;
    const left = offered.find((t) => !this.known.has(this.keyFor(t, this.now)));
    if (left !== undefined) {
      this.ranking = window.setTimeout(() => {
        this.studyOf(left, this.now);
        this.rank();
      }, 40);
      return;
    }
    const all = offered.map((t) => ({ t, rows: this.studyOf(t, this.now).rows }));
    $("#facts")
      .querySelectorAll(".rank")
      .forEach((box, i) => {
        const spots = all
          .map(({ t, rows }) => ({ t, row: rows[i]! }))
          .filter(({ row }) => Number.isFinite(row[1]))
          .toSorted((a, b) => Number(a.t === rider) - Number(b.t === rider));
        const least = Math.min(...spots.map(({ row }) => row[1]));
        const span = Math.max(...spots.map(({ row }) => row[1])) - least;
        box.innerHTML =
          span > 0
            ? `<div>${spots
                .map(
                  ({ t, row: [, v, unit, digits] }) =>
                    `<span${t === rider ? ' class="me"' : ""} style="left:${(((v - least) / span) * 100).toFixed(1)}%" title="${names[t]!} ${v.toFixed(digits ?? 0)}${unit}"></span>`,
                )
                .join("")}</div>`
            : "";
      });
  }

  private build(): void {
    const { names, offered, scenes, sheet } = this.subject;
    $("#tabs").replaceChildren(
      ...sheet.groups.map((g) => {
        const b = button(g.name, false, () => {
          this.state.tab = g.id;
          this.pick(scenes.find((s) => s.group === g.id)!.id);
        });
        b.dataset["id"] = g.id;
        b.setAttribute("role", "tab");
        b.removeAttribute("aria-pressed");
        return b;
      }),
    );
    $("#tabs").hidden = sheet.groups.length < 2;
    $("#knobs").replaceChildren(...sheet.groups.map((g) => this.section(g)));
    const machines = document.createElement("select");
    machines.id = "machine";
    machines.ariaLabel = "機体";
    for (const t of offered)
      machines.add(new Option(names[t], String(t), false, t === this.state.rider));
    machines.onchange = () => this.board(Number(machines.value));
    $("#who").replaceChildren(machines);
    this.buildPaces();
    $("#copy").onclick = () => this.copy();
    $("#fix").onclick = () => this.decide();
  }

  private section(g: Group): HTMLElement {
    const s = document.createElement("section");
    s.dataset["id"] = g.id;
    const rows = (list: readonly Knob[]): string =>
      list
        .map(
          (k) =>
            `<div class="knob" id="k-${k.id}"><label for="r-${k.id}">${k.name}</label><span class="num"><input type="number" id="n-${k.id}" aria-label="${k.name}" min="${k.min}" max="${k.max}" step="${k.step}" inputmode="decimal"><i>${k.unit}</i></span><input type="range" id="r-${k.id}" min="${k.min}" max="${k.max}" step="${k.step}"><p>${k.help}</p></div>`,
        )
        .join("");
    const [own, all, fine] = [
      g.knobs.filter((k) => k.own && !k.fine),
      g.knobs.filter((k) => !k.own && !k.fine),
      g.knobs.filter((k) => k.fine),
    ];
    s.innerHTML = [
      own.length && `<h2 class="mine"></h2>${rows(own)}`,
      all.length && `<h2>全機</h2>${rows(all)}`,
      fine.length && `<details><summary></summary><div>${rows(fine)}</div></details>`,
    ]
      .filter(Boolean)
      .join("");
    for (const k of g.knobs) {
      const at = (q: string): HTMLInputElement => s.querySelector<HTMLInputElement>(q)!;
      at(`#r-${k.id}`).oninput = (e) =>
        this.change({ [k.id]: Number((e.target as HTMLInputElement).value) });
      at(`#n-${k.id}`).onchange = (e) => {
        this.change({ [k.id]: Number((e.target as HTMLInputElement).value) });
        this.paint();
      };
    }
    return s;
  }

  private buildPaces(): void {
    const { theatre } = this.subject;
    const paces = document.createElement("div");
    paces.className = "row";
    const paint = (): void =>
      paces.replaceChildren(
        ...PACES.map(([pace, name]) =>
          button(name, theatre.pace === pace, () => {
            theatre.pace = pace;
            paint();
          }),
        ),
      );
    paint();
    $("#options").replaceChildren(paces);
  }

  private moved(): [Knob, number][] {
    const { knobs, keyOf, live, shown } = this.subject.sheet;
    const { mine, rider } = this.state;
    const all = this.subject.names.map((_, t) => t);
    return knobs.flatMap((k) =>
      (k.own ? all.filter((t) => keyOf(k.id, t) in mine) : [rider])
        .filter((t) => Math.abs(shown(k.id, mine, t) - shown(k.id, live, t)) >= k.step * 0.6)
        .map((t): [Knob, number] => [k, t]),
    );
  }

  private get words(): string {
    const { names, sheet } = this.subject;
    const { mine, rider } = this.state;
    const said = ([k, t]: [Knob, number]): string =>
      `${k.own ? `${names[t]!} ` : ""}${k.name} ${show(k, sheet.shown(k.id, mine, t))}${k.unit}`;
    return [
      names[rider],
      ...sheet.groups.flatMap((g) => {
        const list = this.moved().filter(([k]) => g.knobs.includes(k));
        return list.length ? [`${g.name}: ${list.map(said).join("、")}`] : [];
      }),
    ].join("\n");
  }

  private get changed(): Values {
    const { keyOf } = this.subject.sheet;
    return Object.fromEntries(
      this.moved().map(([k, t]) => [keyOf(k.id, t), this.state.mine[keyOf(k.id, t)]!]),
    );
  }

  private get letter(): string {
    return `${document.title}\n${this.words}\n${JSON.stringify(this.changed)}`;
  }

  private still(): boolean {
    const still = !this.moved().length;
    if (still) $("#said").textContent = "動かした値がない";
    return still;
  }

  private copy(): void {
    if (!this.still()) void copyOut(this.letter, $("#said"));
  }

  private decide(): void {
    if (this.still()) return;
    const { names, raw, sheet } = this.subject;
    sheet.write(this.state.mine);
    const pick = {
      machine: names[this.state.rider]!,
      words: this.words,
      changed: this.changed,
      raw: raw(),
    };
    sheet.write(this.now);
    void settle(pick, this.letter, $("#said"));
  }
}
