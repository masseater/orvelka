import { DEVICES } from "#/controls/index.ts";
import {
  armsPanel,
  lineupPanel,
  type Chair,
  type KeyOf,
  type Page,
  type Row,
} from "#/menu/index.ts";
import { ANY } from "#/net/index.ts";
import { COURSES, SQUADS, sortie, type Kind, type Order, type Seat } from "#/sortie/index.ts";
import { BURSTS, CPU, MACHINES, STAGES } from "#/tuning/index.ts";
import { UNRECORDED, keyOf, type App } from "./app.ts";
import {
  beside,
  burstRow,
  deviceRow,
  drawnPanel,
  faceOf,
  levelRow,
  line,
  machineName,
  machineRow,
  stageName,
  stageRow,
  unplugged,
  upTo,
  type Choice,
} from "./pickers.ts";

export const KIND_NAME: Record<Kind, string> = {
  tag: "2×2 タッグ",
  solo: "1×1",
  pair: "フタリ",
  training: "トレーニング",
  course: "コース",
  watch: "カンセン",
  endless: "ムゲンCPUセン",
};

export function launch(
  app: App,
  kind: Exclude<Kind, "endless">,
  more: Partial<Order> = {},
  brief = false,
): void {
  const cast = app.lots.cast(kind, app.form);
  app.lots.spend();
  app.keep();
  app.play({ ...sortie(kind, cast, { seed: app.seed(), ...more }), ...(brief ? { brief } : {}) });
}

export function setup(app: App, kind: Kind, courseId = COURSES[0]!.id, from = -1): Page {
  const f = app.form;
  const course = COURSES.find((c) => c.id === courseId)!;
  const { lots } = app;
  const aside = kind === "watch" || kind === "endless";
  const site = aside ? "site" : "stage";
  const leg = { at: from, done: from < 0 ? -1 : (app.save.course[courseId] ?? 0) };
  const depart = (): void =>
    kind === "endless"
      ? app.playEndlessly()
      : lots.rolling
        ? lots.land()
        : launch(app, kind, kind === "course" ? { course: { id: courseId, leg: leg.at } } : {});
  const of = (k: keyof typeof f, label: string, more: Partial<Choice> = {}): Choice => ({
    id: k,
    label,
    ...more,
    at: () => f[k],
    set: (v) => {
      f[k] = v;
      app.keep();
    },
  });
  const keys = (k: Seat): KeyOf | undefined => {
    if (kind !== "pair") return keyOf(app);
    return k === "me" || k === "mate"
      ? (a) => app.devices.label(DEVICES[f[k === "me" ? "devA" : "devB"]]!, a)
      : undefined;
  };
  const face = (k: Seat): number => faceOf(app, k);
  const machine = (k: Seat, label: string, head?: string): Row =>
    machineRow(app, of(k, label, head ? { head } : {}), {
      ...(kind === "endless" ? {} : { seat: k }),
      keys: keys(k),
    });
  const burst = (k: "meBurst" | "mateBurst", label: string): Row => ({
    ...burstRow(of(k, label)),
    focus: beside(app, k === "meBurst" ? "me" : "mate"),
  });
  const device = (k: "devA" | "devB", label: string, head: string): Row => ({
    ...deviceRow(app, k, label, head),
    focus: beside(app, k === "devA" ? "me" : "mate"),
  });
  const focus =
    kind === "endless" ? (): void => app.show(f.oneA) : beside(app, aside ? "oneA" : "me");

  return {
    id: "setup",
    make: () => {
      const versus = kind === "pair" && f.two === 1;
      const cast = lots.cast(kind, f, app.menu.cell !== null);
      const progress = app.save.course[courseId] ?? 0;
      if (leg.done !== progress)
        Object.assign(leg, { at: progress < course.legs.length ? progress : 0, done: progress });
      const to = course.legs[leg.at]!;
      const chair = (m: number, b: number | null, who: string, mind: string): Chair => ({
        who,
        machine: MACHINES[m]!.kana,
        cost: MACHINES[m]!.cost,
        burst: b === null ? "" : BURSTS[b]!.name,
        mind,
      });
      const mind = CPU.levels[kind === "course" ? to.level : f.level]!.name;
      const lineup = (): ReturnType<typeof lineupPanel> => {
        const place =
          kind === "course"
            ? STAGES[to.stage]!.kana
            : f[site] === ANY
              ? `ステージ ${stageName(ANY)}`
              : stageName(f[site]);
        if (aside) {
          const crew = (seats: readonly Seat[], level: number): Chair[] =>
            seats.map((k) => {
              const { name } = CPU.levels[level]!;
              return kind === "endless" && f[k] === ANY
                ? { who: "CPU", machine: machineName(ANY), cost: null, burst: "", mind: name }
                : chair(face(k), null, "CPU", name);
            });
          return lineupPanel(
            crew(["oneA", "oneB"], f.mindA),
            crew(["twoA", "twoB"], f.mindB),
            place,
            SQUADS,
          );
        }
        if (versus)
          return lineupPanel(
            [chair(face("me"), f.meBurst, "1P", ""), chair(face("foeA"), null, "CPU", mind)],
            [chair(face("mate"), f.mateBurst, "2P", ""), chair(face("foeB"), null, "CPU", mind)],
            place,
          );
        const own = [chair(face("me"), f.meBurst, kind === "pair" ? "1P" : "自分", "")];
        if (kind === "solo" || kind === "training")
          return lineupPanel(
            own,
            [
              chair(
                face("foeA"),
                null,
                kind === "solo" ? "CPU" : "練習の相手",
                kind === "solo" ? mind : "",
              ),
            ],
            place,
          );
        own.push(chair(face("mate"), f.mateBurst, kind === "pair" ? "2P" : "相方", ""));
        const foes = kind === "course" ? to.foes : [face("foeA"), face("foeB")];
        return lineupPanel(
          own,
          foes.map((m) => chair(m, null, "CPU", mind)),
          place,
        );
      };
      const missing =
        kind === "pair"
          ? (["devA", "devB"] as const)
              .map((k) => DEVICES[f[k]]!)
              .find((id) => !app.devices.ready(id))
          : undefined;
      const surprise = kind !== "pair" && !aside && f.me === ANY;
      const off = missing
        ? unplugged(missing)
        : kind === "endless" && app.logbook.blocked
          ? UNRECORDED
          : "";
      const go: Row = {
        id: "go",
        label: kind === "endless" ? "ハジメル" : aside ? "ミル" : "シュツゲキ",
        go: true,
        act: depart,
        ...(lots.rolling ? { tone: "ok" as const } : {}),
        panel: surprise ? () => drawnPanel(app, "me", (i) => armsPanel(i, keys("me"))) : lineup,
        ...(off ? { off } : {}),
      };
      const both = [
        machine("me", "自分の機体", "自軍"),
        burst("meBurst", "自分の覚醒"),
        machine("mate", "相方の機体"),
        burst("mateBurst", "相方の覚醒"),
      ];
      const place = {
        ...of(site, "ステージ", { head: "試合" }),
        set: (v: number): void => {
          f[site] = v;
          app.stand(v);
          app.keep();
        },
      };
      const stage = stageRow(place, aside ? undefined : MACHINES[cast.me]!.lock);
      const level = levelRow(of("level", "CPU の強さ"));
      const cpus = (): Row[] => [
        machine("oneA", "機体 1", SQUADS[0]),
        machine("oneB", "機体 2"),
        levelRow(of("mindA", "CPU の強さ")),
        machine("twoA", "機体 1", SQUADS[1]),
        machine("twoB", "機体 2"),
        levelRow(of("mindB", "CPU の強さ")),
        stage,
        go,
      ];
      const rows: Row[] = {
        tag: () => [
          ...both,
          machine("foeA", "敵 1", "敵軍"),
          machine("foeB", "敵 2"),
          stage,
          level,
          go,
        ],
        course: () => [
          ...(progress > 0
            ? [
                {
                  id: "leg",
                  label: "始める戦い",
                  value: () => `第${leg.at + 1}戦`,
                  table: {
                    columns: line(upTo(Math.min(course.legs.length, progress + 1))),
                    name: (v: number) => `第${v + 1}戦`,
                    at: () => leg.at,
                    pick: (v: number) => {
                      leg.at = v;
                      app.stand(course.legs[v]!.stage);
                    },
                  },
                  panel: lineup,
                },
              ]
            : []),
          ...both,
          go,
        ],
        solo: () => [
          machine("me", "自分の機体", "自軍"),
          burst("meBurst", "自分の覚醒"),
          machine("foeA", "相手の機体", "敵軍"),
          stage,
          level,
          go,
        ],
        training: () => [
          machine("me", "自分の機体", "自軍"),
          burst("meBurst", "自分の覚醒"),
          machine("foeA", "相手の機体", "敵軍"),
          stage,
          go,
        ],
        pair: () => [
          {
            id: "two",
            label: "遊び方",
            value: () => (versus ? "対戦" : "協力"),
            change: () => {
              f.two = 1 - f.two;
              app.keep();
            },
            panel: lineup,
          },
          device("devA", "1P の操作", "1P"),
          machine("me", "1P の機体"),
          burst("meBurst", "1P の覚醒"),
          device("devB", "2P の操作", "2P"),
          machine("mate", "2P の機体"),
          burst("mateBurst", "2P の覚醒"),
          machine("foeA", versus ? "1P の相方" : "敵 1", "CPU"),
          machine("foeB", versus ? "2P の相方" : "敵 2"),
          stage,
          level,
          go,
        ],
        watch: cpus,
        endless: cpus,
      }[kind]();
      return {
        title: kind === "course" ? course.name : KIND_NAME[kind],
        rows: rows.map((r) => ({ focus, ...r })),
        fine: true,
        enter: () => {
          app.pose("setup");
          app.stand(kind === "course" ? to.stage : f[site]);
        },
        start: go.off ? undefined : depart,
        live: () =>
          `${lots.beat}${kind === "pair" ? DEVICES.map((d) => app.devices.padName(d)).join() : ""}`,
      };
    },
  };
}
