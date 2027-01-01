import { words } from "#/words.ts";

export type Make = "xbox" | "playstation" | "nintendo" | "plain";

const SAYS = words(
  {
    none: "なし",
    touch: "タッチパッド",
    capture: "キャプチャ",
    button: "ボタン",
    cross: "十字",
    leftStick: "左スティック",
    rightStick: "右スティック",
    axis: "軸",
    space: "スペース",
    left: "左",
    right: "右",
    numpad: "テンキー",
    convert: "変換",
    plain: "無変換",
    kana: "かな",
    latin: "英数",
    width: "半/全",
  },
  {
    none: "None",
    touch: "Touchpad",
    capture: "Capture",
    button: "Button ",
    cross: "D-pad",
    leftStick: "Left stick",
    rightStick: "Right stick",
    axis: "Axis ",
    space: "Space",
    left: "Left",
    right: "Right",
    numpad: "Numpad",
    convert: "Henkan",
    plain: "Muhenkan",
    kana: "Kana",
    latin: "Eisu",
    width: "Zenkaku",
  },
);

const FACE: Record<Exclude<Make, "plain">, readonly string[]> = {
  xbox: [
    "A",
    "B",
    "X",
    "Y",
    "LB",
    "RB",
    "LT",
    "RT",
    "BACK",
    "START",
    "L3",
    "R3",
    "↑",
    "↓",
    "←",
    "→",
    "HOME",
  ],
  playstation: [
    "×",
    "○",
    "□",
    "△",
    "L1",
    "R1",
    "L2",
    "R2",
    "CREATE",
    "OPTIONS",
    "L3",
    "R3",
    "↑",
    "↓",
    "←",
    "→",
    "PS",
    SAYS.touch,
  ],
  nintendo: [
    "B",
    "A",
    "Y",
    "X",
    "L",
    "R",
    "ZL",
    "ZR",
    "−",
    "＋",
    "L3",
    "R3",
    "↑",
    "↓",
    "←",
    "→",
    "HOME",
    SAYS.capture,
  ],
};
const VENDOR: Record<string, Make> = { "045e": "xbox", "054c": "playstation", "057e": "nintendo" };

export function makeOf(id: string, mapping: string): Make {
  const vendor =
    /Vendor: ([0-9a-f]{4})/i.exec(id)?.[1] ?? /^([0-9a-f]{4})-[0-9a-f]{4}-/i.exec(id)?.[1];
  const known = vendor && VENDOR[vendor.toLowerCase()];
  if (known) return known;
  if (/xbox|xinput/i.test(id)) return "xbox";
  if (/dualsense|dualshock|playstation/i.test(id)) return "playstation";
  if (/joy-con|nintendo|pro controller/i.test(id)) return "nintendo";
  return mapping === "standard" ? "xbox" : "plain";
}

export function buttonName(code: string, make: Make): string {
  if (!code) return SAYS.none;
  const [, kind, n, rest] = /^([bx])(\d+)(.*)$/.exec(code) ?? [];
  if (kind === "b")
    return (
      (make === "plain" ? undefined : FACE[make][Number(n)]) ?? `${SAYS.button}${Number(n) + 1}`
    );
  if (rest?.startsWith(":")) return SAYS.cross;
  const way = rest === "-" ? 0 : 1;
  if (n === "0") return `${SAYS.leftStick} ${"←→"[way]}`;
  if (n === "1") return `${SAYS.leftStick} ${"↑↓"[way]}`;
  if (make !== "plain" && n === "2") return `${SAYS.rightStick} ${"←→"[way]}`;
  if (make !== "plain" && n === "3") return `${SAYS.rightStick} ${"↑↓"[way]}`;
  return `${SAYS.axis}${Number(n) + 1}${rest}`;
}

const NAMED: Record<string, string> = {
  "": SAYS.none,
  Space: SAYS.space,
  Escape: "Esc",
  ArrowUp: "↑",
  ArrowDown: "↓",
  ArrowLeft: "←",
  ArrowRight: "→",
  ShiftLeft: `${SAYS.left} Shift`,
  ShiftRight: `${SAYS.right} Shift`,
  AltLeft: `${SAYS.left} Alt`,
  AltRight: `${SAYS.right} Alt`,
  CapsLock: "Caps Lock",
  PageUp: "Page Up",
  PageDown: "Page Down",
  NumpadAdd: `${SAYS.numpad} +`,
  NumpadSubtract: `${SAYS.numpad} -`,
  NumpadMultiply: `${SAYS.numpad} *`,
  NumpadDivide: `${SAYS.numpad} /`,
  NumpadDecimal: `${SAYS.numpad} .`,
  NumpadEnter: `${SAYS.numpad} Enter`,
  NumLock: "Num Lock",
  Convert: SAYS.convert,
  NonConvert: SAYS.plain,
  KanaMode: SAYS.kana,
  Lang1: SAYS.kana,
  Lang2: SAYS.latin,
};
const JIS: Record<string, string> = {
  Semicolon: ";",
  Quote: ":",
  Comma: ",",
  Period: ".",
  Slash: "/",
  BracketLeft: "@",
  BracketRight: "[",
  Backslash: "]",
  IntlRo: "\\",
  IntlYen: "¥",
  Minus: "-",
  Equal: "^",
  Backquote: SAYS.width,
};
const printed = new Map<string, string>();

export function learnKey(code: string, key: string): void {
  if (key.length === 1 && key > " " && key <= "¥" && !code.startsWith("Numpad"))
    printed.set(code, key.toUpperCase());
}

export function keyName(code: string): string {
  return (
    NAMED[code] ??
    printed.get(code) ??
    JIS[code] ??
    code.replace(/^(Key|Digit)(?=.$)/, "").replace(/^Numpad/, `${SAYS.numpad} `)
  );
}

const SIDED = new RegExp(`^(${SAYS.numpad}|${SAYS.left}|${SAYS.right}) `);
const CAP: Record<string, string> = {
  Space: "SPACE",
  Escape: "ESC",
  CapsLock: "CAPS",
  PageUp: "PGUP",
  PageDown: "PGDN",
  NumpadEnter: "ENTER",
  NumLock: "NUM",
};

export function capName(code: string, make: Make): string {
  const n = /^b(\d+)$/.exec(code)?.[1];
  if (n) return (make === "plain" ? undefined : FACE[make][Number(n)]) ?? String(Number(n) + 1);
  return CAP[code] ?? keyName(code).replace(SIDED, "").toUpperCase();
}
