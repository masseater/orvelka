import type { Panel } from "../app/menu.ts";
import "./online.css";
import { SIDE } from "./palette.ts";
import { esc } from "./panels.ts";

export interface Berth {
  machine: string;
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
  berths: readonly Berth[];
}

const HEARD = ["切れている", "弱い", "ふつう", "良い"];
const MAST = ["M0 16V10.5h5V16z", "M7.5 16V5.5h5V16z", "M15 16V0h5v16z"];

export const antenna = (bars: number): string => `<svg class="antenna b${bars}" viewBox="0 0 20 16" role="img" aria-label="電波は${HEARD[bars]}">${MAST.map((d, i) => `<path${i < bars ? ' class="on"' : ""} d="${d}" />`).join("")}${bars ? "" : '<path class="cut" d="M1 15L19 1" />'}</svg>`;

const berth = (b: Berth): string => `<tr class="${b.kind}"><td>${b.machine && `<b class="draft">${esc(b.machine)}</b>`}<small>${esc(b.burst)}</small></td><td>${esc(b.who)}</td><td>${esc(b.record)}</td><td>${b.bars === null ? "" : antenna(b.bars)}</td><td>${esc(b.ready)}</td></tr>`;

export function crewHtml(sides: readonly Side[], aside: readonly (readonly [string, readonly string[]])[], warn = ""): string {
  const list = aside.filter(([, names]) => names.length).map(([what, names]) => `<p class="aside"><b>${what}</b>${names.map(esc).join("、")}</p>`).join("");
  return `${warn && `<p class="warn">${esc(warn)}</p>`}<table class="crew">${sides.map((s) => `<tbody class="${s.tone}"><tr><th colspan="5">${s.name}</th></tr>${s.berths.map(berth).join("")}</tbody>`).join("")}</table>${list}`;
}

export const TOLD = "つなぐと、同じ部屋の人と中継サーバーに、あなたの IP アドレスが伝わる";

export const toldPanel = (): Panel => ({ kind: "spec told", html: `<header><b>つなぐと伝わること</b></header><dl>
<dt>部屋の人</dt><dd>IP アドレス、名前、機体、操作<small>試合のあいだは、部屋の人どうしで直接やり取りする</small></dd>
<dt>中継サーバー</dt><dd>IP アドレス、部屋の目印<small>公開されている Nostr の中継。相手を見つけるときだけ使う。目印は番号から作り、番号そのものは渡らない</small></dd>
<dt>STUN サーバー</dt><dd>IP アドレス<small>Google と Cloudflare。外から見た自分の住所を聞いて、直接つなぐために使う</small></dd>
<dt>残るもの</dt><dd>全員が出ると部屋は消える<small>試合の記録は、それぞれのブラウザにだけ残る</small></dd></dl>` });

export function rulePanel(duel: boolean, shuffle: boolean): Panel {
  const item = (on: boolean, name: string, what: string, more: string): string => `<dt${on ? ' class="on"' : ""}>${name}</dt><dd>${what}<small>${more}</small></dd>`;
  return { kind: "spec rule", html: `<header><b>人数と組</b></header><dl>${[
    item(!duel, "2対2", "席は4つ", "足りない席には CPU が入る。5人目からは席待ちになる"), item(duel, "1対1", "席は2つ", "相手がいなければ CPU が入る。3人目からは席待ちになる"),
    item(!shuffle, "そのまま", "同じ組で続ける", "席待ちの人は、座っている人が見学に回るか部屋を出ると座る"), item(shuffle, "毎試合くじ", "試合のたびに組み直す", "席待ちの人から先に座る"),
  ].join("")}</dl>` };
}

export interface Tie {
  who: string;
  bars: number;
  trip: number;
  sway: number;
  direct: boolean;
}

export function tiesPanel(ties: readonly Tie[], delay: string, notes: readonly string[]): Panel {
  const ms = (v: number): string => (Number.isFinite(v) ? `${Math.round(v)} ms` : "測っている");
  const rows = ties.map((t) => `<tr><th>${esc(t.who)}</th><td>${antenna(t.bars)}</td><td>${t.direct ? ms(t.trip) : "人づて"}</td><td>${t.direct ? ms(t.sway) : ""}</td></tr>`).join("");
  return { kind: "spec ties", html: `<header><b>通信の様子</b></header>${rows ? `<table><tr><th></th><th></th><th>往復</th><th>揺れ</th></tr>${rows}</table>` : "<p>まだ、ほかの人はいない</p>"}<dl><dt>入力の遅れ</dt><dd>${delay}</dd></dl>${notes.map((t) => `<p>${t}</p>`).join("")}` };
}

export interface Lamp {
  name: string;
  bars: number;
  own: boolean;
}

export class Signals {
  private readonly el = document.createElement("div");
  private drawn = "";
  private lines: { text: string; until: number }[] = [];

  constructor(after: Element) {
    this.el.className = "signals";
    ["--own", "--foe"].forEach((name, i) => this.el.style.setProperty(name, SIDE[i]!));
    this.el.setAttribute("aria-live", "polite");
    after.after(this.el);
  }

  tell(text: string, now: number): void {
    this.lines = [...this.lines, { text, until: now + 5000 }].slice(-3);
  }

  clear(): void {
    this.lines = [];
    this.render([], 0);
  }

  render(lamps: readonly Lamp[], now: number, wait = ""): void {
    this.lines = this.lines.filter((l) => l.until > now);
    const html = `${wait && `<p class="wait">${esc(wait)}</p>`}${lamps.length ? `<ul>${lamps.map((l) => `<li class="${l.own ? "own" : "foe"}">${esc(l.name)}${antenna(l.bars)}</li>`).join("")}</ul>` : ""}${this.lines.map((l) => `<p>${esc(l.text)}</p>`).join("")}`;
    if (html === this.drawn) return;
    this.drawn = html;
    this.el.innerHTML = html;
  }
}
