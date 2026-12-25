import type { Page, Panel } from "#/menu/index.ts";
import type { SavedReplay } from "#/replay/index.ts";
import { MACHINES } from "#/tuning/index.ts";
import { SAVED, minutes, type App } from "./app.ts";

export function film(app: App, r: SavedReplay, name: string, sheet: () => Panel): Page {
  const { studio, menu, desk, save } = app;
  const { slots } = r.setup;
  const seats: (number | null)[] = [...slots.flatMap((s, i) => (s ? [i] : [])), null];
  const from = seats.indexOf(r.seat);
  const views = [...seats.slice(from), ...seats.slice(0, from)];
  let seat: number | null = r.seat;
  let made: { seat: number | null; film: Blob } | null = null;

  const view = (): string =>
    seat === null
      ? "おまかせ"
      : `${seat === r.seat ? "自分" : seat >> 1 === r.seat >> 1 ? "相方" : "敵"}　${MACHINES[slots[seat]!.machine]!.kana}`;
  const done = (): number => Math.floor(studio.part * 100);
  const left = (): string => (studio.left < Infinity ? `あと${minutes(studio.left * 60)}` : "");
  const keep = (film: Blob): void => {
    desk.download(name, film);
    menu.say(SAVED, true);
  };
  const shoot = async (): Promise<void> => {
    if (made?.seat === seat) return keep(made.film);
    made = null;
    try {
      const taken = await studio.start({ replay: r, seat, settings: save.settings });
      if (!taken) return;
      made = { seat, film: taken };
      app.blip("ready");
      keep(taken);
    } catch (e) {
      console.warn(e);
      app.blip("no");
      menu.say(`録れなかった　${e instanceof Error ? e.message : String(e)}`);
    }
  };

  return {
    id: "film",
    make: () => ({
      title: "ドウガ",
      fine: true,
      live: () => (studio.busy ? `${done()}${left()}` : ""),
      ...(studio.busy
        ? {
            back: null,
            body: `<p class="reel"><b class="draft">${done()}%</b><span>${left()}</span><i style="--v:${done()}%"></i></p>`,
            rows: [
              {
                id: "stop",
                label: "録画をやめる",
                sure: "録った分を捨てる",
                act: () => studio.stop(),
              },
            ],
          }
        : {
            panel: sheet,
            rows: [
              { id: "shoot", label: "保存する", act: () => void shoot() },
              {
                id: "view",
                label: "視点",
                value: view,
                change: (d: 1 | -1) => {
                  seat = views.at((views.indexOf(seat) + d) % views.length)!;
                  if (seat !== null) app.show(slots[seat]!.machine);
                },
              },
            ],
          }),
    }),
  };
}
