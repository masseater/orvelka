import { STAGES } from "../../sim/stage.ts";
import { CPU, MACHINES } from "../../tuning.ts";
import { COURSES, type Course } from "../course.ts";
import type { Page, Panel } from "../menu.ts";
import type { App } from "./app.ts";
import { setup } from "./setup.ts";

function legs(c: Course, done: number): Panel {
  const line = c.legs.map((l, i) => `<li class="${i < done ? "won" : i === done ? "next" : ""}"><span class="draft">${i + 1}</span><b>${l.foes.map((m) => MACHINES[m]!.kana).join("・")}</b><small>${STAGES[l.stage]!.kana}　${CPU.levels[l.level]!.name}</small></li>`).join("");
  return { kind: "spec legs", html: `<header><b class="draft">${c.name}</b><small>${c.sub}</small></header><p>${done >= c.legs.length ? "全ての戦いに勝った。どの戦いからでも挑める" : done ? `${done}戦を突破。第${done + 1}戦から続く` : "負けても、その戦いからやり直せる"}</p><ol>${line}</ol>` };
}

export const courses = (app: App): Page => ({
  id: "courses", make: () => ({
    title: "コース", enter: () => app.pose("setup"), rows: COURSES.map((c) => {
      const done = app.save.course[c.id] ?? 0;
      return {
        id: c.id, label: c.name, sub: done >= c.legs.length ? `${c.sub} 制覇` : done ? `${c.sub} ${done}戦突破` : c.sub, lead: done > 0 && done < c.legs.length ? `第${done + 1}戦から続ける` : "第1戦から始める",
        panel: () => legs(c, done), focus: () => app.stand((c.legs[done] ?? c.legs[0]!).stage), act: () => app.menu.open(setup(app, "course", c.id)),
      };
    }),
  }),
});
