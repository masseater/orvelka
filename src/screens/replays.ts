import { icon, type Icon } from "#/lettering/index.ts";
import type { Page, Row } from "#/menu/index.ts";
import { nameOf } from "#/names.ts";
import { clock } from "#/records/index.ts";
import { KEPT, RECENT, playable, replayOf, trim, type SavedReplay } from "#/replay/index.ts";
import { words } from "#/words.ts";
import { SAVED, UNRECORDED, many, type App } from "./app.ts";
import { billing, type Billed } from "./billing.ts";
import { plateHtml, sealHtml, tint, viewHtml } from "./board.ts";
import { film } from "./film.ts";
import { cameo, labelHtml, portrait, stageName, titleHtml } from "./names.ts";
import "./replays.css";

const SAYS = words(
  {
    locale: "ja-JP",
    title: "リプレイ",
    none: "まだ試合の記録が無い",
    see: "再生",
    film: "動画で保存",
    keep: "残す",
    free: "残さない",
    write: "書き出す",
    drop: "消す",
    gone: "元に戻せない",
    left: (n: number) => `あと${n}試合`,
    file: "ファイルを読む",
    log: "対戦ログ",
    old: "前のバージョンの試合は再生できない",
    full: `残せるのは${KEPT}件まで`,
    browser: "Chrome か Edge が要る",
    alien: "ORVELKA のリプレイではない",
    hand: "Enter かクリックで開く",
    unread: "対戦ログを読み出せない",
    reload: "ページを読み直す",
  },
  {
    locale: "en-US",
    title: "REPLAYS",
    none: "No matches yet",
    see: "PLAY",
    film: "SAVE VIDEO",
    keep: "KEEP",
    free: "DON'T KEEP",
    write: "EXPORT",
    drop: "DELETE",
    gone: "This can't be undone",
    left: (n) => `${n} left`,
    file: "OPEN FILE",
    log: "MATCH LOG",
    old: "Recorded in an older version",
    full: `You can keep up to ${KEPT}`,
    browser: "Needs Chrome or Edge",
    alien: "Not an ORVELKA replay",
    hand: "Press Enter or click to open",
    unread: "Couldn't read the match log",
    reload: "RELOAD PAGE",
  },
);

let unread = false;

export const replayId = (r: SavedReplay): string => `${r.at}.${r.hash}`;
const verdictOf = (r: SavedReplay): "WIN" | "LOSE" | "DRAW" =>
  r.winner === 2 ? "DRAW" : r.winner === r.seat >> 1 ? "WIN" : "LOSE";
const leader = (r: SavedReplay): number => r.setup.slots[r.seat]!.machine;
const isFull = ({ save }: App): boolean => save.replays.filter((x) => x.kept).length >= KEPT;
const told = (at: Date, parts: Intl.DateTimeFormatOptions): string =>
  at.toLocaleString(SAYS.locale, parts);
const dayOf = (at: Date): string => told(at, { month: "numeric", day: "numeric" });
const timeOf = (at: Date): string =>
  told(at, { hour: "numeric", minute: "2-digit", hourCycle: "h23" });
const fileName = (at: number, kind = "", form = "json"): string =>
  `orvelka-${kind}${new Date(at).toISOString().slice(0, 16).replace(/[-:]/g, "").replace("T", "-")}.${form}`;

export const toReplay = (r: SavedReplay): Parameters<App["play"]>[0] => ({
  setup: r.setup,
  humans: [],
  levels: [],
  mode: "replay",
  replay: r,
});

export function retain(app: App, r: SavedReplay): string {
  const { save } = app;
  if (r.kept) return "";
  if (isFull(app)) return SAYS.full;
  r.kept = true;
  const own = save.replays.find((x) => replayId(x) === replayId(r));
  if (own) own.kept = true;
  else save.replays.unshift(r);
  app.keep();
  return "";
}

export const filmed = (app: App, r: SavedReplay): Row => ({
  id: "film",
  label: SAYS.film,
  ...(!playable(r) ? { off: SAYS.old } : app.studio.able ? {} : { off: SAYS.browser }),
  act: () => app.menu.open(film(app, r, fileName(r.at, "", "mp4"), billing(toReplay(r)))),
});

export const newest = ({ save }: App): string =>
  save.replays[0] ? replayId(save.replays[0]) : "file";

export const log = ({ logbook, desk, menu }: App): Row => {
  if (unread) return { id: "log", label: SAYS.reload, act: () => desk.reload() };
  return {
    id: "log",
    label: SAYS.log,
    value: () => (logbook.count ? many(logbook.count) : ""),
    ...(logbook.count ? {} : { off: logbook.blocked ? UNRECORDED : SAYS.none }),
    act: () =>
      void logbook.pages().then(
        (list) => {
          desk.download(fileName(Date.now(), "log-"), JSON.stringify(list));
          menu.say(SAVED, true);
        },
        () => {
          unread = true;
          menu.refresh();
          menu.say(SAYS.unread);
        },
      ),
  };
};

const columnsFor = (n: number, slim: boolean): number =>
  slim ? (n > 28 ? 10 : n > 10 ? 7 : 5) : n > 36 ? 15 : n > 20 ? 12 : Math.min(10, Math.max(7, n));

const signHtml = (sign: Icon, r: Row, on = false): string =>
  `<b data-id="${r.id}" aria-label="${r.label}"${on ? ' class="on"' : ""}${r.off ? ' aria-disabled="true"' : ""}><span class="flat">${icon(sign)}</span></b>`;
const toolHtml = (sign: Icon, r: Row): string => {
  const n = r.value?.();
  return `<b class="tool lean" data-id="${r.id}"${r.off ? ' aria-disabled="true"' : ""}><span class="flat">${icon(sign)}<b>${r.label}</b>${n ? `<i class="fig">${n}</i>` : ""}</span></b>`;
};

function tileHtml(r: SavedReplay, i: number, on: boolean, lights: number): string {
  const verdict = verdictOf(r);
  const at = new Date(r.at);
  const today = at.toDateString() === new Date().toDateString();
  return `<li class="tile${on ? " on" : ""}${playable(r) ? "" : " old"}" data-id="${replayId(r)}"${lights ? ` data-now="${lights}"` : ""} style="--i:${i};${tint(leader(r))}"><span class="cut">${portrait(leader(r), false)}</span><b class="name"><span class="flat">${today ? timeOf(at) : dayOf(at)}</span></b><b class="verdict ${verdict}"><span class="fig flat">${verdict}</span></b>${r.kept ? `<span class="kept flat">${icon("pin")}</span>` : ""}<span class="moves" data-on="more"><kbd data-key="more"></kbd>${icon("pin")}</span></li>`;
}

const slotHtml = (o: Billed, column: number, foe: boolean): string =>
  `<div class="slot lean ${foe ? "foe" : "own"}" style="--at:${column};${tint(o.machine)}"><span class="cut">${cameo(o.machine, foe)}</span><header>${o.chip ? `<b class="chip"><span class="fig flat">${o.chip}</span></b>` : ""}${o.user ? `<b class="user">${labelHtml(o.user)}</b>` : ""}</header>${plateHtml(o.machine)}${sealHtml(o.burst)}</div>`;

function boutHtml(r: SavedReplay, dock: string): string {
  const sides = billing(toReplay(r));
  const n = sides[0].length;
  const middle = playable(r)
    ? `<div class="versus" data-now="${replayId(r)}"><b class="fig">${verdictOf(r)}</b><i class="fig">${clock(r.frames)}</i></div>`
    : `<p class="worn lean"><b class="flat">${icon("warn")}${SAYS.old}</b></p>`;
  return `<div class="crews${playable(r) ? "" : " old"}" style="--n:${n}"><i class="half own lean"></i><i class="half foe lean"></i>${sides
    .map((side, k) => side.map((o, i) => slotHtml(o, k * (n + 1) + i + 1, k > 0)).join(""))
    .join(middle)}${dock}</div>`;
}

function siteHtml(r: SavedReplay): string {
  const at = new Date(r.at);
  return `<div class="site"><i class="fig">${dayOf(at)} ${timeOf(at)}</i><b>${stageName(r.setup.stage)}</b>${viewHtml(r.setup.stage)}</div>`;
}

export function replays(app: App): Page {
  const { save, menu, desk } = app;
  let at = "";
  let lit = "";
  let lights = 0;
  const seek = (id: string): SavedReplay | undefined =>
    save.replays.find((r) => replayId(r) === id);
  const chosen = (): SavedReplay | undefined => seek(at) ?? save.replays[0];

  const read = (text: string): void => {
    let raw: unknown = null;
    try {
      raw = JSON.parse(text);
    } catch {
      raw = null;
    }
    const r = replayOf(raw);
    const same = r && seek(replayId(r));
    const why = !r ? SAYS.alien : !playable(r) ? SAYS.old : !same && isFull(app) ? SAYS.full : "";
    if (!r || why) {
      app.blip("no");
      return menu.say(why);
    }
    if (!same) save.replays = trim([{ ...r, kept: true }, ...save.replays]);
    app.keep();
    app.blip("ok");
    lit = replayId(r);
    lights++;
    menu.to("replays", lit);
  };
  const file: Row = {
    id: "file",
    label: SAYS.file,
    act: () => {
      if (desk.gesture()) return desk.pickFile(read);
      app.blip("no");
      menu.say(SAYS.hand);
    },
  };
  const toggle = (r: SavedReplay): void => {
    if (r.kept) {
      r.kept = false;
      app.keep();
      return menu.refresh();
    }
    const full = retain(app, r);
    menu.refresh();
    if (!full) return;
    app.blip("no");
    menu.say(full);
  };

  return {
    id: "replays",
    make: () => {
      const { logbook } = app;
      const tools: readonly (readonly [Icon, Row])[] = [
        ["load", file],
        ...(logbook.count || logbook.blocked ? ([["out", log(app)]] as const) : []),
      ];
      const head = (site = ""): string =>
        `<header class="bar">${titleHtml(SAYS.title)}${tools.map(([sign, row]) => toolHtml(sign, row)).join("")}${site}</header>`;
      const live = (): string => `${logbook.count} ${desk.slim} ${desk.tall}`;
      const aside = tools.map(([, row]) => row);
      const now = chosen();
      if (!now)
        return {
          title: SAYS.title,
          rows: aside,
          lines: () => [aside.map((row) => row.id)],
          enter: () => app.pose("home"),
          live,
          view: {
            name: "setup replays empty",
            html: () => `${head()}<p class="lack lean"><b class="flat">${SAYS.none}</b></p>`,
          },
        };

      const cols = columnsFor(save.replays.length, desk.slim);
      const tight = desk.slim && !desk.tall && cols > 7;
      const lines = Array.from({ length: Math.ceil(save.replays.length / cols) }, (_, y) =>
        save.replays.slice(y * cols, (y + 1) * cols).map(replayId),
      );
      const recent = save.replays.filter((r) => !r.kept);
      const tiles = save.replays.map((r): Row => {
        const id = replayId(r);
        return {
          id,
          label: `${verdictOf(r)} ${nameOf(leader(r))}`,
          tone: r !== now ? "ok" : playable(r) ? "go" : "no",
          focus: (byKeys) => {
            if (!byKeys || at === id) return;
            at = id;
            menu.refresh();
          },
          act: () => {
            if (r === now && playable(r)) return app.play(toReplay(r));
            at = id;
            menu.refresh();
          },
          more: () => ({ text: r.kept ? SAYS.free : SAYS.keep, act: () => toggle(r) }),
        };
      });
      const ways = { up: replayId(now), down: "see" };
      const acts: readonly (readonly [Icon, Row])[] = [
        ["film", { ...filmed(app, now), ways }],
        [
          "pin",
          {
            id: "keep",
            label: now.kept ? SAYS.free : SAYS.keep,
            ways,
            act: () => toggle(now),
          },
        ],
        [
          "out",
          {
            id: "write",
            label: SAYS.write,
            ways,
            act: () => {
              desk.download(fileName(now.at), JSON.stringify({ ...now, kept: true }));
              menu.say(SAVED, true);
            },
          },
        ],
        [
          "drop",
          {
            id: "drop",
            label: SAYS.drop,
            sure: SAYS.gone,
            ways,
            act: () => {
              const i = save.replays.indexOf(now);
              save.replays = save.replays.filter((x) => x !== now);
              app.keep();
              const near = save.replays[Math.min(i, save.replays.length - 1)];
              at = near ? replayId(near) : "file";
              menu.refresh(at);
            },
          },
        ],
      ];
      const see: Row = {
        id: "see",
        label: SAYS.see,
        go: true,
        ...(playable(now) ? {} : { off: SAYS.old }),
        act: () => app.play(toReplay(now)),
      };
      const shown = (): SavedReplay => seek(menu.row!.id) ?? now;
      const dockHtml = (r: SavedReplay): string => {
        const { id } = menu.row!;
        const told = acts.find(([, row]) => row.id === id)?.[1];
        const armed = menu.armed && told?.sure;
        const left = RECENT - recent.indexOf(r);
        return `<div class="helm lean">${r.kept ? "" : `<p class="flat">${icon("clock")}<b>${SAYS.left(Math.max(1, left))}</b></p>`}<nav>${acts
          .map(([sign, row]) => signHtml(sign, row, sign === "pin" && r.kept))
          .join(
            "",
          )}${told ? `<em>${armed ? icon("warn") : ""}${labelHtml(armed || told.label)}</em>` : ""}</nav></div><div class="go lean" data-id="see"${see.off ? ' aria-disabled="true"' : ""}>${labelHtml(see.label)}</div>`;
      };
      return {
        title: SAYS.title,
        rows: [...tiles, ...acts.map(([, row]) => row), see, ...aside],
        first: replayId(now),
        enter: () => app.pose("setup"),
        live,
        lines: () => [
          aside.map((row) => row.id),
          ...lines,
          acts.map(([, row]) => row.id),
          [see.id],
        ],
        back: () => {
          if (seek(menu.row!.id)) menu.pop();
          else menu.refresh(replayId(now));
        },
        ...(see.off
          ? {}
          : {
              start: () => {
                const r = shown();
                if (playable(r)) app.play(toReplay(r));
              },
            }),
        view: {
          name: `setup replays r${Math.min(3, lines.length)}${tight ? " tight" : ""}`,
          solid: true,
          html: () => {
            const r = shown();
            return `${head(siteHtml(r))}
<ol class="roster lean" style="--cols:${cols};--rows:${lines.length}">${save.replays
              .map((x, i) => tileHtml(x, i, x === now, replayId(x) === lit ? lights : 0))
              .join("")}</ol>
${boutHtml(r, dockHtml(r))}`;
          },
        },
      };
    },
  };
}
