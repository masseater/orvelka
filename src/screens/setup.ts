import { DEVICES, DEVICE_NAME, isPad, type Intent } from "#/controls/index.ts";
import { tintOf, viewOf } from "#/faces/index.ts";
import { esc } from "#/html.ts";
import { COSTS, ROSTER } from "#/mech/index.ts";
import type { KeyOf, Page, Row } from "#/menu/index.ts";
import { kindOf } from "#/names.ts";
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
import { BURSTS, CPU, MACHINES, STAGES } from "#/tuning/index.ts";
import { BOT, words } from "#/words.ts";
import { UNRECORDED, keyOf, type App } from "./app.ts";
import { dossier } from "./dossier.ts";
import { grounds } from "./grounds.ts";
import {
  cameo,
  labelHtml,
  machineName,
  portrait,
  stageName,
  strengthHtml,
  titleHtml,
} from "./names.ts";
import "./setup.css";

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
    arms: "技",
    together: "協力",
    versus: "対戦",
    once: "1戦",
    forever: "連戦",
    unplugged: "未接続",
    level: "強さ",
    melee: "格闘",
    reload: "リロード",
    speed: "速度",
    guard: "耐久",
    shot: "射撃",
    step: "ステップ",
    escape: "半覚抜け",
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
    arms: "MOVES",
    together: "CO-OP",
    versus: "VERSUS",
    once: "ONCE",
    forever: "ENDLESS",
    unplugged: "NOT CONNECTED",
    level: "LEVEL",
    melee: "MELEE",
    reload: "RELOAD",
    speed: "SPEED",
    guard: "DEFENSE",
    shot: "SHOT",
    step: "STEP",
    escape: "ESCAPE AT 50%",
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

const BOARD = [...ROSTER, ANY];
const burstOf = (seat: Seat) => `${seat as Player}Burst` as const;
const levelOf = (seat: Seat) => `${seat}Level` as const;
const perk = (what: string, much: string): string =>
  `<span>${labelHtml(what)}${labelHtml(much)}</span>`;
const more = (n: number): string => `+${Math.round((n - 1) * 100)}%`;
const route = (...to: readonly string[]): string =>
  `<span>${labelHtml(SAYS.shot)}<i class="turn more"></i>${to.map(labelHtml).join(labelHtml("/"))}</span>`;
const PERKS = BURSTS.map(
  ({ melee, reload, speed, guard, shotToMelee, shotChain, shotStep, escapeAt }, i) => {
    const after = [
      ...(shotToMelee ? [SAYS.melee] : []),
      ...(shotChain ? [SAYS.shot] : []),
      ...(shotStep ? [SAYS.step] : []),
    ];
    return `${
      [
        perk(SAYS.melee, more(melee)),
        perk(SAYS.reload, `×${reload}`),
        perk(SAYS.speed, more(speed)),
        perk(SAYS.guard, more(1 / guard)),
      ][i]
    }${after.length ? route(...after) : ""}${escapeAt < 100 ? `<span>${labelHtml(SAYS.escape)}</span>` : ""}`;
  },
);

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
            ? `${DEVICE_NAME[DEVICES[f[missing.hand!]]!]} ${SAYS.unplugged}`
            : "";
      const put = (k: keyof Form, v: number): void => {
        f[k] = v;
        app.keep();
      };
      const take = (v: number): void => {
        put(active, v);
        lots.choose(active, v);
        if (v !== ANY) app.show(v);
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
      const keys: KeyOf = (a) => {
        const own = seats.find((c) => c.seat === active)?.hand;
        return own ? app.devices.label(DEVICES[f[own]]!, a) : keyOf(app)(a);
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
          : {
              id: "stage",
              label: stageName(f[site]),
              pick: {
                at: () => (f[site] === ANY ? STAGES.length : f[site]),
                set: (v: number) => place(v === STAGES.length ? ANY : v),
                of: STAGES.length + 1,
              },
              act: () => menu.open(grounds(app, f[site], place)),
            },
      ];
      const tiles = BOARD.map((v): Row => ({
        id: `machine:${v}`,
        label: machineName(v),
        act: () => {
          take(v);
          pass(
            seats.find((c) => c.seat === active)!,
            null,
          );
        },
        ...(v === ANY
          ? {}
          : {
              more: () => ({
                text: SAYS.arms,
                act: () =>
                  menu.open(
                    dossier(app, {
                      list: ROSTER,
                      at: v,
                      keys,
                      pick: (i) => {
                        put(active, i);
                        lots.choose(active, i);
                        menu.to("setup", `machine:${i}`);
                      },
                    }),
                  ),
              }),
            }),
      }));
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
            return BURSTS.map((b, n) => ({
              id: `burst:${c.seat}:${n}`,
              label: b.name,
              unfolds: true as const,
              focus: () => (active = c.seat),
              act: () => {
                put(burstOf(c.seat), n);
                pass(c, s);
              },
            }));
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
              label: DEVICE_NAME[DEVICES[f[k]]!],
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
      const cols = app.desk.slim ? 6 : 9;
      const across = Array.from({ length: Math.ceil(BOARD.length / cols) }, (_, r) =>
        BOARD.slice(r * cols, (r + 1) * cols).map((v) => `machine:${v}`),
      );
      const title = kind === "course" ? course.name : SAYS.kind[kind];

      return {
        title,
        rows: [...heads, ...tiles, ...slots, go],
        first: `machine:${f[active]}`,
        lines: () => {
          const [part, seat] = (menu.row?.id ?? "").split(":");
          if (part === "burst") return [BURSTS.map((_, n) => `burst:${seat}:${n}`)];
          if (part === "level" || part === "hand") return [[menu.row!.id]];
          return [
            ...heads.map((r) => [r.id]),
            ...across,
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
            const shown = (c: Chair): number =>
              c.foe?.machine ?? (part === "machine" && c.seat === active ? Number(who) : f[c.seat]);
            const spot = (v: number): string => {
              const k = BOARD.indexOf(v);
              return `--c:${k % cols};--r:${Math.floor(k / cols)}`;
            };
            const sideOf = (c: Chair): string => (sides[0].includes(c) ? "own" : "foe");
            const chips = seats.map((c, i) => {
              const v = shown(c);
              const under = seats.slice(i + 1).filter((x) => shown(x) === v).length;
              return `<li class="chip ${sideOf(c)}${c.seat === active && part === "machine" ? " live" : ""}" style="${spot(v)};--n:${under}"><b class="fig flat">${c.chip}</b></li>`;
            });
            return `<header class="bar">${headHtml(title, heads, { at: f[site], leg: leg.at, legs: course.legs.length, done: progress, stage: to.stage })}</header>
<ol class="roster lean" style="--cols:${cols};--rows:${across.length}">${tiles
              .map((r, k) => tileHtml(r, BOARD[k]!))
              .join("")}${COSTS.map((cost) => {
              const v = ROSTER.find((i) => MACHINES[i]!.cost === cost)!;
              return `<li class="cost${part === "machine" && Number(who) === v ? " up" : ""}" style="${spot(v)}"><b class="fig flat">${cost}</b></li>`;
            }).join("")}${chips.join("")}</ol>
<div class="crews" style="--n:${sides[0].length}"><i class="half own lean"></i><i class="half foe lean"></i>${sides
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
  const has = (id: string): boolean => heads.some((r) => r.id === id);
  const segment = (id: string, list: readonly string[]): string =>
    has(id)
      ? `<div class="segment lean" data-id="${id}">${list
          .map(
            (text, n) =>
              `<b data-pick="${n}"${heads.find((r) => r.id === id)!.pick!.at() === n ? ' class="on"' : ""}><span class="flat">${esc(text)}</span></b>`,
          )
          .join("")}</div>`
      : "";
  const view = (v: number): string =>
    `<span class="view lean">${v === ANY ? '<i class="fig flat">?</i>' : `<img class="flat" src="${viewOf(v)}" alt="">`}</span>`;
  const site = has("leg")
    ? `<div class="site" data-id="leg"><i class="turn less"></i><ol class="legs lean">${Array.from(
        { length: o.legs },
        (_, i) =>
          `<li data-pick="${i}" class="${i === o.leg ? "on" : i < o.done ? "won" : i > o.done ? "shut" : ""}"><b class="fig flat">${i + 1}</b></li>`,
      ).join("")}</ol>${view(o.stage)}<i class="turn more"></i></div>`
    : `<div class="site" data-id="stage"><i class="turn less"></i><b>${esc(stageName(o.at))}</b>${view(o.at)}<i class="turn more"></i></div>`;
  return `${titleHtml(title)}${segment("two", [SAYS.together, SAYS.versus])}${segment("run", [SAYS.once, SAYS.forever])}${site}`;
}

const tint = (v: number): string => (v === ANY ? "" : `--tint:${tintOf(v)}`);

const tileHtml = (r: Row, v: number): string =>
  `<li class="tile" data-id="${r.id}" style="--i:${BOARD.indexOf(v)};${tint(v)}"><span class="cut">${portrait(v, false)}</span>${v === ANY ? "" : `<b class="name"><span class="flat">${esc(r.label)}</span></b>`}${v === ANY ? "" : `<span class="moves" data-on="more"><kbd data-key="more"></kbd><b>${SAYS.arms}</b></span>`}</li>`;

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
      ? strengthHtml(level, c.seat)
      : "";
  const pad = c.hand
    ? `<div class="pad${app.devices.ready(DEVICES[f[c.hand]]!) ? "" : " off"}" data-id="hand:${c.seat}"><i class="turn less"></i><b class="flat">${esc(DEVICE_NAME[DEVICES[f[c.hand]]!])}</b><i class="turn more"></i></div>`
    : "";
  const foot =
    burst >= 0
      ? `<div class="bursts"><ol>${BURSTS.map((b, k) => `<li class="b${k}" data-id="burst:${c.seat}:${k}"><b class="flat">${b.name}</b></li>`).join("")}</ol><p>${PERKS[burst]}</p></div>`
      : `<footer>${v === ANY ? "" : `<p><i class="fig flat">${MACHINES[v]!.cost}</i><small>${labelHtml(kindOf(v))}</small></p><b class="flat">${esc(machineName(v))}</b>`}</footer>${c.steps.includes("burst") ? `<b class="burst b${n}" data-id="burst:${c.seat}:${n}"><span class="flat">${BURSTS[n]!.name}</span></b>` : ""}`;
  return `<div class="slot lean ${side}${live ? " live" : ""}" ${c.foe ? "" : `data-id="slot:${c.seat}"`} style="--at:${column};${tint(v)}"><span class="cut">${cameo(v, side === "foe")}</span><header><b class="chip"><span class="fig flat">${c.chip}</span></b>${pips}${pad}</header>${foot}</div>`;
}
