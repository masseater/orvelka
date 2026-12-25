import { esc } from "#/html.ts";
import { icon } from "#/lettering/index.ts";
import { armsPanel, type KeyOf, type More, type Page, type Row } from "#/menu/index.ts";
import { scorePanel } from "#/records/index.ts";
import { SQUADS, type MatchConfig } from "#/sortie/index.ts";
import { DUMMY, type Training, type TrainingOptions } from "#/training/index.ts";
import { MACHINES } from "#/tuning/index.ts";
import { UNRECORDED, keyOf, type App } from "./app.ts";
import { dossier } from "./dossier.ts";
import { guide } from "./guide.ts";
import { log } from "./replays.ts";
import { settings } from "./settings.ts";
import { KIND_NAME } from "./setup.ts";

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
  const crew = cfg.setup.slots.flatMap((s) => (s ? [s.machine] : []));
  const arms = (slot: number): { panel: () => ReturnType<typeof armsPanel>; more: () => More } => {
    const own = cfg.humans.find((h) => h.slot === slot)!.devices;
    const { machine } = cfg.setup.slots[slot]!;
    const keys =
      own.length === 1
        ? (a: Parameters<KeyOf>[0]): string => app.devices.label(own[0]!, a)
        : keyOf(app);
    return {
      panel: () => armsPanel(machine, keys),
      more: () => ({
        text: "機体の紹介",
        act: () =>
          app.menu.open(
            dossier(app, { list: [...new Set([machine, ...crew])], at: machine, keys }),
          ),
      }),
    };
  };
  const t = m.training;
  const flag = (
    k: Exclude<keyof TrainingOptions, "dummy">,
    label: string,
    on: string,
    off: string,
    head?: string,
  ): Row => ({
    id: k,
    label,
    hud: true,
    ...(head ? { head } : {}),
    value: () => (t!.options[k] ? on : off),
    change: () => {
      t!.options[k] = !t!.options[k];
      app.save.training = { ...t!.options };
      app.keep();
    },
  });
  const drill = (x: Training): Row[] => {
    const list = DUMMY.flatMap((d, i) => (d.id !== "play" || x.tape.length ? [i] : []));
    const half = Math.ceil(list.length / 2);
    return [
      {
        id: "dummy",
        label: "相手の行動",
        head: "相手",
        value: () => DUMMY.find((d) => d.id === x.options.dummy)!.name,
        table: {
          columns: [list.slice(0, half), list.slice(half)],
          name: (v) => DUMMY[v]!.name,
          at: () => DUMMY.findIndex((d) => d.id === x.options.dummy),
          pick: (v) => {
            x.options.dummy = DUMMY[v]!.id;
            app.save.training = { ...x.options };
            app.keep();
          },
        },
      },
      {
        id: "record",
        label: x.recording ? "記録を終えて再生する" : "相手を動かして記録する",
        act: () => {
          x.toggleRecord();
          app.resume();
        },
      },
      {
        id: "place",
        label: "位置を戻す",
        act: () => {
          m.resetTraining();
          app.resume();
        },
      },
      flag("heal", "耐久", "すぐ戻る", "減ったまま"),
      flag("ex", "覚醒ゲージ", "すぐ溜まる", "ふつう"),
      flag("keys", "入力と技", "出す", "出さない", "表示"),
      flag("stun", "硬直", "出す", "出さない"),
      flag("boost", "ブースト残量", "出す", "出さない"),
      flag("homing", "誘導", "出す", "出さない"),
      flag("boxes", "当たり判定", "出す", "出さない"),
    ];
  };
  const watching = !humans.length && !live;
  const { endless } = app;
  const replayed = cfg.mode === "replay";
  const speed: Row = {
    id: "speed",
    label: "速さ",
    value: () => `×${m.speed}`,
    change: (d) => {
      m.speed = SPEEDS[(SPEEDS.indexOf(m.speed) + d + SPEEDS.length) % SPEEDS.length]!;
    },
  };
  const sure: Partial<Row> =
    !watching && (cfg.mode === "battle" || cfg.mode === "course")
      ? { sure: "今の試合を捨てる" }
      : {};
  const list = cfg.drill ? "drills" : replayed ? "replays" : "home";
  const warn = (sign: Parameters<typeof icon>[0], text: string): string =>
    `<p class="warn">${icon(sign)}${text}</p>`;
  return {
    id: "pause",
    make: () => ({
      title: endless ? KIND_NAME.endless : t ? "トレーニング" : live ? "メニュー" : "ポーズ",
      fine: true,
      body: why
        ? warn("cut", esc(why))
        : live
          ? warn("clock", "試合は進んでいる")
          : endless && app.logbook.blocked
            ? warn("warn", UNRECORDED)
            : "",
      back: () => app.resume(),
      backLabel: "続ける",
      start: () => app.resume(),
      live: () =>
        `${app.devices.last()} ${live?.state()} ${endless && [app.logbook.endless, app.logbook.blocked]}`,
      ...(humans.length === 1 ? arms(humans[0]!) : {}),
      ...(endless ? { panel: () => scorePanel(endless.score, endless.load, SQUADS) } : {}),
      rows: [
        { id: "resume", label: "続ける", act: () => app.resume() },
        ...(t ? drill(t) : []),
        ...(watching ? [speed] : []),
        ...(endless ? [log(app)] : []),
        ...(humans.length > 1
          ? humans.map((s, i): Row => ({
              id: `arms${i}`,
              label: `${i + 1}P の武装`,
              value: () => MACHINES[cfg.setup.slots[s]!.machine]!.kana,
              ...arms(s),
            }))
          : []),
        {
          id: "guide",
          label: "アソビカタ",
          ...(t ? { head: "ほか" } : {}),
          act: () => app.menu.open(guide(app)),
        },
        { id: "settings", label: "セッテイ", act: () => app.menu.open(settings(app)) },
        ...(t || live || endless
          ? []
          : [
              {
                id: "again",
                label: watching ? "最初から見る" : "最初からやり直す",
                ...sure,
                act: () => app.again(),
              },
            ]),
        ...(replayed || cfg.drill || live
          ? []
          : [{ id: "setup", label: "編成を変える", ...sure, act: () => app.leave("setup") }]),
        ...(live?.exits() ?? []),
        live
          ? live.leave()
          : {
              id: "quit",
              label: {
                drills: "ケイコの一覧へ",
                replays: "リプレイの一覧へ",
                home: "やめてメニューへ",
              }[list],
              ...sure,
              act: () => app.leave(list, cfg.drill),
            },
      ],
    }),
  };
}
