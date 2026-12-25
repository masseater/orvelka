import { esc } from "#/html.ts";
import { icon, type Icon } from "#/lettering/index.ts";
import { words } from "#/words.ts";
import "./panel.css";

const STRENGTH = words(["接続切れ", "弱い", "普通", "良い"], ["offline", "weak", "fair", "good"]);
const BARS = ["M0 16V10.5h5V16z", "M7.5 16V5.5h5V16z", "M15 16V0h5v16z"];

export const antenna = (bars: number): string =>
  `<svg class="antenna" viewBox="0 0 20 16" role="img" aria-label="${STRENGTH[bars]}">${BARS.map((d, i) => `<path${i < bars ? ' class="on"' : ""} d="${d}" />`).join("")}${bars ? "" : '<path class="cut" d="M1 15L19 1" />'}</svg>`;

const withIcon = (sign: Icon, text: string): string => `${icon(sign)}<span>${esc(text)}</span>`;

export interface MemberSignal {
  name: string;
  bars: number;
  own: boolean;
}

export class Signals {
  private readonly el = document.createElement("div");
  private drawn = "";
  private lines: { html: string; until: number }[] = [];

  constructor(after: Element) {
    this.el.className = "signals";
    this.el.setAttribute("aria-live", "polite");
    after.after(this.el);
  }

  tell(sign: Icon, text: string, now: number): void {
    this.lines = [...this.lines, { html: withIcon(sign, text), until: now + 5000 }].slice(-3);
  }

  clear(): void {
    this.lines = [];
    this.render([], 0);
  }

  render(
    lamps: readonly MemberSignal[],
    now: number,
    wait: readonly [Icon, string] | null = null,
  ): void {
    this.lines = this.lines.filter((l) => l.until > now);
    const html = `${wait ? `<p class="wait">${withIcon(...wait)}</p>` : ""}${lamps.length ? `<ul>${lamps.map((l) => `<li class="${l.own ? "own" : "foe"}">${esc(l.name)}${antenna(l.bars)}</li>`).join("")}</ul>` : ""}${this.lines.map((l) => `<p>${l.html}</p>`).join("")}`;
    if (html === this.drawn) return;
    this.drawn = html;
    this.el.innerHTML = html;
  }
}
