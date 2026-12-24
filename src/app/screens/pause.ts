import { MACHINES } from "../../tuning.ts";
import { icon } from "../../ui/icons.ts";
import { armsPanel, esc } from "../../ui/panels.ts";
import { DUMMY, type TrainingOptions } from "../dummy.ts";
import type { MatchConfig } from "../match.ts";
import type { Page, Row } from "../menu.ts";
import type { Training } from "../training.ts";
import { type App, keyOf } from "./app.ts";
import { guide } from "./guide.ts";
import { settings } from "./settings.ts";

export interface Bout {
  readonly cfg: MatchConfig;
  readonly training: Training | null;
  speed: number;
  resetTraining(): void;
}

export const SPEEDS: readonly number[] = [0.25, 0.5, 1, 2, 4];

export function pause(app: App, m: Bout, why = ""): Page {
  const { cfg } = m;
  const { live } = cfg;
  const humans = cfg.humans.map((h) => h.slot);
  const arms = (slot: number) => (): ReturnType<typeof armsPanel> => {
    const own = cfg.humans.find((h) => h.slot === slot)!.devices;
    return armsPanel(cfg.setup.slots[slot]!.machine, own.length === 1 ? (a) => app.devices.label(own[0]!, a) : keyOf(app));
  };
  const t = m.training;
  const flag = (k: Exclude<keyof TrainingOptions, "dummy">, label: string, on: string, off: string, head?: string): Row => ({
    id: k, label, hud: true, ...(head ? { head } : {}), value: () => (t!.options[k] ? on : off), change: () => {
      t!.options[k] = !t!.options[k];
      app.save.training = { ...t!.options };
      app.keep();
    },
  });
  const drill = (x: Training): Row[] => {
    const list = DUMMY.flatMap((d, i) => (d.id !== "play" || x.tape.length ? [i] : []));
    const half = Math.ceil(list.length / 2);
    return [
      { id: "dummy", label: "相手の行動", head: "相手", value: () => DUMMY.find((d) => d.id === x.options.dummy)!.name, table: {
        columns: [list.slice(0, half), list.slice(half)], name: (v) => DUMMY[v]!.name, at: () => DUMMY.findIndex((d) => d.id === x.options.dummy), pick: (v) => {
          x.options.dummy = DUMMY[v]!.id;
          app.save.training = { ...x.options };
          app.keep();
        },
      } },
      { id: "record", label: x.recording ? "記録を終えて再生する" : "相手を動かして記録する", act: () => {
        x.toggleRecord();
        app.resume();
      } },
      { id: "place", label: "位置を戻す", act: () => {
        m.resetTraining();
        app.resume();
      } },
      flag("heal", "耐久", "すぐ戻る", "減ったまま"), flag("ex", "覚醒ゲージ", "すぐ溜まる", "ふつう"),
      flag("stun", "硬直", "出す", "出さない", "表示"), flag("boost", "ブースト残量", "出す", "出さない"),
      flag("homing", "誘導", "出す", "出さない"), flag("boxes", "当たり判定", "出す", "出さない"),
    ];
  };
  const watching = cfg.mode === "replay";
  const speed: Row = { id: "speed", label: "再生の速さ", value: () => `×${m.speed}`, change: (d) => {
    m.speed = SPEEDS[(SPEEDS.indexOf(m.speed) + d + SPEEDS.length) % SPEEDS.length]!;
  } };
  const sure: Partial<Row> = cfg.mode === "battle" || cfg.mode === "course" ? { sure: "今の試合を捨てる" } : {};
  const list = cfg.drill ? "drills" : watching ? "replays" : "home";
  return {
    id: "pause", make: () => ({
      title: t ? "トレーニング" : live ? "メニュー" : "ポーズ", fine: true, body: why ? `<p class="warn">${icon("cut")}${esc(why)}</p>` : live ? `<p class="warn">${icon("clock")}試合は進んでいる</p>` : "", back: () => app.resume(), backLabel: "続ける", start: () => app.resume(), live: () => `${app.devices.last()} ${live?.state()}`,
      ...(humans.length === 1 ? { panel: arms(humans[0]!) } : {}),
      rows: [
        { id: "resume", label: "続ける", act: () => app.resume() }, ...(t ? drill(t) : []), ...(watching ? [speed] : []),
        ...(humans.length > 1 ? humans.map((s, i): Row => ({ id: `arms${i}`, label: `${i + 1}P の武装`, value: () => MACHINES[cfg.setup.slots[s]!.machine]!.kana, panel: arms(s) })) : []),
        { id: "guide", label: "アソビカタ", ...(t ? { head: "ほか" } : {}), act: () => app.menu.open(guide(app)) }, { id: "settings", label: "セッテイ", act: () => app.menu.open(settings(app)) },
        ...(t || live ? [] : [{ id: "again", label: watching ? "最初から見る" : "最初からやり直す", ...sure, act: () => app.again() }]),
        ...(watching || cfg.drill || live ? [] : [{ id: "setup", label: "編成を変える", ...sure, act: () => app.leave("setup") }]),
        ...(live?.exits() ?? []),
        live ? live.leave() : { id: "quit", label: { drills: "ケイコの一覧へ", replays: "リプレイの一覧へ", home: "やめてメニューへ" }[list], ...sure, act: () => app.leave(list, cfg.drill) },
      ],
    }),
  };
}
