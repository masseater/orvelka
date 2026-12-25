import { readFileSync } from "node:fs";
import { expect, test } from "vite-plus/test";
import { GOLD, INK, ROSE, SALT, SEA, SIDE } from "./palette.ts";

test("メニューの色は、戦闘中の画面と同じ値にする", () => {
  const css = readFileSync(new URL("../style.css", import.meta.url), "utf8");
  const root = css.slice(css.indexOf("{") + 1, css.indexOf("}"));
  const set = Object.fromEntries(
    root.split(";").map((line) => line.split(":").map((s) => s.trim())),
  );
  expect(set).toMatchObject({
    "--ink": INK,
    "--salt": SALT,
    "--gold": GOLD,
    "--sea": SEA,
    "--rose": ROSE,
    "--own": SIDE[0],
    "--foe": SIDE[1],
  });
});
