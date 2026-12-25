import { icon } from "#/lettering/index.ts";
import type { BenchReport } from "#/match/index.ts";
import type { Page } from "#/menu/index.ts";
import type { App } from "./app.ts";
import { settings } from "./settings.ts";

export const measured = (app: App, r: BenchReport): Page => ({
  id: "bench",
  make: () => ({
    title: "ケイソク",
    fine: true,
    back: () => app.leave("settings", "bench"),
    body: `<p class="fact">${r.steady ? `${icon("done")}60fps を保てている` : `${icon("warn")}60fps に届かない`}</p><table><tr><th>2560×1440 画質 高い</th><th></th></tr>${r.rows.map(([k, v]) => `<tr><td>${k}</td><td><span class="draft">${v}</span></td></tr>`).join("")}</table>`,
    rows: [
      {
        id: "copy",
        label: "結果をコピー",
        act: () =>
          void app.desk
            .copy(JSON.stringify(r, null, 1))
            .then((ok) => app.menu.say(ok ? "コピーした" : "コピーできなかった", ok)),
      },
      ...(r.steady
        ? []
        : [
            {
              id: "settings",
              label: "画質を変える",
              act: () => app.menu.open(settings(app), "quality"),
            },
          ]),
      { id: "again", label: "もう一度測る", act: () => app.measure() },
      { id: "home", label: "メニューへ", act: () => app.leave("settings", "bench") },
    ],
  }),
});
