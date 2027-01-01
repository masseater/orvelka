import { DEVICES, isPad, type Intent } from "#/controls/index.ts";
import { esc } from "#/html.ts";
import type { Page, Row } from "#/menu/index.ts";
import { ANY } from "#/net/index.ts";
import {
  COURSES,
  hand,
  sortie,
  type Form,
  type Kind,
  type Order,
  type Player,
  type Seat,
} from "#/sortie/index.ts";
import { CPU } from "#/tuning/index.ts";
import { BOT, words } from "#/words.ts";
import { UNRECORDED, capOf, type App } from "./app.ts";
import {
  burstRows,
  burstsHtml,
  halvesHtml,
  hovered,
  plateHtml,
  roster,
  sealHtml,
  segmentHtml,
  siteHtml,
  stagePick,
  tint,
  viewHtml,
} from "./board.ts";
import type { CapOf } from "./commands.ts";
import { cameo, labelHtml, machineName, strengthHtml, titleHtml } from "./names.ts";

const SAYS = words(
  {
    kind: {
      tag: "2 ON 2",
      solo: "1 ON 1",
      pair: "2P",
      training: "トレーニング",
      course: "コース",
      watch: "観戦",
      endless: "観戦",
    },
    go: "出撃",
    start: "開始",
    together: "協力",
    versus: "対戦",
    once: "1戦",
    forever: "連戦",
    unplugged: "未接続",
    level: "強さ",
  },
  {
    kind: {
      tag: "2 ON 2",
      solo: "1 ON 1",
      pair: "2P",
      training: "TRAINING",
      course: "COURSES",
      watch: "WATCH",
      endless: "WATCH",
    },
    go: "LAUNCH",
    start: "START",
    together: "CO-OP",
    versus: "VERSUS",
    once: "ONCE",
    forever: "ENDLESS",
    unplugged: "NOT CONNECTED",
    level: "LEVEL",
  },
);

export const KIND_NAME: Record<Kind, string> = SAYS.kind;

type Step = "burst" | "level" | "hand";

interface Chair {
  seat: Seat;
  chip: string;
  steps: readonly Step[];
  hand?: "devA" | "devB";
  foe?: { machine: number; level: number };
}

type Sides = readonly [readonly Chair[], readonly Chair[]];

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

function sidesOf(kind: Kind, f: Form, foes: readonly NonNullable<Chair["foe"]>[]): Sides {
  const bot = (seat: Seat, steps: readonly Step[] = ["burst", "level"]): Chair => ({
    seat,
    chip: BOT,
    steps,
  });
  const me: Chair = { seat: "me", chip: "1P", steps: ["burst"] };
  const first: Chair = { ...me, steps: ["burst", "hand"], hand: "devA" };
  const second: Chair = { ...first, seat: "mate", chip: "2P", hand: "devB" };
  const cpus: Sides = [
    [bot("oneA", ["level"]), bot("oneB", ["level"])],
    [bot("twoA", ["level"]), bot("twoB", ["level"])],
  ];
  return {
    tag: (): Sides => [
      [me, bot("mate")],
      [bot("foeA"), bot("foeB")],
    ],
    solo: (): Sides => [[me], [bot("foeA")]],
    training: (): Sides => [[me], [bot("foeA", [])]],
    pair: (): Sides =>
      f.two
        ? [
            [first, bot("foeA")],
            [second, bot("foeB")],
          ]
        : [
            [first, second],
            [bot("foeA"), bot("foeB")],
          ],
    course: (): Sides => [
      [me, bot("mate", ["burst"])],
      foes.map((foe, i) => ({ ...bot(i ? "foeB" : "foeA", []), foe })),
    ],
    watch: () => cpus,
    endless: () => cpus,
  }[kind]();
}

const burstOf = (seat: Seat) => `${seat as Player}Burst` as const;
const levelOf = (seat: Seat) => `${seat}Level` as const;

export function setup(app: App, asked: Kind, courseId = COURSES[0]!.id, from = -1): Page {
  const f = app.form;
  const course = COURSES.find((c) => c.id === courseId)!;
  const { lots, menu } = app;
  const leg = { at: from, done: from < 0 ? -1 : (app.save.course[courseId] ?? 0) };
  let kind = asked;
  let active: Seat = "me";

  return {
    id: "setup",
    make: () => {
      const aside = kind === "watch" || kind === "endless";
      const progress = app.save.course[courseId] ?? 0;
      if (leg.done !== progress)
        Object.assign(leg, { at: progress < course.legs.length ? progress : 0, done: progress });
      const to = course.legs[leg.at]!;
      lots.cast(kind, f);
      const sides = sidesOf(
        kind,
        f,
        to.foes.map((machine) => ({ machine, level: to.level })),
      );
      const chairs = sides.flat();
      const seats = chairs.filter((c) => !c.foe);
      const first = seats[0]!.seat;
      if (!seats.some((c) => c.seat === active)) active = first;
      const site = aside ? "site" : "stage";
      const missing = seats.find((c) => c.hand && !app.devices.ready(DEVICES[f[c.hand]]!));
      const off =
        kind === "endless" && app.logbook.blocked
          ? UNRECORDED
          : missing
            ? `${app.devices.called(DEVICES[f[missing.hand!]]!)} ${SAYS.unplugged}`
            : "";
      const put = (k: keyof Form, v: number): void => {
        f[k] = v;
        app.keep();
      };
      const take = (v: number): void => {
        put(active, v);
        if (v === ANY) return;
        lots.drop(active);
        app.show(v);
      };
      const depart = (): void => {
        menu.refresh(aside ? "go" : `machine:${f[(active = first)]}`);
        if (kind === "endless") return app.playEndlessly();
        launch(app, kind, kind === "course" ? { course: { id: courseId, leg: leg.at } } : {});
      };
      const settle = (): void => {
        const [part, who, n] = (menu.row?.id ?? "").split(":");
        if (part === "machine") take(Number(who));
        if (part === "burst") put(burstOf(who as Seat), Number(n));
        depart();
      };
      const heeds = (go: Intent): boolean => {
        const [own, other] = [true, false].map(
          (on) => seats.find((c) => c.hand && (c.seat === active) === on)?.hand,
        );
        if (!own || !other || go === "start" || menu.row?.id === "go") return true;
        const [mine, theirs] = [DEVICES[f[own]]!, DEVICES[f[other]]!];
        return !isPad(theirs) || !app.devices.ready(mine) || app.devices.last() !== theirs;
      };
      const step = (c: Chair, next: number): string => {
        const to = c.steps[next];
        if (to === "burst") return `burst:${c.seat}:${f[burstOf(c.seat)]}`;
        if (to) return `${to}:${c.seat}`;
        if (c.seat === "me" && c.hand) {
          active = "mate";
          return `machine:${f.mate}`;
        }
        return c.hand || c.seat === "me" ? "go" : `slot:${c.seat}`;
      };
      const pass = (c: Chair, now: Step | null): void =>
        menu.refresh(step(c, now ? c.steps.indexOf(now) + 1 : 0));
      const sit = (c: Chair): void => {
        active = c.seat;
        menu.refresh(`machine:${f[c.seat]}`);
      };
      const keys: CapOf = (a) => {
        const own = seats.find((c) => c.seat === active)?.hand;
        return own ? app.devices.cap(DEVICES[f[own]]!, a) : capOf(app)(a);
      };

      const place = (v: number): void => {
        put(site, v);
        app.stand(v);
      };
      const heads: Row[] = [
        ...(kind === "pair"
          ? [
              {
                id: "two",
                label: SAYS.versus,
                pick: { at: () => f.two, set: (v: number) => put("two", v), of: 2 },
              },
            ]
          : []),
        ...(aside
          ? [
              {
                id: "run",
                label: SAYS.forever,
                pick: {
                  at: () => (kind === "endless" ? 1 : 0),
                  set: (v: number) => (kind = v ? "endless" : "watch"),
                  of: 2,
                },
              },
            ]
          : []),
        kind === "course"
          ? {
              id: "leg",
              label: course.name,
              pick: {
                at: () => leg.at,
                set: (v: number) => {
                  leg.at = v;
                  app.stand(course.legs[v]!.stage);
                },
                of: Math.min(course.legs.length, progress + 1),
              },
            }
          : stagePick(app, f[site], place),
      ];
      const board = roster(app, {
        keys,
        take: (v) => {
          take(v);
          pass(
            seats.find((c) => c.seat === active)!,
            null,
          );
        },
        pick: (i) => {
          put(active, i);
          lots.drop(active);
          menu.to("setup", `machine:${i}`);
        },
      });
      const slots = seats.flatMap((c): Row[] => [
        {
          id: `slot:${c.seat}`,
          label: `${c.chip} ${machineName(f[c.seat])}`,
          ways: { up: `machine:${f[c.seat]}` },
          focus: (byKeys) => {
            if (byKeys) active = c.seat;
          },
          act: () => sit(c),
          ...(c.steps.includes("level")
            ? {
                more: () => ({
                  text: SAYS.level,
                  act: () => {
                    const k = levelOf(c.seat);
                    put(k, (f[k] + 1) % CPU.levels.length);
                    menu.refresh();
                  },
                }),
              }
            : {}),
        },
        ...c.steps.flatMap((s): Row[] => {
          if (s === "burst")
            return burstRows(
              c.seat,
              () => (active = c.seat),
              (n) => {
                put(burstOf(c.seat), n);
                pass(c, s);
              },
            );
          if (s === "level") {
            const most = CPU.levels.length - 1;
            const k = levelOf(c.seat);
            return [
              {
                id: `level:${c.seat}`,
                label: BOT,
                gauge: {
                  at: () => f[k] / most,
                  set: (v) => put(k, Math.round(v * most)),
                  steps: most,
                  least: 1,
                },
                focus: () => (active = c.seat),
                act: () => pass(c, s),
              },
            ];
          }
          const k = c.hand!;
          return [
            {
              id: `hand:${c.seat}`,
              label: app.devices.called(DEVICES[f[k]]!),
              change: (d) => {
                hand(f, k, (f[k] + d + DEVICES.length) % DEVICES.length);
                app.keep();
              },
              focus: () => (active = c.seat),
              act: () => pass(c, s),
            },
          ];
        }),
      ]);
      const go: Row = {
        id: "go",
        label: aside ? SAYS.start : SAYS.go,
        go: true,
        ways: { up: `machine:${f[first]}` },
        focus: () => (active = first),
        act: depart,
        ...(off ? { off } : {}),
      };
      const title = kind === "course" ? course.name : SAYS.kind[kind];

      return {
        title,
        rows: [...heads, ...board.rows, ...slots, go],
        first: `machine:${f[active]}`,
        lines: () => {
          const [part, seat] = (menu.row?.id ?? "").split(":");
          if (part === "burst")
            return [slots.flatMap(({ id }) => (id.startsWith(`burst:${seat}:`) ? [id] : []))];
          if (part === "level" || part === "hand") return [[menu.row!.id]];
          return [
            ...heads.map((r) => [r.id]),
            ...board.lines,
            [...seats.map((c) => `slot:${c.seat}`), "go"],
          ];
        },
        back: () => {
          const [part, seat] = (menu.row?.id ?? "").split(":");
          if (part === "burst" || part === "level" || part === "hand")
            return menu.refresh(`machine:${f[seat as Seat]}`);
          if (part === "machine" && (aside || active !== first))
            return menu.refresh(`slot:${active}`);
          if (part === "machine" || aside) return menu.pop();
          active = first;
          menu.refresh(`machine:${f[first]}`);
        },
        start: off ? undefined : settle,
        heeds,
        enter: () => {
          app.pose("setup");
          app.show(f.me);
          app.stand(kind === "course" ? to.stage : f[site]);
        },
        live: () => `${app.desk.slim}${DEVICES.map((d) => app.devices.ready(d)).join()}`,
        view: {
          name: "setup",
          solid: true,
          html: () => {
            const [part, who, nth] = (menu.row?.id ?? "").split(":");
            const over = hovered(app);
            const shown = (c: Chair): number =>
              c.foe?.machine ?? (c.seat === active ? (over ?? f[c.seat]) : f[c.seat]);
            const crews = sides.map((side) => (kind === "training" ? [ANY] : side.map(shown)));
            const marks = seats.map((c) => ({
              text: c.chip,
              side: sides[0].includes(c) ? ("own" as const) : ("foe" as const),
              at: shown(c),
              live: c.seat === active && over !== null,
            }));
            return `<header class="bar">${headHtml(title, heads, { at: f[site], leg: leg.at, legs: course.legs.length, done: progress, stage: to.stage })}</header>
${board.html(marks)}
<div class="crews" style="--n:${sides[0].length}">${halvesHtml(crews)}${sides
              .map((side, k) =>
                side
                  .map((c, i) =>
                    slotHtml(c, k ? "foe" : "own", shown(c), f, app, {
                      column: k * (sides[0].length + 1) + i + 1,
                      live: c.seat === active,
                      burst: part === "burst" && who === c.seat ? Number(nth) : -1,
                    }),
                  )
                  .join(""),
              )
              .join(
                `<b class="versus fig">VS</b>`,
              )}<div class="go lean" data-id="go"${off ? ' aria-disabled="true"' : ""}>${labelHtml(go.label)}</div></div>`;
          },
        },
      };
    },
  };
}

function headHtml(
  title: string,
  heads: readonly Row[],
  o: { at: number; leg: number; legs: number; done: number; stage: number },
): string {
  const at = (id: string): number | undefined => heads.find((r) => r.id === id)?.pick!.at();
  const segment = (id: string, list: readonly string[]): string =>
    at(id) === undefined ? "" : segmentHtml(id, list, at(id)!);
  const site =
    at("leg") === undefined
      ? siteHtml(o.at)
      : `<div class="site" data-id="leg"><i class="turn less"></i><ol class="legs lean">${Array.from(
          { length: o.legs },
          (_, i) =>
            `<li data-pick="${i}" class="${i === o.leg ? "on" : i < o.done ? "won" : i > o.done ? "shut" : ""}"><b class="fig flat">${i + 1}</b></li>`,
        ).join("")}</ol>${viewHtml(o.stage)}<i class="turn more"></i></div>`;
  return `${titleHtml(title)}${segment("two", [SAYS.together, SAYS.versus])}${segment("run", [SAYS.once, SAYS.forever])}${site}`;
}

function slotHtml(
  c: Chair,
  side: "own" | "foe",
  v: number,
  f: Form,
  app: App,
  { column, live, burst }: { column: number; live: boolean; burst: number },
): string {
  const n = f[burstOf(c.seat)];
  const level = c.foe?.level ?? f[levelOf(c.seat)];
  const pips = c.foe
    ? strengthHtml(level)
    : c.steps.includes("level")
      ? strengthHtml(level, `level:${c.seat}`, true)
      : "";
  const pad = c.hand
    ? `<div class="pad${app.devices.ready(DEVICES[f[c.hand]]!) ? "" : " off"}" data-id="hand:${c.seat}"><i class="turn less"></i><b class="flat">${esc(app.devices.called(DEVICES[f[c.hand]]!))}</b><i class="turn more"></i></div>`
    : "";
  const foot =
    burst >= 0
      ? burstsHtml(c.seat, burst)
      : `${plateHtml(v)}${c.steps.includes("burst") ? sealHtml(n, c.seat) : ""}`;
  return `<div class="slot lean ${side}${live ? " live" : ""}" ${c.foe ? "" : `data-id="slot:${c.seat}"`} style="--at:${column};${tint(v)}"><span class="cut">${cameo(v, side === "foe")}</span><header><b class="chip"><span class="fig flat">${c.chip}</span></b>${pips}${pad}</header>${foot}</div>`;
}
