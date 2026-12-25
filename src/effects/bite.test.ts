import { expect, test } from "vite-plus/test";
import { STAGES, type Look } from "#/tuning/index.ts";
import { bite } from "./bite.ts";
import { GLOW } from "./glows.ts";
import type { Kit } from "./kit.ts";

interface Mark {
  tool: string;
  size: number;
}

function marksOf(look: Look, k: number, source = ""): Mark[] {
  const marks: Mark[] = [];
  const note =
    (tool: string) =>
    (...args: readonly unknown[]): void => {
      const o = args.at(-1) as { size?: number; book?: number };
      const type = typeof args[0] === "number" ? args[0] : (o.book ?? "");
      marks.push({ tool: `${tool}${type}`, size: o.size ?? 0 });
    };
  const kit = {
    r: () => 0.5,
    lit: () => 1,
    dust: [1, 1, 1],
    sides: { tone: () => [-1, 1, 0] },
    glows: { add: note("glow") },
    clouds: { add: note("cloud") },
    sparks: note("sparks"),
    debris: note("debris"),
    puffs: note("puffs"),
    spume: note("spume"),
  } as unknown as Kit;
  bite(kit, source, look, {
    stage: STAGES[0]!,
    at: [0, 9, 0],
    way: [0, 0, 1],
    k,
    floor: 0,
    team: 0,
  });
  return marks;
}

const KINDS: Record<string, Look> = {
  焦げる光線: "beam",
  爆ぜる砲弾: "shell",
  音の輪: "wave",
  貫く針: "needle",
  水しぶき: "surf",
  叩く石: "stone",
};

test("弾の当たり方は、種類ごとに違う光と煙の組み合わせで描く", () => {
  const drawn = Object.values(KINDS).map((look) =>
    [...new Set(marksOf(look, 1).map((m) => m.tool))].toSorted().join(" "),
  );
  expect(new Set(drawn).size).toBe(drawn.length);
});

test("どの当たり方でも、敵味方の細い輪は弾が重いほど大きく、連射では小さい", () => {
  for (const look of Object.values(KINDS)) {
    const [light, plain, heavy] = [0.5, 1, 1.5].map(
      (k) => marksOf(look, k).find((m) => m.tool === `glow${GLOW.hoop}`)!.size,
    );
    expect(light).toBeLessThan(plain! * 0.5);
    expect(heavy).toBeGreaterThan(plain! * 1.35);
  }
});

test("投げた錘は爆ぜずに叩く。同じ放物線でも、砲弾は爆ぜる", () => {
  const toolsOf = (source: string): string[] => marksOf("lob", 1, source).map((m) => m.tool);
  expect(toolsOf("ballast.sub")).toEqual(marksOf("stone", 1).map((m) => m.tool));
  expect(toolsOf("bollard.sub")).toEqual(marksOf("shell", 1).map((m) => m.tool));
});
