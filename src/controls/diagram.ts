import { esc } from "#/html.ts";
import { words } from "#/words.ts";
import type { Action, Bindings, DeviceId } from "./devices.ts";
import { buttonName, capName, keyName, type Make } from "./keynames.ts";

const ARROW = { up: "↑", down: "↓", left: "←", right: "→" };
export const SHORT: Record<Action, string> = words(
  {
    ...ARROW,
    shot: "射撃",
    melee: "格闘",
    jump: "ジャンプ",
    search: "サーチ",
    sub: "サブ",
    spShot: "特射",
    spMelee: "特格",
    burst: "覚醒",
    order: "指示",
    pause: "ポーズ",
  },
  {
    ...ARROW,
    shot: "Shot",
    melee: "Melee",
    jump: "Jump",
    search: "Search",
    sub: "Sub",
    spShot: "SP shot",
    spMelee: "SP melee",
    burst: "Burst",
    order: "Order",
    pause: "Pause",
  },
);
const SAYS = words(
  { keys: "キーの配置", pad: "パッドの配置", lever: "レバー 十字か左スティック" },
  { keys: "Key layout", pad: "Pad layout", lever: "Move: D-pad or left stick" },
);

type Cap = readonly [code: string, width: number];
const run = (codes: string): Cap[] => codes.split(" ").map((c) => [c, 1]);
const MAIN: readonly (readonly Cap[])[] = [
  [
    ["Escape", 1.4],
    ["", 13.6],
  ],
  [
    ...run(
      "Backquote Digit1 Digit2 Digit3 Digit4 Digit5 Digit6 Digit7 Digit8 Digit9 Digit0 Minus Equal IntlYen",
    ),
    ["Backspace", 1],
  ],
  [
    ["Tab", 1.5],
    ...run("KeyQ KeyW KeyE KeyR KeyT KeyY KeyU KeyI KeyO KeyP BracketLeft BracketRight"),
    ["Enter", 1.5],
  ],
  [
    ["CapsLock", 1.8],
    ...run("KeyA KeyS KeyD KeyF KeyG KeyH KeyJ KeyK KeyL Semicolon Quote Backslash"),
    ["", 1.2],
  ],
  [
    ["ShiftLeft", 2.3],
    ...run("KeyZ KeyX KeyC KeyV KeyB KeyN KeyM Comma Period Slash IntlRo"),
    ["ShiftRight", 1.7],
  ],
  [
    ["ControlLeft", 1.5],
    ["MetaLeft", 1.1],
    ["AltLeft", 1.3],
    ["NonConvert", 1.3],
    ["Space", 3.6],
    ["Convert", 1.2],
    ["KanaMode", 1.2],
    ["AltRight", 1.3],
    ["ContextMenu", 1.1],
    ["ControlRight", 1.4],
  ],
];
const ARROWS: readonly (readonly [string, number, number])[] = [
  ["ArrowUp", 16.4, 4],
  ["ArrowLeft", 15.4, 5],
  ["ArrowDown", 16.4, 5],
  ["ArrowRight", 17.4, 5],
];
const NUMPAD: readonly (readonly [string, number, number, number, number])[] = [
  ["NumLock", 0, 1, 1, 1],
  ["NumpadDivide", 1, 1, 1, 1],
  ["NumpadMultiply", 2, 1, 1, 1],
  ["NumpadSubtract", 3, 1, 1, 1],
  ["Numpad7", 0, 2, 1, 1],
  ["Numpad8", 1, 2, 1, 1],
  ["Numpad9", 2, 2, 1, 1],
  ["NumpadAdd", 3, 2, 1, 2],
  ["Numpad4", 0, 3, 1, 1],
  ["Numpad5", 1, 3, 1, 1],
  ["Numpad6", 2, 3, 1, 1],
  ["Numpad1", 0, 4, 1, 1],
  ["Numpad2", 1, 4, 1, 1],
  ["Numpad3", 2, 4, 1, 1],
  ["NumpadEnter", 3, 4, 1, 2],
  ["Numpad0", 0, 5, 2, 1],
  ["NumpadDecimal", 2, 5, 1, 1],
];

const spanOf = (name: string): number =>
  Array.from(name).reduce((sum, c) => sum + (c < "\u0080" ? 6.8 : 14), 0);

export function keyboardSvg(b: Bindings, id: DeviceId, on: Action | null): string {
  const mine = new Map<string, Action>();
  const theirs = new Set(Object.values(b[id === "keysA" ? "keysB" : "keysA"]));
  for (const [a, code] of Object.entries(b[id]) as [Action, string][]) if (code) mine.set(code, a);
  const U = 40;
  const drawn = new Set<string>();
  const cap = (code: string, x: number, y: number, w: number, h: number): string => {
    if (!code) return "";
    drawn.add(code);
    const a = mine.get(code);
    const kind = a === undefined ? (theirs.has(code) ? "other" : "") : a === on ? "on" : "used";
    const box = `<rect x="${(x * U + 2).toFixed(1)}" y="${y * U + 2}" width="${(w * U - 4).toFixed(1)}" height="${h * U - 4}" />`;
    const mid = (x + w / 2) * U;
    if (!a) return `<g class="${kind}">${box}</g>`;
    const name = capName(code, "plain");
    return `<g class="${kind}">${box}<text class="cap" x="${mid}" y="${y * U + 15}">${esc(name)}</text><text x="${mid}" y="${(y + h) * U - 9}" ${spanOf(SHORT[a]) > w * U - 8 ? `textLength="${w * U - 8}" lengthAdjust="spacingAndGlyphs"` : ""}>${SHORT[a]}</text></g>`;
  };
  const main = MAIN.map((line, y) => {
    let x = 0;
    return line
      .map(([c, w]) => {
        const s = cap(c, x, y, w, 1);
        x += w;
        return s;
      })
      .join("");
  }).join("");
  const rest = [
    ...ARROWS.map(([c, x, y]) => cap(c, x, y, 1, 1)),
    ...NUMPAD.map(([c, x, y, w, h]) => cap(c, 18.8 + x, y, w, h)),
  ].join("");
  const away = [...mine]
    .filter(([code]) => !drawn.has(code))
    .map(
      ([code, a], i) =>
        `<text class="away" x="${2 * U + i * 5 * U}" y="26">${esc(keyName(code))} ${SHORT[a]}</text>`,
    )
    .join("");
  return `<svg viewBox="-2 -2 ${22.8 * U + 4} ${6 * U + 4}" role="img" aria-label="${SAYS.keys}">${main}${rest}${away}</svg>`;
}

interface Spot {
  x: number;
  y: number;
  r?: number;
  w?: number;
  h?: number;
}

export function padSvg(set: Record<Action, string>, make: Make, on: Action | null): string {
  const swap = make === "playstation";
  const cross = swap ? { x: 205, y: 96 } : { x: 252, y: 158 };
  const left = swap ? { x: 252, y: 158 } : { x: 205, y: 96 };
  const spots: Record<string, Spot> = {
    b6: { x: 205, y: 14, w: 54, h: 16 },
    b4: { x: 205, y: 38, w: 66, h: 12 },
    b7: { x: 455, y: 14, w: 54, h: 16 },
    b5: { x: 455, y: 38, w: 66, h: 12 },
    b8: { x: 296, y: 92, r: 7 },
    b9: { x: 364, y: 92, r: 7 },
    b16: { x: 330, y: 74, r: 8 },
    b10: { ...left, r: 24 },
    b11: { x: 408, y: 158, r: 24 },
    b3: { x: 455, y: 72, r: 11 },
    b0: { x: 455, y: 120, r: 11 },
    b2: { x: 431, y: 96, r: 11 },
    b1: { x: 479, y: 96, r: 11 },
    b12: { x: cross.x, y: cross.y - 15, w: 13, h: 16 },
    b13: { x: cross.x, y: cross.y + 15, w: 13, h: 16 },
    b14: { x: cross.x - 15, y: cross.y, w: 16, h: 13 },
    b15: { x: cross.x + 15, y: cross.y, w: 16, h: 13 },
  };
  const of = new Map<string, Action[]>();
  for (const [a, code] of Object.entries(set) as [Action, string][])
    if (code) of.set(code, [...(of.get(code) ?? []), a]);
  const lit = (code: string): string =>
    on && set[on] === code ? "on" : of.has(code) ? "used" : "";
  const shape = Object.entries(spots)
    .map(([code, s]) =>
      s.r
        ? `<circle class="${lit(code)}" cx="${s.x}" cy="${s.y}" r="${s.r}" />`
        : `<rect class="${lit(code)}" x="${s.x - s.w! / 2}" y="${s.y - s.h! / 2}" width="${s.w}" height="${s.h}" />`,
    )
    .join("");
  const lever = (["up", "down", "left", "right"] as const).every((a) => /^b1[2-5]$/.test(set[a]));
  const leftSide = ["b6", "b4", ...(lever ? [] : ["b12", "b14", "b15", "b13"]), "b10"].filter((c) =>
    of.has(c),
  );
  const rightSide = ["b7", "b5", "b3", "b2", "b1", "b0", "b11"].filter((c) => of.has(c));
  const call = (list: string[], right: boolean): string =>
    list
      .sort((p, q) => spots[p]!.y - spots[q]!.y)
      .map((code, i) => {
        const s = spots[code]!;
        const y = 16 + (i * 190) / Math.max(7, list.length);
        const x = right ? 560 : 100;
        const from = right ? s.x + (s.r ?? s.w! / 2) : s.x - (s.r ?? s.w! / 2);
        const side = right ? "start" : "end";
        const names = of
          .get(code)!
          .map((a) => SHORT[a])
          .join(" ");
        return `<g class="${lit(code)}"><path d="M${from} ${s.y}L${right ? x - 26 : x + 26} ${y}H${right ? x - 6 : x + 6}" /><text class="${side}" x="${x}" y="${y + 5}">${right ? `<tspan class="cap">${esc(buttonName(code, make))}</tspan> ${names}` : `${names} <tspan class="cap">${esc(buttonName(code, make))}</tspan>`}</text></g>`;
      })
      .join("");
  const middle = ["b8", "b9", "b16"]
    .filter((c) => of.has(c))
    .map((code) => {
      const { x, y } = spots[code]!;
      return `<g class="${lit(code)}"><text class="mid" x="${x}" y="${y - 15}">${of
        .get(code)!
        .map((a) => SHORT[a])
        .join(
          " ",
        )}</text><text class="mid cap" x="${x}" y="${y + 23}">${esc(buttonName(code, make))}</text></g>`;
    })
    .join("");
  const way = !!on && ["up", "down", "left", "right"].includes(on);
  const move = `<text class="end${way ? " on" : ""}" x="100" y="205">${SAYS.lever}</text>`;
  return `<svg class="pad" viewBox="-110 -4 880 222" role="img" aria-label="${SAYS.pad}"><path class="body" d="M172 50Q330 34 488 50Q520 54 532 100L548 184Q552 214 522 212Q496 210 478 184H182Q164 210 138 212Q108 214 112 184L128 100Q140 54 172 50Z" />${shape}<circle class="${lever ? (way ? "on" : "used") : ""}" cx="${left.x}" cy="${left.y}" r="14" /><circle cx="408" cy="158" r="14" />${middle}${call(leftSide, false)}${call(rightSide, true)}${lever ? move : ""}</svg>`;
}
