import type { Panel } from "../app/menu.ts";
import { STAGES, type Solid } from "../sim/stage.ts";
import { type ActionDef, BURSTS, type Button, CARDS, CPU, type Fork, type Lever, MACHINES, type MeleeKey, SYSTEM, forksOf, isMelee, machineIndex, variantsOf } from "../tuning.ts";

export const esc = (s: string): string => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

export type Press = "shot" | "melee" | "jump" | "sub" | "spShot" | "spMelee" | "burst";
export type KeyOf = (a: Press) => string;

const LEAN: Record<Lever, string> = { fore: "前", side: "横", back: "後ろ" };
const MELEE: readonly [MeleeKey, string][] = [["f", LEAN.fore], ["s", LEAN.side], ["b", LEAN.back], ["d", "ダッシュ"]];
const PUSH: Record<Button, string> = { main: "A", melee: "B", sub: "A+B", spShot: "A+C", spMelee: "B+C" };
const BUTTONS: readonly Button[] = ["main", "sub", "spShot", "spMelee", "melee"];
const WAY: Record<Lever, string> = { fore: "↑", side: "←→", back: "↓" };
const FARTHEST = 210;
const least = Math.min(...MACHINES.map((m) => m.dash)) - 0.4;
const most = (pick: (m: (typeof MACHINES)[number]) => number): number => Math.max(...MACHINES.map(pick));

function plate(i: number): string {
  const m = MACHINES[i]!;
  const bar = (label: string, v: number): string => `<div style="--v:${Math.round(v * 100)}%">${label}</div>`;
  const at = (v: number): string => `${((v / FARTHEST) * 100).toFixed(1)}%`;
  const [near, far] = m.character.range;
  return `<header><b class="draft">${m.name}</b><span class="draft">${m.cost}</span><small>${m.kana}<i></i>${m.role}</small></header><p>${m.character.plan}</p>
<div class="bars">${bar(`耐久 ${m.hp}`, m.hp / most((x) => x.hp))}${bar("速度", (m.dash - least) / (most((x) => x.dash) - least))}${bar(`ダッシュ ${m.dashes}回`, m.dashes / most((x) => x.dashes))}<div class="reach" style="--from:${at(near)};--to:${at(far)};--lock:${at(m.lock)}">得意な距離 ${near}〜${far}<i>赤ロック ${m.lock}</i></div></div>`;
}

const after = (lead: string, text: string): string => (text.startsWith(lead) ? text.slice(lead.length) : text);

export function armsPanel(i: number, key?: KeyOf): Panel {
  const m = MACHINES[i]!;
  const a = m.actions;
  const row = (how: string, press: Press | null, label: string, help: string, known = false): string => `<dt>${how}${press && key ? `<kbd>${esc(key(press))}</kbd>` : ""}</dt><dd>${label}<small${known ? ' class="extra"' : ""}>${help}</small></dd>`;
  const under = (how: string, label: string, help = ""): string => `<dt class="by">${how}</dt><dd>${label}${help && `<small class="extra">${help}</small>`}</dd>`;
  const forks = (d: ActionDef): string => {
    const { key: from, mode } = CARDS.get(d.id)!;
    return forksOf(i, from).filter((b) => b.mode === undefined || b.mode === mode).map((b) => under(`${(b.when ?? "hit") === "hit" ? "当てて" : "続けて"} ${PUSH[b.press]}`, b.to.label, b.to.help)).join("");
  };
  const move = (how: string, press: Press | null, d: ActionDef | undefined): string => (d ? row(how, press, d.label, d.help) + forks(d) + variantsOf(d).map(([k, v]) => under(WAY[k], v.label, v.help) + forks(v)).join("") : "");
  const forms = (how: string, press: Press, list: readonly ActionDef[]): string => list.map((d, n) => (n ? row(m.modes[n]!.name, null, d.label, after(`${m.modes[n]!.name}のとき。`, d.help)) + forks(d) : move(how, press, d))).join("");
  const kinds = (list: readonly (readonly [string, string])[]): string => list.map(([n, label]) => `<span><i>${n}</i>${label}</span>`).join("");
  const leap = isMelee(m.melee.b) ? null : m.melee.b;
  const melee = kinds(MELEE.filter(([k]) => m.melee[k] !== leap).map(([k, n]) => [n, m.melee[k].label]));
  const chain = kinds(forksOf(i, "melee.n").map((b: Fork) => [b.lever ? LEAN[b.lever] : PUSH[b.press], `${b.to.label}${b.mode === undefined ? "" : `（${m.modes[b.mode]!.name}）`}`]));
  const flight = m.morph ? row("C", "jump", `${m.morph.name}に変形`, "押したまま、レバーを同じ向きへ2回。両方を放すと解ける", true) + BUTTONS.map((b) => [b, m.morph!.arms[b]] as const).map(([b, d]) => (d ? under(`変形中 ${PUSH[b]}`, d.label, after("変形中。", d.help ?? "")) : "")).join("") : "";
  const skip = m.skip ? row("着地", null, "跳ね返り", `レバーを入れたまま落ちると、着地せずにその向きへ${m.skip.times}回まで跳ねる`) : "";
  return {
    kind: "spec",
    html: `${plate(i)}<dl>${forms("A", "shot", a.main)}${row("B", "melee", m.melee.n.label, melee)}${leap ? under(WAY.back, leap.label, leap.help) : ""}<dt class="by">当てて</dt><dd><small>${chain}</small></dd>${forms("A+B", "sub", a.sub)}${move("A+C", "spShot", a.spShot)}${move("B+C", "spMelee", a.spMelee)}${move("溜A", null, a.chargeShot)}${move("溜B", null, a.chargeMelee)}${move("覚醒中", "burst", a.super)}${flight}${skip}</dl>`,
  };
}

export function traitPanel(i: number): Panel {
  const { character: c, creed } = MACHINES[i]!;
  const names = (ids: readonly string[]): string => ids.map((id) => MACHINES[machineIndex(id)]!).filter((m) => !m.draft).map((m) => m.kana).join("、");
  const line = (name: string, ...text: readonly string[]): string => (text[0] ? `<dt>${name}</dt><dd>${text.map((t) => `<p>${t}</p>`).join("")}</dd>` : "");
  return { kind: "spec trait", html: `${plate(i)}<dl>${line("強み", ...c.strong)}${line("弱み", ...c.weak)}${line("仕組み", c.unique)}${line("派生", c.exception ?? "")}${line("相方には", c.partner)}${line("有利", names(c.beats))}${line("不利", names(c.fears))}</dl><p class="creed">「${creed}」</p>` };
}

const gain = (v: number): string => (Math.abs(v - 1) < 0.005 ? "±0" : `${v > 1 ? "+" : "−"}${Math.round(Math.abs(v - 1) * 100)}%`);
const pct = (v: number): string => `${Math.round(v * 100)}%`;

function matrix(heads: readonly string[], rows: readonly [string, readonly string[]][], at: number): string {
  const cell = (tag: string, k: number, t: string): string => `<${tag}${k === at ? ' class="on"' : ""}>${t}</${tag}>`;
  return `<table><tr><th></th>${heads.map((t, k) => cell("th", k, t)).join("")}</tr>${rows.map(([n, v]) => `<tr><th>${n}</th>${v.map((t, k) => cell("td", k, t)).join("")}</tr>`).join("")}</table>`;
}

export function burstPanel(at: number): Panel {
  const b = BURSTS[at]!;
  const each = (f: (x: (typeof BURSTS)[number]) => string): string[] => BURSTS.map(f);
  const gifts = [
    b.shotChain && "射撃を別の射撃でつなげる", b.shotStep && "足の止まる射撃を、ステップで消せる", b.shotToMelee && "射撃の途中から格闘を出せる",
    b.lockBonus > 0 && `赤ロックが ${b.lockBonus} 伸びる`, b.escapeAt < 100 && `ゲージ ${b.escapeAt}% でも、のけぞりから抜けられる`,
  ].filter(Boolean);
  return {
    kind: "spec burst",
    html: `<header><b>${b.name}</b><span class="draft">${b.reading}</span></header><p>${b.note}</p>${gifts.length ? `<ul>${gifts.map((t) => `<li>${t}</li>`).join("")}</ul>` : ""}${matrix(each((x) => x.name), [
      ["半分で続く秒数", each((x) => (x.half / SYSTEM.hz).toFixed(1))], ["満タンで続く秒数", each((x) => (x.full / SYSTEM.hz).toFixed(1))],
      ["半分の回復量", each((x) => pct(x.boostHalf))], ["満タンの回復量", each((x) => pct(x.boostFull))],
      ["射撃の威力", each((x) => gain(x.shot))], ["格闘の威力", each((x) => gain(x.melee))], ["受ける威力", each((x) => gain(x.guard))],
      ["速度", each((x) => gain(x.speed))], ["ブースト消費", each((x) => gain(x.boostCost))], ["弾の回復", each((x) => `${x.reload}倍`)],
    ], at)}`,
  };
}

export function levelPanel(at: number): Panel {
  const l = CPU.levels;
  return {
    kind: "spec",
    html: `<header><b>${l[at]!.name}</b><span class="draft">${at + 1} / ${l.length}</span></header><p>人の入力は読まない。見てから動くまでの遅れと、狙いと判断の確かさで強くなる</p>${matrix(l.map((x) => x.name), [
      ["反応の遅れ", l.map((x) => `${x.delay}F`)], ["狙いのずれ", l.map((x) => pct(x.noise))], ["着地を撃つ", l.map((x) => pct(x.punish))], ["ステップで避ける", l.map((x) => pct(x.step))],
      ["盾で受ける", l.map((x) => pct(x.guard))], ["2機で1機を狙う", l.map((x) => pct(x.focus))], ["攻めの多さ", l.map((x) => pct(x.aggression))], ["ブーストの節約", l.map((x) => pct(x.thrift))],
    ], at)}`,
  };
}

const MAP = 200;

function solidSvg(s: Solid, q: number): string {
  const v = (n: number): string => (n * q).toFixed(1);
  const deg = (r: number): string => ((r * 180) / Math.PI).toFixed(1);
  const tone = (h: number): string => Math.min(0.95, 0.24 + h / 62).toFixed(2);
  if (s.t === "hill") return [1, 0.72, 0.42].map((k) => `<circle class="rise" cx="${v(s.x)}" cy="${v(s.z)}" r="${v(s.r * k)}" />`).join("");
  if (s.t === "cyl") return `<circle cx="${v(s.x)}" cy="${v(s.z)}" r="${v(s.r)}" fill-opacity="${tone(s.y1)}" />`;
  const at = `transform="translate(${v(s.x)} ${v(s.z)}) rotate(${deg(-s.yaw)})"`;
  if (s.t === "box") return `<rect ${at} x="${v(-s.hx)}" y="${v(-s.hz)}" width="${v(s.hx * 2)}" height="${v(s.hz * 2)}" fill-opacity="${tone(s.y1)}" />`;
  const steps = [0, 1, 2, 3, 4, 5].map((k) => `<path d="M${v(-s.hx)} ${v(-s.hz + (s.hz * 2 * k) / 5)}H${v(s.hx)}" />`).join("");
  return `<g class="slope" ${at}>${steps}</g>`;
}

export function chart(k: number, lock?: number): string {
  const s = STAGES[k]!;
  const q = MAP / s.half;
  const h = MAP;
  const ticks = Array.from({ length: Math.floor((s.half * 2) / 40) + 1 }, (_, i) => (i * 40 - s.half) * q).map((v, i) => `<path d="M${v.toFixed(1)} ${h}v${i % 5 ? 5 : 10}M${-h} ${v.toFixed(1)}h${i % 5 ? -5 : -10}" />`).join("");
  const mark = (i: number): string => {
    const [x, z, yaw] = s.spawns[i]!;
    return `<path class="${i < 2 ? "own" : "foe"}" transform="translate(${(x * q).toFixed(1)} ${(z * q).toFixed(1)}) rotate(${((-yaw * 180) / Math.PI).toFixed(0)})" d="M0 11L7 -7H-7Z" />`;
  };
  const side = (i: number, kind: string, name: string): string => `<text class="${kind}" x="${(s.spawns[i]![0] * q + 13).toFixed(1)}" y="${(s.spawns[i]![1] * q + 7).toFixed(1)}">${name}</text>`;
  const wide = (lock ?? 0) * q;
  const rule = lock ? `<g class="rule"><path d="M${(-wide / 2).toFixed(1)} ${h + 26}h${wide.toFixed(1)}m0 -6v12m${(-wide).toFixed(1)} 0v-12" /><text x="0" y="${h + 50}">赤ロック ${lock}</text></g>` : "";
  return `<svg class="chart" viewBox="${-h - 14} ${-h - 4} ${h * 2 + 18} ${h * 2 + (lock ? 60 : 18)}" role="img" aria-label="${s.kana}の見取り図"><clipPath id="shore"><rect x="${-h}" y="${-h}" width="${h * 2}" height="${h * 2}" /></clipPath><rect class="sea" x="${-h}" y="${-h}" width="${h * 2}" height="${h * 2}" /><g clip-path="url(#shore)">${s.solids.filter((x) => x.t === "hill").map((x) => solidSvg(x, q)).join("")}${s.solids.filter((x) => x.t !== "hill").map((x) => solidSvg(x, q)).join("")}</g>${[0, 1, 2, 3].map(mark).join("")}${side(1, "own", "自軍")}${side(3, "foe", "敵軍")}<g class="ticks">${ticks}</g>${rule}</svg>`;
}

export function stagePanel(k: number, lock?: number): Panel {
  const s = STAGES[k]!;
  return { kind: "spec place", html: `<header><b class="draft">${s.name}</b><small>${s.kana}</small></header><p>${s.note}</p>${chart(k, lock)}` };
}

export function anyPanel(what: string, list: readonly string[], gone: readonly string[] = []): Panel {
  return { kind: "spec", html: `<header><b>ランダム</b></header><p>${what}</p><ul class="flow">${list.map((t) => `<li${gone.includes(t) ? ' class="gone"' : ""}>${t}</li>`).join("")}</ul>` };
}

export function namePanel(i: number): Panel {
  const m = MACHINES[i]!;
  return { kind: "spec", html: `<header><b class="draft">${m.name}</b><span class="draft">${m.cost}</span></header>` };
}

export function keysPanel(name: string, note: string, keys: readonly (readonly [string, string])[]): Panel {
  return { kind: "spec", html: `<header><b>${esc(name)}</b></header><p>${esc(note)}</p><dl class="keys">${keys.map(([a, k]) => `<dt>${a}</dt><dd><kbd>${esc(k)}</kbd></dd>`).join("")}</dl>` };
}

export interface Chair {
  who: string;
  machine: string;
  cost: number | null;
  burst: string;
  mind: string;
}

export function lineupPanel(own: readonly Chair[], foes: readonly Chair[], place: string): Panel {
  const side = (name: string, kind: string, list: readonly Chair[]): string => `<section class="${kind}"><h2>${name}</h2>${list.map((s) => `<div><b>${esc(s.machine)}</b><span class="draft">${s.cost ?? "?"}</span><small>${esc([s.who, s.mind, s.burst].filter(Boolean).join("  "))}</small></div>`).join("")}</section>`;
  return { kind: "spec lineup", html: `${side("自軍", "own", own)}${side("敵軍", "foe", foes)}<p>${place}</p>` };
}
