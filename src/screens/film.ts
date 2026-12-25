import { tintOf, viewOf } from "#/faces/index.ts";
import { esc } from "#/html.ts";
import { icon } from "#/lettering/index.ts";
import { rowHtml, type Page, type Row } from "#/menu/index.ts";
import { clock } from "#/records/index.ts";
import type { SavedReplay } from "#/replay/index.ts";
import { words } from "#/words.ts";
import { SAVED, type App } from "./app.ts";
import type { Billed, billing } from "./billing.ts";
import { EditionGone } from "./filming.ts";
import { cameo, machineName, strips, titleHtml, userHtml } from "./names.ts";
import "./film.css";

const SAYS = words(
  {
    title: "動画の視点",
    auto: "おまかせ",
    stop: "録画をやめる",
    lose: "録った分を捨てる",
    failed: "録れなかった",
    reload: "ページを読み直す",
  },
  {
    title: "VIDEO ANGLE",
    auto: "AUTO",
    stop: "Stop recording",
    lose: "Discards the recording",
    failed: "Couldn't record the video",
    reload: "Reload page",
  },
);

interface Angle {
  id: string;
  seat: number | null;
  name: string;
  picture: string;
  tint: string;
  tag: string;
}

const angleOf = (o: Billed, foe: boolean): Angle => ({
  id: `view:${o.slot}`,
  seat: o.slot,
  name: machineName(o.machine),
  picture: cameo(o.machine, foe),
  tint: `--tint:${tintOf(o.machine)}`,
  tag: `<header class="${foe ? "foe" : "own"}">${o.user ? userHtml(o.user) : `<b class="chip"><span class="flat fig">${o.chip}</span></b>`}</header>`,
});

export function film(
  app: App,
  r: SavedReplay,
  name: string,
  [own, foes]: ReturnType<typeof billing>,
): Page {
  const { studio, menu, desk, save } = app;
  const angles: readonly Angle[] = [
    ...own.map((o) => angleOf(o, false)),
    ...foes.map((o) => angleOf(o, true)),
    {
      id: "view:auto",
      seat: null,
      name: SAYS.auto,
      picture: `<img class="flat view" src="${viewOf(r.setup.stage)}" alt="" decoding="sync">`,
      tint: "",
      tag: "",
    },
  ];
  let at = angles[0]!;
  let made: { by: Angle; film: Blob } | null = null;
  let gone = false;

  const done = (): number => Math.floor(studio.part * 100);
  const left = (): string => (studio.left < Infinity ? clock(studio.left * 60) : "");
  const keep = (film: Blob): void => {
    desk.download(name, film);
    menu.say(SAVED, true);
  };
  const shoot = async (by: Angle): Promise<void> => {
    if (made?.by === by) return keep(made.film);
    at = by;
    made = null;
    try {
      const taken = await studio.start({ replay: r, seat: by.seat, settings: save.settings });
      if (!taken) return;
      made = { by, film: taken };
      app.blip("ready");
      keep(taken);
    } catch (e) {
      console.warn(e);
      gone = e instanceof EditionGone;
      app.blip("no");
      menu.refresh(gone ? "reload" : by.id);
      menu.say(SAYS.failed);
    }
  };
  const live = (): string => (studio.busy ? `${done()} ${left()}` : "");
  const reload: Row = { id: "reload", label: SAYS.reload, act: () => desk.reload() };
  const stop: Row = { id: "stop", label: SAYS.stop, sure: SAYS.lose, act: () => studio.stop() };

  return {
    id: "film",
    make: () =>
      studio.busy
        ? {
            title: SAYS.title,
            rows: [stop],
            back: null,
            live,
            view: {
              name: "reel",
              solid: true,
              html: () =>
                `<div class="frame lean" style="${at.tint}"><span class="cut">${at.picture}</span></div><div class="desk lean"><b class="fig flat">${done()}<small>%</small></b><i class="bar" style="--v:${done()}%"></i><p class="fig flat">${left()}</p><ul class="list">${rowHtml(stop, menu)}</ul></div>`,
            },
          }
        : {
            title: SAYS.title,
            rows: [
              ...(gone ? [reload] : []),
              ...angles.map((v) => ({ id: v.id, label: v.name, act: () => void shoot(v) })),
            ],
            first: at.id,
            live,
            lines: () => [
              ...(gone ? [[reload.id]] : []),
              ...strips(
                app,
                angles.map((v) => v.id),
              ),
            ],
            view: {
              name: "strips film",
              solid: true,
              html: () =>
                `<ol class="lean">${angles
                  .map(
                    (v) =>
                      `<li data-id="${v.id}" style="${v.tint}"><span class="cut">${v.picture}</span><footer>${v.tag}<b class="big flat">${esc(v.name)}</b>${made?.by === v ? icon("done") : ""}</footer></li>`,
                  )
                  .join(
                    "",
                  )}</ol>${titleHtml(SAYS.title)}${gone ? `<ul class="list lean">${rowHtml(reload, menu)}</ul>` : ""}`,
            },
          },
  };
}
