import { icon } from "#/lettering/index.ts";
import type { Page } from "#/menu/index.ts";
import { codeFromHash } from "#/net/index.ts";
import { COURSES } from "#/sortie/index.ts";
import { DRILLS } from "#/training/index.ts";
import { many, type App } from "./app.ts";
import { courses } from "./courses.ts";
import { drills, nextDrill } from "./drills.ts";
import { guide } from "./guide.ts";
import { online } from "./online.ts";
import { newest, replays } from "./replays.ts";
import { settings } from "./settings.ts";
import { KIND_NAME, setup } from "./setup.ts";

export const title = (app: App): Page => ({
  id: "title",
  make: () => ({
    title: "ORVELKA",
    kind: "title",
    rows: [],
    back: null,
    enter: () => app.pose("title"),
  }),
});

export function home(app: App): Page {
  const open = (page: (app: App) => Page) => () => app.menu.open(page(app));
  return {
    id: "home",
    make: () => {
      const { save } = app;
      const learned = DRILLS.filter((d) => save.lessons[d.id]).length;
      const won = COURSES.reduce((n, c) => n + Math.min(c.legs.length, save.course[c.id] ?? 0), 0);
      const legs = COURSES.reduce((n, c) => n + c.legs.length, 0);
      return {
        title: "メニュー",
        back: () => app.menu.put([title(app)]),
        enter: () => app.pose("home"),
        live: () => `${app.silent}${app.blocked}${app.logbook.endless}`,
        body: `${app.emulated ? `<p class="warn">${icon("warn")}GPU を使えていない。ブラウザの設定で、アクセラレーションを有効にする</p>` : ""}${app.silent ? `<p class="warn">${icon("mute")}クリックで音を出す</p>` : ""}${app.blocked ? `<p class="warn">${icon("warn")}タブを閉じると、設定とリプレイが消える</p>` : ""}`,
        rows: [
          {
            id: "tag",
            label: "2×2 タッグ",
            sub: "CPU戦",
            act: () => app.menu.open(setup(app, "tag")),
          },
          { id: "solo", label: "1×1", sub: "CPU戦", act: () => app.menu.open(setup(app, "solo")) },
          { id: "courses", label: "コース", sub: `${won} / ${legs}`, act: open(courses) },
          {
            id: "pair",
            label: "フタリ",
            sub: "画面分割",
            apart: true,
            act: () => app.menu.open(setup(app, "pair")),
          },
          {
            id: "online",
            label: "ツウシンタイセン",
            sub: "8人まで",
            act: () =>
              app.menu.open(online(app, codeFromHash(app.desk.page.split("#")[1] ?? "") ?? "")),
          },
          {
            id: "drills",
            label: "ケイコ",
            sub: `${learned} / ${DRILLS.length}`,
            apart: true,
            act: () => app.menu.open(drills(app), nextDrill(app)),
          },
          {
            id: "training",
            label: "トレーニング",
            act: () => app.menu.open(setup(app, "training")),
          },
          {
            id: "replays",
            label: "リプレイ",
            sub: `${save.replays.length}件`,
            act: () => app.menu.open(replays(app), newest(app)),
          },
          {
            id: "watch",
            label: "カンセン",
            sub: "CPU同士",
            act: () => app.menu.open(setup(app, "watch"), "go"),
          },
          {
            id: "endless",
            label: KIND_NAME.endless,
            sub: `${many(app.logbook.endless)}試合`,
            act: () => app.menu.open(setup(app, "endless"), "go"),
          },
          { id: "guide", label: "アソビカタ", apart: true, act: open(guide) },
          { id: "settings", label: "セッテイ", act: open(settings) },
          { id: "bench", label: "ケイソク", sub: "1440p　約40秒", act: () => app.measure() },
        ],
      };
    },
  };
}

export const firstRow = (app: App): string =>
  Object.keys(app.save.lessons).length +
  Object.keys(app.save.course).length +
  app.save.replays.length
    ? "tag"
    : "drills";
