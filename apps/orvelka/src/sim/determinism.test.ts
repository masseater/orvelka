import { expect, test } from "vite-plus/test";

import { breachesIn, breachesOf, calledOn, nameOf, type Syntax } from "#/syntax.testing.ts";

const PARTS = ["sim", "ai", "tuning", "math.ts"];
const CLOCKS_AND_DICE = new Set(["Date", "performance", "crypto"]);
const SAME_EVERYWHERE = new Set([
  "PI",
  "abs",
  "ceil",
  "floor",
  "imul",
  "max",
  "min",
  "round",
  "sqrt",
]);
const isMath = (node: unknown): boolean => nameOf(node) === "Math";
const takesFromMath = ({ type, id, init }: Syntax): boolean =>
  type === "VariableDeclarator" && isMath(init) && nameOf(id) === undefined;

const RULES = [
  {
    message: "時刻と乱数は端末ごとに違うので、通信対戦の結果が食い違う",
    breaks: (node: Syntax) => node.type === "Identifier" && CLOCKS_AND_DICE.has(nameOf(node) ?? ""),
  },
  {
    message: "答えがブラウザごとに変わるので、通信対戦の結果が食い違う。src/math.ts を使う",
    breaks: (node: Syntax) =>
      takesFromMath(node) ||
      (node.type === "MemberExpression" &&
        isMath(node.object) &&
        !SAME_EVERYWHERE.has(nameOf(node.property) ?? "")),
  },
  {
    message: "べき乗の答えはブラウザごとに変わるので、通信対戦の結果が食い違う。掛け算で書く",
    breaks: ({ operator }: Syntax) => operator === "**" || operator === "**=",
  },
  {
    message:
      "文字の順や言語の設定で並ぶので、通信対戦の結果が食い違う。数を比べる関数を渡して並べる",
    breaks: (node: Syntax) => {
      const name = nameOf(calledOn(node)?.property);
      const unordered = Array.isArray(node.arguments) && node.arguments.length === 0;
      return name === "localeCompare" || ((name === "sort" || name === "toSorted") && unordered);
    },
  },
];

test("戦闘の計算は、どの端末でも同じ答えになる書き方だけでできている", async () => {
  expect(await breachesOf(PARTS, RULES)).toEqual([]);
});

test.each([
  "Date.now();",
  "new Date();",
  "performance.now();",
  "crypto.getRandomValues(new Uint8Array(1));",
  "globalThis.Date;",
  "Math.random();",
  'Math["sin"](1);',
  "const { cos } = Math;",
  "export const a = 2 ** 3;",
  "let a = 2; a **= 3;",
  "[1].sort();",
  "[1].toSorted();",
  '"a".localeCompare("b");',
])("端末で答えが変わりうる %s を見つける", async (code) => {
  expect(await breachesIn("a.ts", code, RULES)).toHaveLength(1);
});

test("端末で答えが変わらない書き方は通す", async () => {
  const code = "[2, 1].sort((a, b) => a - b); Math.sqrt(Math.PI * 2);";
  expect(await breachesIn("a.ts", code, RULES)).toEqual([]);
});
