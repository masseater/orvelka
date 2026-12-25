import { TUNES, type Tune } from "#/audio/index.ts";
import {
  ACTIONS,
  ACTION_NAME,
  DEVICES,
  DEVICE_NAME,
  SAMPLE,
  assign,
  defaultBindings,
  isPad,
  keyboardSvg,
  padSvg,
  type Action,
  type DeviceId,
  type Refusal,
} from "#/controls/index.ts";
import { viewOf } from "#/faces/index.ts";
import { esc } from "#/html.ts";
import { SIDES, lettered } from "#/lettering/index.ts";
import { listHtml, rowHtml, type Page, type Row } from "#/menu/index.ts";
import { ANY } from "#/net/index.ts";
import { QUALITIES, REACHES, SCALES, SIZES, freshSettings, type Settings } from "#/save/index.ts";
import { TONGUES, choose, tongue, words } from "#/words.ts";
import type { App } from "./app.ts";
import { figure, machineName } from "./names.ts";
import "./settings.css";

const SAYS = words(
  {
    title: "設定",
    tabs: {
      video: "映像",
      sound: "音",
      hands: "操作",
      looks: "表示",
      tongue: "言語",
      data: "データ",
    },
    quality: "画質",
    grades: ["低", "中", "高"],
    scale: "解像度",
    auto: "自動",
    full: "全画面",
    gesture: "Enter かクリックで切り替える",
    measure: "性能を計る",
    sfx: "効果音",
    music: "音楽",
    tune: "戦闘の曲",
    byStage: "ステージごと",
    alerts: "攻撃の警告音",
    rumble: "振動",
    size: "文字の大きさ",
    sides: "敵味方の色",
    shake: "揺れ",
    flash: "光の強さ",
    reach: "カメラの距離",
    reaches: ["近い", "標準", "遠い"],
    superCam: "覚醒技のカメラ",
    tongue: "言語",
    wipe: "全て消す",
    wiped: "設定もリプレイも対戦ログも消える。元に戻せない",
    reset: "初めの設定に戻す",
    layout: "初めの配置に戻す",
    unplugged: "つないでボタンを押す",
    lost: "パッドの接続が切れた",
    barred: "ブラウザが使うキー",
  },
  {
    title: "SETTINGS",
    tabs: {
      video: "VIDEO",
      sound: "SOUND",
      hands: "CONTROLS",
      looks: "DISPLAY",
      tongue: "LANGUAGE",
      data: "DATA",
    },
    quality: "Quality",
    grades: ["LOW", "MID", "HIGH"],
    scale: "Resolution",
    auto: "AUTO",
    full: "Full screen",
    gesture: "Press Enter or click to switch",
    measure: "Benchmark",
    sfx: "Effects",
    music: "Music",
    tune: "Battle track",
    byStage: "By stage",
    alerts: "Attack alerts",
    rumble: "Vibration",
    size: "Text size",
    sides: "Team colors",
    shake: "Shake",
    flash: "Flashes",
    reach: "Camera",
    reaches: ["NEAR", "NORMAL", "FAR"],
    superCam: "Burst attack camera",
    tongue: "Language",
    wipe: "Erase everything",
    wiped: "Erases settings, replays and battle logs. This can't be undone.",
    reset: "Restore defaults",
    layout: "Restore defaults",
    unplugged: "Connect and press a button",
    lost: "Controller disconnected",
    barred: "Used by the browser",
  },
);

type Tab = keyof typeof SAYS.tabs;
const TABS = Object.keys(SAYS.tabs) as Tab[];
const IN_BATTLE: readonly Tab[] = ["video", "sound", "hands", "looks"];
const OWNED: Partial<Record<Tab, readonly (keyof Settings)[]>> = {
  video: ["quality", "scale"],
  sound: ["sfx", "music", "tune", "alerts"],
  hands: ["rumble"],
  looks: ["size", "sides", "shake", "flash", "reach", "superCam", "fps"],
};

const fig = (text: string | number): string => `<b class="fig flat">${text}</b>`;
const say = (text: string): string => `<b class="flat">${esc(text)}</b>`;
const SWITCH = [fig("OFF"), fig("ON")];

export function settings(app: App): Page {
  const s = app.save.settings;
  let tab: Tab = "video";
  const keep = (): void => {
    app.suit();
    app.keep();
  };
  const choice = <K extends keyof Settings>(
    k: K,
    label: string,
    list: readonly Settings[K][],
    faces: readonly string[],
    then: () => void = () => undefined,
  ): Row => ({
    id: k,
    label,
    pick: {
      at: () => list.indexOf(s[k]),
      set: (n) => {
        s[k] = list[n]!;
        keep();
        then();
      },
      of: list.length,
      faces,
    },
  });
  const level = (k: "sfx" | "music" | "shake" | "rumble" | "flash", label: string): Row => ({
    id: k,
    label,
    gauge: {
      steps: 10,
      at: () => s[k],
      set: (v) => {
        s[k] = v;
        keep();
        if (k === "rumble") app.devices.shake(["pad0", "pad1"], SAMPLE);
      },
    },
  });
  const flip = (id: string, label: string, at: () => boolean, set: (on: boolean) => void): Row => ({
    id,
    label,
    pick: { at: () => Number(at()), set: (n) => set(n === 1), of: 2, faces: SWITCH },
  });
  const flag = (k: "alerts" | "superCam" | "fps", label: string): Row =>
    flip(
      k,
      label,
      () => s[k],
      (on) => {
        s[k] = on;
        keep();
      },
    );
  const tunes: readonly (Tune | "")[] = ["", ...(Object.keys(TUNES) as Tune[])];
  const rowsOf: Record<Tab, () => Row[]> = {
    video: () => [
      choice("quality", SAYS.quality, QUALITIES, SAYS.grades.map(say), () => app.regrade()),
      choice(
        "scale",
        SAYS.scale,
        SCALES,
        SCALES.map((v) =>
          v
            ? fig(Math.round(v * 100))
            : `<b class="flat">${SAYS.auto}${app.scale < 1 && !s.scale ? ` <i class="fig">${Math.round(app.scale * 100)}</i>` : ""}</b>`,
        ),
      ),
      ...(app.desk.canFull
        ? [
            flip(
              "full",
              SAYS.full,
              () => app.desk.full,
              (on) =>
                on && !app.desk.gesture() ? app.menu.say(SAYS.gesture) : app.desk.fullscreen(on),
            ),
          ]
        : []),
      ...(app.menu.path.includes("home")
        ? [{ id: "bench", label: SAYS.measure, act: () => app.measure() }]
        : []),
    ],
    sound: () => [
      level("sfx", SAYS.sfx),
      level("music", SAYS.music),
      {
        id: "tune",
        label: SAYS.tune,
        value: () => (s.tune ? TUNES[s.tune] : SAYS.byStage),
        change: (d) => {
          s.tune = tunes[(tunes.indexOf(s.tune) + d + tunes.length) % tunes.length]!;
          keep();
          app.sample();
        },
      },
      flag("alerts", SAYS.alerts),
    ],
    hands: () => [
      ...DEVICES.map((d) => ({
        id: d,
        label: DEVICE_NAME[d],
        value: () => (isPad(d) ? app.devices.padName(d) : ""),
        act: () => app.menu.open(binds(app, d)),
      })),
      ...(app.devices.shakes ? [level("rumble", SAYS.rumble)] : []),
    ],
    looks: () => [
      choice(
        "size",
        SAYS.size,
        SIZES,
        SIZES.map((v) => fig(Math.round(v * 100))),
      ),
      choice(
        "sides",
        SAYS.sides,
        [...SIDES.keys()],
        SIDES.map(
          ([own, foe]) => `<i class="pair" style="--own:${own};--foe:${foe}"><i></i><i></i></i>`,
        ),
      ),
      level("shake", SAYS.shake),
      level("flash", SAYS.flash),
      choice("reach", SAYS.reach, REACHES, SAYS.reaches.map(say)),
      flag("superCam", SAYS.superCam),
      flag("fps", "fps"),
    ],
    tongue: () => [
      {
        id: "words",
        label: SAYS.tongue,
        pick: {
          at: () => TONGUES.findIndex(([k]) => k === tongue),
          set: (n) => {
            choose(TONGUES[n]![0]);
            app.desk.reload();
          },
          of: TONGUES.length,
          faces: TONGUES.map(([, name]) => say(name)),
        },
      },
    ],
    data: () => [{ id: "wipe", label: SAYS.wipe, sure: SAYS.wiped, act: () => app.wipe() }],
  };
  const stand = (): void => app.show(tab === "looks" ? ANY : app.form.me);
  const turn = (to: Tab): void => {
    if (tab === to) return;
    tab = to;
    stand();
    app.menu.refresh(`tab:${to}`);
  };
  const reset: Row = {
    id: "reset",
    label: SAYS.reset,
    act: () => {
      const fresh = freshSettings();
      for (const k of OWNED[tab] ?? []) Object.assign(s, { [k]: fresh[k] });
      app.regrade();
      keep();
      app.menu.refresh();
    },
  };
  return {
    id: "settings",
    make: () => {
      const tabs = TABS.filter(
        (k) =>
          (k !== "tongue" || TONGUES.length > 1) &&
          (IN_BATTLE.includes(k) || app.menu.path.includes("home")),
      );
      const rows = rowsOf[tab]();
      const to = `tab:${tab}`;
      const all = [...rows, ...(OWNED[tab] ? [reset] : [])];
      return {
        title: SAYS.title,
        rows: [
          ...tabs.map((k): Row => ({
            id: `tab:${k}`,
            label: SAYS.tabs[k],
            ways: { right: all[0]!.id },
            focus: (byKeys) => byKeys && turn(k),
            act: () => (tab === k ? app.menu.refresh(all[0]!.id) : turn(k)),
          })),
          ...all.map((r): Row => ({ ways: { left: to }, ...r })),
        ],
        first: to,
        lines: () =>
          app.menu.row?.id.startsWith("tab:")
            ? tabs.map((k) => [`tab:${k}`])
            : all.map((r) => [r.id]),
        back: () => (app.menu.row?.id.startsWith("tab:") ? app.menu.pop() : app.menu.refresh(to)),
        enter: () => {
          app.pose("home");
          stand();
        },
        live: () =>
          `${app.desk.full}${app.scale}${DEVICES.map((d) => app.devices.padName(d)).join()}`,
        view: {
          name: "settings",
          html: () =>
            `<i class="wall lean"></i><i class="brink" data-edge></i><kbd data-on="back" data-key="back"></kbd><h1 class="${lettered(SAYS.title)}">${SAYS.title}</h1>
<ol class="tabs lean">${tabs
              .map(
                (k) =>
                  `<li data-id="tab:${k}"${k === tab ? ' class="on"' : ""}><b class="flat">${esc(SAYS.tabs[k])}</b></li>`,
              )
              .join("")}</ol>
${listHtml(rows, app.menu)}${OWNED[tab] ? `<ul class="list reset lean" style="--n:${rows.length}">${rowHtml(reset, app.menu)}</ul>` : ""}${tab === "looks" ? sampleHtml(app) : ""}`,
        },
      };
    },
  };
}

function sampleHtml({ form: f, save: { settings: s } }: App): string {
  const [mate, foe] = [f.mate === ANY ? 2 : f.mate, f.foeA === ANY ? 7 : f.foeA];
  const stage = f.stage === ANY ? 0 : f.stage;
  return `<figure class="sample lean" style="--size:${s.size};--far:${s.reach};--shake:${s.shake};--flash:${s.flash}"><span class="cut" data-now="${s.shake}"><img class="flat view" src="${viewOf(stage)}" alt="">${figure(foe, true)}<i class="flash" data-now="${s.flash}"></i></span><span class="lock flat"><svg viewBox="-60 -60 120 120"><path d="M-34 -42A54 54 0 0 0 -34 42M34 -42A54 54 0 0 1 34 42"/></svg><span><b>${esc(machineName(foe))}</b><i class="fig">435</i><s></s></span></span><span class="mate flat"><span><b>${esc(machineName(mate))}</b><s></s><i></i></span></span>${s.fps ? '<b class="fig rate flat">60</b>' : ""}</figure>`;
}

function diagram(app: App, id: DeviceId, on: Action | null): string {
  const make = app.devices.makeOf(id);
  const draw = !isPad(id)
    ? keyboardSvg(app.save.bindings, id, on)
    : make === "plain"
      ? ""
      : padSvg(app.save.bindings[id], make, on);
  return draw ? `<figure class="diagram">${draw}</figure>` : "";
}

const WHY: Record<Refusal, string> = {
  cancel: "",
  late: "",
  lost: SAYS.lost,
  barred: SAYS.barred,
};
const ACROSS = 3;

export function binds(app: App, id: DeviceId): Page {
  const { devices, menu } = app;
  const pad = isPad(id);
  const moved = new Set<Action>();
  const take = (a: Action): void =>
    devices.ask(
      id,
      a,
      (code) => {
        const other = assign(app.save.bindings[id], a, code);
        app.keep();
        app.blip("ok");
        moved.clear();
        if (other) moved.add(other);
        menu.refresh();
      },
      (why) => {
        app.blip(why === "cancel" ? "back" : "no");
        menu.refresh();
        menu.say(WHY[why]);
      },
    );
  return {
    id: "binds",
    make: () => {
      const wait = devices.waiting;
      const off = pad && !devices.ready(id) ? { off: SAYS.unplugged } : {};
      const rows: Row[] = ACTIONS.map((a) => ({
        id: a,
        label: ACTION_NAME[a],
        value: () => (wait?.action === a ? String(wait.left) : devices.label(id, a)),
        act: () => take(a),
        ...off,
      }));
      rows.push({
        id: "reset",
        label: SAYS.layout,
        act: () => {
          Object.assign(app.save.bindings[id], defaultBindings()[id]);
          moved.clear();
          app.keep();
          menu.refresh();
        },
      });
      const deep = Math.ceil(rows.length / ACROSS);
      return {
        title: DEVICE_NAME[id],
        rows,
        lines: () =>
          Array.from({ length: deep }, (_, y) =>
            rows.filter((_, i) => i % deep === y).map((r) => r.id),
          ),
        asking: () => devices.waiting && (!pad && devices.waiting.action === "pause" ? "" : "Esc"),
        live: () => `${devices.waiting?.action}${devices.waiting?.left}${devices.padName(id)}`,
        view: {
          name: "binds",
          html: () =>
            `<i class="wall"></i><kbd data-on="back" data-key="back"></kbd><h1 class="${lettered(DEVICE_NAME[id])}">${esc(DEVICE_NAME[id])}</h1>${diagram(app, id, ACTIONS.find((a) => a === menu.row?.id) ?? null)}<ul class="list lean" style="--deep:${deep}">${rows
              .map((r) => {
                const a = r.id as Action;
                const key = r.value?.() ?? "";
                const state = [
                  wait?.action === a && "ask",
                  moved.has(a) && "moved",
                  r.id !== "reset" && !key && "none",
                ]
                  .filter(Boolean)
                  .join(" ");
                return `<li data-id="${r.id}"${state ? ` class="${state}"` : ""}${r.off ? ' aria-disabled="true"' : ""}><b class="flat">${esc(r.label)}</b>${key ? `<kbd>${esc(key)}</kbd>` : ""}</li>`;
              })
              .join("")}</ul>`,
        },
      };
    },
  };
}
