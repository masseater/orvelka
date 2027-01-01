import {
  cancelsOf,
  factsOf,
  statsOf,
  takeOf,
  type Cancel,
  type Combo,
  type Facts,
  type Line,
  type Stats,
  type Stroke,
  type Trait,
  type Way,
} from "#/dossier/index.ts";
import { tintOf } from "#/faces/index.ts";
import { esc } from "#/html.ts";
import { icon, signSvg } from "#/lettering/index.ts";
import { ROSTER } from "#/mech/index.ts";
import { fateOf, formOf, kindOf, nameOf } from "#/names.ts";
import {
  CARDS,
  MACHINES,
  SYSTEM,
  machineIndex,
  type Magazine,
  type MoveCard,
} from "#/tuning/index.ts";
import { words } from "#/words.ts";
import { beatsHtml } from "./beats.ts";
import { capHtml, formName, leadHtml, lineName, type CapOf } from "./commands.ts";
import { cameo } from "./names.ts";

const SAYS = words(
  {
    power: "威力",
    cancel: "キャンセル",
    ways: { dash: "ダッシュ", step: "ステップ", jump: "ジャンプ", morph: "変形" },
    terms: { hit: "命中", last: "撃ち切り", close: "最終段" },
    stage: (n: string) => `${n}段目`,
    falls: "落下",
    second: "秒",
    ammo: "弾数",
    reload: {
      each: "常時リロード",
      all: "撃ち切りリロード",
      land: "着地リロード",
      hand: "手動リロード",
    },
    regain: "弾が戻る",
    charge: "溜め",
    fire: "発生",
    far: "伸び",
    fate: "命中",
    lasts: "効果",
    slow: "鈍足",
    shell: "耐久",
    form: "形態",
    units: "呼出",
    along: "連動",
    traits: {
      armor: "スーパーアーマー",
      barrier: "射撃ガード",
      counter: "カウンター",
      unblockable: "ガード不可",
      pierce: "貫通",
      mobile: "移動撃ち",
      repeat: "長押しで連射",
      evade: "誘導切り",
      decoy: "おとり",
      blinds: "赤ロック妨害",
      partner: "相方に付ける",
      tow: "相方を引き寄せる",
      aid: "相方を補給",
    },
    hp: "耐久",
    speed: "速度",
    dashes: "ダッシュ",
    turn: "旋回",
    range: "得意な距離",
    lock: "赤ロック",
    beats: "有利",
    fears: "不利",
    rally: "復活",
  },
  {
    power: "DMG",
    cancel: "Cancels",
    ways: { dash: "Dash", step: "Step", jump: "Jump", morph: "Transform" },
    terms: { hit: "On hit", last: "Last shot", close: "Last hit" },
    stage: (n: string) => `Hit ${n}`,
    falls: "Drop",
    second: "s",
    ammo: "Ammo",
    reload: {
      each: "Constant reload",
      all: "Reload when empty",
      land: "Reload on landing",
      hand: "Manual reload",
    },
    regain: "Refill",
    charge: "Charge",
    fire: "Startup",
    far: "Reach",
    fate: "On hit",
    lasts: "Lasts",
    slow: "Slows",
    shell: "HP",
    form: "Form",
    units: "Calls",
    along: "Joins",
    traits: {
      armor: "Super armor",
      barrier: "Shot guard",
      counter: "Counter",
      unblockable: "Unblockable",
      pierce: "Pierces",
      mobile: "On the move",
      repeat: "Hold to fire",
      evade: "Breaks lock",
      decoy: "Decoy",
      blinds: "Blocks red lock",
      partner: "On partner",
      tow: "Tows partner",
      aid: "Resupplies partner",
    },
    hp: "HP",
    speed: "Speed",
    dashes: "Dashes",
    turn: "Turn",
    range: "Best range",
    lock: "Red lock",
    beats: "Beats",
    fears: "Fears",
    rally: "Revives",
  },
) satisfies { traits: Record<Trait, string>; ways: Record<Way, string> };

const figure = (n: number | string): string => `<i class="fig">${n}</i>`;
export const seconds = (frames: number): string =>
  figure((frames / SYSTEM.hz).toFixed(1).replace(/\.0$/, "")) + SAYS.second;
const cell = (label: string, body: string): string =>
  `<div><dt>${label}</dt><dd>${body}</dd></div>`;
const powerHtml = (label: string, n: number): string =>
  n > 0
    ? `<p class="power">${figure(n)}<small>${label}</small></p>`
    : '<p class="power" hidden></p>';

export function termHtml(machine: number, { term, stages, forms, falls }: Cancel): string {
  const said = [
    ...(term === null ? [] : [typeof term === "number" ? `${term}F` : SAYS.terms[term]]),
    ...(stages.length ? [SAYS.stage(stages.map((s) => s + 1).join("-"))] : []),
    ...forms.map((mode) => formOf(machine, mode)),
    ...(falls ? [SAYS.falls] : []),
  ];
  return said.map((s) => `<small>${esc(s)}</small>`).join("");
}

function regainHtml(capOf: CapOf, regain: Facts["regain"]): string {
  const from = (key: string): string =>
    key === "block" ? icon("shield") : capHtml(capOf(key === "melee" ? "melee" : "spShot"));
  return regain.map(([key, n]) => `${from(key)}${figure(`+${n}`)}`).join("");
}

const loadHtml = ({ max, reload, mode }: Magazine): string =>
  cell(SAYS.ammo, figure(max)) + (reload ? cell(SAYS.reload[mode], seconds(reload)) : "");

const factsHeld = (card: MoveCard): Facts => factsOf(card, (takeOf(card)?.bout.forced ?? -1) >= 0);

function cellsHtml(card: MoveCard, f: Facts, capOf: CapOf): string {
  const when = (on: unknown, label: string, body: () => string): string =>
    on ? cell(label, body()) : "";
  return `<dl>${[
    f.ammo ? loadHtml(f.ammo) : "",
    when(f.regain.length, SAYS.regain, () => regainHtml(capOf, f.regain)),
    when(f.charge, SAYS.charge, () => seconds(f.charge)),
    when(Number.isFinite(f.fire) && f.fire, SAYS.fire, () => `${figure(f.fire)}F`),
    when(f.far, SAYS.far, () => figure(Math.round(f.far))),
    when(f.fates.length, SAYS.fate, () => f.fates.map((k) => esc(fateOf(k))).join(" / ")),
    when(f.lasts, SAYS.lasts, () => seconds(f.lasts)),
    when(f.slow, SAYS.slow, () => seconds(f.slow)),
    when(f.shell, SAYS.shell, () => figure(f.shell)),
    when(f.form >= 0, SAYS.form, () => esc(formOf(card.machine, f.form))),
    when(f.units.length, SAYS.units, () => f.units.map((m) => esc(nameOf(m))).join(" / ")),
    when(f.along.length, SAYS.along, () =>
      f.along.map((id) => signSvg(CARDS.get(id)!.def)).join(""),
    ),
  ].join("")}</dl>`;
}

const WAYS: readonly Way[] = ["dash", "step", "jump", "morph"];
function waysHtml(machine: number, card: MoveCard): string {
  const { ways } = cancelsOf(card);
  return `<p class="ways"><small>${SAYS.cancel}</small>${WAYS.filter(
    (k) => k !== "morph" || MACHINES[machine]!.morph,
  )
    .map((k) => {
      const how = ways.get(k);
      return `<b${how ? ' class="on"' : ""}>${SAYS.ways[k]}${how ? termHtml(machine, how) : ""}</b>`;
    })
    .join("")}</p>`;
}

const traitsHtml = (traits: readonly Trait[]): string =>
  traits.length
    ? `<p class="traits">${traits.map((k) => `<b>${SAYS.traits[k]}</b>`).join("")}</p>`
    : "";
function detailHtml(machine: number, card: MoveCard, capOf: CapOf): string {
  const facts = factsHeld(card);
  return `<div class="tags">${waysHtml(machine, card)}${traitsHtml(facts.traits)}</div>${cellsHtml(card, facts, capOf)}`;
}

const MORPH = 2;
export function moveHtml(
  machine: number,
  line: Line,
  capOf: CapOf,
  power: number,
  take: readonly Stroke[],
  lit: number,
): string {
  const { card } = line;
  const form = formName(machine, line);
  const strokes = card ? take : take.slice(0, MORPH);
  return `${powerHtml(SAYS.power, power)}<h2>${esc(lineName(machine, line))}${form ? `<small>${esc(form)}</small>` : ""}</h2>${beatsHtml(
    capOf,
    strokes.map((s) => s.press),
    lit,
  )}${card ? detailHtml(machine, card, capOf) : ""}`;
}

export function comboHtml(
  { beats, damage, frames }: Combo,
  strokes: readonly Stroke[],
  capOf: CapOf,
  lit: number,
): string {
  let at = 0;
  return `${powerHtml(SAYS.power, damage)}<p class="length">${seconds(frames)}</p><ol class="chain">${beats
    .map(({ id, lead, damage: own }) => {
      const led = lead !== null && lit > at;
      at += lead ? 2 : 1;
      const done = lit >= at;
      return `<li${done ? ' class="on"' : ""}><p>${lead ? `<span${led ? ' class="on"' : ""}>${leadHtml(lead)}</span>` : ""}${signSvg(CARDS.get(id)!.def)}${figure(own)}</p>${beatsHtml(capOf, [strokes[at - 1]!.press], done ? 1 : 0)}</li>`;
    })
    .join("")}</ol>`;
}

const RULER = 260;
const ALL = ROSTER.map(statsOf);
const TICKS = ["speed", "dashes", "turn"] as const satisfies readonly (keyof Stats)[];
function tickHtml(now: Stats, key: (typeof TICKS)[number]): string {
  const all = ALL.map((s) => s[key]);
  const [low, top] = [Math.min(...all), Math.max(...all)];
  const at = (v: number): string => (((v - low) / (top - low)) * 96).toFixed(1);
  return cell(
    SAYS[key],
    `${figure(Math.round(now[key]))}<svg viewBox="0 0 100 10" preserveAspectRatio="none">${[
      ...new Set(all),
    ]
      .map((v) => `<rect x="${at(v)}" y="4" width="1.6" height="6"/>`)
      .join("")}<rect class="on" x="${at(now[key])}" y="0" width="4" height="10"/></svg>`,
  );
}
const faceHtml = (v: number): string =>
  `<span style="--tint:${tintOf(v)}"><i class="cut">${cameo(v)}</i></span>`;
const facesHtml = (label: string, ids: readonly string[]): string =>
  `<p class="faces"><small>${label}</small>${ids.map((id) => faceHtml(machineIndex(id))).join("")}</p>`;

function rulerHtml({ near, far, lock }: Stats): string {
  const at = (v: number): string => `${((v / RULER) * 100).toFixed(1)}%`;
  return `<div class="ruler" style="--from:${at(near)};--to:${at(far)};--lock:${at(lock)}"><i></i><b></b><span>${SAYS.range}${figure(`${near}–${far}`)}</span><s></s><span>${SAYS.lock}${figure(lock)}</span></div>`;
}

export function profileHtml(machine: number): string {
  const { character, rally } = MACHINES[machine]!;
  const now = statsOf(machine);
  const again = rally ? `<small>${SAYS.rally}${figure(rally.hp)}</small>` : "";
  return `${powerHtml(SAYS.hp, now.hp)}<h2>${esc(kindOf(machine))}${again}</h2>${rulerHtml(now)}<dl>${TICKS.map((k) => tickHtml(now, k)).join("")}</dl><div class="foes">${facesHtml(SAYS.beats, character.beats)}${facesHtml(SAYS.fears, character.fears)}</div>`;
}
