import type { BenchReport } from "../bench.ts";
import type { Page } from "../menu.ts";
import type { App } from "./app.ts";

export const measured = (app: App, r: BenchReport): Page => ({
  id: "bench", make: () => ({
    title: "ケイソク", fine: true, back: () => app.leave("home", "bench"),
    body: `<p>${r.verdict}</p><table><tr><th>2560×1440 画質 高い</th><th></th></tr>${r.rows.map(([k, v]) => `<tr><td>${k}</td><td><span class="draft">${v}</span></td></tr>`).join("")}</table>`,
    rows: [
      { id: "copy", label: "結果を写す", lead: "数字の一覧をクリップボードに入れる", act: () => void app.desk.copy(JSON.stringify(r, null, 1)).then((ok) => app.menu.say(ok ? "写した" : "写せなかった。クリックか Enter で選び直す")) },
      { id: "again", label: "もう一度測る", act: () => app.measure() }, { id: "home", label: "メニューへ", act: () => app.leave("home", "bench") },
    ],
  }),
});
