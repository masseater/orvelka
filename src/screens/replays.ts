import { icon } from "#/lettering/index.ts";
import { lineupPanel, type Chair, type Page, type Panel, type Row } from "#/menu/index.ts";
import { KEPT, playable, replayOf, trim, type SavedReplay } from "#/replay/index.ts";
import { BURSTS, MACHINES, STAGES } from "#/tuning/index.ts";
import { SAVED, UNRECORDED, many, minutes, type App } from "./app.ts";
import { film } from "./film.ts";

export const replayId = (r: SavedReplay): string => `${r.at}.${r.hash}`;
const when = (r: SavedReplay): string =>
  new Date(r.at).toLocaleString("ja-JP", {
    month: "numeric",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
const side = (r: SavedReplay): number => r.seat >> 1;
const word = (r: SavedReplay): string =>
  r.winner === 2 ? "引き分け" : r.winner === side(r) ? "勝ち" : "負け";
const leader = (r: SavedReplay): number => r.setup.slots[r.seat]!.machine;
const OLD = "前のバージョンの試合は再生できない";
const FULL = `残せるのは${KEPT}件まで`;
const fileName = (at: number, kind = "", form = "json"): string =>
  `orvelka-${kind}${new Date(at).toISOString().slice(0, 16).replace(/[-:]/g, "").replace("T", "-")}.${form}`;

function sheet(r: SavedReplay): Panel {
  const team = (n: number): Chair[] =>
    r.setup.slots.slice(n * 2, n * 2 + 2).flatMap((s, i) =>
      s
        ? [
            {
              who: r.names?.[n * 2 + i] ?? "",
              machine: MACHINES[s.machine]!.kana,
              cost: MACHINES[s.machine]!.cost,
              burst: BURSTS[s.burst]!.name,
              mind: "",
            },
          ]
        : [],
    );
  const p = lineupPanel(
    team(side(r)),
    team(1 - side(r)),
    `${STAGES[r.setup.stage]!.kana}　${minutes(r.frames)}`,
  );
  return {
    kind: p.kind,
    html: `<header><b>${word(r)}</b><small>${when(r)}</small></header>${p.html}${playable(r) ? (r.kept ? "" : `<p class="fact">${icon("clock")}10試合を過ぎると消える</p>`) : `<p class="fact">${icon("warn")}${OLD}</p>`}`,
  };
}

export const toReplay = (r: SavedReplay): Parameters<App["play"]>[0] => ({
  setup: r.setup,
  humans: [],
  levels: [],
  mode: "replay",
  replay: r,
});

export function retain(app: App, r: SavedReplay): string {
  const { save } = app;
  if (r.kept) return "";
  if (save.replays.filter((x) => x.kept).length >= KEPT) return FULL;
  r.kept = true;
  const own = save.replays.find((x) => replayId(x) === replayId(r));
  if (own) own.kept = true;
  else save.replays.unshift(r);
  app.keep();
  return "";
}

export const filmed = (app: App, r: SavedReplay): Row => ({
  id: "film",
  label: "動画で保存",
  ...(!playable(r) ? { off: OLD } : app.studio.able ? {} : { off: "Chrome か Edge が要る" }),
  act: () => app.menu.open(film(app, r, fileName(r.at, "", "mp4"), () => sheet(r))),
});

export const newest = ({ save }: App): string =>
  save.replays[0] ? replayId(save.replays[0]) : "file";

export const log = ({ logbook, desk, menu }: App): Row => ({
  id: "log",
  label: "対戦ログを書き出す",
  value: () => `${many(logbook.count)}件`,
  ...(logbook.count ? {} : { off: logbook.blocked ? UNRECORDED : "まだ記録が無い" }),
  act: () =>
    void logbook.pages().then(
      (list) => {
        desk.download(fileName(Date.now(), "log-"), JSON.stringify(list));
        menu.say(SAVED, true);
      },
      () => menu.say("記録を読み出せなかった。ページを読み直す"),
    ),
});

export const replays = (app: App): Page => ({
  id: "replays",
  make: () => {
    const { save, menu, desk } = app;
    const read = (text: string): void => {
      let raw: unknown = null;
      try {
        raw = JSON.parse(text);
      } catch {
        raw = null;
      }
      const r = replayOf(raw);
      const same = r && save.replays.find((x) => replayId(x) === replayId(r));
      const why = !r
        ? "ORVELKA のリプレイではないファイル"
        : !playable(r)
          ? OLD
          : !same && save.replays.filter((x) => x.kept).length >= KEPT
            ? FULL
            : "";
      if (!r || why) {
        app.blip("no");
        menu.say(why);
        return;
      }
      if (!same) save.replays = trim([{ ...r, kept: true }, ...save.replays]);
      app.keep();
      app.blip("ok");
      menu.to("replays", replayId(r));
      menu.open(replay(app, replayId(r)));
      menu.say(same ? "同じ試合がもうあった" : "読み込んだ", true);
    };
    return {
      title: "リプレイ",
      fine: true,
      enter: () => app.pose(save.replays.length ? "setup" : "home"),
      live: () => `${app.logbook.count}`,
      rows: [
        log(app),
        ...save.replays.map((r, i) => ({
          id: replayId(r),
          ...(i ? {} : { head: "試合" }),
          label: `${r.kept ? "◆ " : ""}${word(r)}　${MACHINES[leader(r)]!.kana}`,
          value: () => (playable(r) ? when(r) : "前のバージョン"),
          panel: () => sheet(r),
          act: () => menu.open(replay(app, replayId(r))),
          focus: () => {
            app.show(leader(r));
            app.stand(r.setup.stage);
          },
        })),
        {
          id: "file",
          label: "ファイルから読む",
          ...(save.replays.length ? { apart: true } : {}),
          act: () => {
            if (desk.gesture()) return desk.pickFile(read);
            app.blip("no");
            menu.say("Enter かクリックで開く");
          },
        },
      ],
    };
  },
});

function replay(app: App, id: string): Page {
  return {
    id: "replay",
    make: () => {
      const { save, menu, desk } = app;
      const r = save.replays.find((x) => replayId(x) === id);
      if (!r)
        return {
          title: "リプレイ",
          fine: true,
          rows: [{ id: "list", label: "一覧へ", act: () => menu.pop() }],
        };
      return {
        title: "リプレイ",
        fine: true,
        panel: () => sheet(r),
        rows: [
          {
            id: "see",
            label: "見る",
            ...(playable(r) ? {} : { off: OLD }),
            act: () => app.play(toReplay(r)),
          },
          filmed(app, r),
          {
            id: "keep",
            label: "残しておく",
            value: () => (r.kept ? "残す" : "残さない"),
            change: () => {
              if (r.kept) r.kept = false;
              else menu.say(retain(app, r));
              app.keep();
            },
          },
          {
            id: "write",
            label: "ファイルに書き出す",
            act: () => {
              desk.download(fileName(r.at), JSON.stringify({ ...r, kept: true }));
              menu.say(SAVED, true);
            },
          },
          {
            id: "drop",
            label: "消す",
            sure: "元に戻せない",
            act: () => {
              const at = save.replays.indexOf(r);
              save.replays = save.replays.filter((x) => x !== r);
              app.keep();
              const near = save.replays[Math.min(at, save.replays.length - 1)];
              menu.to("replays", near ? replayId(near) : "file");
            },
          },
        ],
      };
    },
  };
}
