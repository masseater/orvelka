import { clamp } from "#/math.ts";

export type Kind = "run" | "wind" | "stop" | "hold" | "wake" | "tail";
export interface Block {
  kind: Kind;
  from: number;
  to: number;
  high?: number;
}
export interface Peg {
  id: string;
  kind: Kind;
  at: number;
  per?: number;
}
export interface Roll {
  total: number;
  blocks: readonly Block[];
  parts?: readonly { tab: string; from: number; to: number }[];
  gaps?: readonly { from: number; to: number }[];
  pegs?: readonly Peg[];
}
interface Lay {
  px: number;
  base: number;
  tall: number;
  down?: boolean;
}

const LONGEST = 40;
const THIN = 1.2;
const n = (v: number): string => v.toFixed(1);
const risen = ({ high = 0.5 }: Block, tall: number): number =>
  tall * (0.28 + 0.72 * clamp(high, 0, 1));

export function glyph(blocks: readonly Block[], { px, base, tall, down }: Lay): string {
  const up = (h: number): string => n(base + (down ? h : -h));
  const x = (at: number): string => n(at * px);
  const box = (from: number, to: number, h: number): string =>
    `M${x(from)} ${up(0)}V${up(h)}H${x(to)}V${up(0)}Z`;
  const shapes: Record<Kind, (b: Block) => string> = {
    run: ({ from, to }) => box(from, to, tall * 0.09),
    wind({ from, to }) {
      const h = tall * (0.1 + 0.5 * clamp((to - from) / LONGEST, 0, 1));
      const mid = from + (to - from) * 0.72;
      return `M${x(from)} ${up(0)}C${x(mid)} ${up(0)} ${x(to - 1)} ${up(h * 0.35)} ${x(to)} ${up(h)}V${up(0)}Z`;
    },
    stop: (b) => box(b.from, Math.max(b.to, b.from + THIN), risen(b, tall)),
    hold: (b) => box(b.from, b.to, risen(b, tall) * 0.6),
    wake({ from, to }) {
      const h = tall * 0.26;
      return `M${x(from)} ${up(h)}Q${x(from + (to - from) * 0.35)} ${up(h * 0.2)} ${x(to)} ${up(0)}H${x(from)}Z`;
    },
    tail: ({ from, to }) => `M${x(from)} ${up(0)}H${x(to)}`,
  };
  return blocks.map((b) => `<path class="${b.kind}" d="${shapes[b.kind](b)}"/>`).join("");
}

const PAD = 18;
const LEAST = { px: 3.2, long: 90 };
const TOP = 14;
const SIZE = { mine: 78, game: 32, base: 108, lane: 122, all: 172 };
interface Hooks {
  value: (id: string) => number;
  pull: (id: string, to: number) => void;
  pick: (tab: string) => void;
}
export interface Shown {
  now: Roll;
  was: Roll;
  tab: string;
  broken: number;
}

export class Timeline {
  private readonly box: HTMLElement;
  private readonly svg: SVGSVGElement;
  private readonly hooks: Hooks;
  private shown: Shown | null = null;
  private px = 1;

  constructor(box: HTMLElement, hooks: Hooks) {
    this.box = box;
    this.svg = box.querySelector("svg")!;
    this.hooks = hooks;
    this.svg.addEventListener("pointerdown", (e) => this.grab(e));
    new ResizeObserver(() => this.paint()).observe(box);
  }

  draw(shown: Shown): void {
    this.shown = shown;
    this.paint();
  }

  mark(at: number, broken: number): void {
    const line = this.svg.querySelector("#now");
    line?.setAttribute("transform", `translate(${n(Math.max(0, at) * this.px)} 0)`);
    line?.classList.toggle("off", at < 0);
    if (this.shown && this.shown.broken !== broken) this.draw({ ...this.shown, broken });
  }

  private grab(e: PointerEvent): void {
    const { hooks, px } = this;
    const spot = (e.target as Element).closest<SVGElement>("[data-tab],[data-id]");
    const { tab, id } = spot?.dataset ?? {};
    if (tab) hooks.pick(tab);
    const peg = this.shown?.now.pegs?.find((p) => p.id === id);
    if (!peg) return;
    e.preventDefault();
    const [from, was] = [e.clientX, hooks.value(peg.id)];
    const move = (q: PointerEvent): void =>
      hooks.pull(peg.id, was + ((q.clientX - from) / px) * (peg.per ?? 1));
    const drop = (): void => {
      removeEventListener("pointermove", move);
      for (const t of ["pointerup", "pointercancel"] as const) removeEventListener(t, drop);
    };
    addEventListener("pointermove", move);
    for (const t of ["pointerup", "pointercancel"] as const) addEventListener(t, drop);
  }

  private paint(): void {
    if (!this.shown || !this.box.clientWidth) return;
    const { now, was, tab, broken } = this.shown;
    const long = Math.max(now.total, was.total, LEAST.long);
    const px = (this.px = Math.max(LEAST.px, (this.box.clientWidth - PAD * 2) / long));
    const wide = Math.ceil(long * px + PAD * 2);
    const x = (at: number): string => n(at * px);
    const lines = Array.from({ length: Math.floor(long / 10) + 1 }, (_, i) => i * 10).map(
      (at) =>
        `<path class="${at % 60 ? "tick" : "beat"}" d="M${x(at)} ${TOP}V${SIZE.all - TOP}"/>${at % 60 || !at ? "" : `<text class="time" x="${x(at)}" y="${SIZE.all - 2}">${at / 60}秒</text>`}`,
    );
    const parts = (now.parts ?? []).map(
      (p) =>
        `<rect class="part" data-tab="${p.tab}" aria-current="${p.tab === tab}" x="${x(p.from)}" y="${TOP}" width="${n((p.to - p.from) * px)}" height="${SIZE.base - TOP + 1}"/>`,
    );
    const gaps = (now.gaps ?? []).map(({ from, to }, i) => {
      const half = Math.max(0, ((to - from) * px) / 2 - 14);
      return `<g class="gap${i + 1 === broken ? " cut" : ""}" transform="translate(${x((from + to) / 2)} 20)"><path d="M${n(-half - 11)} -4V4M${n(-half - 11)} 0H-13M13 0H${n(half + 11)}M${n(half + 11)} -4V4"/><text y="5">${to - from}</text></g>`;
    });
    const stops = now.blocks
      .filter((b, i) => b.kind === "stop" && !this.crowded(now.blocks, i, px))
      .map(
        (b) =>
          `<text class="held" x="${x((b.from + b.to) / 2)}" y="${n(SIZE.base - risen(b, SIZE.mine) - 5)}">${b.to - b.from}</text>`,
      );
    const pegs = (now.pegs ?? []).map(
      (p) =>
        `<g class="peg ${p.kind}" data-id="${p.id}" transform="translate(${x(p.at)} ${SIZE.base})"><rect x="-9" y="-40" width="18" height="52"/><path d="M0 -8V8"/><circle r="4.5"/></g>`,
    );
    this.svg.setAttribute("width", String(wide));
    this.svg.setAttribute("height", String(SIZE.all));
    this.svg.setAttribute("viewBox", `${-PAD} 0 ${wide} ${SIZE.all}`);
    this.svg.innerHTML = [
      ...lines,
      ...parts,
      `<g class="mine">${glyph(now.blocks, { px, base: SIZE.base, tall: SIZE.mine })}</g>`,
      `<g class="game">${glyph(was.blocks, { px, base: SIZE.lane, tall: SIZE.game, down: true })}</g>`,
      ...gaps,
      ...stops,
      ...pegs,
      `<path id="now" class="off" d="M0 ${TOP}V${SIZE.all - TOP}"/>`,
    ].join("");
  }

  private crowded(blocks: readonly Block[], i: number, px: number): boolean {
    const next = blocks.findIndex((b, k) => k > i && b.kind === "stop");
    return next > 0 && (blocks[next]!.from - blocks[i]!.from) * px < 16;
  }
}
