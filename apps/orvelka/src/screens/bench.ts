import type { BenchReport } from "#/match/index.ts";
import type { Page, Row } from "#/menu/index.ts";
import { words } from "#/words.ts";
import type { App } from "./app.ts";
import { closing } from "./closing.ts";
import { settings } from "./settings.ts";
import "./bench.css";

const SAYS = words(
  {
    title: "性能",
    low: "下位1%",
    frames: "コマ数",
    steady: "60fps を保てている",
    heavy: "60fps に届かない",
    copy: "結果をコピー",
    copied: "コピーした",
    refused: "コピーできなかった",
    quality: "画質を変える",
    again: "もう一度",
    home: "設定へ",
  },
  {
    title: "BENCHMARK",
    low: "Lowest 1%",
    frames: "Frames",
    steady: "Holds 60 fps",
    heavy: "Drops below 60 fps",
    copy: "Copy result",
    copied: "Copied",
    refused: "Couldn't copy",
    quality: "Change quality",
    again: "Run again",
    home: "Settings",
  },
);
const BUDGET = 1000 / 60;

const partHtml = (label: string, n: string, unit: string, load = 0): string =>
  `<li><small>${label}</small><b class="fig flat">${n}<small>${unit}</small></b>${load ? `<s style="--load:${Math.min(1, load / BUDGET).toFixed(3)}"></s>` : ""}</li>`;
const spentHtml = (label: string, ms: number | null): string =>
  ms === null ? "" : partHtml(label, ms.toFixed(1), "MS", ms);

export const measured = (app: App, r: BenchReport): Page => ({
  id: "bench",
  make: () => {
    const quality: Row = {
      id: "settings",
      label: SAYS.quality,
      act: () => app.menu.open(settings(app), "quality"),
    };
    const home: Row = { id: "home", label: SAYS.home, act: () => app.leave("settings", "bench") };
    const copy: Row = {
      id: "copy",
      label: SAYS.copy,
      act: () =>
        void app.desk
          .copy(JSON.stringify(r, null, 1))
          .then((ok) => app.menu.say(ok ? SAYS.copied : SAYS.refused, ok)),
    };
    const again: Row = { id: "again", label: SAYS.again, act: () => app.measure() };
    return {
      ...closing(app, {
        name: "bench",
        word: `${Math.round(r.meanFps)}<small>FPS</small>`,
        tone: r.steady ? "done" : "foe",
        body: `<p class="held"><b class="flat">${r.steady ? SAYS.steady : SAYS.heavy}</b></p><ul>${partHtml(SAYS.low, r.lowFps.toFixed(0), "FPS")}${spentHtml("GPU", r.gpuMs)}${spentHtml("CPU", r.cpuMs)}${partHtml(SAYS.frames, String(r.frames), "")}</ul>`,
        rows: r.steady ? [home, again, copy] : [quality, home, again, copy],
      }),
      title: SAYS.title,
      back: () => app.leave("settings", "bench"),
    };
  },
});
