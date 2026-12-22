export interface Row {
  label: string;
  sub?: string;
  value?: () => string;
  change?: (d: 1 | -1) => void;
  act?: () => void;
  go?: boolean;
  off?: boolean;
  lead?: string;
  focus?: () => void;
}

export interface SheetSpec {
  title: string;
  lead?: string;
  rows: Row[];
  back?: () => void;
  fine?: boolean;
  wide?: boolean;
  head?: string;
  body?: string;
  start?: number;
  keys?: string;
}

const esc = (s: string): string => s.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]!);

export class Sheet {
  readonly el: HTMLElement;
  at = 0;
  private items: HTMLElement[] = [];
  private lead: HTMLElement;

  constructor(readonly spec: SheetSpec, private blip: (k: "move" | "ok" | "back") => void) {
    const el = document.createElement("section");
    el.className = `sheet${spec.wide ? " wide" : ""}`;
    el.innerHTML = `${spec.head ?? `<h1 class="draft">${esc(spec.title)}</h1>`}<p class="lead"></p>${spec.body ?? ""}<ul class="rows${spec.fine ? " fine" : ""}" role="listbox"></ul><div class="help">${spec.keys ?? "<span><kbd>↑↓</kbd>選ぶ</span><span><kbd>←→</kbd>変える</span><span><kbd>Enter</kbd>決める</span><span><kbd>Esc</kbd>戻る</span>"}</div>`;
    this.el = el;
    this.lead = el.querySelector(".lead")!;
    const ul = el.querySelector("ul.rows")!;
    spec.rows.forEach((r, i) => {
      const li = document.createElement("li");
      li.setAttribute("role", "option");
      if (r.go) li.classList.add("go");
      if (r.off) li.setAttribute("aria-disabled", "true");
      li.addEventListener("pointerenter", () => this.select(i, false));
      li.addEventListener("click", (e) => {
        this.select(i, false);
        if (r.act) this.ok();
        else if (r.change) {
          const box = li.getBoundingClientRect();
          this.turn(e.clientX < box.right - box.width * 0.22 ? -1 : 1);
        }
      });
      ul.append(li);
      this.items.push(li);
    });
    this.at = Math.max(0, spec.start ?? spec.rows.findIndex((r) => !r.off));
    this.paint();
    this.select(this.at, false, true);
  }

  paint(): void {
    this.spec.rows.forEach((r, i) => {
      const v = r.value ? `<span class="value">${r.change ? "<i>◀</i>" : ""}${esc(r.value())}${r.change ? "<i>▶</i>" : ""}</span>` : r.sub ? `<small>${esc(r.sub)}</small>` : "<span></span>";
      this.items[i]!.innerHTML = `${this.spec.fine ? `<b>${esc(r.label)}</b>` : `<span class="draft">${esc(r.label)}</span>`}${v}`;
    });
  }

  select(i: number, sound = true, force = false): void {
    if (i === this.at && !force) return;
    this.at = i;
    this.items.forEach((el, k) => el.setAttribute("aria-selected", String(k === i)));
    const r = this.spec.rows[i];
    this.lead.textContent = r?.lead ?? this.spec.lead ?? "";
    this.items[i]?.scrollIntoView({ block: "nearest" });
    r?.focus?.();
    if (sound) this.blip("move");
  }

  move(d: 1 | -1): void {
    const n = this.spec.rows.length;
    if (!n) return;
    let i = this.at;
    do i = (i + d + n) % n;
    while (this.spec.rows[i]!.off && i !== this.at);
    this.select(i);
  }

  turn(d: 1 | -1): void {
    const r = this.spec.rows[this.at];
    if (!r?.change) return;
    r.change(d);
    this.blip("move");
    this.paint();
    r.focus?.();
    this.lead.textContent = r.lead ?? this.spec.lead ?? "";
  }

  ok(): void {
    const r = this.spec.rows[this.at];
    if (!r || r.off) return;
    if (r.act) {
      this.blip("ok");
      r.act();
    } else if (r.change) this.turn(1);
  }

  back(): void {
    if (!this.spec.back) return;
    this.blip("back");
    this.spec.back();
  }
}
