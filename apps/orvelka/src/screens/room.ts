import { DEVICES } from "#/controls/index.ts";
import { esc } from "#/html.ts";
import { icon } from "#/lettering/index.ts";
import type { Page, Row } from "#/menu/index.ts";
import {
  ANY,
  inviteLink,
  isInUse,
  vacantSeats,
  type Member,
  type Request,
  type Room,
  type Rule,
  type Table,
} from "#/net/index.ts";
import { antenna, fairInputDelay, nameOf, type Party } from "#/online/index.ts";
import type { Slot } from "#/sim/index.ts";
import type { Form } from "#/sortie/index.ts";
import { CPU, type BurstId } from "#/tuning/index.ts";
import { BOT, words } from "#/words.ts";
import { capOf, type App } from "./app.ts";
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
  tabHtml,
  tint,
  type Mark,
} from "./board.ts";
import type { CapOf } from "./commands.ts";
import { guide } from "./guide.ts";
import { cameo, labelHtml, strengthHtml, userHtml } from "./names.ts";
import { settings } from "./settings.ts";
import { noticeHtml, troubleHtml, waiting } from "./waiting.ts";
import "./room.css";

const SAYS = words(
  {
    invite: "招待",
    copied: "コピーした",
    blocked: "コピーできない",
    duel: ["2 ON 2", "1 ON 1"],
    shuffle: "シャッフル",
    machine: "機体",
    ready: "準備",
    unready: "取り消す",
    launch: "出撃",
    sit: "参加",
    watch: "観戦",
    playing: "対戦中",
    settling: "ほかの人の決着を待っている",
    queued: "空席を待っている",
    relayed: "中継",
    delay: (frames: number) => `遅れ ${frames}F`,
    score: (won: number, lost: number) => `${won}勝${lost}敗`,
    voided: "前の試合は無効",
    decides: (name: string) => `${name} が決める`,
    guide: "遊び方",
    settings: "設定",
    quit: "退出",
    heir: "CPU が引き継ぐ",
  },
  {
    invite: "INVITE",
    copied: "Copied",
    blocked: "Couldn't copy",
    duel: ["2 ON 2", "1 ON 1"],
    shuffle: "SHUFFLE",
    machine: "MACHINE",
    ready: "READY",
    unready: "CANCEL",
    launch: "LAUNCH",
    sit: "JOIN",
    watch: "WATCH",
    playing: "IN MATCH",
    settling: "Waiting for the others to finish",
    queued: "Waiting for a seat",
    relayed: "RELAYED",
    delay: (frames) => `DELAY ${frames}F`,
    score: (won, lost) => `${won}W ${lost}L`,
    voided: "Last match didn't count",
    decides: (name) => `Set by ${name}`,
    guide: "HOW TO PLAY",
    settings: "SETTINGS",
    quit: "LEAVE",
    heir: "A CPU takes over",
  },
);

export const SETTLING = SAYS.settling;
export const HANDS = ["me", "mate"] as const;
const COPIED_FOR_MS = 2000;
const PING_STEP_MS = 5;
const FOLK_SHOWN = 4;
const strongest = CPU.levels.length - 1;

export function handsOf({ form: f, lots }: App, count: number): Slot[] {
  const out: Slot[] = [];
  for (const k of HANDS.slice(0, count))
    out.push({
      machine:
        f[k] === ANY
          ? lots.of(
              k,
              out.map((s) => s.machine),
            )
          : f[k],
      burst: f[`${k}Burst`] as BurstId,
    });
  return out;
}

export function matchHands(app: App): void {
  const { party } = app;
  if (party?.canChangeMachines) party.showMachines(handsOf(app, party.hands.length));
}

export const sideOf = (party: Party): number => {
  const at = [0, 1].map((h) => party.seatOf(h)).find((n) => n >= 0);
  return at === undefined ? -1 : at >> 1;
};

export const quit = (app: App, party: Party): Row => ({
  id: "quit",
  label: SAYS.quit,
  act: () => app.leaveRoom(),
  ...(party.playing ? { sure: SAYS.heir } : {}),
});

const pingOf = (room: Room, no: number): number => {
  const link = room.link(no);
  return link ? Math.round((link.oneWay * 2) / PING_STEP_MS) * PING_STEP_MS : Number.NaN;
};
const alone = (room: Room, t: Table): boolean =>
  t.seats.every((q) => q.no === null || q.no === room.no);
const ordered = (room: Room, t: Table, side: number): number[] =>
  [side * 2, side * 2 + 1]
    .filter((n) => isInUse(t, n))
    .sort((a, b) => Number(t.seats[b]!.no === room.no) - Number(t.seats[a]!.no === room.no));

function sitDown(party: Party, t: Table): void {
  const free = vacantSeats(t);
  const pair = free.find((n) => free.includes(n ^ 1));
  const seats = party.hands.length > 1 && pair !== undefined ? [pair, pair ^ 1] : free;
  party.hands.forEach((_, no) => party.request({ do: "sit", hand: no, seat: seats[no] ?? 0 }));
}

function goRow(party: Party, r: Room, t: Table): Row {
  const row = { id: "go", go: true } as const;
  if (t.bout)
    return party.playing
      ? { ...row, label: SAYS.ready, off: r.bout?.over ? SETTLING : SAYS.playing }
      : { ...row, label: SAYS.watch, act: () => party.watchOngoingBout() };
  if (sideOf(party) < 0)
    return {
      ...row,
      label: SAYS.sit,
      ...(r.me!.hands.some((h) => !h.watches)
        ? { off: SAYS.queued }
        : { act: () => sitDown(party, t) }),
    };
  const ready = !party.isReady;
  return {
    ...row,
    label: ready ? (alone(r, t) ? SAYS.launch : SAYS.ready) : SAYS.unready,
    act: () => party.request({ do: "ready", ready }),
  };
}

function folkHtml(t: Table): string {
  const folk = t.members.flatMap((m) =>
    m.hands.flatMap((h, i) =>
      t.seats.some((q) => q.no === m.no && q.hand === i)
        ? []
        : [`<li>${icon(h.watches ? "eye" : "clock")}<b>${esc(nameOf(m, i))}</b></li>`],
    ),
  );
  const more = folk.length - FOLK_SHOWN;
  return `<ul class="flat">${folk.slice(0, FOLK_SHOWN).join("")}${more > 0 ? `<li><i class="fig">+${more}</i></li>` : ""}</ul>`;
}

export function room(app: App): Page {
  const { menu, form: f, lots } = app;
  let stood = Number.NaN;
  let copiedAt = -Infinity;
  let hand = 0;
  let cpu = -1;
  const copied = (): boolean => performance.now() - copiedAt < COPIED_FOR_MS;

  return {
    id: "room",
    make: () => {
      const { party } = app;
      if (!party)
        return {
          title: "",
          rows: [{ id: "quit", label: SAYS.quit, act: () => app.leave("home") }],
          back: () => app.leave("home"),
          view: { name: "room", html: () => "" },
        };
      const picked = handsOf(app, party.hands.length);
      const invite: Row = {
        id: "copy",
        label: SAYS.invite,
        value: () => (copied() ? SAYS.copied : ""),
        act: () =>
          void app.desk.copy(inviteLink(party.code, app.desk.page)).then((ok) => {
            if (!ok) return menu.say(SAYS.blocked);
            copiedAt = performance.now();
            menu.refresh();
          }),
      };
      const { room: r } = party;
      const t = r?.table;
      const live = (): string =>
        `${party.displayState} ${(r?.table?.members ?? []).map((m) => pingOf(r!, m.no)).join()} ${copied()} ${app.desk.slim} ${lots.drawn.join()}`;
      const enter = (): void => {
        app.pose("home");
        app.show(f.me);
        if (t) app.stand(t.rule.stage);
      };
      if (!r?.me || !t)
        return { ...waiting(app, party, invite), live, enter, back: () => app.leaveRoom() };
      if (t.rule.stage !== stood) app.stand((stood = t.rule.stage));

      const { me } = r;
      const plan = t.bout;
      const side = Math.max(0, sideOf(party));
      const sides = [ordered(r, t, side), ordered(r, t, 1 - side)] as const;
      const seats = sides.flat();
      const mine = me.hands.map((_, no) => party.seatOf(no));
      const locked = !r.isHost || !!plan;
      if (locked || t.seats[cpu]?.no !== null) cpu = -1;
      hand = Math.min(hand, me.hands.length - 1);
      const who = HANDS[hand]!;

      const unready = (): void => {
        if (party.isReady && !plan) party.request({ do: "ready", ready: false });
      };
      const move = (request: Request): void => {
        unready();
        party.request(request);
      };
      const set = (rule: Partial<Rule>): void => party.request({ do: "rule", rule });
      const put = (k: keyof Form, v: number): void => {
        if (f[k] !== v || v === ANY) unready();
        f[k] = v;
        app.keep();
      };
      const turnTo = (no: number): void => {
        hand = no;
        cpu = -1;
        menu.refresh(`machine:${f[HANDS[no]!]}`);
      };
      const next = (): void => ((mine[hand + 1] ?? -1) < 0 ? menu.refresh("go") : turnTo(hand + 1));
      const bring = (v: number): void => {
        put(who, v);
        if (v !== ANY) return lots.drop(who);
        lots.draw(
          who,
          picked.flatMap((s, no) => (no === hand ? [] : [s.machine])),
        );
      };
      const staff = (v: number): void => {
        const seat = cpu;
        set({ cpuMachines: t.rule.cpuMachines.map((m, n) => (n === seat ? v : m)) });
        menu.refresh(`seat:${seat}`);
      };
      const keys: CapOf = (a) =>
        me.hands.length > 1
          ? app.devices.cap(DEVICES[f[hand ? "devB" : "devA"]]!, a)
          : capOf(app)(a);

      const host = r.member(r.host);
      const chief = host ? nameOf(host) : "";
      const rule = (row: Row): Row =>
        locked
          ? { id: row.id, label: row.label, off: plan ? SAYS.playing : SAYS.decides(chief) }
          : row;
      const heads: Row[] = [
        rule({
          id: "duel",
          label: SAYS.duel[1]!,
          pick: { at: () => Number(t.rule.duel), set: (n) => set({ duel: n === 1 }), of: 2 },
        }),
        rule({
          id: "shuffle",
          label: SAYS.shuffle,
          act: () => set({ shuffle: !t.rule.shuffle }),
        }),
        rule(
          stagePick(app, t.rule.stage, (stage) => {
            set({ stage });
            app.stand(stage);
          }),
        ),
      ];
      const board = roster(app, {
        keys,
        take: (v) => {
          if (cpu >= 0) return staff(v);
          bring(v);
          if (mine[hand]! < 0) next();
          else menu.refresh(`burst:${hand}:${f[`${who}Burst`]}`);
        },
        pick: (v) => {
          if (cpu < 0) bring(v);
          menu.to("room", `machine:${v}`);
        },
      });
      const vacant = seats.filter((n) => t.seats[n]!.no === null);
      const gauge = locked ? undefined : vacant[0];
      const chairs = seats.flatMap((n): Row[] => {
        const q = t.seats[n]!;
        const own = q.no === r.no;
        const m = q.no === null ? undefined : r.member(q.no);
        const label = m ? nameOf(m, q.hand) : BOT;
        const barred = own ? "" : plan && party.playing ? SAYS.playing : q.ready ? "READY" : "";
        const seat: Row = {
          id: `seat:${n}`,
          label,
          ways: { up: n === gauge ? "level" : `machine:${f[own ? HANDS[q.hand]! : who]}` },
          focus: (byKeys) => {
            if (own && byKeys) hand = q.hand;
            cpu = -1;
          },
          act: () => (own ? turnTo(q.hand) : move({ do: "sit", hand, seat: n })),
          ...(barred ? { off: `${label} ${barred}` } : {}),
        };
        if (own)
          return [
            seat,
            ...burstRows(
              String(q.hand),
              () => (hand = q.hand),
              (v) => {
                put(`${HANDS[q.hand]!}Burst`, v);
                next();
              },
            ),
          ];
        if (m || locked) return [seat];
        return [
          {
            ...seat,
            more: () => ({
              text: SAYS.machine,
              act: () => {
                cpu = n;
                menu.refresh(`machine:${t.rule.cpuMachines[n]}`);
              },
            }),
          },
        ];
      });
      const level: Row[] =
        gauge === undefined
          ? []
          : [
              {
                id: "level",
                label: BOT,
                gauge: {
                  at: () => t.rule.cpuLevel / strongest,
                  set: (v) => set({ cpuLevel: Math.round(v * strongest) }),
                  steps: strongest,
                  least: 1,
                },
                ways: { up: `machine:${f[who]}`, down: `seat:${gauge}` },
                act: () => menu.refresh(`seat:${gauge}`),
              },
            ];
      const go = goRow(party, r, t);
      const last = `seat:${seats.at(-1)}`;
      const aloof = me.hands[hand]!.watches;
      const watch: Row = {
        id: "watch",
        label: SAYS.watch,
        ways: { up: "guide", down: "go", left: last, right: last },
        act: () => move(aloof ? { do: "sit", hand, seat: vacant[0] ?? 0 } : { do: "watch", hand }),
        ...(party.playing ? { off: SAYS.playing } : {}),
      };
      const exit = quit(app, party);
      const signs: readonly (readonly [string, Row])[] = [
        [
          '<i class="fig">?</i>',
          {
            id: "guide",
            label: SAYS.guide,
            ways: { up: board.lines.at(-1)!.at(-1)!, down: "watch", left: last, right: "settings" },
            act: () => menu.open(guide(app)),
          },
        ],
        [
          icon("dials"),
          {
            id: "settings",
            label: SAYS.settings,
            ways: { up: board.lines.at(-1)!.at(-1)!, down: "watch", left: "guide", right: last },
            act: () => menu.open(settings(app)),
          },
        ],
      ];

      const personHtml = (m: Member, own: number): string => {
        const ping = pingOf(r, m.no);
        const delay = app.save.online.delay || fairInputDelay(r);
        const line =
          own >= 0
            ? delay && labelHtml(SAYS.delay(delay))
            : `<span class="flat">${antenna(party.bars(m.no))}</span>${labelHtml(!r.link(m.no) ? SAYS.relayed : Number.isNaN(ping) ? "" : `${ping}ms`)}`;
        const score = m.wins + m.losses ? labelHtml(SAYS.score(m.wins, m.losses)) : "";
        const chip =
          own >= 0 && me.hands.length > 1
            ? `<b class="chip"><span class="fig flat">${own + 1}P</span></b>`
            : "";
        return `${chip}<div class="person">${userHtml(nameOf(m))}<p>${line || ""}${score}</p></div>`;
      };
      const crewOf = (n: number, foe: boolean) => {
        const q = t.seats[n]!;
        const own = q.no === r.no;
        const m = q.no === null ? undefined : r.member(q.no);
        const edited = cpu < 0 ? n === mine[hand] : n === cpu;
        const seated = own
          ? picked[q.hand]!.machine
          : (plan?.setup.slots[n]?.machine ??
            (m ? m.hands[q.hand]!.machine : t.rule.cpuMachines[n]!));
        const veiled = !!m && !own && foe && !plan;
        return { q, own, m, edited, veiled, v: edited ? (hovered(app) ?? seated) : seated };
      };
      const slotHtml = (n: number, column: number, foe: boolean): string => {
        const [part, no, nth] = (menu.row?.id ?? "").split(":");
        const { q, own, m, edited, veiled, v } = crewOf(n, foe);
        const opened = own && part === "burst" && Number(no) === q.hand;
        const seal = own
          ? sealHtml(f[`${HANDS[q.hand]!}Burst`], String(q.hand))
          : m && !foe && !plan
            ? sealHtml(m.hands[q.hand]!.burst)
            : "";
        const foot = veiled
          ? ""
          : opened
            ? burstsHtml(String(q.hand), Number(nth))
            : `${plateHtml(v)}${seal}`;
        const state = m && plan ? SAYS.playing : q.ready ? "READY" : "";
        const tags = m
          ? personHtml(m, own ? q.hand : -1)
          : `<b class="chip"><span class="fig flat">${BOT}</span></b>${strengthHtml(t.rule.cpuLevel, n === gauge ? "level" : "")}`;
        return `<div class="slot lean ${foe ? "foe" : "own"}${edited ? " live" : ""}${veiled ? " veiled" : ""}" data-id="seat:${n}" style="--at:${column};${veiled ? "" : tint(v)}"><span class="cut">${veiled ? `<i class="any flat">${icon("veil")}</i>` : cameo(v, foe)}</span><header>${tags}</header>${state ? `<b class="state${plan ? "" : " done"}"><span class="flat">${state}</span></b>` : ""}${foot}${m || locked ? "" : `<span class="moves" data-on="more"><kbd data-key="more"></kbd>${labelHtml(SAYS.machine)}</span>`}</div>`;
      };
      const marks = (): Mark[] => {
        const over = hovered(app);
        const own = me.hands.map((_, i): Mark => {
          const here = cpu < 0 && i === hand && over !== null;
          return {
            text: `${i + 1}P`,
            side: mine[i]! >= 0 && mine[i]! >> 1 !== side ? "foe" : "own",
            at: here ? over : f[HANDS[i]!],
            live: here,
          };
        });
        if (cpu < 0) return own;
        const at = over ?? t.rule.cpuMachines[cpu]!;
        return [...own, { text: BOT, side: cpu >> 1 === side ? "own" : "foe", at, live: true }];
      };

      return {
        title: party.code,
        rows: [
          invite,
          ...heads,
          ...board.rows,
          ...chairs,
          ...level,
          watch,
          exit,
          ...signs.map(([, row]) => row),
          { ...go, ways: { up: "watch" }, focus: () => (cpu = -1) },
        ],
        first: `machine:${f[who]}`,
        lines: () => {
          const [part, no] = (menu.row?.id ?? "").split(":");
          if (part === "burst")
            return [chairs.flatMap(({ id }) => (id.startsWith(`burst:${no}:`) ? [id] : []))];
          return [
            [exit.id, invite.id, ...heads.map((h) => h.id)],
            ...board.lines,
            [...seats.map((n) => `seat:${n}`), "go"],
          ];
        },
        ...(go.off ? {} : { start: go.act! }),
        live,
        enter,
        back: () => {
          const [part, no] = (menu.row?.id ?? "").split(":");
          if (part === "burst") return turnTo(Number(no));
          if (cpu >= 0) return menu.refresh(`seat:${cpu}`);
          menu.refresh(part === "quit" ? `machine:${f[who]}` : "quit");
        },
        view: {
          name: "setup room",
          solid: true,
          html: () => {
            const n = sides[0].length;
            const crews = sides.map((list, k) =>
              list.map((at) => {
                const { v, veiled } = crewOf(at, k > 0);
                return veiled ? ANY : v;
              }),
            );
            const left = party.secondsUntilReady;
            const count = left >= 0 ? `${left}` : "VS";
            const at = menu.row?.id;
            const sign = signs.find(([, row]) => row.id === at)?.[1];
            const armed = at === exit.id && menu.armed;
            const news = party.trouble
              ? troubleHtml(party.trouble)
              : t.lastResult?.disputed && !plan
                ? noticeHtml(SAYS.voided)
                : "";
            return `<header class="bar"><kbd data-on="back" data-key="back"></kbd><b class="tool lean" data-id="quit"><span class="flat">${icon(armed ? "warn" : "exit")}<b>${armed ? exit.sure : exit.label}</b></span></b><h1 class="fig">${party.code}</h1><b class="tool invite lean${copied() ? " done" : ""}" data-id="copy"><span class="flat">${icon(copied() ? "done" : "invite")}<b>${invite.label}</b></span></b><div class="rules${locked ? " locked" : ""}">${locked && !plan ? `<p>${icon("lock")}<b>${esc(chief)}</b></p>` : ""}${segmentHtml("duel", SAYS.duel, Number(t.rule.duel))}<div class="segment lean" data-id="shuffle">${tabHtml(SAYS.shuffle, t.rule.shuffle)}</div></div>${siteHtml(t.rule.stage)}</header>${news}
${board.html(marks())}
<div class="crews" style="--n:${n}">${halvesHtml(crews)}${sides
              .map((list, k) =>
                list.map((at, i) => slotHtml(at, k * (n + 1) + i + 1, k > 0)).join(""),
              )
              .join(`<b class="versus fig" data-now="${count}">${count}</b>`)}
<div class="helm lean"><nav>${signs.map(([face, row]) => `<b data-id="${row.id}" aria-label="${row.label}"><span class="flat">${face}</span></b>`).join("")}${sign ? `<em>${labelHtml(sign.label)}</em>` : ""}</nav><b class="aloof${aloof ? " on" : ""}" data-id="watch"><span class="flat">${icon("eye")}${SAYS.watch}</span></b>${folkHtml(t)}</div>
<div class="go lean" data-id="go"${go.off ? ' aria-disabled="true"' : ""}>${labelHtml(go.label)}</div></div>`;
          },
        },
      };
    },
  };
}
