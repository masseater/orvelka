import { MACHINES } from "../../tuning.ts";
import { armsPanel } from "../../ui/panels.ts";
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
  const flag = (k: Exclude<keyof TrainingOptions, "dummy">, label: string, on: string, off: string, lead: string, head?: string): Row => ({
    id: k, label, lead, ...(head ? { head } : {}), value: () => (t!.options[k] ? on : off), change: () => {
      t!.options[k] = !t!.options[k];
      app.save.training = { ...t!.options };
      app.keep();
    },
  });
  const drill = (x: Training): Row[] => {
    const list = DUMMY.flatMap((d, i) => (d.id !== "play" || x.tape.length ? [i] : []));
    const half = Math.ceil(list.length / 2);
    return [
      { id: "dummy", label: "相手の行動", head: "相手", value: () => DUMMY.find((d) => d.id === x.options.dummy)!.name, lead: "選んだ行動をくり返す", table: {
        columns: [list.slice(0, half), list.slice(half)], name: (v) => DUMMY[v]!.name, at: () => DUMMY.findIndex((d) => d.id === x.options.dummy), pick: (v) => {
          x.options.dummy = DUMMY[v]!.id;
          app.save.training = { ...x.options };
          app.keep();
        },
      } },
      { id: "record", label: x.recording ? "記録を終える" : "相手の行動を記録する", lead: x.recording ? "終えると、記録した動きをくり返す" : "記録中は、自分の操作が相手の機体に入る。最長20秒", act: () => {
        x.toggleRecord();
        app.resume();
      } },
      { id: "place", label: "位置を戻す", lead: "二人の位置、耐久、弾、ブーストを始めの状態に戻す", act: () => {
        m.resetTraining();
        app.resume();
      } },
      flag("heal", "耐久を戻す", "する", "しない", "のけぞりが終わるたびに満タンに戻る"), flag("ex", "覚醒を満タンにする", "する", "しない", "使い終わるとすぐに溜まる"),
      flag("stun", "硬直の表示", "表示する", "表示しない", "1コマ1マスで、両者の状態を並べる", "表示"), flag("boost", "ブースト残量の表示", "表示する", "表示しない", "相手のブーストとダウン値、威力の補正も出る"),
      flag("homing", "誘導の表示", "表示する", "表示しない", "飛んでいる弾が誘導しているかを出す"), flag("boxes", "当たり判定の表示", "表示する", "表示しない", "機体の円柱、弾の球、格闘の届く扇形"),
    ];
  };
  const watching = cfg.mode === "replay";
  const speed: Row = { id: "speed", label: "再生の速さ", value: () => `×${m.speed}`, lead: "見ている間も ←→ で変えられる", change: (d) => {
    m.speed = SPEEDS[(SPEEDS.indexOf(m.speed) + d + SPEEDS.length) % SPEEDS.length]!;
  } };
  const stake = cfg.mode === "battle" || cfg.mode === "course";
  const sure = (text: string): Partial<Row> => (stake ? { sure: text } : {});
  const list = cfg.drill ? "drills" : watching ? "replays" : "home";
  return {
    id: "pause", make: () => ({
      title: t ? "トレーニング" : live ? "メニュー" : "ポーズ", fine: true, lead: why || (live ? "開いている間も試合は進む" : ""), back: () => app.resume(), backLabel: "続ける", start: () => app.resume(), startLabel: "続ける", live: () => `${app.devices.last()} ${live?.state()}`,
      ...(humans.length === 1 ? { panel: arms(humans[0]!) } : {}),
      rows: [
        { id: "resume", label: "続ける", act: () => app.resume() }, ...(t ? drill(t) : []), ...(watching ? [speed] : []),
        ...(humans.length > 1 ? humans.map((s, i): Row => ({ id: `arms${i}`, label: `${i + 1}P の武装`, value: () => MACHINES[cfg.setup.slots[s]!.machine]!.kana, panel: arms(s) })) : []),
        { id: "guide", label: "アソビカタ", ...(t ? { head: "ほか" } : {}), act: () => app.menu.open(guide(app)) }, { id: "settings", label: "セッテイ", act: () => app.menu.open(settings(app)) },
        ...(t || live ? [] : [{ id: "again", label: watching ? "最初から見る" : "最初からやり直す", ...sure("今の試合を捨てて、同じ組で始めからやり直す"), act: () => app.again() }]),
        ...(watching || cfg.drill || live ? [] : [{ id: "setup", label: "編成を変える", ...sure("今の試合を捨てて、編成に戻る"), act: () => app.leave("setup") }]),
        live ? { id: "quit", label: "対戦をやめる", sure: live.sure, act: live.leave } : { id: "quit", label: { drills: "ケイコの一覧へ", replays: "リプレイの一覧へ", home: "やめてメニューへ" }[list], ...sure("今の試合を捨てて、メニューに戻る"), act: () => app.leave(list, cfg.drill) },
      ],
    }),
  };
}
