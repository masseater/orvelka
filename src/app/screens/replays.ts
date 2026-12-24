import { STAGES } from "../../sim/stage.ts";
import { BURSTS, MACHINES } from "../../tuning.ts";
import { type Chair, lineupPanel } from "../../ui/panels.ts";
import type { Page, Panel, Row } from "../menu.ts";
import { KEPT, type SavedReplay, playable, replayOf, trim } from "../save.ts";
import { type App, minutes } from "./app.ts";

export const replayId = (r: SavedReplay): string => `${r.at}.${r.hash}`;
const when = (r: SavedReplay): string => new Date(r.at).toLocaleString("ja-JP", { month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" });
const side = (r: SavedReplay): number => r.seat >> 1;
const word = (r: SavedReplay): string => (r.winner === 2 ? "引き分け" : r.winner === side(r) ? "勝ち" : "負け");
const leader = (r: SavedReplay): number => r.setup.slots[r.seat]!.machine;
const OLD = "前のバージョンの試合なので再生できない";
const SAVED = "ダウンロードのフォルダに書き出した";
const LOGGED = [
  ["残るもの", "全ての試合の操作", "CPU 戦、通信対戦、トレーニング、ケイコ。途中でやめた回も入る"],
  ["印", "試合中に M か、パッドの R3", "動きが変だと思った瞬間に押しておくと、あとで見つけられる"],
  ["置き場所", "このブラウザの中だけ", "書き出すまで外へは出ない。通信相手の名前は入らない"],
];
const fileName = (at: number, kind = ""): string => `orvelka-${kind}${new Date(at).toISOString().slice(0, 16).replace(/[-:]/g, "").replace("T", "-")}.json`;

function sheet(r: SavedReplay): Panel {
  const team = (n: number): Chair[] => r.setup.slots.slice(n * 2, n * 2 + 2).flatMap((s) => (s ? [{ who: "", machine: MACHINES[s.machine]!.kana, cost: MACHINES[s.machine]!.cost, burst: BURSTS[s.burst]!.name, mind: "" }] : []));
  const p = lineupPanel(team(side(r)), team(1 - side(r)), `${STAGES[r.setup.stage]!.kana}　${minutes(r.frames)}`);
  return { kind: p.kind, html: `<header><b>${word(r)}</b><small>${when(r)}</small></header>${p.html}<p>${playable(r) ? (r.kept ? "残した試合。自分で消すまで残る" : "直近の試合。10試合を過ぎると古い方から消える") : OLD}</p>` };
}

export const toReplay = (r: SavedReplay): Parameters<App["play"]>[0] => ({ setup: r.setup, humans: [], levels: [], mode: "replay", replay: r });

export function retain(app: App, r: SavedReplay): string {
  const { save } = app;
  if (r.kept) return "";
  if (save.replays.filter((x) => x.kept).length >= KEPT) return `残せるのは${KEPT}件まで。リプレイの一覧で古いものを消す`;
  r.kept = true;
  const own = save.replays.find((x) => replayId(x) === replayId(r));
  if (own) own.kept = true;
  else save.replays.unshift(r);
  app.keep();
  return "";
}

export const newest = ({ save }: App): string => (save.replays[0] ? replayId(save.replays[0]) : "file");

const log = ({ logbook, desk, menu }: App): Row => ({
  id: "log", label: "対戦ログを書き出す", value: () => `${logbook.count}件`, lead: "溜まった記録を、1つのファイルにまとめる",
  panel: () => ({ kind: "spec told", html: `<header><b>対戦ログ</b></header><dl>${LOGGED.map(([name, text, more]) => `<dt>${name}</dt><dd>${text}<small>${more}</small></dd>`).join("")}</dl>` }),
  ...(logbook.count ? {} : { off: logbook.blocked ? "このブラウザでは試合を記録できない" : "まだ記録が無い。試合をすると溜まる" }),
  act: () => void logbook.pages().then((list) => {
    desk.download(fileName(Date.now(), "log-"), JSON.stringify(list));
    menu.say(SAVED);
  }, () => menu.say("記録を読み出せなかった。ページを読み直してから、もう一度押す")),
});

export const replays = (app: App): Page => ({
  id: "replays", make: () => {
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
      const why = !r ? "ORVELKA のリプレイではないファイル" : !playable(r) ? OLD : !same && save.replays.filter((x) => x.kept).length >= KEPT ? `残せるのは${KEPT}件まで。古いものを消してから読む` : "";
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
      menu.say(same ? "同じ試合がもうあった" : "読み込んだ");
    };
    return {
      title: "リプレイ", fine: true, enter: () => app.pose(save.replays.length ? "setup" : "home"), live: () => `${app.logbook.count}`,
      rows: [
        log(app),
        ...save.replays.map((r, i) => ({
          id: replayId(r), ...(i ? {} : { head: "試合" }), label: `${r.kept ? "◆ " : ""}${word(r)}　${MACHINES[leader(r)]!.kana}`, value: () => (playable(r) ? when(r) : "前のバージョン"), lead: `${r.name}　${minutes(r.frames)}`,
          panel: () => sheet(r), act: () => menu.open(replay(app, replayId(r))), focus: () => {
            app.show(leader(r));
            app.stand(r.setup.stage);
          },
        })),
        {
          id: "file", label: "ファイルから読む", ...(save.replays.length ? { head: "ファイル" } : {}), lead: save.replays.length ? "書き出したリプレイ(.json)を選ぶ" : "試合をすると、直近の10試合がここに残る。書き出したファイルも読める", act: () => {
            if (desk.gesture()) return desk.pickFile(read);
            app.blip("no");
            menu.say("ファイルを選ぶ窓は、Enter かクリックでしか開けない");
          },
        },
      ],
    };
  },
});

function replay(app: App, id: string): Page {
  return {
    id: "replay", make: () => {
      const { save, menu, desk } = app;
      const r = save.replays.find((x) => replayId(x) === id);
      if (!r) return { title: "リプレイ", fine: true, lead: "このリプレイは消えている", rows: [{ id: "list", label: "一覧へ", act: () => menu.pop() }] };
      return {
        title: "リプレイ", fine: true, lead: `${r.name}　${minutes(r.frames)}`, panel: () => sheet(r), rows: [
          { id: "see", label: "見る", ...(playable(r) ? {} : { off: OLD }), lead: "速さと視点を変えながら見られる", act: () => app.play(toReplay(r)) },
          { id: "keep", label: "残しておく", value: () => (r.kept ? "残す" : "残さない"), lead: r.kept ? "自分で消すまで残る" : "新しい10試合に押し出されると消える", change: () => {
            if (r.kept) r.kept = false;
            else menu.say(retain(app, r));
            app.keep();
          } },
          { id: "write", label: "ファイルに書き出す", lead: "別の PC やブラウザで読める", act: () => {
            desk.download(fileName(r.at), JSON.stringify({ ...r, kept: true }));
            menu.say(SAVED);
          } },
          { id: "drop", label: "消す", sure: "このリプレイを消す。元に戻せない", act: () => {
            const at = save.replays.indexOf(r);
            save.replays = save.replays.filter((x) => x !== r);
            app.keep();
            const near = save.replays[Math.min(at, save.replays.length - 1)];
            menu.to("replays", near ? replayId(near) : "file");
          } },
        ],
      };
    },
  };
}
