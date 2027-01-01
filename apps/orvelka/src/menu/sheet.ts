import type { Prompt } from "#/controls/index.ts";
import { drawn, esc, patch } from "#/html.ts";
import { icon } from "#/lettering/index.ts";
import type { Menu, View } from "./menu.ts";
import "./kit.css";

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

export class Sheet {
  private menu: Menu;
  private prompt: () => Prompt;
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
    this.menu = menu;
    this.prompt = prompt;
    this.board.hidden = true;
    root.append(this.board);
    addEventListener("pointermove", (e) => this.move(e));
    addEventListener("pointerup", () => (this.drag = -1));
    addEventListener("pointercancel", () => (this.drag = -1));
    root.addEventListener("pointerdown", (e) => this.press(e));
    root.addEventListener("click", (e) => this.click(e));
    addEventListener("contextmenu", (e) => {
      e.preventDefault();
      menu.back();
    });
    addEventListener("resize", () => this.span());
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
      item?.matches("[data-gauge]") ? item : item?.querySelector("[data-gauge]")
    )?.getBoundingClientRect();
    if (box) this.menu.slide(this.drag, (e.clientX - box.left) / box.width);
  }

  private press(e: PointerEvent): void {
    if (e.button !== 0 || !(e.target as Element).closest("[data-gauge]")) return;
    this.drag = this.index(e);
    this.slide(e);
  }

  private click(e: MouseEvent): void {
    const doubled = e.detail > 1 && this.shownAt > this.clickedAt;
    this.clickedAt = performance.now();
    if (doubled) return;
    const t = e.target as Element;
    const on = t.closest<HTMLElement>("[data-on]")?.dataset["on"];
    if (on === "back") return this.menu.back();
    if (on === "ok") return this.menu.ok();
    if (on === "more") return this.menu.peek();
    const i = this.index(e);
    if (i < 0 || t.closest("[data-gauge], input")) return;
    const pick = t.closest<HTMLElement>("[data-pick]");
    if (pick) return this.menu.pick(i, Number(pick.dataset["pick"]));
    const part = t.closest(".less") ? "less" : t.closest(".more") ? "more" : "row";
    this.menu.press(i, part);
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
    if (s) return this.paint(s.view, fresh, p);
    this.board.hidden = true;
    this.board.replaceChildren();
    this.items = [];
    this.room = null;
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

  private span(): void {
    const walls = Array.from(this.board.querySelectorAll<HTMLElement>("[data-edge]"), (el) =>
      clearOf(el, this.board),
    );
    this.room = walls.length
      ? {
          left: Math.max(...walls.map((w) => w.left)),
          bottom: Math.min(...walls.map((w) => w.bottom)),
        }
      : null;
  }
}
