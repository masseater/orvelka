import type { Page } from "#/menu/index.ts";
import type { App } from "./app.ts";
import { guidePages } from "./guide-pages.ts";

export const guide = (app: App): Page => ({
  id: "guide",
  make: () => {
    const { devices } = app;
    const id = devices.last() ?? "keysA";
    const pages = guidePages((a) => devices.label(id, a), devices.lastKind);
    return {
      title: "アソビカタ",
      kind: "wide",
      fine: true,
      enter: () => app.pose("home"),
      live: () => `${devices.last()}${ids(app)}`,
      rows: pages.map((p, i) => ({
        id: String(i),
        label: p.name,
        panel: () => ({ kind: "page", html: `<h2>${p.name}</h2>${p.html}` }),
      })),
    };
  },
});

const ids = (app: App): string => app.devices.padName("pad0") + app.devices.padName("pad1");
