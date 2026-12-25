import { DEVICES } from "#/controls/index.ts";
import { esc } from "#/html.ts";
import { icon } from "#/lettering/index.ts";
import { rowHtml, type Page, type Row } from "#/menu/index.ts";
import { CODE_LENGTH, CODE_LETTERS, codeFromHash, isCode, newCode } from "#/net/index.ts";
import { DELAYS } from "#/save/index.ts";
import { hand } from "#/sortie/index.ts";
import { tongue, words } from "#/words.ts";
import type { App } from "./app.ts";
import { labelHtml, nameplateHtml, titleHtml } from "./names.ts";
import "./online.css";

const SAYS = words(
  {
    title: "オンライン",
    join: "入る",
    back: "戻る",
    make: "部屋を作る",
    size: `${CODE_LENGTH}文字`,
    name: "名前",
    guest: "ゲスト",
    hands: "人数",
    delay: "入力の遅れ",
    auto: "自動",
    unplugged: "未接続",
    seen: "相手に IP アドレスが見える",
  },
  {
    title: "ONLINE",
    join: "JOIN",
    back: "REJOIN",
    make: "CREATE ROOM",
    size: `${CODE_LENGTH} letters`,
    name: "Name",
    guest: "GUEST",
    hands: "Players",
    delay: "Input delay",
    auto: "AUTO",
    unplugged: "not connected",
    seen: "Other players can see your IP address",
  },
);

const NAME_LENGTH = 8;
const KANA =
  "アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワヲンガギグゲゴザジズゼゾダヂヅデドバビブベボパピプペポァィゥェォッャュョヴー";
const LATIN = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
const NAME_LETTERS = tongue === "ja" ? `${KANA}${LATIN}` : `${LATIN}${KANA}`;
const figure = (text: string): string => `<b class="fig flat">${text}</b>`;

export const codeHtml = (code: string, caret = -1): string =>
  Array.from({ length: CODE_LENGTH }, (_, i) => {
    const letter = code[i] ?? "";
    return `<li class="${[letter && "full", i === caret && "on"].filter(Boolean).join(" ")}"><b class="fig flat">${letter}</b></li>`;
  }).join("");

export function online(app: App, invited = ""): Page {
  const { menu } = app;
  const own = app.save.online;
  let code = invited || app.lastRoom;
  const join = (): void => (code === app.lastRoom ? app.returnRoom() : app.enterRoom(code, false));
  return {
    id: "online",
    make: () => {
      const two = own.hands === 2;
      const ready = isCode(code);
      const dial: Row = {
        id: "code",
        label: SAYS.join,
        act: join,
        entry: {
          at: () => code,
          size: CODE_LENGTH,
          letters: CODE_LETTERS,
          set: (v) => (code = v),
          read: (text) => codeFromHash(text.slice(text.indexOf("#"))) ?? text,
        },
        ...(ready ? {} : { off: SAYS.size }),
      };
      const enter: Row[] = ready
        ? [
            {
              id: "join",
              label: code === app.lastRoom ? SAYS.back : SAYS.join,
              go: true,
              act: join,
            },
          ]
        : [];
      const make: Row = {
        id: "make",
        label: SAYS.make,
        act: () => app.enterRoom((code = newCode()), true),
      };
      const name: Row = {
        id: "name",
        label: SAYS.name,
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
      };
      const lists: Row[] = [
        {
          id: "hands",
          label: SAYS.hands,
          pick: {
            at: () => own.hands - 1,
            set: (n) => {
              own.hands = n ? 2 : 1;
              app.keep();
            },
            of: 2,
            faces: ["1P", "2P"].map(figure),
          },
        },
        ...(two ? (["devA", "devB"] as const) : []).map((k, i): Row => {
          const id = DEVICES[app.form[k]]!;
          return {
            id: k,
            label: `${i + 1}P`,
            value: () =>
              `${app.devices.called(id)}${app.devices.ready(id) ? "" : ` ${SAYS.unplugged}`}`,
            change: (d) => {
              hand(app.form, k, (app.form[k] + d + DEVICES.length) % DEVICES.length);
              app.keep();
            },
          };
        }),
        {
          id: "delay",
          label: SAYS.delay,
          pick: {
            at: () => own.delay,
            set: (n) => {
              own.delay = n;
              app.keep();
            },
            of: DELAYS + 1,
            faces: [
              labelHtml(SAYS.auto),
              ...Array.from({ length: DELAYS }, (_, i) => figure(`${i + 1}F`)),
            ],
          },
        },
      ];
      const rows = [dial, ...enter, make, name, ...lists];
      const { me } = app.form;
      return {
        title: SAYS.title,
        rows,
        first: enter[0]?.id ?? "make",
        lines: () => [
          ["code", ...enter.map((r) => r.id)],
          ...rows.slice(1 + enter.length).map((r) => [r.id]),
        ],
        enter: () => {
          app.pose("home");
          app.show(me);
        },
        live: () => DEVICES.map((d) => app.devices.ready(d)).join(),
        view: {
          name: "online",
          html: () => {
            const writing = menu.typing && menu.row?.id;
            const caret = writing === "code" ? menu.typing!.caret : -1;
            const field =
              writing === "name"
                ? `<input class="field" aria-label="${SAYS.name}" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="done">`
                : `<b class="field flat${own.name ? "" : " none"}">${esc(own.name || SAYS.guest)}</b>`;
            return `<i class="wall lean" data-edge></i>${titleHtml(SAYS.title)}
<div class="desk lean"><div class="dial"><ol class="code" data-id="code">${codeHtml(code, caret)}</ol><b class="join"${enter.length ? ' data-id="join"' : ' aria-disabled="true"'}>${labelHtml(enter[0]?.label ?? SAYS.join)}</b></div>
<b class="make" data-id="make"><span class="flat">${icon("plus")}${make.label}</span></b>
<ul class="list"><li data-id="name">${labelHtml(name.label)}<span class="control">${field}</span></li>${lists.map((r) => rowHtml(r, menu)).join("")}</ul>
<p class="seen flat">${icon("eye")}<b>${SAYS.seen}</b></p></div>${nameplateHtml(me)}`;
          },
        },
      };
    },
  };
}
