import { TUNES, type Tune } from "../../audio/music.ts";
import { keyboardSvg, padSvg } from "../../ui/diagram.ts";
import { esc } from "../../ui/panels.ts";
import type { Quality } from "../../view/pipeline.ts";
import { ACTIONS, ACTION_NAME, type Action, DEVICES, DEVICE_NAME, type DeviceId, type Refusal, assign, defaultBindings, isPad } from "../devices.ts";
import type { Page, Row } from "../menu.ts";
import { SAMPLE } from "../rumble.ts";
import { QUALITIES, SCALES } from "../save.ts";
import type { App } from "./app.ts";

const GRADE: Record<Quality, [name: string, lead: string]> = {
  low: ["軽い", "物と地面が触れる所の影を省き、影の縁を粗くする"], mid: ["標準", "物と地面が触れる所の影を、粗めに描く"], high: ["高い", "物と地面が触れる所の影まで細かく描く"],
};

const CHOICES: readonly (Tune | "")[] = ["", ...(Object.keys(TUNES) as Tune[])];

export const settings = (app: App): Page => ({
  id: "settings", make: () => {
    const s = app.save.settings;
    const level = (k: "sfx" | "music" | "shake" | "rumble", label: string, lead: string, more: Partial<Row> = {}): Row => ({
      id: k, label, lead, ...more, value: () => `${Math.round(s[k] * 100)}%`,
      gauge: { steps: 20, at: () => s[k], set: (v) => {
        s[k] = v;
        app.volume();
        app.keep();
        if (k === "rumble") app.devices.shake(["pad0", "pad1"], SAMPLE);
      } },
    });
    const flag = (k: "alerts" | "fps", label: string, on: string, off: string, lead: string): Row => ({ id: k, label, lead, value: () => (s[k] ? on : off), change: () => {
      s[k] = !s[k];
      app.keep();
    } });
    return {
      title: "セッテイ", fine: true, enter: () => app.pose("home"), live: () => `${app.desk.full}${DEVICES.map((d) => app.devices.padName(d)).join()}`, rows: [
        { id: "quality", label: "画質", head: "画面", value: () => GRADE[s.quality][0], lead: GRADE[s.quality][1], change: (d) => {
          s.quality = QUALITIES[(QUALITIES.indexOf(s.quality) + d + QUALITIES.length) % QUALITIES.length]!;
          app.regrade();
          app.keep();
        } },
        { id: "scale", label: "描画の細かさ", value: () => `${Math.round(s.scale * 100)}%`, lead: "動きが重いときは下げる", change: (d) => {
          s.scale = SCALES[(SCALES.indexOf(s.scale) + d + SCALES.length) % SCALES.length]!;
          app.keep();
        } },
        { id: "full", label: "全画面", value: () => (app.desk.full ? "する" : "しない"), lead: "Esc を長押しすると、いつでも抜けられる", ...(app.desk.canFull ? {} : { off: "このブラウザでは全画面にできない" }), change: () => {
          if (app.desk.full || app.desk.gesture()) return app.desk.fullscreen(!app.desk.full);
          app.menu.say("全画面は、Enter かクリックでしか始められない");
        } },
        level("shake", "画面の揺れ", "0% で揺れなくなる"),
        flag("fps", "fps の表示", "出す", "出さない", "右下に fps と1コマの時間を出す"),
        level("sfx", "効果音", "警告音もこの大きさで鳴る", { head: "音" }), level("music", "音楽", "0% で止まる"),
        { id: "tune", label: "戦闘の曲", value: () => (s.tune ? TUNES[s.tune] : "ステージごと"), lead: "選んだ曲が、その場で流れる", change: (d) => {
          s.tune = CHOICES[(CHOICES.indexOf(s.tune) + d + CHOICES.length) % CHOICES.length]!;
          app.volume();
          app.keep();
          app.sample();
        } },
        flag("alerts", "攻撃の警告音", "鳴らす", "鳴らさない", "狙われたときと、攻撃が来たときの音"),
        ...DEVICES.map((d, i): Row => ({
          id: d, label: DEVICE_NAME[d], ...(i ? {} : { head: "操作の配置" }), value: () => (isPad(d) ? app.devices.padName(d) || "未接続" : ""), lead: d === "keysB" ? "一人で遊ぶときは、左右どちらの配置でも動く" : "ボタンの割り当てを見る、変える",
          act: () => app.menu.open(binds(app, d)),
        })),
        level("rumble", "パッドの振動", "当てたとき、受けたときなどに震える。0% で止まる", app.devices.shakes ? {} : { off: "このブラウザでは、パッドを震わせられない" }),
        { id: "wipe", label: "保存した内容を全て消す", head: "保存", sure: "設定、コースの進み、リプレイ、対戦ログを全て消す。元に戻せない", lead: "設定、コースの進み、リプレイ、対戦ログが消える", act: () => app.wipe() },
      ],
    };
  },
});

const WHY: Record<Refusal, string> = { cancel: "割り当てをやめた", late: "時間が切れた。もう一度選ぶ", lost: "パッドの接続が切れた", barred: "そのキーはブラウザが使うので割り当てられない" };

export function binds(app: App, id: DeviceId): Page {
  const { devices, menu } = app;
  const pad = isPad(id);
  const take = (a: Action): void => devices.ask(id, a, (code) => {
    const other = assign(app.save.bindings[id], a, code);
    app.keep();
    app.blip("ok");
    menu.refresh();
    const moved = !other ? "" : app.save.bindings[id][other] ? `。${ACTION_NAME[other]} は ${devices.label(id, other)} へ移した` : `。${ACTION_NAME[other]} のキーが無くなったので、選び直す`;
    menu.say(`${ACTION_NAME[a]} を ${devices.label(id, a)} にした${moved}`);
  }, (why) => {
    app.blip(why === "cancel" ? "back" : "no");
    menu.refresh();
    menu.say(WHY[why]);
  });
  return {
    id: "binds", make: () => {
      const wait = devices.waiting;
      const off = pad && !devices.ready(id) ? { off: `${DEVICE_NAME[id]}がつながっていない。つないで一度ボタンを押す` } : {};
      const rows: Row[] = ACTIONS.map((a, i) => ({
        id: a, label: ACTION_NAME[a], col: i < 8 ? 0 : 1, value: () => (wait?.action === a ? `押す… ${wait.left}` : devices.label(id, a)), act: () => take(a), ...off,
        lead: wait?.action === a ? `${ACTION_NAME[a]} に使う${pad ? "ボタン" : "キー"}を押す` : "選んでから、割り当てたいボタンを押す。使用中のものは入れ替わる",
      }));
      rows.push({ id: "reset", label: "初めの配置に戻す", col: 1, sure: `${DEVICE_NAME[id]}の割り当てを、全て初めの配置に戻す`, act: () => {
        Object.assign(app.save.bindings[id], defaultBindings()[id]);
        app.keep();
        menu.refresh();
        menu.say("初めの配置に戻した");
      } });
      const on = menu.page === "binds" ? (ACTIONS[menu.at] ?? null) : null;
      const make = devices.makeOf(id);
      const draw = !pad ? keyboardSvg(app.save.bindings, id, on) : make === "plain" ? `<p>このパッドは${esc(devices.padName(id))}。ボタンの並びが分からないので、図は出せない</p>` : padSvg(app.save.bindings[id], make, on);
      return {
        title: pad ? "パッド" : "キーボード", top: `<h1 class="draft">${pad ? "パッド" : "キーボード"}<small>${{ keysA: "左の配置", keysB: "右の配置", pad0: "1台目", pad1: "2台目" }[id]}</small></h1>`, kind: "wide", fine: true, rows, asking: () => devices.waiting && (!pad && devices.waiting.action === "pause" ? "クリック" : "Esc"), live: () => `${devices.waiting?.action}${devices.waiting?.left}${devices.padName(id)}${menu.at}`, body: `<div class="figure">${draw}</div>`,
      };
    },
  };
}
