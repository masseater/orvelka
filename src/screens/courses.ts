import { viewOf } from "#/faces/index.ts";
import { esc } from "#/html.ts";
import { icon } from "#/lettering/index.ts";
import type { Page } from "#/menu/index.ts";
import { COURSES, type Course } from "#/sortie/index.ts";
import { BOT, words } from "#/words.ts";
import type { App } from "./app.ts";
import { cameo, strengthHtml, strips } from "./names.ts";
import { setup } from "./setup.ts";
import "./courses.css";

const TITLE = words("コース", "COURSES");

function stripHtml(c: Course, done: number): string {
  const next = c.legs[done] ?? c.legs[0]!;
  return `<li data-id="${c.id}"><span class="cut"><img class="flat view" src="${viewOf(next.stage)}" alt="" decoding="sync">${next.foes.map((m) => cameo(m, true)).join("")}</span><footer><header class="foe"><b class="chip"><span class="fig flat">${BOT}</span></b>${strengthHtml(next.level)}</header><b class="big flat">${esc(c.name)}</b>${
    done >= c.legs.length
      ? icon("done")
      : `<ol class="steps">${c.legs.map((_, i) => `<li${i < done ? ' class="on"' : ""}></li>`).join("")}</ol>`
  }</footer></li>`;
}

export const courses = (app: App): Page => ({
  id: "courses",
  make: () => ({
    title: TITLE,
    rows: COURSES.map((c) => ({
      id: c.id,
      label: c.name,
      act: () => app.menu.open(setup(app, "course", c.id)),
    })),
    lines: () =>
      strips(
        app,
        COURSES.map((c) => c.id),
      ),
    view: {
      name: "strips courses",
      solid: true,
      html: () =>
        `<ol class="lean">${COURSES.map((c) => stripHtml(c, app.save.course[c.id] ?? 0)).join("")}</ol><kbd data-on="back" data-key="back"></kbd>`,
    },
  }),
});
