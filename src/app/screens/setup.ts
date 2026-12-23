import { STAGES } from "../../sim/stage.ts";
import { BURSTS, CPU, MACHINES } from "../../tuning.ts";
import { type Seat as Chair, type KeyOf, armsPanel, keysPanel, lineupPanel } from "../../ui/panels.ts";
import { COURSES } from "../course.ts";
import { ACTIONS, ACTION_NAME, DEVICES, DEVICE_NAME, isPad } from "../devices.ts";
import { ANY, type Kind, type Seat, hand, sortie } from "../form.ts";
import type { Page, Row } from "../menu.ts";
import { type App, keyOf } from "./app.ts";
import { type Choice, burstRow, drawnPanel, levelRow, line, machineRow, stageName, stageRow, upTo } from "./pickers.ts";

export const KIND_NAME: Record<Kind, string> = { tag: "2×2 タッグ", solo: "1×1", pair: "フタリ", training: "トレーニング", course: "コース" };

export function setup(app: App, kind: Kind, courseId = COURSES[0]!.id, from = -1): Page {
  const f = app.form;
  const course = COURSES.find((c) => c.id === courseId)!;
  const { lots } = app;
  const leg = { at: from, done: from < 0 ? -1 : (app.save.course[courseId] ?? 0) };
  const launch = (): void => {
    if (lots.rolling) return lots.land();
    const cast = lots.cast(kind, f);
    lots.spend();
    app.keep();
    app.play(sortie(kind, cast, { seed: app.seed(), ...(kind === "course" ? { course: { id: courseId, leg: leg.at } } : {}) }));
  };
  const of = (k: keyof typeof f, label: string, more: Partial<Choice> = {}): Choice => ({ id: k, label, ...more, at: () => f[k], set: (v) => {
    f[k] = v;
    app.keep();
  } });
  const keys = (k: Seat): KeyOf | undefined => {
    if (kind !== "pair") return keyOf(app);
    return k === "me" || k === "mate" ? (a) => app.devices.label(DEVICES[f[k === "me" ? "devA" : "devB"]]!, a) : undefined;
  };
  const face = (k: Seat): number => (f[k] === ANY ? lots.face(k) : f[k]);
  const beside = (k: Seat) => (): void => app.show(f[k] === ANY && !lots.still(k) ? ANY : face(k));
  const machine = (k: Seat, label: string, head?: string): Row => machineRow(app, of(k, label, head ? { head } : {}), { seat: k, keys: keys(k) });
  const burst = (k: "meBurst" | "mateBurst", label: string): Row => ({ ...burstRow(of(k, label)), focus: beside(k === "meBurst" ? "me" : "mate") });
  const device = (k: "devA" | "devB", label: string, head: string): Row => {
    const id = DEVICES[f[k]]!;
    return {
      id: k, label, head, focus: beside(k === "devA" ? "me" : "mate"), value: () => `${DEVICE_NAME[id]}${app.devices.ready(id) ? "" : "(未接続)"}`,
      lead: "もう一人と同じものを選ぶと入れ替わる", panel: () => keysPanel(DEVICE_NAME[id], !isPad(id) ? "配置はメニューの「セッテイ」で変えられる" : app.devices.padName(id) || "つないでから一度ボタンを押すと使える", ACTIONS.map((a) => [ACTION_NAME[a], app.devices.label(id, a)])),
      change: (d) => {
        hand(f, k, (f[k] + d + DEVICES.length) % DEVICES.length);
        app.keep();
      },
    };
  };

  return {
    id: "setup", make: () => {
      const versus = kind === "pair" && f.two === 1;
      const cast = lots.cast(kind, f, app.menu.cell !== null);
      const progress = app.save.course[courseId] ?? 0;
      if (leg.done !== progress) Object.assign(leg, { at: progress < course.legs.length ? progress : 0, done: progress });
      const to = course.legs[leg.at]!;
      const chair = (m: number, b: number | null, who: string, mind: string): Chair => ({ who, machine: MACHINES[m]!.kana, cost: MACHINES[m]!.cost, burst: b === null ? "" : BURSTS[b]!.name, mind });
      const mind = CPU.levels[kind === "course" ? to.level : f.level]!.name;
      const lineup = (): ReturnType<typeof lineupPanel> => {
        const place = kind === "course" ? `${STAGES[to.stage]!.kana}。${to.note}` : f.stage === ANY ? `ステージは${stageName(ANY)}` : stageName(f.stage);
        if (versus) return lineupPanel([chair(face("me"), f.meBurst, "1P", ""), chair(face("foeA"), null, "CPU", mind)], [chair(face("mate"), f.mateBurst, "2P", ""), chair(face("foeB"), null, "CPU", mind)], place);
        const own = [chair(face("me"), f.meBurst, kind === "pair" ? "1P" : "自分", "")];
        if (kind === "solo" || kind === "training") return lineupPanel(own, [chair(face("foeA"), null, kind === "solo" ? "CPU" : "練習の相手", kind === "solo" ? mind : "")], place);
        own.push(chair(face("mate"), f.mateBurst, kind === "pair" ? "2P" : "相方", ""));
        const foes = kind === "course" ? to.foes : [face("foeA"), face("foeB")];
        return lineupPanel(own, foes.map((m) => chair(m, null, "CPU", mind)), place);
      };
      const missing = kind === "pair" ? (["devA", "devB"] as const).map((k) => DEVICES[f[k]]!).find((id) => !app.devices.ready(id)) : undefined;
      const surprise = kind !== "pair" && f.me === ANY;
      const go: Row = { id: "go", label: "シュツゲキ", go: true, act: launch, ...(lots.rolling ? { tone: "ok" as const } : {}), panel: surprise ? () => drawnPanel(app, "me", (i) => armsPanel(i, keys("me"))) : lineup, lead: kind === "course" ? to.note : "この組み合わせで始める", ...(missing ? { off: `${DEVICE_NAME[missing]}がつながっていない。つないで一度ボタンを押す` } : {}) };
      const both = [machine("me", "自分の機体", "自軍"), burst("meBurst", "自分の覚醒"), machine("mate", "相方の機体"), burst("mateBurst", "相方の覚醒")];
      const place = { ...of("stage", "ステージ", { head: "試合" }), set: (v: number): void => {
        f.stage = v;
        app.stand(v);
        app.keep();
      } };
      const stage = stageRow(place, MACHINES[cast.me]!.lock);
      const level = levelRow(of("level", "CPU の強さ", kind === "tag" ? { lead: "相方の CPU は、弱くても強風で戦う" } : {}));
      const rows: Row[] = {
        tag: () => [...both, machine("foeA", "敵 1", "敵軍"), machine("foeB", "敵 2"), stage, level, go],
        course: () => [
          ...(progress > 0 ? [{
            id: "leg", label: "始める戦い", head: course.name === "" ? "" : "コース", value: () => `第${leg.at + 1}戦`, lead: to.note,
            table: { columns: line(upTo(Math.min(course.legs.length, progress + 1))), name: (v: number) => `第${v + 1}戦`, at: () => leg.at, pick: (v: number) => {
              leg.at = v;
              app.stand(course.legs[v]!.stage);
            } }, panel: lineup,
          }] : []), ...both, go,
        ],
        solo: () => [machine("me", "自分の機体", "自軍"), burst("meBurst", "自分の覚醒"), machine("foeA", "相手の機体", "敵軍"), stage, level, go],
        training: () => [machine("me", "自分の機体", "自軍"), burst("meBurst", "自分の覚醒"), machine("foeA", "相手の機体", "敵軍"), stage, go],
        pair: () => [
          { id: "two", label: "遊び方", value: () => (versus ? "対戦" : "協力"), change: () => { f.two = 1 - f.two; app.keep(); }, lead: "協力は二人で CPU と、対戦は敵味方に分かれて戦う", panel: lineup },
          device("devA", "1P の操作", "1P"), machine("me", "1P の機体"), burst("meBurst", "1P の覚醒"), device("devB", "2P の操作", "2P"), machine("mate", "2P の機体"), burst("mateBurst", "2P の覚醒"),
          machine("foeA", versus ? "1P の相方" : "敵 1", "CPU"), machine("foeB", versus ? "2P の相方" : "敵 2"), stage, level, go,
        ],
      }[kind]();
      return {
        title: kind === "course" ? course.name : KIND_NAME[kind], rows: rows.map((r) => ({ focus: beside("me"), ...r })), fine: true, enter: () => {
          app.pose("setup");
          app.stand(kind === "course" ? to.stage : f.stage);
        }, start: go.off ? undefined : launch,
        live: () => `${lots.beat}${kind === "pair" ? DEVICES.map((d) => app.devices.padName(d)).join() : ""}`,
      };
    },
  };
}
