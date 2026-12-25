import { tintOf } from "#/faces/index.ts";
import { esc } from "#/html.ts";
import { icon, lettered, type Icon } from "#/lettering/index.ts";
import type { Page, Row } from "#/menu/index.ts";
import { ANY, codeFromHash } from "#/net/index.ts";
import { COURSES, SPREADS } from "#/sortie/index.ts";
import { DRILLS } from "#/training/index.ts";
import { MACHINES } from "#/tuning/index.ts";
import { words } from "#/words.ts";
import type { App } from "./app.ts";
import { courses } from "./courses.ts";
import { drills, nextDrill } from "./drills.ts";
import { guide } from "./guide.ts";
import { machineName, portrait } from "./names.ts";
import { online } from "./online.ts";
import { newest, replays } from "./replays.ts";
import { settings } from "./settings.ts";
import { KIND_NAME, setup } from "./setup.ts";
import "./home.css";

const SAYS = words(
  {
    versus: "対戦",
    online: "オンライン",
    courses: "コース",
    practice: "練習",
    replays: "リプレイ",
    watch: "観戦",
    guide: "遊び方",
    settings: "設定",
    emulated: "GPU が使えない。ブラウザの設定でアクセラレーションを有効にする",
    silent: "音を出す",
    blocked: "タブを閉じると、設定とリプレイが消える",
  },
  {
    versus: "VERSUS",
    online: "ONLINE",
    courses: "COURSES",
    practice: "TRAINING",
    replays: "REPLAYS",
    watch: "WATCH",
    guide: "HOW TO PLAY",
    settings: "SETTINGS",
    emulated: "GPU is off. Turn on graphics acceleration in your browser settings.",
    silent: "Turn on sound",
    blocked: "Closing this tab erases your settings and replays.",
  },
);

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

const LEADS = ["fresnel", "limpet", "ballast", "davit", "bollard", "kedge", "fender"].map((id) =>
  MACHINES.findIndex((m) => m.id === id),
);
const legs = COURSES.reduce((n, c) => n + c.legs.length, 0);

export function home(app: App): Page {
  const f = app.form;
  const go = (page: Page, at = "") => app.menu.open(page, at);
  return {
    id: "home",
    make: () => {
      const { save } = app;
      const learned = DRILLS.filter((d) => save.lessons[d.id]).length;
      const won = COURSES.reduce((n, c) => n + Math.min(c.legs.length, save.course[c.id] ?? 0), 0);
      const versus: Row = {
        id: "versus",
        label: SAYS.versus,
        pick: {
          at: () => f.spread,
          set: (v) => {
            f.spread = v;
            app.keep();
          },
          of: SPREADS.length,
        },
        act: () => go(setup(app, SPREADS[f.spread]!)),
      };
      const doors: Row[] = [
        {
          id: "online",
          label: SAYS.online,
          act: () => go(online(app, codeFromHash(app.desk.page.split("#")[1] ?? "") ?? "")),
        },
        {
          id: "courses",
          label: SAYS.courses,
          sub: `${won}/${legs}`,
          act: () => go(courses(app)),
        },
        {
          id: "practice",
          label: SAYS.practice,
          sub: `${learned}/${DRILLS.length}`,
          act: () => go(drills(app), nextDrill(app)),
        },
      ];
      const tabs: Row[] = [
        { id: "replays", label: SAYS.replays, act: () => go(replays(app), newest(app)) },
        { id: "watch", label: SAYS.watch, act: () => go(setup(app, "watch"), "go") },
        { id: "guide", label: SAYS.guide, act: () => go(guide(app)) },
        { id: "settings", label: SAYS.settings, act: () => go(settings(app)) },
      ];
      const rows = [versus, ...doors, ...tabs];
      return {
        title: SAYS.versus,
        rows,
        first: "versus",
        lines: () => [["versus"], doors.map((r) => r.id), tabs.map((r) => r.id)],
        back: () => app.menu.put([title(app)]),
        enter: () => {
          app.pose("home");
          app.show(f.me);
          app.stand(f.stage);
        },
        live: () => `${app.silent}${app.blocked}`,
        view: {
          name: "home",
          html: () => {
            const sides = crewsOf(app);
            const leads = LEADS.filter((m) => !sides.flat().includes(m));
            return `<i class="wall lean" data-edge></i><h1 class="fig">ORVELKA</h1>
<div class="doors lean">
<section class="versus" data-id="versus">${sides.map(sideHtml).join("")}<footer><b class="${lettered(SAYS.versus)}">${SAYS.versus}</b><ol>${SPREADS.map(
              (k, n) =>
                `<li data-pick="${n}"${n === f.spread ? ' class="on"' : ""}><span class="fig flat">${KIND_NAME[k]}</span></li>`,
            ).join("")}</ol></footer></section>
${doors
  .map(
    (r, i) =>
      `<section class="door" data-id="${r.id}" style="--tint:${tintOf(leads[i]!)}"><span class="cut">${portrait(leads[i]!, false)}</span><footer><b class="flat">${esc(r.label)}</b>${r.sub ? `<i class="fig flat">${r.sub}</i>` : ""}</footer></section>`,
  )
  .join("")}
<nav>${tabs.map((r) => `<b data-id="${r.id}"><span class="flat">${esc(r.label)}</span></b>`).join("")}</nav>
</div>${f.me === ANY ? "" : `<p class="plate lean"><span class="flat"><i class="fig">${MACHINES[f.me]!.cost}</i><b>${esc(machineName(f.me))}</b></span></p>`}
<ul class="notes">${note(app.emulated, "warn", SAYS.emulated)}${note(app.blocked, "warn", SAYS.blocked)}${note(app.silent, "mute", SAYS.silent)}</ul>`;
          },
        },
      };
    },
  };
}

const note = (on: boolean, sign: Icon, text: string): string =>
  on ? `<li>${icon(sign)}<span>${esc(text)}</span></li>` : "";

function crewsOf({ form: f }: App): readonly [readonly number[], readonly number[]] {
  const kind = SPREADS[f.spread];
  if (kind === "solo") return [[f.me], [f.foeA]];
  if (kind === "pair" && f.two)
    return [
      [f.me, f.foeA],
      [f.mate, f.foeB],
    ];
  return [
    [f.me, f.mate],
    [f.foeA, f.foeB],
  ];
}

const sideHtml = (crew: readonly number[], k: number): string =>
  `<span class="cut ${k ? "foe" : "own"} n${crew.length}">${crew.map((m) => portrait(m, k > 0)).join("")}</span>`;

export const firstRow = (app: App): string =>
  Object.keys(app.save.lessons).length +
  Object.keys(app.save.course).length +
  app.save.replays.length
    ? "versus"
    : "practice";
