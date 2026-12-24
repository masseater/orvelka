import { DRILLS } from "../drill.ts";
import { codeIn } from "../../net/code.ts";
import type { Page } from "../menu.ts";
import type { App } from "./app.ts";
import { courses } from "./courses.ts";
import { drills, nextDrill } from "./drills.ts";
import { guide } from "./guide.ts";
import { online } from "./online.ts";
import { newest, replays } from "./replays.ts";
import { settings } from "./settings.ts";
import { setup } from "./setup.ts";

export const title = (app: App): Page => ({
  id: "title", make: () => ({ title: "ORVELKA", kind: "title", rows: [], back: null, enter: () => app.pose("title") }),
});

export function home(app: App): Page {
  const open = (page: (app: App) => Page) => () => app.menu.open(page(app));
  return {
    id: "home", make: () => {
      const { save } = app;
      const learned = DRILLS.filter((d) => save.lessons[d.id]).length;
      return {
        title: "メニュー", back: () => app.menu.put([title(app)]), enter: () => app.pose("home"), live: () => `${app.silent}${app.blocked}`,
        body: [app.silent && "音はまだ止まっている。画面を一度クリックすると鳴る", app.blocked && "このブラウザでは保存できない。タブを閉じると、設定とリプレイが消える"].filter(Boolean).map((t) => `<p class="warn">${t}</p>`).join(""),
        rows: [
          { id: "tag", label: "2×2 タッグ", sub: "CPU戦", lead: "相方の CPU と組んで、二人の相手と戦う", act: () => app.menu.open(setup(app, "tag")) },
          { id: "solo", label: "1×1", sub: "CPU戦", lead: "一騎打ち。操作と読み合いだけに集中する", act: () => app.menu.open(setup(app, "solo")) },
          { id: "courses", label: "コース", sub: "段階的に強くなる", lead: "浅瀬、外洋、深みの3本", act: open(courses) },
          { id: "pair", label: "フタリ", sub: "同じ画面で協力と対戦", lead: "画面を左右に分けて二人で遊ぶ", act: () => app.menu.open(setup(app, "pair")) },
          { id: "online", label: "ツウシンタイセン", sub: "離れた人と遊ぶ", lead: "部屋をつくって、招待リンクを送る。4人まで戦い、足りない席は CPU が埋める", act: () => app.menu.open(online(app, codeIn(app.desk.page.split("#")[1] ?? "") ?? "")) },
          { id: "drills", label: "ケイコ", sub: `${learned} / ${DRILLS.length}`, lead: learned ? "条件を満たすまで、動きを1つずつ試す" : "はじめてならここから。条件を満たすまで、動きを1つずつ試す", act: () => app.menu.open(drills(app), nextDrill(app)) },
          { id: "training", label: "トレーニング", sub: "硬直と誘導を見る", lead: "相手の行動を記録して、何度でも再生できる", act: () => app.menu.open(setup(app, "training")) },
          { id: "replays", label: "リプレイ", sub: `${save.replays.length}件`, lead: "直近の試合と、残した試合を見直す。対戦ログもここから書き出す", act: () => app.menu.open(replays(app), newest(app)) },
          { id: "guide", label: "アソビカタ", sub: "操作と規則", lead: "ボタンの割り当て、覚醒、アシスト、警告の見方", act: open(guide) },
          { id: "settings", label: "セッテイ", sub: "画質、音、配置", lead: "変えたらその場で効く", act: open(settings) },
          { id: "bench", label: "ケイソク", sub: "1440p の速さを測る", lead: "約40秒。終わると平均と下位1%が出る", act: () => app.measure() },
        ],
      };
    },
  };
}

export const firstRow = (app: App): string => (Object.keys(app.save.lessons).length + Object.keys(app.save.course).length + app.save.replays.length ? "tag" : "drills");
