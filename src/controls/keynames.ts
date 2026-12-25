export type Make = "xbox" | "playstation" | "nintendo" | "plain";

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
    "タッチパッド",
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
    "キャプチャ",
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
  if (!code) return "なし";
  const [, kind, n, rest] = /^([bx])(\d+)(.*)$/.exec(code) ?? [];
  if (kind === "b")
    return (make === "plain" ? undefined : FACE[make][Number(n)]) ?? `ボタン${Number(n) + 1}`;
  if (rest?.startsWith(":")) return "十字";
  const way = rest === "-" ? 0 : 1;
  if (n === "0") return `左スティック ${"←→"[way]}`;
  if (n === "1") return `左スティック ${"↑↓"[way]}`;
  if (make !== "plain" && n === "2") return `右スティック ${"←→"[way]}`;
  if (make !== "plain" && n === "3") return `右スティック ${"↑↓"[way]}`;
  return `軸${Number(n) + 1}${rest}`;
}

const NAMED: Record<string, string> = {
  "": "なし",
  Space: "スペース",
  Escape: "Esc",
  ArrowUp: "↑",
  ArrowDown: "↓",
  ArrowLeft: "←",
  ArrowRight: "→",
  ShiftLeft: "左 Shift",
  ShiftRight: "右 Shift",
  AltLeft: "左 Alt",
  AltRight: "右 Alt",
  CapsLock: "Caps Lock",
  PageUp: "Page Up",
  PageDown: "Page Down",
  NumpadAdd: "テンキー +",
  NumpadSubtract: "テンキー -",
  NumpadMultiply: "テンキー *",
  NumpadDivide: "テンキー /",
  NumpadDecimal: "テンキー .",
  NumpadEnter: "テンキー Enter",
  NumLock: "Num Lock",
  Convert: "変換",
  NonConvert: "無変換",
  KanaMode: "かな",
  Lang1: "かな",
  Lang2: "英数",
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
  Backquote: "半/全",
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
    code.replace(/^(Key|Digit)(?=.$)/, "").replace(/^Numpad/, "テンキー ")
  );
}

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
  return (
    CAP[code] ??
    keyName(code)
      .replace(/^(テンキー|左|右) /, "")
      .toUpperCase()
  );
}
