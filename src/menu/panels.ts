import { esc } from "#/html.ts";
import { icon, signSvg } from "#/lettering/index.ts";
import {
  BURSTS,
  CARDS,
  CPU,
  MACHINES,
  STAGES,
  SYSTEM,
  forksOf,
  isMelee,
  variantsOf,
  type ActionDef,
  type Button,
  type Fork,
  type Lever,
  type MachineSpec,
  type MeleeDef,
  type MeleeKey,
  type Solid,
} from "#/tuning/index.ts";
import { REACH, aheadOf, footworkSvg } from "./footwork.ts";
import type { Panel } from "./menu.ts";

export type Press = "shot" | "melee" | "jump" | "sub" | "spShot" | "spMelee" | "burst";
export type KeyOf = (a: Press) => string;

const LEAN: Record<Lever, string> = { fore: "前", side: "横", back: "後ろ" };
const MELEE: readonly [MeleeKey, string][] = [
  ["f", LEAN.fore],
  ["s", LEAN.side],
  ["b", LEAN.back],
  ["d", "ダッシュ"],
];
export const PUSH: Record<Button, string> = {
  main: "A",
  melee: "B",
  sub: "A+B",
  spShot: "A+C",
  spMelee: "B+C",
};
const BUTTONS: readonly Button[] = ["main", "sub", "spShot", "spMelee", "melee"];
export const WAY: Record<Lever, string> = { fore: "↑", side: "←→", back: "↓" };

type Gauge = (m: MachineSpec, mode: number) => number;
const every = (gauge: Gauge): number[] =>
  MACHINES.flatMap((m) => m.modes.map((_, k) => gauge(m, k)));
const among = (gauge: Gauge, room = Infinity): Gauge => {
  const all = every(gauge);
  const [low, top] = [Math.max(0, Math.min(...all) - room), Math.max(...all)];
  return (m, k) => (gauge(m, k) - low) / (top - low);
};
const life = among((m) => m.hp);
const pace = among((m, k) => aheadOf(MACHINES.indexOf(m), k), 24);
const dashes = among((m, k) => m.modes[k]!.dashes);

export function meters(i: number): string {
  const m = MACHINES[i]!;
  const bar = (label: string, gauge: Gauge): string => {
    const [now, ...rest] = m.modes.map((_, k) => Math.round(gauge(m, k) * 100)) as [
      number,
      ...number[],
    ];
    return `<div class="bar" style="--v:${now}%;--w:${Math.max(now, ...rest)}%">${label}</div>`;
  };
  return `<div class="bars">${bar(`耐久 ${m.hp}`, life)}${bar("速度", pace)}${bar(`ダッシュ ${m.dashes}回`, dashes)}</div>`;
}

export function spacing(i: number): string {
  const { lock, character } = MACHINES[i]!;
  const [near, far] = character.range;
  const at = (v: number): string => `${((v / REACH) * 100).toFixed(1)}%`;
  return `<div class="spacing" style="--from:${at(near)};--to:${at(far)};--lock:${at(lock)}">${footworkSvg(i, "turn")}<small>旋回</small><strong>得意な距離 ${near}〜${far}</strong><i>赤ロック ${lock}</i>${footworkSvg(i, "leap")}</div>`;
}

function plate(i: number): string {
  const m = MACHINES[i]!;
  return `<header><b class="draft">${m.name}</b><span class="draft">${m.cost}</span><small>${m.kana}<i></i>${m.role}</small></header>
${meters(i)}${spacing(i)}`;
}

export function armsPanel(i: number, key?: KeyOf): Panel {
  const m = MACHINES[i]!;
  const a = m.actions;
  const what = (d: ActionDef | MeleeDef): string =>
    `${signSvg(d)}<span>${d.label}</span>${"ammo" in d && d.ammo ? `<em class="draft">${d.ammo.max}</em>` : ""}`;
  const row = (how: string, press: Press | null, text: string): string =>
    `<dt>${how}${press && key ? `<kbd>${esc(key(press))}</kbd>` : ""}</dt><dd>${text}</dd>`;
  const under = (how: string, text: string): string => `<dt class="by">${how}</dt><dd>${text}</dd>`;
  const forks = (d: ActionDef): string => {
    const { key: from, mode } = CARDS.get(d.id)!;
    return forksOf(i, from)
      .filter((b) => b.mode === undefined || b.mode === mode)
      .map((b) =>
        under(`${(b.when ?? "hit") === "hit" ? "当てて" : "続けて"} ${PUSH[b.press]}`, what(b.to)),
      )
      .join("");
  };
  const move = (how: string, press: Press | null, d: ActionDef | undefined): string =>
    d
      ? row(how, press, what(d)) +
        forks(d) +
        variantsOf(d)
          .map(([k, v]) => under(WAY[k], what(v)) + forks(v))
          .join("")
      : "";
  const forms = (how: string, press: Press, list: readonly ActionDef[]): string =>
    list
      .map((d, n) => (n ? row(m.modes[n]!.name, null, what(d)) + forks(d) : move(how, press, d)))
      .join("");
  const kinds = (list: readonly (readonly [string, string])[]): string =>
    list.map(([n, label]) => `<span><i>${n}</i>${label}</span>`).join("");
  const leap = isMelee(m.melee.b) ? null : m.melee.b;
  const melee = kinds(
    MELEE.filter(([k]) => m.melee[k] !== leap).map(([k, n]) => [n, m.melee[k].label]),
  );
  const chain = kinds(
    forksOf(i, "melee.n").map((b: Fork) => [
      b.lever ? LEAN[b.lever] : PUSH[b.press],
      `${b.to.label}${b.mode === undefined ? "" : `（${m.modes[b.mode]!.name}）`}`,
    ]),
  );
  const flight = m.morph
    ? row("C", "jump", `<span>${m.morph.name}</span>`) +
      BUTTONS.map((b) => [b, m.morph!.arms[b]] as const)
        .map(([b, d]) => (d ? under(`変形中 ${PUSH[b]}`, what(d)) : ""))
        .join("")
    : "";
  const skip = m.skip
    ? row("着地", null, `<span>跳ね返り</span><em class="draft">${m.skip.times}</em>`)
    : "";
  const rally = m.rally
    ? row("撃破", null, `<span>${m.rally.label}</span><em class="draft">${m.rally.hp}</em>`)
    : "";
  return {
    kind: "spec",
    html: `${plate(i)}<dl class="arms">${forms("A", "shot", a.main)}${row("B", "melee", what(m.melee.n))}<dt></dt><dd class="kinds">${melee}</dd>${leap ? under(WAY.back, what(leap)) : ""}<dt class="by">当てて</dt><dd class="kinds">${chain}</dd>${forms("A+B", "sub", a.sub)}${forms("A+C", "spShot", a.spShot)}${forms("B+C", "spMelee", a.spMelee)}${move("溜A", null, a.chargeShot)}${move("溜B", null, a.chargeMelee)}${row("覚醒中", "burst", what(a.super))}${flight}${skip}${rally}</dl>`,
  };
}

const gain = (v: number): string =>
  Math.abs(v - 1) < 0.005 ? "±0" : `${v > 1 ? "+" : "−"}${Math.round(Math.abs(v - 1) * 100)}%`;
const pct = (v: number): string => `${Math.round(v * 100)}%`;

function matrix(
  heads: readonly string[],
  rows: readonly [string, readonly string[]][],
  at: number,
): string {
  const cell = (tag: string, k: number, t: string): string =>
    `<${tag}${k === at ? ' class="on"' : ""}>${t}</${tag}>`;
  return `<table><tr><th></th>${heads.map((t, k) => cell("th", k, t)).join("")}</tr>${rows.map(([n, v]) => `<tr><th>${n}</th>${v.map((t, k) => cell("td", k, t)).join("")}</tr>`).join("")}</table>`;
}

export function burstPanel(at: number): Panel {
  const b = BURSTS[at]!;
  const each = (f: (x: (typeof BURSTS)[number]) => string): string[] => BURSTS.map(f);
  const gifts = [
    b.shotChain && "射撃を別の射撃でつなげる",
    b.shotStep && "足の止まる射撃を、ステップで消せる",
    b.shotToMelee && "射撃の途中から格闘を出せる",
    b.lockBonus > 0 && `赤ロックが ${b.lockBonus} 伸びる`,
    b.escapeAt < 100 && `ゲージ ${b.escapeAt}% でも、のけぞりから抜けられる`,
  ].filter(Boolean);
  return {
    kind: "spec burst",
    html: `<header><b>${b.name}</b><span class="draft">${b.reading}</span></header>${gifts.map((t) => `<p class="fact gift">${icon("plus")}${t}</p>`).join("")}${matrix(
      each((x) => x.name),
      [
        ["半分で続く秒数", each((x) => (x.half / SYSTEM.hz).toFixed(1))],
        ["満タンで続く秒数", each((x) => (x.full / SYSTEM.hz).toFixed(1))],
        ["半分で戻るブースト", each((x) => pct(x.boostHalf))],
        ["満タンで戻るブースト", each(() => pct(1))],
        ["満タンで戻る耐久", each(() => `${SYSTEM.ex.fullMends}`)],
        ["射撃の威力", each((x) => gain(x.shot))],
        ["格闘の威力", each((x) => gain(x.melee))],
        ["受ける威力", each((x) => gain(x.guard))],
        ["速度", each((x) => gain(x.speed))],
        ["ブースト消費", each((x) => gain(x.boostCost))],
        ["弾の回復", each((x) => `${x.reload}倍`)],
      ],
      at,
    )}`,
  };
}

export function levelPanel(at: number): Panel {
  const l = CPU.levels;
  const { name, dodgesFramesBeforeHit } = l[at]!;
  return {
    kind: "spec",
    html: `<header><b>${name}</b><span class="draft">${at + 1} / ${l.length}</span></header>${dodgesFramesBeforeHit ? `<p class="fact gift">${icon("plus")}当たる${dodgesFramesBeforeHit}F前に避ける。まだ撃っていない弾も読む</p>` : ""}${matrix(
      l.map((x) => x.name),
      [
        ["反応の遅れ", l.map((x) => `${x.noticesAfter[1]}F`)],
        ["読み違い", l.map((x) => pct(x.misreadsTimingBy))],
        ["着地を撃つ", l.map((x) => pct(x.punishesOpenings))],
        ["弾を避ける", l.map((x) => pct(x.dodges))],
        ["盾で受ける", l.map((x) => pct(x.guards))],
        ["相方と連携", l.map((x) => pct(x.playsForTeam))],
        ["攻めの多さ", l.map((x) => pct(x.aggression))],
        ["無駄の無さ", l.map((x) => pct(x.avoidsWaste))],
      ],
      at,
    )}`,
  };
}

const MAP = 200;

function solidSvg(s: Solid, q: number): string {
  const v = (n: number): string => (n * q).toFixed(1);
  const deg = (r: number): string => ((r * 180) / Math.PI).toFixed(1);
  const tone = (h: number): string => Math.min(0.95, 0.24 + h / 62).toFixed(2);
  if (s.t === "hill")
    return [1, 0.72, 0.42]
      .map((k) => `<circle class="rise" cx="${v(s.x)}" cy="${v(s.z)}" r="${v(s.r * k)}" />`)
      .join("");
  if (s.t === "cyl")
    return `<circle cx="${v(s.x)}" cy="${v(s.z)}" r="${v(s.r)}" fill-opacity="${tone(s.y1)}" />`;
  const at = `transform="translate(${v(s.x)} ${v(s.z)}) rotate(${deg(-s.yaw)})"`;
  if (s.t === "box")
    return `<rect ${at} x="${v(-s.hx)}" y="${v(-s.hz)}" width="${v(s.hx * 2)}" height="${v(s.hz * 2)}" fill-opacity="${tone(s.y1)}" />`;
  const steps = [0, 1, 2, 3, 4, 5]
    .map((k) => `<path d="M${v(-s.hx)} ${v(-s.hz + (s.hz * 2 * k) / 5)}H${v(s.hx)}" />`)
    .join("");
  return `<g class="slope" ${at}>${steps}</g>`;
}

export function chart(k: number, lock?: number): string {
  const s = STAGES[k]!;
  const q = MAP / s.half;
  const h = MAP;
  const ticks = Array.from(
    { length: Math.floor((s.half * 2) / 40) + 1 },
    (_, i) => (i * 40 - s.half) * q,
  )
    .map(
      (v, i) =>
        `<path d="M${v.toFixed(1)} ${h}v${i % 5 ? 5 : 10}M${-h} ${v.toFixed(1)}h${i % 5 ? -5 : -10}" />`,
    )
    .join("");
  const mark = (i: number): string => {
    const [x, z, yaw] = s.spawns[i]!;
    return `<path class="${i < 2 ? "own" : "foe"}" transform="translate(${(x * q).toFixed(1)} ${(z * q).toFixed(1)}) rotate(${((-yaw * 180) / Math.PI).toFixed(0)})" d="M0 11L7 -7H-7Z" />`;
  };
  const side = (i: number, kind: string, name: string): string =>
    `<text class="${kind}" x="${(s.spawns[i]![0] * q + 13).toFixed(1)}" y="${(s.spawns[i]![1] * q + 7).toFixed(1)}">${name}</text>`;
  const wide = (lock ?? 0) * q;
  const rule = lock
    ? `<g class="rule"><path d="M${(-wide / 2).toFixed(1)} ${h + 26}h${wide.toFixed(1)}m0 -6v12m${(-wide).toFixed(1)} 0v-12" /><text x="0" y="${h + 50}">赤ロック ${lock}</text></g>`
    : "";
  return `<svg class="chart" viewBox="${-h - 14} ${-h - 4} ${h * 2 + 18} ${h * 2 + (lock ? 60 : 18)}" role="img" aria-label="${s.kana}の見取り図"><clipPath id="shore"><rect x="${-h}" y="${-h}" width="${h * 2}" height="${h * 2}" /></clipPath><rect class="sea" x="${-h}" y="${-h}" width="${h * 2}" height="${h * 2}" /><g clip-path="url(#shore)">${s.solids
    .filter((x) => x.t === "hill")
    .map((x) => solidSvg(x, q))
    .join("")}${s.solids
    .filter((x) => x.t !== "hill")
    .map((x) => solidSvg(x, q))
    .join(
      "",
    )}</g>${[0, 1, 2, 3].map(mark).join("")}${side(1, "own", "自軍")}${side(3, "foe", "敵軍")}<g class="ticks">${ticks}</g>${rule}</svg>`;
}

export function stagePanel(k: number, lock?: number): Panel {
  const s = STAGES[k]!;
  return {
    kind: "spec place",
    html: `<header><b class="draft">${s.name}</b><small>${s.kana}</small></header>${chart(k, lock)}`,
  };
}

export function anyPanel(list: readonly string[], gone: readonly string[] = []): Panel {
  return {
    kind: "spec",
    html: `<header><b>ランダム</b></header><ul class="flow">${list.map((t) => `<li${gone.includes(t) ? ' class="gone"' : ""}>${t}</li>`).join("")}</ul>`,
  };
}

export function namePanel(i: number): Panel {
  const m = MACHINES[i]!;
  return {
    kind: "spec",
    html: `<header><b class="draft">${m.name}</b><span class="draft">${m.cost}</span></header>`,
  };
}

export function keysPanel(
  name: string,
  note: string,
  keys: readonly (readonly [string, string])[],
): Panel {
  return {
    kind: "spec",
    html: `<header><b>${esc(name)}</b></header>${note && `<p>${esc(note)}</p>`}<dl class="keys">${keys.map(([a, k]) => `<dt>${a}</dt><dd><kbd>${esc(k)}</kbd></dd>`).join("")}</dl>`,
  };
}

export interface Chair {
  who: string;
  machine: string;
  cost: number | null;
  burst: string;
  mind: string;
}

export function lineupPanel(
  own: readonly Chair[],
  foes: readonly Chair[],
  place: string,
  [ours, theirs]: readonly [string, string] = ["自軍", "敵軍"],
): Panel {
  const side = (name: string, kind: string, list: readonly Chair[]): string =>
    `<section class="${kind}"><h2>${name}</h2>${list.map((s) => `<div><b>${esc(s.machine)}</b><span class="draft">${s.cost ?? "?"}</span><small>${esc([s.who, s.mind, s.burst].filter(Boolean).join("  "))}</small></div>`).join("")}</section>`;
  return {
    kind: "spec lineup",
    html: `${side(ours, "own", own)}${side(theirs, "foe", foes)}<p>${place}</p>`,
  };
}
