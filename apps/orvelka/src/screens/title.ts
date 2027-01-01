import { icon } from "#/lettering/index.ts";
import type { Page } from "#/menu/index.ts";
import { words } from "#/words.ts";
import type { App } from "./app.ts";
import "./title.css";

const SAYS = words(
  { press: "キーかボタンを押す", need: "キーボードかパッドが要る" },
  { press: "Press any button", need: "Needs a keyboard or controller" },
);

export const title = (app: App): Page => ({
  id: "title",
  make: () => ({
    title: "ORVELKA",
    rows: [],
    back: null,
    enter: () => app.pose("title"),
    view: {
      name: "title",
      html: () =>
        `<header class="lean"><h1 class="fig"><span class="flat">ORVELKA</span></h1><p><b class="flat">${SAYS.press}</b></p></header><p class="need">${icon("pad")}<span>${SAYS.need}</span></p>`,
    },
  }),
});
