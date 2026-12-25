import { esc } from "#/html.ts";
import { SIDE, icon, type Icon } from "#/lettering/index.ts";
import type { Panel } from "#/menu/index.ts";
import "./panel.css";

export interface SeatLine {
  machine: string | null;
  burst: string;
  who: string;
  record: string;
  bars: number | null;
  ready: string;
  kind: "me" | "man" | "cpu";
}

export interface Side {
  name: string;
  tone: "own" | "foe";
  seats: readonly SeatLine[];
}

const SIGNAL_NAMES = ["切れている", "弱い", "ふつう", "良い"];
const ANTENNA_BARS = ["M0 16V10.5h5V16z", "M7.5 16V5.5h5V16z", "M15 16V0h5v16z"];

export const antenna = (bars: number): string =>
  `<svg class="antenna b${bars}" viewBox="0 0 20 16" role="img" aria-label="電波は${SIGNAL_NAMES[bars]}">${ANTENNA_BARS.map((d, i) => `<path${i < bars ? ' class="on"' : ""} d="${d}" />`).join("")}${bars ? "" : '<path class="cut" d="M1 15L19 1" />'}</svg>`;

const HIDDEN_MACHINE = `<i class="veiled" role="img" aria-label="見えない">${icon("veil")}</i>`;
const seatHtml = (b: SeatLine): string =>
  `<tr class="${b.kind}"><td>${b.machine === null ? HIDDEN_MACHINE : `<b class="draft">${esc(b.machine)}</b><small>${esc(b.burst)}</small>`}</td><td>${esc(b.who)}</td><td>${esc(b.record)}</td><td>${b.bars === null ? "" : antenna(b.bars)}</td><td>${esc(b.ready)}</td></tr>`;

export function seatsHtml(
  sides: readonly Side[],
  aside: readonly (readonly [string, readonly string[]])[],
): string {
  const list = aside
    .filter(([, names]) => names.length)
    .map(([what, names]) => `<p class="aside"><b>${what}</b>${names.map(esc).join("、")}</p>`)
    .join("");
  return `<table class="crew">${sides.map((s) => `<tbody class="${s.tone}"><tr><th colspan="5">${s.name}</th></tr>${s.seats.map(seatHtml).join("")}</tbody>`).join("")}</table>${list}`;
}

const withIcon = (sign: Icon, text: string): string => `${icon(sign)}<span>${esc(text)}</span>`;
export const banner = (
  sign: Icon,
  text: string,
  cures: readonly (readonly [Icon, string])[] = [],
): string =>
  `<div class="warn"><p>${withIcon(sign, text)}</p>${cures.length ? `<ul>${cures.map((c) => `<li>${withIcon(...c)}</li>`).join("")}</ul>` : ""}</div>`;
export const searchingHtml = (text: string): string =>
  `<p class="seek"><svg class="antenna" viewBox="0 0 20 16" aria-hidden="true">${ANTENNA_BARS.map((d) => `<path d="${d}" />`).join("")}</svg><span>${esc(text)}</span></p>`;

export interface LinkLine {
  who: string;
  bars: number;
  roundTrip: number;
  jitter: number;
  direct: boolean;
}

export function linksPanel(ties: readonly LinkLine[], delay: string, auto: boolean): Panel {
  const ms = (v: number): string => (Number.isFinite(v) ? `${Math.round(v)} ms` : "測っている");
  const rows = ties
    .map(
      (t) =>
        `<tr><th>${esc(t.who)}</th><td>${antenna(t.bars)}</td><td>${t.direct ? ms(t.roundTrip) : "人づて"}</td><td>${t.direct ? ms(t.jitter) : ""}</td></tr>`,
    )
    .join("");
  return {
    kind: "spec ties",
    html: `<header><b>回線</b></header><table><tr><th></th><th></th><th>往復</th><th>揺れ</th></tr>${rows}</table><dl><dt>入力の遅れ</dt><dd>${delay}${auto ? "<small>おまかせ</small>" : ""}</dd></dl>`,
  };
}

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
    ["--own", "--foe"].forEach((name, i) => this.el.style.setProperty(name, SIDE[i]!));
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
