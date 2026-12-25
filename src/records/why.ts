import { SIDE, icon } from "#/lettering/index.ts";
import { bySlot, spec, type World } from "#/sim/index.ts";
import { SYSTEM } from "#/tuning/index.ts";
import { CAUSE, clock, type Ledger, type Lesson, type Wound } from "./ledger.ts";

const W = 420;
const H = 132;
const APART = 50;
const SPOTS = 7;

export function spread(at: readonly number[]): number[] {
  const out = at.map((x) => Math.min(W - 20, Math.max(20, x)));
  for (let i = 1; i < out.length; i++) out[i] = Math.max(out[i]!, out[i - 1]! + APART);
  for (let i = out.length - 1, top = W - 20; i >= 0; i--, top = out[i + 1]! - APART)
    out[i] = Math.min(out[i]!, top);
  return out;
}

function tide(
  l: Ledger,
  team: number,
  scenes: readonly Wound[],
  sides: readonly [string, string],
): string {
  const n = Math.max(2, l.gauge.length);
  const x = (frame: number): number => (frame / 30 / n) * W;
  const y = (v: number): number => 14 + (1 - v / SYSTEM.teamGauge) * (H - 44);
  const step = (side: number): string => {
    let d = "";
    let was = -1;
    l.gauge.forEach((g, i) => {
      const v = g[side as 0 | 1];
      if (v === was) return;
      d += d ? `H${((i / n) * W).toFixed(1)}V${y(v).toFixed(1)}` : `M0 ${y(v).toFixed(1)}`;
      was = v;
    });
    return `${d}H${W}`;
  };
  const end = (side: number): number => l.gauge.at(-1)?.[side as 0 | 1] ?? 0;
  const ya = y(end(team));
  let yb = y(end(1 - team));
  if (Math.abs(ya - yb) < 24) yb = ya + (yb >= ya && ya < y(0) - 20 ? 24 : -24);
  const spots = spread(scenes.map((o) => x(o.frame)));
  const marks = scenes
    .map(
      (o, i) =>
        `<path d="M${x(o.frame).toFixed(1)} ${H - 26}v8L${spots[i]!.toFixed(1)} ${H - 6}" /><text x="${spots[i]!.toFixed(1)}" y="${H + 14}">${clock(o.frame)}</text>`,
    )
    .join("");
  return `<svg class="tide" viewBox="-4 0 ${W + 122} ${H + 18}" role="img" aria-label="両軍の戦力の移り変わり">
<path class="base" d="M0 ${y(0)}H${W}" /><path d="${step(1 - team)}" stroke="${SIDE[1]}" /><path d="${step(team)}" stroke="${SIDE[0]}" />
<text class="end" x="${W + 8}" y="${ya + 7}">${sides[0]} ${end(team)}</text><text class="end" x="${W + 8}" y="${yb + 7}">${sides[1]} ${end(1 - team)}</text><g class="marks">${marks}</g></svg>`;
}

export function whyHtml(
  l: Ledger,
  w: World,
  slot: number,
  lesson: Lesson,
  sides: readonly [string, string],
  who = "",
): string {
  const f = bySlot(w, slot)!;
  const top = lesson.rows[0]?.damage ?? 1;
  const causes = lesson.rows
    .map(
      (r) =>
        `<li style="--v:${Math.max(2, (r.damage / top) * 100).toFixed(0)}%"><b>${CAUSE[r.cause].name}</b><span>${r.count}回</span><em class="draft">${r.damage}</em></li>`,
    )
    .join("");
  const landings = `<dl><div><dt>敵の着地を取った</dt><dd class="draft">${f.landingsCaught}</dd></div><div><dt>着地を取られた</dt><dd class="draft">${f.caughtOnLanding}</dd></div></dl>`;
  return `<aside class="why"><h2>戦力の移り変わり</h2>${tide(l, f.team, lesson.scenes, sides)}
<h2>${who}どこで撃たれたか <span class="draft">${lesson.total}</span></h2>${causes && `<ul>${causes}</ul>`}
${lesson.advice
  .slice(0, 2)
  .map((t) => `<p class="fact">${icon("aim")}${t}</p>`)
  .join("")}${landings}</aside>`;
}

export function fallsHtml(
  l: Ledger,
  w: World,
  falls: readonly Wound[],
  sides: readonly [string, string],
): string {
  const lost = falls
    .map((o) => {
      const [f, by] = [bySlot(w, o.slot)!, bySlot(w, o.by)];
      const { kana, cost } = spec(f);
      return `<li class="${f.team ? "" : "own"}" style="--v:${(cost / 30).toFixed(0)}%"><b>${kana}</b><span>${clock(o.last)}${by ? ` ${spec(by).kana}に` : ""}</span><em class="draft">${cost}</em></li>`;
    })
    .join("");
  return `<aside class="why"><h2>戦力の移り変わり</h2>${tide(l, 0, falls.slice(-SPOTS), sides)}<h2>撃墜</h2><ul>${lost}</ul></aside>`;
}
