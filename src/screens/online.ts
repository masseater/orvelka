import { DEVICES, type Action, type DeviceId } from "#/controls/index.ts";
import { esc } from "#/html.ts";
import { icon, type Icon } from "#/lettering/index.ts";
import { armsPanel, type Page, type Panel, type Row, type Spec } from "#/menu/index.ts";
import {
  ANY,
  CODE_LENGTH,
  CODE_LETTERS,
  codeFromHash,
  inviteLink,
  isCode,
  isInUse,
  newCode,
  vacantSeats,
  type BoutPlan,
  type Member,
  type Request,
  type Room,
  type Rule,
  type Table,
} from "#/net/index.ts";
import {
  banner,
  fairInputDelay,
  isRematch,
  linksPanel,
  nameOf,
  searchingHtml,
  seatsHtml,
  type Party,
  type SeatLine,
  type Side,
  type Trouble,
} from "#/online/index.ts";
import { DELAYS } from "#/save/index.ts";
import type { Slot } from "#/sim/index.ts";
import { EVERY, SQUADS, type Form, type MatchConfig } from "#/sortie/index.ts";
import { BURSTS, CPU, MACHINES, type BurstId } from "#/tuning/index.ts";
import { keyOf, type App } from "./app.ts";
import { guide } from "./guide.ts";
import {
  beside,
  burstRow,
  deviceRow,
  drawnPanel,
  faceOf,
  levelRow,
  machineName,
  machineRow,
  stageName,
  stageRow,
  type Choice,
} from "./pickers.ts";
import { settings } from "./settings.ts";

const NAME_LENGTH = 8;
const KANA =
  "アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワヲンガギグゲゴザジズゼゾダヂヅデドバビブベボパピプペポァィゥェォッャュョヴー";
const NAME_LETTERS = `${KANA}ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789`;
const WAITING_FOR_RESULTS = "ほかの人の決着を待っている";

const CAUSE: Record<Exclude<Trouble, "relay" | "nobody">, (who: string) => string> = {
  own: (who) => `この PC の回線が、${who}との通信を通さない`,
  far: (who) => `${who}の回線が、通信を通さない`,
  direct: (who) => `${who}とつながらない`,
};
const CHANGE_LINE: readonly [Icon, string] = ["swap", "別の回線に替える"];
const CURES: readonly (readonly [Icon, string])[] = [
  ["shield", "VPN を切る"],
  CHANGE_LINE,
  ["link", "両方の回線で IPv6 を使う"],
  ["invite", "3人目を招く"],
];
const troubleHtml = (trouble: Trouble, who: string): string =>
  trouble === "nobody"
    ? banner("warn", "この番号の部屋は開いていない")
    : trouble === "relay"
      ? banner("cut", "中継サーバーにつながらない", [CHANGE_LINE])
      : banner("cut", CAUSE[trouble](who), CURES);

export function online(app: App, invited = ""): Page {
  let code = invited;
  const join = (): void => app.enterRoom(code, false);
  const pose = (): void => app.pose(app.save.online.hands === 2 ? "setup" : "home");
  return {
    id: "online",
    make: () => {
      const own = app.save.online;
      const two = own.hands === 2;
      const { lastRoom } = app;
      const devices = two
        ? [deviceRow(app, "devA", "1P の操作"), deviceRow(app, "devB", "2P の操作")]
        : [];
      return {
        title: "ツウシンタイセン",
        fine: true,
        body: banner("eye", "IP アドレスが、部屋の人、中継サーバー、Google、Cloudflare に見える"),
        enter: pose,
        ...(two ? { panel: devices[0]!.panel! } : {}),
        rows: [
          ...(isCode(code)
            ? [{ id: "join", label: `${code} ニ ハイル`, go: true, act: join }]
            : lastRoom
              ? [
                  {
                    id: "back",
                    label: `${lastRoom} ニ モドル`,
                    go: true,
                    act: () => app.returnRoom(),
                  },
                ]
              : []),
          { id: "make", label: "部屋をつくる", act: () => app.enterRoom((code = newCode()), true) },
          {
            id: "code",
            label: "番号ではいる",
            act: join,
            entry: {
              at: () => code,
              size: CODE_LENGTH,
              letters: CODE_LETTERS,
              set: (v) => (code = v),
              read: (text) => codeFromHash(text.slice(text.indexOf("#"))) ?? text,
            },
            ...(isCode(code) ? {} : { off: `番号は${CODE_LENGTH}文字` }),
          },
          {
            id: "name",
            label: "名前",
            head: "自分",
            entry: {
              at: () => own.name,
              size: NAME_LENGTH,
              letters: NAME_LETTERS,
              free: true,
              set: (v) => {
                own.name = v;
                app.keep();
              },
            },
          },
          {
            id: "hands",
            label: "この PC で遊ぶ人数",
            value: () => (two ? "2人" : "1人"),
            change: () => {
              own.hands = two ? 1 : 2;
              app.keep();
              pose();
            },
          },
          ...devices,
          {
            id: "delay",
            label: "入力の遅れ",
            value: () => (own.delay ? `${own.delay}コマ` : "おまかせ"),
            change: (d) => {
              own.delay = (own.delay + d + DELAYS + 1) % (DELAYS + 1);
              app.keep();
            },
          },
        ],
      };
    },
  };
}

const HANDS = ["me", "mate"] as const;

export function handsOf({ form: f, lots, menu }: App, count: number): Slot[] {
  const out: Slot[] = [];
  for (const k of HANDS.slice(0, count))
    out.push({
      machine:
        f[k] === ANY
          ? lots.of(
              k,
              out.map((s) => s.machine),
              menu.cell !== null,
            )
          : f[k],
      burst: f[`${k}Burst`] as BurstId,
    });
  return out;
}

export function matchHands(app: App): void {
  const { party, menu } = app;
  if (party?.canChangeMachines && !menu.cell) party.showMachines(handsOf(app, party.hands.length));
}

const quit = (app: App, party: Party): Row => ({
  id: "quit",
  label: "部屋を出る",
  act: () => app.leaveRoom(),
  ...(party.playing ? { sure: "機体は、終わりまで CPU が動かす" } : {}),
});

const invite = (app: App, party: Party): Row => ({
  id: "copy",
  label: "招待リンクをコピー",
  act: () =>
    void app.desk
      .copy(inviteLink(party.code, app.desk.page))
      .then((ok) => app.menu.say(ok ? "コピーした" : "コピーできない", ok)),
});

const sideOf = (party: Party): number => {
  const at = [0, 1].map((h) => party.seatOf(h)).find((n) => n >= 0);
  return at === undefined ? -1 : at >> 1;
};

const alone = (room: Room, t: Table): boolean =>
  t.seats.every((q) => q.no === null || q.no === room.no);
const topOf = (name: string, party: Party, code = ""): string =>
  `<h1 class="draft">${name}${code && `<span>${esc(code)}</span>`}${party.countdown && `<small>${icon("clock")}${party.countdown}</small>`}</h1>`;

function seeking(app: App, party: Party): Spec {
  const { stage, trouble, room, code, foundSomeone } = party;
  const cure = (label: string, act: () => void): Row => ({ id: "cure", label, act });
  const cancel: Row = { id: "go", label: "やめる", act: () => app.leaveRoom() };
  const reload = cure("ページを読み直す", () => app.desk.reload());
  if (stage === "failed")
    return {
      title: "ヘヤ",
      body: banner("cut", "通信の部品を読み込めない"),
      rows: [reload, cancel],
    };
  if (stage === "refused") {
    return room!.refused === "full"
      ? {
          title: "ヘヤ",
          body: banner("warn", "部屋が満員"),
          rows: [
            cure("もう一度入る", () => {
              app.leaveRoom();
              app.enterRoom(code, false);
            }),
            cancel,
          ],
        }
      : {
          title: "ヘヤ",
          body: banner("warn", "ゲームのバージョンが、部屋の人と違う", [
            ["swap", "両方のページを読み直す"],
          ]),
          rows: [reload, cancel],
        };
  }
  const way: Row[] =
    !trouble || trouble === "relay"
      ? []
      : trouble === "nobody"
        ? [cure("この番号で部屋を開く", () => party.openRoomHere())]
        : [invite(app, party)];
  return {
    title: "ヘヤ",
    body: `${searchingHtml(stage === "reaching" || foundSomeone ? "つないでいる" : trouble === "nobody" ? "開くのを待っている" : "部屋を探している")}${trouble ? troubleHtml(trouble, "部屋の人") : ""}`,
    rows: [...way, cancel],
  };
}

const titleOf = (machine: number): string =>
  machine === ANY ? machineName(ANY) : MACHINES[machine]!.name;

function sidesOf(app: App, party: Party, room: Room, t: Table): Side[] {
  const own = sideOf(party);
  const plan = t.bout;
  return SQUADS.map((name, side) => ({
    name,
    tone: side === Math.max(0, own) ? "own" : "foe",
    seats: [side * 2, side * 2 + 1]
      .filter((n) => isInUse(t, n))
      .map((n): SeatLine => {
        const q = t.seats[n]!;
        const m = q.no === null ? undefined : room.member(q.no);
        if (!m) {
          return {
            machine: titleOf(t.rule.cpuMachines[n]!),
            burst: "",
            who: `CPU　${CPU.levels[t.rule.cpuLevel]!.name}`,
            record: "",
            bars: null,
            ready: "",
            kind: "cpu",
          };
        }
        const me = m.no === room.no;
        const k = HANDS[q.hand]!;
        const { machine, burst } = me
          ? {
              machine: app.menu.cell && app.form[k] === ANY ? ANY : faceOf(app, k),
              burst: app.form[`${k}Burst`],
            }
          : m.hands[q.hand]!;
        const hidden = !plan && side !== own;
        return {
          machine: hidden ? null : titleOf(machine),
          burst: BURSTS[burst]!.name,
          who: nameOf(m, q.hand),
          record: m.wins + m.losses ? `${m.wins}勝${m.losses}敗` : "",
          bars: me ? null : party.bars(m.no),
          ready: plan ? (plan.seats.includes(m.no) ? "試合中" : "") : q.ready ? "準備よし" : "",
          kind: me ? "me" : "man",
        };
      }),
  }));
}

function seatRow(party: Party, t: Table, me: Member, hand: number, off: Partial<Row>): Row {
  const at = party.seatOf(hand);
  const { watches } = me.hands[hand]!;
  const fit = (side: number): number => {
    const seats = [side * 2, side * 2 + 1].filter((n) => isInUse(t, n));
    return (
      seats.find((n) => t.seats[n]!.no === null) ??
      (at < 0 ? undefined : seats.find((n) => !t.seats[n]!.ready)) ??
      -1
    );
  };
  const sit = (seat: number): Request => ({ do: "sit", hand, seat });
  const places: [string, Request | null][] = [
    ...SQUADS.flatMap((name, side): [string, Request | null][] =>
      side === at >> 1 ? [[name, null]] : fit(side) < 0 ? [] : [[name, sit(fit(side))]],
    ),
    ...(at >= 0 || vacantSeats(t).length
      ? []
      : [["席待ち", watches ? sit(0) : null] as [string, Request | null]]),
    ["見学", at < 0 && watches ? null : { do: "watch", hand }],
  ];
  const now = places.findIndex(([, move]) => !move);
  return {
    id: `side${hand}`,
    label: "組",
    ...off,
    value: () => places[now]![0],
    change: (d) => party.request(places[(now + d + places.length) % places.length]![1]!),
  };
}

function sitDown(party: Party, t: Table): void {
  const free = vacantSeats(t);
  const pair = free.find((n) => free.includes(n ^ 1));
  const seats = party.hands.length > 1 && pair !== undefined ? [pair, pair ^ 1] : free;
  party.hands.forEach((_, hand) => party.request({ do: "sit", hand, seat: seats[hand] ?? 0 }));
}

function readyRow(app: App, party: Party, room: Room, t: Table): Row {
  const { lots } = app;
  const go = {
    id: "go",
    go: true,
    ...(app.form.me === ANY && party.hands.length === 1
      ? { panel: () => drawnPanel(app, "me", (i) => armsPanel(i, keyOf(app))) }
      : {}),
  } as const;
  if (t.bout)
    return !party.playing
      ? { ...go, label: "シアイ ヲ ミル", act: () => party.watchOngoingBout() }
      : room.bout?.over
        ? { ...go, label: "ジュンビ", off: WAITING_FOR_RESULTS }
        : { ...go, label: "シアイ ヘ", off: "用意をしている" };
  if (sideOf(party) < 0) {
    if (room.me!.hands.some((h) => !h.watches))
      return { ...go, label: "ジュンビ", off: "席が空くのを待っている" };
    return {
      ...go,
      label: vacantSeats(t).length ? "セキ ニ ツク" : "セキ ヲ マツ",
      act: () => sitDown(party, t),
    };
  }
  if (party.isReady)
    return {
      ...go,
      label: "ジュンビ ヲ ヤメル",
      act: () => party.request({ do: "ready", ready: false }),
    };
  return {
    ...go,
    label: alone(room, t) ? "シュツゲキ" : "ジュンビ",
    ...(lots.rolling ? { tone: "ok" } : {}),
    act: () => (lots.rolling ? lots.land() : party.request({ do: "ready", ready: true })),
  };
}

function handRows(app: App, party: Party, t: Table, me: Member): Row[] {
  const off =
    t.bout && party.playing
      ? { off: "試合が終わると変えられる" }
      : party.isReady
        ? { off: "準備をやめると変えられる" }
        : {};
  const f = app.form;
  const two = me.hands.length > 1;
  return HANDS.slice(0, me.hands.length).flatMap((k, hand) => {
    const own = (
      id: string,
      label: string,
      of: keyof Form,
      more: Partial<Choice> = {},
    ): Choice => ({
      id: `${id}${hand}`,
      label,
      at: () => f[of],
      set: (v) => {
        f[of] = v;
        app.keep();
      },
      ...off,
      ...more,
    });
    const keys = two
      ? (a: Action): string => app.devices.label(DEVICES[f[hand ? "devB" : "devA"]]!, a)
      : keyOf(app);
    return [
      machineRow(app, own("machine", "機体", k, two ? { head: `${hand + 1}P` } : {}), {
        seat: k,
        keys,
      }),
      ...[burstRow(own("burst", "覚醒", `${k}Burst`)), seatRow(party, t, me, hand, off)].map(
        (r) => ({ ...r, focus: beside(app, k) }),
      ),
    ];
  });
}

const lockOf = (party: Party): number => MACHINES[party.hands[0]!.machine]!.lock;
const groundOf = (party: Party, stage: number): (() => Panel | null) =>
  stageRow({ id: "", label: "", at: () => stage, set: () => undefined }, lockOf(party)).panel!;

export function room(app: App): Page {
  let stood = Number.NaN;
  return {
    id: "room",
    make: () => {
      const { party } = app;
      if (!party)
        return {
          title: "ヘヤ",
          rows: [{ id: "quit", label: "メニューへ", act: () => app.leave("home") }],
          back: () => app.leave("home"),
        };
      handsOf(app, party.hands.length);
      const head: Partial<Spec> = {
        kind: "room",
        fine: true,
        top: topOf("ヘヤ", party, party.code),
        live: () => `${party.displayState} ${app.lots.beat}`,
        backLabel: party.stage === "in" ? "部屋を出る" : "やめる",
        back: () => (party.stage === "in" ? app.menu.to("room", "quit") : app.leaveRoom()),
        enter: () => {
          app.pose("room");
          beside(app, "me")();
        },
      };
      const { room: r } = party;
      const t = r?.table;
      if (!r?.me || !t) return { ...seeking(app, party), ...head };
      if (t.rule.stage !== stood) app.stand((stood = t.rule.stage));
      const { me } = r;
      const watching = t.members
        .filter((m) => m.hands.some((h) => h.watches))
        .map((m) => nameOf(m));
      const standing = t.members
        .filter((m) =>
          m.hands.some((h, i) => !h.watches && !t.seats.some((q) => q.no === m.no && q.hand === i)),
        )
        .map((m) => nameOf(m));
      const ties = t.members
        .filter((m) => m.no !== r.no)
        .map((m) => {
          const link = r.link(m.no);
          return {
            who: nameOf(m),
            bars: party.bars(m.no),
            roundTrip: link ? link.oneWay * 2 : NaN,
            jitter: link?.jitter ?? NaN,
            direct: !!link,
          };
        });
      const { delay } = app.save.online;
      const go = readyRow(app, party, r, t);
      const told = `${party.trouble ? troubleHtml(party.trouble, "入ろうとしている人") : ""}${t.lastResult?.disputed ? banner("warn", "前の試合の結果が、人によって違った") : ""}`;
      return {
        title: "ヘヤ",
        ...head,
        ...(go.off ? {} : { start: go.act }),
        body: `${told}${seatsHtml(sidesOf(app, party, r, t), [
          ["見学", watching],
          ["席待ち", standing],
        ])}`,
        panel: ties.length
          ? () => linksPanel(ties, `${delay || fairInputDelay(r)}コマ`, !delay)
          : groundOf(party, t.rule.stage),
        rows: [
          go,
          ...handRows(app, party, t, me),
          { ...invite(app, party), head: "部屋" },
          {
            id: "rules",
            label: "試合の決まり",
            value: () => `${t.rule.duel ? "1対1" : "2対2"}　${stageName(t.rule.stage)}`,
            act: () => app.menu.open(rules(app)),
          },
          { id: "guide", label: "アソビカタ", act: () => app.menu.open(guide(app)) },
          { id: "settings", label: "セッテイ", act: () => app.menu.open(settings(app)) },
          quit(app, party),
        ].map((row) => ({ focus: beside(app, "me"), ...row })),
      };
    },
  };
}

function rules(app: App): Page {
  return {
    id: "rules",
    make: () => {
      const party = app.party;
      const r = party?.room;
      const t = r?.table;
      if (!party || !r || !t)
        return {
          title: "シアイノキマリ",
          rows: [{ id: "back", label: "戻る", act: () => app.menu.pop() }],
        };
      const host = r.member(r.host);
      const off = r.isHost
        ? t.bout
          ? { off: "試合が終わると変えられる" }
          : {}
        : { off: `決めるのは ${host ? nameOf(host) : "まとめ役"}` };
      const set = (rule: Partial<Rule>): void => party.request({ do: "rule", rule });
      const pick = (
        id: string,
        label: string,
        at: number,
        to: (v: number) => void,
        more: Partial<Choice> = {},
      ): Choice => ({ id, label, at: () => at, set: to, ...more, ...off });
      const { duel, stage, shuffle, cpuLevel, cpuMachines } = t.rule;
      return {
        title: "シアイノキマリ",
        top: topOf("シアイノキマリ", party),
        kind: "room",
        fine: true,
        panel: groundOf(party, stage),
        live: () => party.displayState,
        enter: () => app.stand(stage),
        rows: [
          {
            id: "duel",
            label: "人数",
            value: () => (duel ? "1対1" : "2対2"),
            change: () => set({ duel: !duel }),
            ...off,
          },
          {
            id: "shuffle",
            label: "組",
            value: () => (shuffle ? "シャッフル" : "固定"),
            change: () => set({ shuffle: !shuffle }),
            ...off,
          },
          stageRow(
            pick("stage", "ステージ", stage, (v) => {
              set({ stage: v });
              app.stand(v);
            }),
            lockOf(party),
          ),
          levelRow(pick("level", "強さ", cpuLevel, (v) => set({ cpuLevel: v }), { head: "CPU" })),
          ...vacantSeats(t)
            .sort((a, b) => a - b)
            .map((n) =>
              machineRow(
                app,
                pick(`crew${n}`, `${SQUADS[n >> 1]}の機体`, cpuMachines[n]!, (v) =>
                  set({ cpuMachines: cpuMachines.map((c, i) => (i === n ? v : c)) }),
                ),
              ),
            ),
        ],
      };
    },
  };
}

function exits(app: App, party: Party): Row[] {
  const t = party.room?.table;
  const no = party.room?.no ?? -1;
  if (!party.playing || !t?.bout)
    return [{ id: "room", label: "部屋へ戻る", act: () => app.leave("room") }];
  const people = new Set(t.bout.seats.filter((n) => n !== null));
  const mine = t.wantToStop.includes(no);
  return [
    {
      id: "stop",
      label: mine ? "切り上げを取り消す" : "試合を切り上げる",
      value: () => `${t.wantToStop.length} / ${people.size}人`,
      act: () => party.request({ do: "stop", bout: t.bout!.id, on: !mine }),
    },
  ];
}

function rows(app: App, party: Party): Row[] {
  const { room: r, hands } = party;
  const t = r?.table;
  const back: Row = { id: "room", label: "部屋へ戻る", act: () => app.leave("room") };
  const side = sideOf(party);
  if (!r?.me || !t || side < 0) return [back];
  if (t.bout) return [{ id: "again", label: "もう一度戦う", off: WAITING_FOR_RESULTS }, back];
  const said = (...text: string[]): string => [...text, party.countdown].filter(Boolean).join("　");
  if (party.isReady) {
    const late = [
      ...new Set(
        t.seats.flatMap((q) => (q.no !== null && !(q.ready && party.bars(q.no)) ? [q.no] : [])),
      ),
    ];
    return [
      {
        id: "again",
        label: "準備をやめる",
        value: () =>
          said(
            late.length === 1
              ? `${nameOf(r.member(late[0]!)!)} を待っている`
              : late.length
                ? `${late.length}人を待っている`
                : "",
          ),
        act: () => party.request({ do: "ready", ready: false }),
      },
      back,
    ];
  }
  const drawn = HANDS.flatMap((k, i) =>
    hands[i] && app.form[k] === ANY ? [machineName(hands[i].machine)] : [],
  );
  return [
    {
      id: "again",
      label: "もう一度戦う",
      value: () => said(`次は${SQUADS[side]}`, ...drawn),
      act: () => party.request({ do: "ready", ready: true }),
    },
    back,
  ];
}

export function onlineMatch(
  app: App,
  party: Party,
  plan: BoutPlan,
  read: (slot: number, own: readonly DeviceId[]) => number,
): MatchConfig {
  const { form } = app;
  const own = (slot: number): DeviceId[] =>
    party.hands.length === 1 ? EVERY : [DEVICES[plan.hands[slot] ? form.devB : form.devA]!];
  const playback = party.enterBout(plan, (slot) => read(slot, own(slot)));
  if (playback.seats.length) app.lots.spend();
  return {
    setup: plan.setup,
    levels: plan.cpuLevels,
    mode: "battle",
    brief: isRematch(plan),
    names: party.names(plan),
    humans: playback.seats.map((slot) => ({ slot, devices: own(slot) })),
    live: {
      playback,
      state: () => party.displayState,
      rows: () => rows(app, party),
      exits: () => exits(app, party),
      leave: () => quit(app, party),
      drawn: () => party.room?.reportLoaded(plan.id),
      clock: (now) => (Math.abs(now - performance.now()) < 100 ? now : performance.now()),
    },
  };
}
