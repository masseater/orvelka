import type { Prompt } from "#/controls/index.ts";
import { drawn, esc, patch } from "#/html.ts";
import { icon } from "#/lettering/index.ts";
import { turns, type Grid, type Hint, type Menu, type Row, type View } from "./menu.ts";
import "./kit.css";

const written = new WeakMap<Element, string>();
function put(el: Element, html: string): boolean {
  if (written.get(el) === html) return false;
  written.set(el, html);
  el.innerHTML = html;
  return true;
}

export interface Clear {
  left: number;
  bottom: number;
}

function clearOf(el: HTMLElement, root: HTMLElement): Clear {
  let [right, top] = [el.offsetWidth, 0];
  for (let e: Element | null = el; e instanceof HTMLElement && e !== root; e = e.offsetParent) {
    right += e.offsetLeft;
    top += e.offsetTop;
  }
  return top > 0 ? { left: 0, bottom: top } : { left: right, bottom: root.offsetHeight };
}

const over = (box: HTMLElement): boolean => box.scrollHeight > box.clientHeight + 1;

function fit(el: HTMLElement, box: HTMLElement, least: number): void {
  let k = 1;
  el.style.removeProperty("--k");
  while (k > least && over(box)) {
    k = Math.max(least, k - 0.03);
    el.style.setProperty("--k", String(Math.ceil(k * 1000) / 1000));
  }
}

const LEGIBLE = 9.5;
const SMALL = 0.89;

function fitPanel(panel: HTMLElement, fleet: HTMLElement): void {
  panel.style.removeProperty("--k");
  panel.style.removeProperty("bottom");
  panel.removeAttribute("data-brief");
  const [p, f] = [panel.getBoundingClientRect(), fleet.getBoundingClientRect()];
  if (f.width && f.right > p.left) panel.style.bottom = `${p.bottom - f.top}px`;
  const legible = Math.min(
    1,
    Math.max(0.66, LEGIBLE / (SMALL * parseFloat(getComputedStyle(panel).fontSize))),
  );
  fit(panel, panel, legible);
  if (!over(panel)) return;
  panel.setAttribute("data-brief", "");
  fit(panel, panel, legible);
  if (over(panel)) fit(panel, panel, 0.66);
}

function valueHtml(r: Row, caret: number, start: string): string {
  const v = r.value?.() ?? "";
  if (r.go && start) return `<span class="value"><kbd>${esc(start)}</kbd></span>`;
  if (r.entry?.free) {
    const size = `class="field" style="--n:${r.entry.size}"`;
    return caret < 0
      ? `<span ${size}>${esc(r.entry.at())}</span>`
      : `<input ${size} aria-label="${esc(r.label)}" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="done">`;
  }
  if (r.entry) {
    const text = r.entry.at();
    return `<span class="code">${Array.from({ length: r.entry.size }, (_, i) => `<i${i === caret ? ' class="on"' : ""}>${esc(text[i] ?? "")}</i>`).join("")}</span>`;
  }
  if (r.gauge)
    return `<span class="value"><em>${esc(v)}</em><s class="gauge" style="--v:${(r.gauge.at() * 100).toFixed(0)}%"></s></span>`;
  if (turns(r))
    return `<span class="value"><i class="less"></i><em>${esc(v)}</em><i class="more"></i></span>`;
  if (r.value) return `<span class="value">${esc(v)}</span>`;
  return r.sub ? `<small>${esc(r.sub)}</small>` : "<span></span>";
}

function tableHtml(t: Grid): string {
  const at = t.at();
  const hit = t.hit?.() ?? null;
  return t.columns
    .map(
      (c, k) =>
        `<ul>${t.heads ? `<li class="draft">${t.heads[k]}</li>` : ""}${c.map((v) => `<li data-v="${v}"${v === at ? ' aria-current="true"' : ""}${v === hit ? ' class="hit"' : ""}>${esc(t.name(v))}</li>`).join("")}</ul>`,
    )
    .join("");
}

export class Sheet {
  private root: HTMLElement;
  private menu: Menu;
  private prompt: () => Prompt;
  private ink = document.createElement("div");
  private side = document.createElement("div");
  private el = document.createElement("section");
  private panel = document.createElement("aside");
  private fleet = document.createElement("div");
  private top = document.createElement("header");
  private lead = document.createElement("p");
  private body = document.createElement("div");
  private list = document.createElement("ul");
  private help = document.createElement("footer");
  private board = document.createElement("section");
  private items: HTMLElement[] = [];
  private loaded = -1;
  private drawn = "";
  private shownAt = 0;
  private clickedAt = -1;
  private mouse = { x: NaN, y: NaN };
  private drag = -1;
  private composing = false;
  private struck = 0;
  room: Clear | null = null;

  constructor(root: HTMLElement, menu: Menu, prompt: () => Prompt) {
    this.root = root;
    this.menu = menu;
    this.prompt = prompt;
    this.ink.className = "ink";
    this.side.className = "ink side";
    this.lead.className = "lead";
    this.lead.setAttribute("aria-live", "polite");
    this.body.className = "body";
    this.list.className = "rows";
    this.list.setAttribute("role", "listbox");
    this.help.className = "help";
    this.fleet.className = "fleet";
    this.el.append(this.top, this.lead, this.body, this.list, this.help);
    this.board.hidden = true;
    root.append(this.ink, this.side, this.el, this.panel, this.fleet, this.board);
    addEventListener("pointermove", (e) => this.move(e));
    addEventListener("pointerup", () => (this.drag = -1));
    addEventListener("pointercancel", () => (this.drag = -1));
    root.addEventListener("pointerdown", (e) => this.press(e));
    root.addEventListener("click", (e) => this.click(e));
    addEventListener("contextmenu", (e) => {
      e.preventDefault();
      menu.back();
    });
    addEventListener("resize", () => this.refit());
    root.addEventListener("compositionstart", () => (this.composing = true));
    root.addEventListener("compositionend", (e) => {
      this.composing = false;
      menu.write((e.target as HTMLInputElement).value);
    });
    root.addEventListener(
      "input",
      (e) => this.composing || menu.write((e.target as HTMLInputElement).value),
    );
    root.addEventListener("focusout", () => setTimeout(() => this.pen()));
  }

  byKeys(): void {
    document.documentElement.classList.add("keys");
  }

  private index(e: Event): number {
    const li = (e.target as Element).closest?.<HTMLElement>("[data-i]");
    return li ? Number(li.dataset["i"]) : -1;
  }

  private move(e: PointerEvent): void {
    if (this.drag >= 0) return this.slide(e);
    if (e.screenX === this.mouse.x && e.screenY === this.mouse.y) return;
    const first = Number.isNaN(this.mouse.x);
    this.mouse = { x: e.screenX, y: e.screenY };
    if (first) return;
    document.documentElement.classList.remove("keys");
    const i = this.index(e);
    if (i >= 0 && e.pointerType !== "touch") this.menu.hover(i);
  }

  private slide(e: PointerEvent): void {
    const item = this.items[this.drag];
    const box = (
      item?.matches("[data-gauge]") ? item : item?.querySelector(".gauge, [data-gauge]")
    )?.getBoundingClientRect();
    if (box) this.menu.slide(this.drag, (e.clientX - box.left) / box.width);
  }

  private press(e: PointerEvent): void {
    if (e.button !== 0 || !(e.target as Element).closest(".gauge, [data-gauge]")) return;
    this.drag = this.index(e);
    this.slide(e);
  }

  private click(e: MouseEvent): void {
    const doubled = e.detail > 1 && this.shownAt > this.clickedAt;
    this.clickedAt = performance.now();
    if (doubled) return;
    const t = e.target as Element;
    const cell = t.closest<HTMLElement>("[data-v]");
    if (cell) return this.menu.choose(Number(cell.dataset["v"]));
    const on = t.closest<HTMLElement>("[data-on]")?.dataset["on"];
    if (on === "back") return this.menu.back();
    if (on === "ok") return this.menu.ok();
    if (on === "more") return this.menu.peek();
    const i = this.index(e);
    if (i < 0 || t.closest(".gauge, [data-gauge], input")) return;
    const pick = t.closest<HTMLElement>("[data-pick]");
    if (pick) return this.menu.pick(i, Number(pick.dataset["pick"]));
    const part = t.closest(".less") ? "less" : t.closest(".more") ? "more" : "row";
    if (part === "row" && this.panel.contains(t)) this.menu.hover(i);
    else this.menu.press(i, part);
  }

  render(): void {
    const { menu } = this;
    const p = this.prompt();
    const now = `${menu.version} ${p.kind}${p.ok}${p.back}${p.start}${p.more}`;
    if (now === this.drawn) return;
    this.drawn = now;
    const s = menu.spec;
    const fresh = menu.loaded !== this.loaded;
    this.loaded = menu.loaded;
    if (fresh) this.shownAt = performance.now();
    if (s?.view) return this.paint(s.view, fresh, p);
    this.board.hidden = true;
    const panel = s ? ((menu.row?.panel ?? s.panel)?.() ?? null) : null;
    const beside = !!s && s.kind !== "wide" && !!(s.panel || s.rows.some((r) => r.panel));
    const side = panel?.kind.split(" ")[0] ?? "spec";
    this.root.className = !s
      ? "none"
      : `${s.kind ?? "page-home"}${beside ? ` beside ${side}-side` : ""}${menu.cell || menu.typing ? " browsing" : ""}${menu.armed ? " armed" : ""}`;
    if (!s) return this.clear();
    if (fresh) {
      this.el.className = `sheet${s.fine ? " fine" : ""}`;
      this.el.getAnimations().forEach((a) => a.cancel());
      if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
        this.el.animate(
          [
            { transform: "translateX(calc(var(--b) * -2))", opacity: 0 },
            { transform: "none", opacity: 1 },
          ],
          { duration: 150, easing: "cubic-bezier(0.2, 0.9, 0.3, 1)" },
        );
      this.list.scrollTop = 0;
    }
    let grown = put(this.top, s.top ?? `<h1 class="draft">${esc(s.title)}</h1>`);
    grown = put(this.lead, this.note()) || grown;
    grown = put(this.body, s.body ?? "") || grown;
    grown = this.rows(s.rows, fresh, s.start ? p.start : "") || grown;
    this.pen();
    put(
      this.help,
      menu
        .hints()
        .filter((h) => !h.pad || p.kind === "pad")
        .map((h) => this.hint(h, p))
        .join(""),
    );
    const table = menu.row?.table;
    const relisted = put(this.fleet, table ? tableHtml(table) : "");
    this.fleet.style.setProperty("--n", String(table?.columns.length ?? 1));
    this.panel.className = `panel ${panel?.kind ?? ""}`;
    const more = panel ? menu.more : null;
    const peek = more?.text
      ? `<span class="peek" data-on="more">${more.now ? `<b>${esc(more.now)}</b>` : ""}<kbd>${esc(p.more)}</kbd>${esc(more.text)}</span>`
      : "";
    if (put(this.panel, `${panel?.html ?? ""}${peek}`) || relisted || fresh)
      fitPanel(this.panel, this.fleet);
    if (grown || fresh) fit(this.el, this.list, 0.8);
    if (fresh) this.span();
    this.items.forEach((li, i) => li.setAttribute("aria-selected", String(i === menu.at)));
    this.reveal();
    if (table && menu.cell)
      this.fleet.querySelector("[aria-current]")?.scrollIntoView({ block: "nearest" });
  }

  private paint(view: View, fresh: boolean, p: Prompt): void {
    const { menu } = this;
    const next = drawn(
      `<section class="screen ${view.name}">${view.html()}<p class="said" role="status">${menu.armed ? "" : this.note()}</p></section>`,
    );
    const at = new Map(menu.spec!.rows.map((r, i) => [r.id, i]));
    for (const el of next.querySelectorAll<HTMLElement>("[data-id]")) {
      const i = at.get(el.dataset["id"]!);
      if (i === undefined) continue;
      el.dataset["i"] = String(i);
      el.setAttribute("role", "option");
      el.setAttribute("aria-selected", String(i === menu.at));
    }
    for (const el of next.querySelectorAll<HTMLElement>("[data-key]"))
      el.textContent = p[el.dataset["key"] as keyof Prompt];
    if (fresh || this.board.hidden) {
      this.root.className = "drawn";
      this.clear();
      this.board.replaceWith(next);
      this.board = next;
    } else patch(this.board, next);
    this.items = [];
    for (const el of this.board.querySelectorAll<HTMLElement>("[data-i]"))
      this.items[Number(el.dataset["i"])] ??= el;
    if (menu.struck.count !== this.struck) {
      this.struck = menu.struck.count;
      this.items[menu.struck.at]?.animate(
        [{ filter: "brightness(2.4)" }, { filter: "brightness(1)" }],
        { duration: 180, easing: "ease-out" },
      );
    }
    const now = this.items[menu.at];
    if (now?.closest(".scroll")) now.scrollIntoView({ block: "nearest" });
    this.pen();
    this.span();
  }

  private note(): string {
    const { armed, word, done, row } = this.menu;
    const grave = armed && row?.sure ? row.sure : word || (row?.entry ? "" : (row?.off ?? ""));
    return grave
      ? `${icon(!armed && word && done ? "done" : "warn")}<span>${esc(grave)}</span>`
      : "";
  }

  private rows(list: readonly Row[], fresh: boolean, start: string): boolean {
    const shape = list.map((r) => `${r.id}/${r.head ?? ""}/${r.col ?? ""}`).join("\n");
    let grown = false;
    if (fresh || written.get(this.list) !== shape) {
      written.set(this.list, shape);
      grown = true;
      const two = list.some((r) => r.col !== undefined);
      this.list.classList.toggle("two", two);
      this.list.style.setProperty(
        "--lines",
        String(Math.max(1, list.filter((r) => r.col === 0).length)),
      );
      this.items = [];
      this.list.replaceChildren(
        ...list.flatMap((r, i) => {
          const li = document.createElement("li");
          li.setAttribute("role", "option");
          li.dataset["i"] = String(i);
          this.items.push(li);
          if (!r.head) return [li];
          const h = document.createElement("li");
          h.className = "part";
          h.setAttribute("role", "presentation");
          h.textContent = r.head;
          return [h, li];
        }),
      );
    }
    list.forEach((r, i) => {
      const li = this.items[i]!;
      const armed = !!r.sure && this.menu.armed && i === this.menu.at;
      li.className = [r.go && "go", r.apart && "apart", armed && "sure"].filter(Boolean).join(" ");
      li.toggleAttribute("aria-disabled", !!r.off && !r.entry);
      const label = armed
        ? `<b>${esc(r.label)}</b><small>もう一度押す</small>`
        : `<b>${esc(r.label)}</b>${valueHtml(r, i === this.menu.at && this.menu.typing ? this.menu.typing.caret : -1, start)}`;
      put(li, label);
    });
    return grown;
  }

  private pen(): void {
    const { row, typing, at } = this.menu;
    const input = typing && row?.entry?.free && this.items[at]?.querySelector("input");
    if (!input) return void (this.composing = false);
    if (this.composing) return;
    const text = Array.from(row.entry!.at());
    const fresh = document.activeElement !== input;
    if (input.value !== text.join("")) input.value = text.join("");
    if (fresh) input.focus({ preventScroll: true });
    if (!fresh && this.prompt().kind === "keys") return;
    const from = text.slice(0, typing.caret).join("").length;
    input.setSelectionRange(from, from + (text[typing.caret]?.length ?? 0));
  }

  private hint(h: Hint, p: Prompt): string {
    const key =
      h.key ??
      { move: p.move, all: `${p.move}${p.side}`, side: p.side, ok: p.ok, back: p.back }[h.on];
    return `<span data-on="${h.on}"><kbd>${esc(key)}</kbd>${h.text}</span>`;
  }

  private reveal(): void {
    const { at } = this.menu;
    const li = this.items[at];
    if (!li) return;
    if (at === 0) this.list.scrollTop = 0;
    else li.scrollIntoView({ block: "nearest" });
    const { scrollTop, scrollHeight, clientHeight } = this.list;
    this.el.classList.toggle("above", scrollTop > 2);
    this.el.classList.toggle("below", scrollTop + clientHeight < scrollHeight - 2);
  }

  private refit(): void {
    if (!this.menu.spec) return;
    if (this.menu.spec.view) return this.span();
    fitPanel(this.panel, this.fleet);
    fit(this.el, this.list, 0.8);
    this.span();
    this.reveal();
  }

  private span(): void {
    const walls = this.menu.spec?.view
      ? Array.from(this.board.querySelectorAll<HTMLElement>("[data-edge]"), (el) =>
          clearOf(el, this.board),
        )
      : [];
    this.room = walls.length
      ? {
          left: Math.max(...walls.map((w) => w.left)),
          bottom: Math.min(...walls.map((w) => w.bottom)),
        }
      : this.menu.spec?.kind === "wide"
        ? { left: this.el.offsetWidth * 0.96, bottom: innerHeight }
        : null;
  }

  private clear(): void {
    for (const e of [this.top, this.lead, this.body, this.help, this.panel, this.fleet]) put(e, "");
    this.list.replaceChildren();
    written.delete(this.list);
    this.items = [];
  }
}
