import { Curve } from "./curve.ts";
import { $, button } from "./dom.ts";
import { Field, type Spot } from "./field.ts";
import { Keep, copyOut, settle } from "./host.ts";
import { HAND, type Said } from "./player.ts";
import { pegOf, record, type Take } from "./record.ts";
import { Timeline, type Peg, type Roll } from "./roll.ts";
import type { Scene, Screen, Study } from "./screen.ts";
import { Shelf } from "./shelf.ts";
import { digits, settled, type Group, type Knob, type Values } from "./sheet.ts";
import type { Theatre } from "./theatre.ts";

interface Saved {
  form: number;
  mine: Values;
  live?: Values;
  rider: number;
  tab: string;
  scene: string;
}
interface Stagehand {
  play: (scene: string) => void;
  board: (target: number) => void;
}

const STEPS_BACK = 80;
const KEPT = 800;
const CALM = 90;
const FRAMES = "コマ";
const HANDS: Scene = { id: HAND, name: "自分で動かす" };

const show = (k: Knob, v: number): string => v.toFixed(digits(k));
const cell = (v: number, places = 0, unit = ""): string =>
  Number.isFinite(v) ? `${v.toFixed(places)} <i>${unit}</i>` : "―";
const over = (base: Values, at: Partial<Values>): Values =>
  Object.fromEntries(
    Object.entries({ ...base, ...at }).filter((q): q is [string, number] => q[1] !== undefined),
  );

class Known<T> {
  private readonly had = new Map<string, T>();
  has(key: string): boolean {
    return this.had.has(key);
  }
  get(key: string, make: () => T): T {
    if (!this.had.has(key)) {
      if (this.had.size > KEPT) this.had.clear();
      this.had.set(key, make());
    }
    return this.had.get(key)!;
  }
}

export class Panel {
  readonly state: Saved;
  private readonly screen: Screen;
  private readonly theatre: Theatre;
  private readonly on: Stagehand;
  private readonly store: Keep<Saved>;
  private readonly scenes: readonly Scene[];
  private readonly curve: Curve;
  private readonly field: Field;
  private readonly timeline: Timeline;
  private readonly shelf: Shelf | undefined;
  private readonly studies = new Known<Study>();
  private readonly takes = new Known<Take>();
  private readonly pegs = new Known<Peg | undefined>();
  private readonly past: Values[] = [];
  private other = false;
  private sliding = "";
  private spoken = "";
  private due = false;
  private ranking = 0;
  private rolling = 0;

  constructor(name: string, screen: Screen, theatre: Theatre, on: Stagehand) {
    const { form, sheet, offered, first, store = `orvelka-${name}`, shelf } = screen;
    this.screen = screen;
    this.theatre = theatre;
    this.on = on;
    this.scenes = [HANDS, ...screen.scenes];
    this.state = { form, mine: { ...sheet.live }, live: sheet.live, rider: offered[0]!, ...first };
    this.store = new Keep(store, () => this.state);
    this.curve = new Curve($<SVGSVGElement>("#curve"), (id, v) => this.change({ [id]: v }));
    this.field = new Field(
      $<SVGSVGElement>("#field"),
      (to) => this.roam(to),
      (target) => this.board(target),
    );
    this.timeline = new Timeline($("#roll"), {
      value: (id) => sheet.shown(id, this.now, this.state.rider),
      pull: (id, v) => this.change({ [id]: v }),
      pick: (tab) => this.turn(tab),
    });
    document.body.classList.toggle("shelved", !!shelf);
    if (shelf) {
      $("#desk").append($("#tabs"), $("#body"));
      this.shelf = new Shelf(
        $("#shelf"),
        offered.map((t) => [t, shelf(t)] as const),
        (t) => this.board(t),
      );
    }
  }

  private get tab(): Group {
    return this.screen.sheet.groups.find((g) => g.id === this.state.tab)!;
  }

  private get now(): Values {
    return this.other ? this.screen.sheet.live : this.state.mine;
  }

  begin(open: () => void): void {
    this.store.boot((had) => {
      this.recall(had);
      this.screen.sheet.write(this.state.mine);
      this.build();
      this.paint();
      open();
      new ResizeObserver(() => this.facts()).observe(this.theatre.holder);
    });
  }

  private recall(had?: Saved): void {
    const { form, sheet, offered } = this.screen;
    const { state } = this;
    if (had?.form !== form) return;
    state.mine = { ...had.mine };
    for (const [id, v] of Object.entries(sheet.live))
      if (had.live?.[id] === had.mine[id]) state.mine[id] = v;
    if (offered.includes(had.rider)) state.rider = had.rider;
    if (this.tabs(state.rider).some((g) => g.id === had.tab)) state.tab = had.tab;
    if (this.scenes.some((s) => s.id === had.scene)) state.scene = had.scene;
  }

  private tabs(target: number): readonly Group[] {
    return this.screen.sheet.groups.filter((g) => g.knobs.some((k) => !k.idle?.(target)));
  }

  pick(scene: string): void {
    this.state.scene = scene;
    this.on.play(scene);
    this.paint();
  }

  private turn(tab: string): void {
    if (tab === this.state.tab) return;
    this.state.tab = tab;
    const { scenes } = this;
    const { group } = scenes.find((s) => s.id === this.state.scene)!;
    this.sliding = "";
    if (group && group !== tab) this.pick(scenes.find((s) => s.group === tab)!.id);
    else this.paint();
  }

  board(target: number): void {
    if (target === this.state.rider) return;
    this.notice(target);
    this.on.board(target);
  }

  notice(target: number): void {
    const { state } = this;
    if (target === state.rider) return;
    state.rider = target;
    const tabs = this.tabs(target);
    if (!tabs.some((g) => g.id === state.tab)) state.tab = tabs[0]!.id;
    this.sliding = "";
    this.store.remember();
    this.paint();
  }

  follow(said: Said, at: number, broken: number): void {
    const text = said
      .map(([v, unit, what], i) => `<b${i ? ' class="drift"' : ""}>${v}</b> ${unit} ${what}`)
      .join("<br>");
    if (text !== this.spoken) $("#meter").innerHTML = this.spoken = text;
    this.timeline.mark(at, broken);
  }

  private mark(): void {
    this.past.push({ ...this.state.mine });
    if (this.past.length > STEPS_BACK) this.past.shift();
    this.other = false;
  }

  private change(to: Values): void {
    const { state } = this;
    const { sheet, follow } = this.screen;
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
    this.screen.sheet.write(this.now);
    this.store.remember();
    this.paint();
  }

  private paint(): void {
    const g = this.tab;
    const { scene, rider } = this.state;
    const { sheet, shelf } = this.screen;
    const moved = this.moved();
    const tabs = this.tabs(rider);
    for (const b of $("#tabs").querySelectorAll("button")) {
      const { id, knobs } = sheet.groups.find((q) => q.id === b.dataset["id"])!;
      b.hidden = !tabs.some((q) => q.id === id);
      b.setAttribute("aria-selected", String(id === g.id));
      b.classList.toggle(
        "moved",
        moved.some(([k, t]) => knobs.includes(k) && (!shelf || t === rider)),
      );
    }
    $("#tabs").hidden = tabs.length < 2;
    $("#scenes").replaceChildren(
      ...this.scenes
        .filter((s) => !s.group || s.group === g.id)
        .map((s) => button(s.name, scene === s.id, () => this.pick(s.id))),
    );
    this.paintVersus(g);
    this.paintKnobs(g);
    $<HTMLSelectElement>("#machine").value = String(rider);
    $("#tags").hidden = $("#pad").hidden = $("#keep").hidden = scene !== HAND;
    document.body.classList.toggle("other", this.other);
    this.shelf?.draw(rider, new Set(moved.filter(([k]) => k.own).map(([, t]) => t)));
    this.facts();
  }

  private paintVersus(g: Group): void {
    const { shelf, sheet } = this.screen;
    const { live, keyOf, knobOf, shown } = sheet;
    const { rider, mine } = this.state;
    const reach = shelf ? sheet.knobs.filter((k) => k.own && !k.idle?.(rider)) : g.knobs;
    const base = Object.fromEntries(
      reach.map((k) => [keyOf(k.id, rider), live[keyOf(k.id, rider)]]),
    );
    const choices = [
      { name: "既定", at: base },
      ...(g.presets ?? []).map(({ name, at }) => ({
        name,
        at: {
          ...base,
          ...Object.fromEntries(
            Object.entries(typeof at === "function" ? at(rider) : at).map(([id, v]) => [
              keyOf(id, rider),
              knobOf(id).from(v, rider),
            ]),
          ),
        },
      })),
    ];
    const isOn = (at: Partial<Values>): boolean =>
      !this.other &&
      reach.every(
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
      button("戻す", null, () => this.undo()),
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
    const { names, sheet } = this.screen;
    const { live, shown, common } = sheet;
    const { rider } = this.state;
    for (const k of [...g.knobs, ...(common?.knobs ?? [])]) {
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
      h.textContent = `${names[rider]!} だけ`;
    const fine = g.knobs.filter((k) => k.fine && !k.idle?.(rider));
    const whose = fine.some((k) => k.own) ? `${names[rider]!} だけ` : "全機";
    for (const h of document.querySelectorAll("#knobs section:not([hidden]) summary"))
      h.textContent = `${whose}の細かい値（${fine.length}）`;
  }

  private keyFor(target: number, v: Values): string {
    const { knobs, shown } = this.screen.sheet;
    const values = knobs.map((k) => (k.idle?.(target) ? "" : shown(k.id, v, target)));
    return [this.state.tab, target, ...values].join();
  }

  private under<T>(v: Values, look: () => T): T {
    const { sheet } = this.screen;
    sheet.write(v);
    const got = look();
    sheet.write(this.now);
    return got;
  }

  private studyOf(target: number, v: Values): Study {
    return this.studies.get(this.keyFor(target, v), () =>
      this.under(v, () => this.screen.study!(this.state.tab, target, v)),
    );
  }

  private takeOf(v: Values): Take {
    const { rider, tab, scene } = this.state;
    return this.takes.get(`${scene} ${this.keyFor(rider, v)}`, () =>
      this.under(v, () => record(this.screen.player(rider), scene, tab)),
    );
  }

  private facts(): void {
    if (this.due) return;
    this.due = true;
    requestAnimationFrame(() => {
      this.due = false;
      this.chart();
      this.map();
      this.reel();
    });
  }

  private chart(): void {
    const { study, sheet, ranks } = this.screen;
    $("#chart").hidden = !study;
    if (!study) return;
    const { rider } = this.state;
    const [was, is] = [this.studyOf(rider, sheet.live), this.studyOf(rider, this.now)];
    const plot = is.plot(was);
    this.curve.draw(plot);
    $("#note").textContent = `${plot.note}。細い線は既定`;
    this.table(is.rows, was.rows);
    if (ranks) this.rank();
  }

  private reel(): void {
    clearTimeout(this.rolling);
    const { roll, sheet, study } = this.screen;
    const { rider, scene } = this.state;
    $("#roll").hidden = scene === HAND && !roll;
    if (roll)
      this.draw(
        roll(rider),
        this.under(sheet.live, () => roll(rider)),
      );
    if (scene === HAND) return;
    this.rolling = window.setTimeout(() => {
      const [is, was] = [this.takeOf(this.now), this.takeOf(sheet.live)];
      if (!study) this.table(is.rows, was.rows);
      if (roll) return;
      const known: Peg[] = [];
      const left = this.tab.knobs.filter((k) => k.unit === FRAMES && !k.idle?.(rider));
      const next = (): void => {
        this.draw({ ...is.roll, pegs: known }, was.roll);
        const k = left.shift();
        if (!k) return;
        this.rolling = window.setTimeout(() => {
          const peg = this.pegFor(k, is.roll);
          if (peg) known.push(peg);
          next();
        });
      };
      next();
    }, CALM);
  }

  private pegFor(k: Knob, still: Roll): Peg | undefined {
    const { sheet } = this.screen;
    const { rider, scene } = this.state;
    const v = sheet.shown(k.id, this.now, rider);
    const by = v + k.step > k.max ? -k.step : k.step;
    const to = { ...this.now, [sheet.keyOf(k.id, rider)]: k.from(v + by, rider) };
    return this.pegs.get(`${k.id} ${scene} ${this.keyFor(rider, this.now)}`, () =>
      pegOf(k, by, still, this.takeOf(to).roll),
    );
  }

  private draw(now: Roll, was: Roll): void {
    this.timeline.draw({ now, was, tab: this.state.tab, broken: -1 });
  }

  private table(is: Study["rows"], was: Study["rows"]): void {
    const { ranks } = this.screen;
    $("#facts").innerHTML =
      `<thead><tr><td></td><th>いま</th><th>既定</th>${ranks ? "<th>全機の中で</th>" : ""}</tr></thead><tbody>${is
        .map(([name, v, unit, places], i) => {
          const old = was[i]![1];
          if (!ranks && !Number.isFinite(v) && !Number.isFinite(old)) return "";
          const same = cell(v, places, unit) === cell(old, places, unit);
          return `<tr${same ? "" : ' class="moved"'}><th scope="row">${name}</th><td>${cell(v, places, unit)}</td><td>${cell(old, places, unit)}</td>${ranks ? '<td class="rank"></td>' : ""}</tr>`;
        })
        .join("")}</tbody>`;
  }

  private rank(): void {
    clearTimeout(this.ranking);
    const { offered, names } = this.screen;
    const { rider } = this.state;
    const left = offered.find((t) => !this.studies.has(this.keyFor(t, this.now)));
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
                  ({ t, row: [, v, unit, places] }) =>
                    `<span${t === rider ? ' class="me"' : ""} style="left:${(((v - least) / span) * 100).toFixed(1)}%" title="${names[t]!} ${v.toFixed(places ?? 0)}${unit}"></span>`,
                )
                .join("")}</div>`
            : "";
      });
  }

  private map(): void {
    const { map, presets = [] } = this.tab;
    $("#map").hidden = !map;
    if (!map) return;
    const { names, offered, sheet } = this.screen;
    const { rider } = this.state;
    const part = (id: string, v: number): number => {
      const { min, max } = sheet.knobOf(id);
      return Math.min(1, Math.max(0, (v - min) / (max - min)));
    };
    const place = (look: (id: string) => number): Spot => [
      part(map.x, look(map.x)),
      part(map.y, look(map.y)) ** (map.crowd ?? 1),
    ];
    const spot = (v: Values, t: number): Spot => place((id) => sheet.shown(id, v, t));
    const base = sheet.borrows(rider);
    const home = spot(this.now, base);
    const apart = (t: number): boolean => {
      const at = spot(this.now, t);
      return (
        t === rider ||
        sheet.borrows(t) === t ||
        (sheet.borrows(t) === base && Math.hypot(at[0] - home[0], at[1] - home[1]) > 0.02)
      );
    };
    this.field.draw({
      ends: map.ends,
      dots: offered.filter(apart).map((id) => ({ id, name: names[id]!, at: spot(this.now, id) })),
      marks: presets.flatMap(({ name, at }) => {
        const v = typeof at === "function" ? at(rider) : at;
        return map.x in v && map.y in v ? [{ name, at: place((id) => v[id]!) }] : [];
      }),
      mine: rider,
      was: spot(sheet.live, rider),
    });
  }

  private roam([x, y]: Spot): void {
    const { knobOf } = this.screen.sheet;
    const map = this.tab.map!;
    const to = (id: string, k: number): [string, number] => {
      const { min, max } = knobOf(id);
      return [id, min + k * (max - min)];
    };
    this.change(Object.fromEntries([to(map.x, x), to(map.y, y ** (1 / (map.crowd ?? 1)))]));
  }

  private build(): void {
    const { names, offered, sheet, title } = this.screen;
    document.title = $("h1").textContent = title;
    $("#tabs").replaceChildren(
      ...sheet.groups.map((g) => {
        const b = button(g.name, null, () => this.turn(g.id));
        b.dataset["id"] = g.id;
        b.setAttribute("role", "tab");
        return b;
      }),
    );
    $("#knobs").replaceChildren(...sheet.groups.map((g) => this.section(g)));
    $("#common").replaceChildren(...(sheet.common ? [this.section(sheet.common)] : []));
    const targets = document.createElement("select");
    targets.id = "machine";
    targets.ariaLabel = "機体";
    for (const t of offered) targets.add(new Option(names[t], String(t)));
    targets.onchange = () => this.board(Number(targets.value));
    $("#who").replaceChildren(targets);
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
            `<div class="knob" id="k-${k.id}"><label for="r-${k.id}">${k.name}</label><span class="num"><input type="number" id="n-${k.id}" aria-label="${k.name}" min="${k.min}" max="${k.max}" step="${k.step}" inputmode="decimal"><i>${k.unit}</i></span><input type="range" id="r-${k.id}" min="${k.min}" max="${k.max}" step="${k.step}">${k.help ? `<p>${k.help}</p>` : ""}</div>`,
        )
        .join("");
    const [own, all, fine] = [
      g.knobs.filter((k) => k.own && !k.fine),
      g.knobs.filter((k) => !k.own && !k.fine),
      g.knobs.filter((k) => k.fine),
    ];
    s.innerHTML = [
      own.length && `<h2 class="mine"></h2>${rows(own)}`,
      all.length && `${own.length ? "<h2>全機</h2>" : ""}${rows(all)}`,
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

  private moved(): [Knob, number][] {
    const { knobs, keyOf, live, shown } = this.screen.sheet;
    const { mine, rider } = this.state;
    const all = this.screen.names.map((_, t) => t);
    return knobs.flatMap((k) =>
      (k.own ? all.filter((t) => keyOf(k.id, t) in mine) : [rider])
        .filter((t) => mine[keyOf(k.id, t)] !== live[keyOf(k.id, t)])
        .filter((t) => Math.abs(shown(k.id, mine, t) - shown(k.id, live, t)) >= k.step * 0.6)
        .map((t): [Knob, number] => [k, t]),
    );
  }

  private get words(): string {
    const { names, sheet } = this.screen;
    const { live } = sheet;
    const { mine } = this.state;
    const moved = this.moved();
    const said = (list: readonly [Knob, number][]): string =>
      list
        .map(
          ([k, t]) =>
            `${k.name} ${show(k, sheet.shown(k.id, live, t))}→${show(k, sheet.shown(k.id, mine, t))}${k.unit}`,
        )
        .join("、");
    const line = (who: string, list: readonly [Knob, number][]): string[] =>
      [...sheet.groups, ...(sheet.common ? [sheet.common] : [])].flatMap((g) => {
        const own = list.filter(([k]) => g.knobs.includes(k));
        return own.length ? [`${who} ${g.name}: ${said(own)}`] : [];
      });
    return [
      ...line(
        "全機",
        moved.filter(([k]) => !k.own),
      ),
      ...names.flatMap((name, t) =>
        line(
          name,
          moved.filter(([k, q]) => k.own && q === t),
        ),
      ),
    ].join("\n");
  }

  private get changed(): Values {
    const { keyOf } = this.screen.sheet;
    return Object.fromEntries(
      this.moved().map(([k, t]) => [keyOf(k.id, t), this.state.mine[keyOf(k.id, t)]!]),
    );
  }

  private get letter(): string {
    return `${this.screen.title}\n${this.words}\n${JSON.stringify(this.changed)}`;
  }

  private untouched(): boolean {
    const still = !this.moved().length;
    if (still) $("#said").textContent = "動かした値がない";
    return still;
  }

  private copy(): void {
    if (!this.untouched()) void copyOut(this.letter, $("#said"));
  }

  private decide(): void {
    if (this.untouched()) return;
    const { names, raw } = this.screen;
    const pick = {
      machine: names[this.state.rider]!,
      words: this.words,
      changed: this.changed,
      raw: this.under(this.state.mine, raw),
    };
    void settle(pick, this.letter, $("#said"));
  }
}
