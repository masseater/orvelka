import { button } from "./dom.ts";
import { glyph } from "./roll.ts";
import type { Entry } from "./screen.ts";

const NAME = 168;
const LOOK = { base: 27, tall: 24 };

export class Shelf {
  private readonly box: HTMLElement;
  private readonly rows: { target: number; entry: Entry; b: HTMLElement; roll: SVGElement }[];
  private near = "";

  constructor(
    box: HTMLElement,
    entries: readonly (readonly [target: number, entry: Entry])[],
    pick: (target: number) => void,
  ) {
    this.box = box;
    const sections = new Map<string, HTMLElement>();
    this.rows = entries.map(([target, entry]) => {
      const part = sections.get(entry.group) ?? document.createElement("section");
      if (!sections.has(entry.group)) {
        const title = document.createElement("h2");
        title.textContent = entry.group;
        part.append(title);
        sections.set(entry.group, part);
      }
      const b = button("", null, () => pick(target));
      const name = document.createElement("span");
      name.textContent = entry.name;
      const roll = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      roll.setAttribute("aria-hidden", "true");
      b.append(name, roll);
      part.append(b);
      return { target, entry, b, roll };
    });
    box.replaceChildren(...sections.values());
    new ResizeObserver(() => this.draw()).observe(box);
  }

  draw(mine = -1, moved: ReadonlySet<number> = new Set()): void {
    if (mine >= 0)
      for (const { target, b } of this.rows) {
        b.setAttribute("aria-current", String(target === mine));
        b.classList.toggle("moved", moved.has(target));
      }
    if (!this.box.clientWidth) return;
    const rolls = this.rows.map(({ entry }) => entry.blocks());
    const long = Math.max(...rolls.map((blocks) => Math.max(0, ...blocks.map((q) => q.to))));
    const px = Math.max(0.6, (this.box.clientWidth - NAME) / long);
    this.rows.forEach(({ roll }, i) => {
      const drawn = glyph(rolls[i]!, { ...LOOK, px });
      if (roll.dataset["drawn"] === drawn) return;
      roll.dataset["drawn"] = drawn;
      roll.setAttribute("width", String(Math.ceil(long * px + 2)));
      roll.setAttribute("height", String(LOOK.base + 3));
      roll.innerHTML = drawn;
    });
    const at = this.rows.find((r) => r.target === mine);
    if (!at || at.entry.group === this.near) return;
    this.near = at.entry.group;
    this.box.scrollTop +=
      at.b.parentElement!.getBoundingClientRect().top - this.box.getBoundingClientRect().top;
  }
}
