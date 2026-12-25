import { ACTIONS, SHORT, isPad, type DeviceId } from "#/controls/index.ts";
import { esc } from "#/html.ts";
import type { Page } from "#/menu/index.ts";
import { ANY } from "#/net/index.ts";
import { sortie } from "#/sortie/index.ts";
import { Bout, type Beat } from "#/training/index.ts";
import { words } from "#/words.ts";
import { keyOf, type App } from "./app.ts";
import { beatsHtml } from "./beats.ts";
import { titleHtml } from "./names.ts";
import { binds, diagram, tabsHtml } from "./settings.ts";
import "./guide.css";

const SAYS = words(
  {
    title: "遊び方",
    tabs: { keys: "操作", screen: "画面" },
    keys: "キーを替える",
    buttons: "ボタンを替える",
    dash: "ブーストダッシュ",
    hop: "慣性ジャンプ",
    step: "ステップ",
    guard: "盾",
    ukemi: "受け身",
    charge: "溜め撃ち",
    burst: "覚醒技",
    morph: "変形",
    forward: "相方を前へ",
    back: "相方を後ろへ",
    focus: "相方も同じ敵へ",
    free: "相方を自由に",
    dashing: "ダッシュ中",
    blown: "吹き飛び中",
    roused: "覚醒中",
    cpu: "CPUのとき",
  },
  {
    title: "HOW TO PLAY",
    tabs: { keys: "Controls", screen: "Screen" },
    keys: "Change keys",
    buttons: "Change buttons",
    dash: "Boost dash",
    hop: "Momentum jump",
    step: "Step",
    guard: "Shield",
    ukemi: "Air recovery",
    charge: "Charged shot",
    burst: "Burst attack",
    morph: "Flight form",
    forward: "Partner forward",
    back: "Partner back",
    focus: "Partner on my target",
    free: "Partner at will",
    dashing: "Dashing",
    blown: "Blown away",
    roused: "In burst",
    cpu: "If CPU",
  },
);
const MOVES: readonly (readonly [string, readonly Beat[]])[] = [
  [SAYS.dash, [{ stick: "any", keys: ["jump"], how: "twice" }]],
  [SAYS.hop, [{ when: SAYS.dashing, stick: "off", keys: ["jump"] }]],
  [SAYS.step, [{ stick: "any", how: "twice" }]],
  [SAYS.guard, [{ stick: "guard" }]],
  [SAYS.ukemi, [{ when: SAYS.blown, keys: ["jump"] }]],
  [SAYS.charge, [{ keys: ["shot"], hold: 1 }]],
  [SAYS.burst, [{ when: SAYS.roused, keys: ["burst"] }]],
  [
    SAYS.morph,
    [
      { keys: ["jump"], hold: 1 },
      { stick: "any", how: "twice" },
    ],
  ],
  [SAYS.forward, [{ when: SAYS.cpu, stick: "fore", keys: ["order"] }]],
  [SAYS.back, [{ when: SAYS.cpu, stick: "back", keys: ["order"] }]],
  [SAYS.focus, [{ when: SAYS.cpu, keys: ["order"] }]],
  [SAYS.free, [{ when: SAYS.cpu, stick: "side", keys: ["order"] }]],
];
const TABS = ["keys", "screen"] as const;
type Tab = (typeof TABS)[number];
const CREW = { me: 0, mate: 1, foeA: 7, foeB: 4 };

function bout({ form }: App): Bout {
  const seated = Object.fromEntries(Object.entries(form).filter(([, v]) => v !== ANY));
  const cast = { ...form, ...CREW, ...seated, lots: false };
  const { setup, levels } = sortie("tag", cast, { seed: 7 });
  return new Bout(setup, levels);
}

const changing = (id: DeviceId): string => (isPad(id) ? SAYS.buttons : SAYS.keys);
const row = (name: string, keys: string): string =>
  `<li><b class="flat">${esc(name)}</b>${keys}</li>`;
const keysHtml = (app: App, id: DeviceId): string =>
  `${
    diagram(app, id, null) ||
    `<ul class="diagram roll lean">${ACTIONS.map((a) =>
      row(SHORT[a], `<kbd>${esc(app.devices.label(id, a))}</kbd>`),
    ).join("")}</ul>`
  }<ul class="moves lean">${MOVES.map(([name, goal]) =>
    row(name, beatsHtml(keyOf(app), goal)),
  ).join("")}</ul><p class="lean" data-id="change"><b class="flat">${esc(changing(id))}</b></p>`;

export const guide = (app: App): Page => {
  let tab: Tab = "keys";
  let shown: Bout | null = null;
  const perform = (): void => {
    if (tab !== "screen" || app.menu.path.includes("pause")) return;
    shown ??= bout(app);
    app.stand(shown.world.setup.stage);
    app.perform(shown);
  };
  const turn = (to: Tab): void => {
    if (tab === to) return;
    tab = to;
    perform();
    app.menu.refresh(`tab:${to}`);
  };
  return {
    id: "guide",
    make: () => {
      const { devices, menu } = app;
      const id = devices.last() ?? "keysA";
      const keys = tab === "keys";
      const change = (): void => menu.open(binds(app, id));
      return {
        title: SAYS.title,
        rows: [
          ...TABS.map((k) => ({
            id: `tab:${k}`,
            label: SAYS.tabs[k],
            focus: (byKeys: boolean) => byKeys && turn(k),
            act: () => turn(k),
          })),
          ...(keys ? [{ id: "change", label: changing(id), act: change }] : []),
        ],
        first: `tab:${tab}`,
        lines: () => [TABS.map((k) => `tab:${k}`), ...(keys ? [["change"]] : [])],
        enter: () => {
          app.pose("home");
          perform();
        },
        live: () => `${devices.last()}${devices.padName("pad0")}${devices.padName("pad1")}`,
        view: {
          name: "guide",
          hud: !keys,
          html: () =>
            `${keys ? `<i class="wall"></i>${keysHtml(app, id)}` : ""}<header class="lean">${titleHtml(SAYS.title)}${tabsHtml(
              TABS.map((k) => [k, SAYS.tabs[k]]),
              tab,
            )}</header>`,
        },
      };
    },
  };
};
