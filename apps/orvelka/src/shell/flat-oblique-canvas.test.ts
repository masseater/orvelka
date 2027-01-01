import { expect, test } from "vite-plus/test";

import { breachesIn, breachesOf, calledOn, nameOf, type Syntax } from "#/syntax.testing.ts";

const PARTS = [
  "dossier",
  "hud",
  "match",
  "menu",
  "online",
  "records",
  "screens",
  "shell",
  "training",
];
const COLOUR = /^#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i;
const COLOUR_IN_TEMPLATE = /#[0-9a-f]{6}|\brgba?\(/i;
const PENS = new Set([
  "font",
  "filter",
  "shadowBlur",
  "shadowColor",
  "shadowOffsetX",
  "shadowOffsetY",
]);
const SOFT_SHAPES = new Set([
  "roundRect",
  "createLinearGradient",
  "createRadialGradient",
  "createConicGradient",
]);
const rawOf = (value: unknown): string =>
  typeof value === "object" && value !== null && "raw" in value ? String(value.raw) : "";

const RULES = [
  {
    message:
      "色を直接書くと、ほかの画面と意味がそろわない。DESIGN.md の表から選び、src/lettering の名前で書く",
    breaks: (node: Syntax) =>
      (node.type === "Literal" && COLOUR.test(nameOf(node) ?? "")) ||
      (node.type === "TemplateElement" && COLOUR_IN_TEMPLATE.test(rawOf(node.value))),
  },
  {
    message:
      "書体と大きさは DESIGN.md の段階から選び、Brush の figure と say で書く。影とぼかしは使わない",
    breaks: ({ type, left }: Syntax) =>
      type === "AssignmentExpression" &&
      typeof left === "object" &&
      left !== null &&
      "property" in left &&
      PENS.has(nameOf(left.property) ?? ""),
  },
  {
    message: "面は斜めに切った1色だけにする。丸い角とグラデーションは使わない（DESIGN.md）",
    breaks: (node: Syntax) => SOFT_SHAPES.has(nameOf(calledOn(node)?.property) ?? ""),
  },
];

test("画面は、DESIGN.md の色と書体と、斜めに切った1色の面だけで描く", async () => {
  expect(await breachesOf(PARTS, RULES)).toEqual([]);
});

test.each([
  'brush.fillStyle = "#fff";',
  'brush.fillStyle = "#12AB34";',
  "brush.fillStyle = `#12ab34`;",
  "brush.fillStyle = `rgba(0, 0, 0, ${alpha})`;",
  'brush.font = "12px serif";',
  "brush.shadowBlur = 4;",
  "brush.roundRect(0, 0, 1, 1, 1);",
  "brush.createLinearGradient(0, 0, 1, 1);",
])("DESIGN.md から外れた %s を見つける", async (code) => {
  expect(await breachesIn("a.ts", code, RULES)).toHaveLength(1);
});

test("DESIGN.md に沿った書き方は通す", async () => {
  const code = 'brush.fillStyle = INK; brush.textAlign = "left"; brush.fillRect(0, 0, 1, 1);';
  expect(await breachesIn("a.ts", code, RULES)).toEqual([]);
});
