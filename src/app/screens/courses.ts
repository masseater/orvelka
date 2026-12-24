import { STAGES } from "../../sim/stage.ts";
import { CPU, MACHINES } from "../../tuning.ts";
import { icon } from "../../ui/icons.ts";
import { COURSES, type Course } from "../course.ts";
import type { Page, Panel } from "../menu.ts";
import type { App } from "./app.ts";
import { setup } from "./setup.ts";

function legs(c: Course, done: number): Panel {
  const line = c.legs.map((l, i) => `<li class="${i < done ? "won" : i === done ? "next" : ""}"><span class="draft">${i < done ? icon("done") : i + 1}</span><b>${l.foes.map((m) => MACHINES[m]!.kana).join("・")}</b><small>${STAGES[l.stage]!.kana}　${CPU.levels[l.level]!.name}</small></li>`).join("");
  return { kind: "spec legs", html: `<header><b class="draft">${c.name}</b><small>${c.sub}</small></header><ol>${line}</ol>` };
}

export const courses = (app: App): Page => ({
  id: "courses", make: () => ({
    title: "コース", enter: () => app.pose("setup"), rows: COURSES.map((c) => {
      const done = app.save.course[c.id] ?? 0;
      return {
        id: c.id, label: c.name, sub: `${done} / ${c.legs.length}`,
        panel: () => legs(c, done), focus: () => app.stand((c.legs[done] ?? c.legs[0]!).stage), act: () => app.menu.open(setup(app, "course", c.id)),
      };
    }),
  }),
});
