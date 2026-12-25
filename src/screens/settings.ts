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
import { esc } from "#/html.ts";
import type { Page, Row } from "#/menu/index.ts";
import type { Quality } from "#/render/index.ts";
import { QUALITIES, SCALES } from "#/save/index.ts";
import type { App } from "./app.ts";
import { unplugged } from "./pickers.ts";

const GRADE: Record<Quality, string> = { low: "軽い", mid: "標準", high: "高い" };

const percent = (x: number): string => `${Math.round(x * 100)}%`;

const CHOICES: readonly (Tune | "")[] = ["", ...(Object.keys(TUNES) as Tune[])];

export const settings = (app: App): Page => ({
  id: "settings",
  make: () => {
    const s = app.save.settings;
    const level = (
      k: "sfx" | "music" | "shake" | "rumble",
      label: string,
      more: Partial<Row> = {},
    ): Row => ({
      id: k,
      label,
      ...more,
      value: () => percent(s[k]),
      gauge: {
        steps: 20,
        at: () => s[k],
        set: (v) => {
          s[k] = v;
          app.volume();
          app.keep();
          if (k === "rumble") app.devices.shake(["pad0", "pad1"], SAMPLE);
        },
      },
    });
    const flag = (k: "alerts" | "fps", label: string, on: string, off: string): Row => ({
      id: k,
      label,
      value: () => (s[k] ? on : off),
      change: () => {
        s[k] = !s[k];
        app.keep();
      },
    });
    return {
      title: "セッテイ",
      fine: true,
      enter: () => app.pose("home"),
      live: () =>
        `${app.desk.full}${app.scale}${DEVICES.map((d) => app.devices.padName(d)).join()}`,
      rows: [
        {
          id: "quality",
          label: "画質",
          head: "画面",
          value: () => GRADE[s.quality],
          change: (d) => {
            s.quality =
              QUALITIES[(QUALITIES.indexOf(s.quality) + d + QUALITIES.length) % QUALITIES.length]!;
            app.regrade();
            app.keep();
          },
        },
        {
          id: "scale",
          label: "描画の細かさ",
          value: () =>
            s.scale
              ? percent(s.scale)
              : app.scale < 1
                ? `おまかせ ${percent(app.scale)}`
                : "おまかせ",
          change: (d) => {
            s.scale = SCALES[(SCALES.indexOf(s.scale) + d + SCALES.length) % SCALES.length]!;
            app.keep();
          },
        },
        {
          id: "full",
          label: "全画面",
          value: () => (app.desk.full ? "する" : "しない"),
          ...(app.desk.canFull ? {} : { off: "このブラウザでは全画面にできない" }),
          change: () => {
            if (app.desk.full || app.desk.gesture()) return app.desk.fullscreen(!app.desk.full);
            app.menu.say("Enter かクリックで切り替える");
          },
        },
        level("shake", "画面の揺れ"),
        flag("fps", "fps の表示", "出す", "出さない"),
        level("sfx", "効果音", { head: "音" }),
        level("music", "音楽"),
        {
          id: "tune",
          label: "戦闘の曲",
          value: () => (s.tune ? TUNES[s.tune] : "ステージごと"),
          change: (d) => {
            s.tune = CHOICES[(CHOICES.indexOf(s.tune) + d + CHOICES.length) % CHOICES.length]!;
            app.volume();
            app.keep();
            app.sample();
          },
        },
        flag("alerts", "攻撃の警告音", "鳴らす", "鳴らさない"),
        ...DEVICES.map((d, i): Row => ({
          id: d,
          label: DEVICE_NAME[d],
          ...(i ? {} : { head: "操作の配置" }),
          value: () => (isPad(d) ? app.devices.padName(d) || "未接続" : ""),
          act: () => app.menu.open(binds(app, d)),
        })),
        level(
          "rumble",
          "パッドの振動",
          app.devices.shakes ? {} : { off: "このブラウザでは震えない" },
        ),
        {
          id: "wipe",
          label: "保存した内容を全て消す",
          apart: true,
          sure: "設定もリプレイも対戦ログも消える。元に戻せない",
          act: () => app.wipe(),
        },
      ],
    };
  },
});

const WHY: Record<Refusal, string> = {
  cancel: "",
  late: "時間切れ",
  lost: "パッドの接続が切れた",
  barred: "ブラウザが使うキーは割り当てられない",
};

export function binds(app: App, id: DeviceId): Page {
  const { devices, menu } = app;
  const pad = isPad(id);
  const take = (a: Action): void =>
    devices.ask(
      id,
      a,
      (code) => {
        const other = assign(app.save.bindings[id], a, code);
        app.keep();
        app.blip("ok");
        menu.refresh();
        if (!other) return;
        const kept = app.save.bindings[id][other] !== "";
        menu.say(
          kept
            ? `${ACTION_NAME[other]} は ${devices.label(id, other)} に移した`
            : `${ACTION_NAME[other]} の${pad ? "ボタン" : "キー"}が無くなった`,
          kept,
        );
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
      const off = pad && !devices.ready(id) ? { off: unplugged(id) } : {};
      const rows: Row[] = ACTIONS.map((a, i) => ({
        id: a,
        label: ACTION_NAME[a],
        col: i < 8 ? 0 : 1,
        value: () => (wait?.action === a ? `押す… ${wait.left}` : devices.label(id, a)),
        act: () => take(a),
        ...off,
      }));
      rows.push({
        id: "reset",
        label: "初めの配置に戻す",
        col: 1,
        sure: "今の割り当てが消える",
        act: () => {
          Object.assign(app.save.bindings[id], defaultBindings()[id]);
          app.keep();
          menu.refresh();
        },
      });
      const on = menu.page === "binds" ? (ACTIONS[menu.at] ?? null) : null;
      const make = devices.makeOf(id);
      const draw = !pad
        ? keyboardSvg(app.save.bindings, id, on)
        : make === "plain"
          ? `<p>${esc(devices.padName(id))}</p>`
          : padSvg(app.save.bindings[id], make, on);
      return {
        title: pad ? "パッド" : "キーボード",
        top: `<h1 class="draft">${pad ? "パッド" : "キーボード"}<small>${{ keysA: "左の配置", keysB: "右の配置", pad0: "1台目", pad1: "2台目" }[id]}</small></h1>`,
        kind: "wide",
        fine: true,
        rows,
        asking: () =>
          devices.waiting && (!pad && devices.waiting.action === "pause" ? "クリック" : "Esc"),
        live: () =>
          `${devices.waiting?.action}${devices.waiting?.left}${devices.padName(id)}${menu.at}`,
        body: `<div class="figure">${draw}</div>`,
      };
    },
  };
}
