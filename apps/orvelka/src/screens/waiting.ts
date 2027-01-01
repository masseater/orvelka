import { esc } from "#/html.ts";
import { icon, type Icon } from "#/lettering/index.ts";
import { rowHtml, type Row, type Spec } from "#/menu/index.ts";
import { antenna, type Party, type Trouble } from "#/online/index.ts";
import { words } from "#/words.ts";
import type { App } from "./app.ts";
import { titleHtml } from "./names.ts";
import { codeHtml } from "./online.ts";

const SAYS = words(
  {
    title: "オンライン",
    seeking: "部屋を探している",
    reaching: "つないでいる",
    opening: "開くのを待っている",
    failed: "通信を始められない",
    full: "部屋が満員",
    version: "バージョンが部屋の人と違う",
    reload: "ページを読み直す",
    again: "もう一度入る",
    open: "この番号で部屋を作る",
    cancel: "やめる",
    cause: {
      nobody: "この番号の部屋は開いていない",
      relay: "中継サーバーにつながらない",
      own: "この PC の回線が、通信を通さない",
      far: "相手の回線が、通信を通さない",
      direct: "相手とつながらない",
    },
    cures: {
      shield: "VPN を切る",
      swap: "別の回線に替える",
      link: "両方の回線で IPv6 を使う",
      invite: "3人目を招く",
    },
  },
  {
    title: "ONLINE",
    seeking: "Searching",
    reaching: "Connecting",
    opening: "Waiting for the room to open",
    failed: "Couldn't start online play",
    full: "The room is full",
    version: "Your version differs from the room's",
    reload: "Reload page",
    again: "Try again",
    open: "Create a room with this code",
    cancel: "Cancel",
    cause: {
      nobody: "No open room has this code",
      relay: "Can't reach the relay servers",
      own: "Your network blocks the connection",
      far: "Their network blocks the connection",
      direct: "Can't connect to them",
    },
    cures: {
      shield: "Turn off your VPN",
      swap: "Switch networks",
      link: "Use IPv6 on both networks",
      invite: "Invite a third player",
    },
  },
);

const CURES = Object.keys(SAYS.cures) as (keyof typeof SAYS.cures)[];
const curesOf = (trouble: Trouble): typeof CURES =>
  trouble === "nobody" ? [] : trouble === "relay" ? ["swap"] : CURES;
const said = (sign: Icon, text: string): string => `${icon(sign)}<b>${esc(text)}</b>`;

export const noticeHtml = (text: string, cures: readonly string[] = []): string =>
  `<div class="notice"><p>${said("warn", text)}</p>${cures.length ? `<ul>${cures.map((c) => `<li>${c}</li>`).join("")}</ul>` : ""}</div>`;
export const troubleHtml = (trouble: Trouble, cures = curesOf(trouble)): string =>
  noticeHtml(
    SAYS.cause[trouble],
    cures.map((c) => said(c, SAYS.cures[c])),
  );

export function waiting(app: App, party: Party, invite: Row): Spec {
  const { stage, trouble, room, code, foundSomeone } = party;
  const cure = (label: string, act: () => void): Row => ({ id: "cure", label, act });
  const reload = cure(SAYS.reload, () => app.desk.reload());
  const seek = (): [string, Row[]] => {
    const what =
      stage === "reaching" || foundSomeone
        ? SAYS.reaching
        : trouble === "nobody"
          ? SAYS.opening
          : SAYS.seeking;
    return [
      `<p class="seek">${antenna(0)}<b class="big">${what}</b></p>${
        trouble
          ? troubleHtml(
              trouble,
              curesOf(trouble).filter((c) => c !== "invite"),
            )
          : ""
      }`,
      !trouble || trouble === "relay"
        ? []
        : [
            trouble === "nobody"
              ? cure(SAYS.open, () => party.openRoomHere())
              : { ...invite, id: "invite", label: SAYS.cures.invite },
          ],
    ];
  };
  const refused = (): [string, Row[]] => {
    if (room!.refused !== "full") return [noticeHtml(SAYS.version), [reload]];
    const again = cure(SAYS.again, () => {
      app.leaveRoom();
      app.enterRoom(code, false);
    });
    return [noticeHtml(SAYS.full), [again]];
  };
  const [told, cures] =
    stage === "failed"
      ? [noticeHtml(SAYS.failed), [reload]]
      : stage === "refused"
        ? refused()
        : seek();
  const rows: Row[] = [...cures, { id: "cancel", label: SAYS.cancel, act: () => app.leaveRoom() }];
  return {
    title: SAYS.title,
    rows,
    first: "cancel",
    view: {
      name: "online seeking",
      html: () =>
        `<i class="wall lean" data-edge></i>${titleHtml(SAYS.title)}<div class="desk lean"><ol class="code">${codeHtml(code)}</ol><div class="told flat">${told}</div><ul class="list">${rows.map((r) => rowHtml(r, app.menu)).join("")}</ul></div>`,
    },
  };
}
