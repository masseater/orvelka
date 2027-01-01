import { existsSync, readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { expect, test } from "vite-plus/test";
import { GLIDE, PACE } from "./pace.ts";
import { BODY, BURST, FIGURE, GOLD, INK, NEAR, ROSE, SALT, SEA, SIDE } from "./palette.ts";
import { FIGURES, LATIN_SIZE, LEAN, SPACE, TEXT, TILT } from "./scale.ts";

const at = (path: string): string => fileURLToPath(new URL(`../../${path}`, import.meta.url));
const inRepository = (path: string): string => at(`../../${path}`);
const design = readFileSync(inRepository("DESIGN.md"), "utf8");
const css = readFileSync(at("src/style.css"), "utf8");
const root = Object.fromEntries(
  css
    .slice(css.indexOf("{") + 1, css.indexOf("}"))
    .split(";")
    .map((line) => line.split(":").map((s) => s.trim())),
);

const bursts = ["rush", "volley", "current", "holdfast"];
const glide = `cubic-bezier(${GLIDE.join(", ")})`;
const sizes = (name: string, family: string, weight: number, list: readonly number[]): string[] =>
  list.map(
    (px) =>
      `  ${name}-${px}: { fontFamily: ${/^"(.+?) Variable"/.exec(family)![1]!}, fontSize: ${px}px, fontWeight: ${weight} }`,
  );

const tokens = [
  "version: alpha",
  "name: ORVELKA",
  "description: 斜めに切った黒い面に、機体の絵と太い数字を大きく置く",
  "omitted:",
  "  - section: rounded",
  "    reason: 角を丸めない",
  "colors:",
  `  primary: "${GOLD}"`,
  `  surface: "${INK}"`,
  `  on-surface: "${SALT}"`,
  `  own: "${SIDE[0]}"`,
  `  foe: "${SIDE[1]}"`,
  `  recover: "${SEA}"`,
  `  far: "${NEAR}"`,
  "  burst:",
  ...bursts.map((name, i) => `    ${name}: "${BURST[i]}"`),
  "typography:",
  ...sizes("text", BODY, 800, TEXT),
  ...sizes("figure", FIGURE, 900, FIGURES),
  "spacing:",
  `  gap: ${SPACE.gap}px`,
  `  edge: ${SPACE.edge}px`,
  "shape:",
  `  lean: ${LEAN}`,
  `  heading-lean: ${TILT}`,
  "motion:",
  ...Object.entries(PACE).map(
    ([name, ms]) => `  ${name}: { duration: ${ms}ms, timingFunction: "${glide}" }`,
  ),
].join("\n");

test("DESIGN.md の先頭の値は、画面のコードが使う値と同じ", async () => {
  await expect(
    design.replace(/^---\n[\s\S]*?\n---\n/, `---\n${tokens}\n---\n`),
  ).toMatchFileSnapshot(inRepository("DESIGN.md"));
});

test("DESIGN.md が見せる絵は、リポジトリにある", () => {
  const shown = [...design.matchAll(/!\[[^\]]+\]\(([^)]+)\)/g)].map(([, path]) => path!);
  expect(shown).not.toEqual([]);
  expect(shown.filter((path) => !existsSync(inRepository(path)))).toEqual([]);
});

test("字と印の部品は、画面を持たない Worker からも読み込める", () => {
  const parts = readdirSync(at("src/lettering")).filter((name) => /(?<!\.test)\.ts$/.test(name));
  expect(parts).toContain("index.ts");
  expect(
    parts.filter((name) =>
      /^import "[^"]+\.css"/m.test(readFileSync(at(`src/lettering/${name}`), "utf8")),
    ),
  ).toEqual([]);
});

test("メニューの値は、対戦中の画面と同じ", () => {
  expect(root).toMatchObject({
    "--ink": INK,
    "--salt": SALT,
    "--gold": GOLD,
    "--sea": SEA,
    "--rose": ROSE,
    ...Object.fromEntries(bursts.map((name, i) => [`--${name}`, BURST[i]])),
    "--own": SIDE[0],
    "--foe": SIDE[1],
    "--lean": String(LEAN),
    "--tilt": String(TILT),
    "--focus": `${PACE.focus}ms`,
    "--enter": `${PACE.enter}ms`,
    "--glide": glide,
  });
});

test("欧文を大きく描く割合は、メニューと対戦中で同じ", () => {
  const faces = readFileSync(at("src/lettering/faces.css"), "utf8");
  expect(faces).toContain(`size-adjust: ${LATIN_SIZE * 100}%`);
  expect(design).toContain(`${LATIN_SIZE}倍で描かれる`);
});
