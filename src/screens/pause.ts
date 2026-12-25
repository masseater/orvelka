import type { Action, DeviceId } from "#/controls/index.ts";
import { tintOf } from "#/faces/index.ts";
import { esc } from "#/html.ts";
import { icon, type Icon } from "#/lettering/index.ts";
import { listHtml, rowHtml, type Page, type Row } from "#/menu/index.ts";
import { scoresHtml } from "#/records/index.ts";
import type { MatchConfig } from "#/sortie/index.ts";
import { DUMMY, HULLS, type Training, type TrainingOptions } from "#/training/index.ts";
import { CPU } from "#/tuning/index.ts";
import { BOT, words } from "#/words.ts";
import { UNRECORDED, type App } from "./app.ts";
import { commandsHtml } from "./commands.ts";
import { dossier } from "./dossier.ts";
import { guide } from "./guide.ts";
import { cameo, machineName } from "./names.ts";
import { log } from "./replays.ts";
import { settings } from "./settings.ts";
import "./pause.css";

export interface Bout {
  readonly cfg: MatchConfig;
  readonly training: Training | null;
  speed: number;
  resetTraining(): void;
}

type Flag = Exclude<keyof TrainingOptions, "dummy" | "level" | "hull">;

const SAYS = words(
  {
    pause: "ポーズ",
    menu: "メニュー",
    training: "トレーニング",
    resume: "続ける",
    moves: "技を見る",
    record: "記録する",
    stop: "記録を終えて再生",
    place: "位置を戻す",
    speed: "速さ",
    guide: "遊び方",
    settings: "設定",
    again: "やり直す",
    rewatch: "最初から見る",
    setup: "編成を変える",
    list: "一覧へ",
    quit: "メニューへ",
    lose: "今の試合を捨てる",
    running: "試合は進んでいる",
    hull: "耐久",
    flags: {
      heal: "耐久が戻る",
      ex: "覚醒がすぐ溜まる",
      keys: "入力と技",
      stun: "硬直",
      boost: "ブースト残量",
      homing: "誘導",
      boxes: "当たり判定",
    },
  },
  {
    pause: "PAUSE",
    menu: "MENU",
    training: "TRAINING",
    resume: "Resume",
    moves: "Moves",
    record: "Record",
    stop: "Stop and play",
    place: "Reset positions",
    speed: "Speed",
    guide: "How to play",
    settings: "Settings",
    again: "Restart",
    rewatch: "Watch from start",
    setup: "Change setup",
    list: "Back to list",
    quit: "Quit",
    lose: "This match will be lost",
    running: "Match still running",
    hull: "HP",
    flags: {
      heal: "HP recovers",
      ex: "Burst fills",
      keys: "Inputs",
      stun: "Recovery frames",
      boost: "Boost left",
      homing: "Homing",
      boxes: "Hitboxes",
    },
  },
);
const FLAGS = Object.keys(SAYS.flags) as Flag[];

export const SPEEDS: readonly number[] = [0.25, 0.5, 1, 2, 4];
const face = (text: string | number): string => `<b class="fig flat">${text}</b>`;
const PACES = SPEEDS.map(face);
const LEVELS = CPU.levels.map((_, i) => face(i + 1));
const SHARES = HULLS.map((v) => face(`${v * 100}%`));

function pairs<T>(list: readonly T[]): T[][] {
  return Array.from({ length: Math.ceil(list.length / 2) }, (_, i) => list.slice(i * 2, i * 2 + 2));
}

export function pause(app: App, m: Bout, why = ""): Page {
  const { cfg, training: t } = m;
  const { live } = cfg;
  const { menu, devices, endless } = app;
  const crew = cfg.setup.slots.flatMap((s) => (s ? [s.machine] : []));
  const flown = cfg.humans.map((h) => ({
    machine: cfg.setup.slots[h.slot]!.machine,
    cap: (a: Action): string => {
      const [own, more]: readonly DeviceId[] = h.devices;
      return devices.cap(more ? (devices.last() ?? "keysA") : own!, a);
    },
  }));
  let seen = flown[0];
  const foe = cfg.setup.slots.findLast((s) => s)!.machine;
  const look = ({ machine, cap }: (typeof flown)[number]): void =>
    menu.open(dossier(app, { list: [...new Set([machine, ...crew])], at: machine, keys: cap }));
  const watching = !flown.length && !live;
  const replayed = cfg.mode === "replay";
  const sure: Partial<Row> =
    !watching && (cfg.mode === "battle" || cfg.mode === "course") ? { sure: SAYS.lose } : {};
  const list = cfg.drill ? "drills" : replayed ? "replays" : "home";

  const moves = flown.map((f, i): Row => ({
    id: flown.length > 1 ? `moves${i}` : "moves",
    label: flown.length > 1 ? `${i + 1}P` : SAYS.moves,
    ...(flown.length > 1 ? { sub: machineName(f.machine) } : {}),
    focus: () => (seen = f),
    act: () => look(f),
  }));
  const drill = (x: Training): Row[] => [
    {
      id: "record",
      label: x.recording ? SAYS.stop : SAYS.record,
      act: () => {
        x.toggleRecord();
        app.resume();
      },
    },
    {
      id: "place",
      label: SAYS.place,
      act: () => {
        m.resetTraining();
        app.resume();
      },
    },
  ];
  const chips = (x: Training): { kinds: Row[]; dials: Row[]; flags: Row[] } => {
    const set = (to: Partial<TrainingOptions>): void => {
      Object.assign(x.options, to);
      app.save.training = { ...x.options };
      app.keep();
      menu.refresh();
    };
    return {
      kinds: DUMMY.filter((d) => d.id !== "cpu" && (d.id !== "play" || x.tape.length)).map(
        ({ id, name }) => ({ id: `dummy:${id}`, label: name, act: () => set({ dummy: id }) }),
      ),
      dials: [
        {
          id: "dummy:cpu",
          label: BOT,
          act: () => set({ dummy: "cpu" }),
          pick: {
            at: () => (x.options.dummy === "cpu" ? x.options.level : -1),
            set: (level) => set({ dummy: "cpu", level }),
            of: LEVELS.length,
            faces: LEVELS,
          },
        },
        {
          id: "hull",
          label: SAYS.hull,
          pick: {
            at: () => HULLS.indexOf(x.options.hull),
            set: (n) => set({ hull: HULLS[n]! }),
            of: SHARES.length,
            faces: SHARES,
          },
        },
      ],
      flags: FLAGS.map((k) => ({
        id: k,
        label: SAYS.flags[k],
        act: () => set({ [k]: !x.options[k] }),
      })),
    };
  };
  const isOn = ({ options }: Training, { id }: Row): boolean =>
    id.startsWith("dummy:") ? id === `dummy:${options.dummy}` : options[id as Flag];

  return {
    id: "pause",
    make: () => {
      const speed: Row = {
        id: "speed",
        label: SAYS.speed,
        pick: {
          at: () => SPEEDS.indexOf(m.speed),
          set: (n) => {
            m.speed = SPEEDS[n]!;
          },
          of: SPEEDS.length,
          faces: PACES,
        },
      };
      const go: Row[] = [
        { id: "resume", label: SAYS.resume, act: () => app.resume() },
        ...(t ? drill(t) : []),
        ...(watching ? [speed] : []),
        ...(endless ? [log(app)] : []),
        ...moves,
        { id: "guide", label: SAYS.guide, act: () => menu.open(guide(app)) },
        { id: "settings", label: SAYS.settings, act: () => menu.open(settings(app)) },
        ...(t || live || endless
          ? []
          : [
              {
                id: "again",
                label: watching ? SAYS.rewatch : SAYS.again,
                ...sure,
                act: () => app.again(),
              },
            ]),
        ...(replayed || cfg.drill || live
          ? []
          : [{ id: "setup", label: SAYS.setup, ...sure, act: () => app.leave("setup") }]),
        ...(live?.exits() ?? []),
        live
          ? live.leave()
          : {
              id: "quit",
              label: list === "home" ? SAYS.quit : SAYS.list,
              ...sure,
              act: () => app.leave(list, cfg.drill),
            },
      ];
      const { kinds, dials, flags } = t ? chips(t) : { kinds: [], dials: [], flags: [] };
      const grid = [...pairs(kinds), ...dials.map((r) => [r]), ...pairs(flags)];
      const beside = ({ id }: Row): boolean => go.some((r) => r.id === id);
      const now = (): Row => [...kinds, ...dials].find((r) => t && isOn(t, r)) ?? kinds[0]!;
      const title = t ? SAYS.training : live ? SAYS.menu : SAYS.pause;
      const note: readonly [Icon, string] | null = why
        ? ["cut", why]
        : live
          ? ["clock", SAYS.running]
          : endless && app.logbook.blocked
            ? ["warn", UNRECORDED]
            : null;
      const chip = (r: Row): string =>
        `<li data-id="${r.id}"${isOn(t!, r) ? ' class="on"' : ""}><b class="flat">${esc(r.label)}</b></li>`;
      return {
        title,
        rows: [
          ...go.map((r): Row => (t && !r.pick ? { ...r, ways: { right: now().id } } : r)),
          ...grid.flatMap((line) =>
            line.map((r, i): Row => (i ? r : { ...r, ways: { left: "resume" } })),
          ),
        ],
        lines: () =>
          !menu.row || beside(menu.row)
            ? go.map((r) => [r.id])
            : grid.map((line) => line.map((r) => r.id)),
        back: () => app.resume(),
        start: () => app.resume(),
        live: () =>
          `${devices.last()} ${live?.state()} ${endless && [app.logbook.endless, app.logbook.blocked]}`,
        ...(seen ? { more: () => ({ text: SAYS.moves, act: () => look(seen!) }) } : {}),
        view: {
          name: "pause",
          html: () => {
            const side = t
              ? `<section class="drill lean"><p style="--tint:${tintOf(foe)}"><span class="cut">${cameo(foe, true)}</span><b class="flat">${esc(machineName(foe))}</b></p><ol>${kinds.map(chip).join("")}</ol><ul class="list">${dials.map((r) => rowHtml(r, menu)).join("")}</ul><ol>${flags.map(chip).join("")}</ol></section>`
              : endless
                ? scoresHtml(endless.score, endless.load)
                : seen
                  ? commandsHtml(seen.machine, seen.cap)
                  : "";
            return `${live ? "" : '<i class="stopped"></i>'}<kbd data-on="back" data-key="back"></kbd><div class="ways"><h1 class="big">${title}</h1>${note ? `<p class="told">${icon(note[0])}<span>${esc(note[1])}</span></p>` : ""}${listHtml(go, menu)}</div>${side}`;
          },
        },
      };
    },
  };
}
