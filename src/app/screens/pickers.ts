import { STAGES } from "../../sim/stage.ts";
import { BURSTS, CPU, MACHINES } from "../../tuning.ts";
import { type KeyOf, anyPanel, armsPanel, burstPanel, keysPanel, levelPanel, namePanel, stagePanel, traitPanel } from "../../ui/panels.ts";
import { ACTIONS, ACTION_NAME, DEVICES, DEVICE_NAME, isPad } from "../devices.ts";
import { ANY, COSTS, ROSTER, type Seat, hand } from "../form.ts";
import type { Panel, Row } from "../menu.ts";
import type { App } from "./app.ts";

export interface Choice {
  id: string;
  label: string;
  head?: string;
  lead?: string;
  off?: string;
  at: () => number;
  set: (v: number) => void;
}

export const line = (list: readonly number[]): number[][] => list.map((v) => [v]);
export const upTo = (n: number): number[] => Array.from({ length: n }, (_, i) => i);
export const machineName = (v: number): string => (v === ANY ? "ランダム" : MACHINES[v]!.kana);
export const stageName = (v: number): string => (v === ANY ? "ランダム" : STAGES[v]!.kana);
const burstName = (v: number): string => `${BURSTS[v]!.name} ${BURSTS[v]!.reading}`;

const row = ({ at: _at, set: _set, ...own }: Choice, more: Partial<Row>): Row => ({ ...more, ...own });

export const faceOf = ({ form, lots }: App, seat: Seat): number => (form[seat] === ANY ? lots.face(seat) : form[seat]);
export const beside = (app: App, seat: Seat) => (): void => app.show(app.form[seat] === ANY && !app.lots.still(seat) ? ANY : faceOf(app, seat));

export function drawnPanel(app: App, seat: Seat, show: (machine: number) => Panel): Panel {
  const i = app.lots.face(seat);
  return app.lots.still(seat) ? show(i) : namePanel(i);
}

export function machineRow(app: App, c: Choice, { seat, keys }: { seat?: Seat; keys?: KeyOf | undefined } = {}): Row {
  const open = (): boolean => !!app.menu.cell && app.menu.row?.id === c.id;
  const drawn = (): Seat | null => (c.at() === ANY && seat && !open() ? seat : null);
  const text = (i: number): string => `${MACHINES[i]!.kana} ${MACHINES[i]!.cost}`;
  const own = seat === "me";
  return row(c, {
    value: () => {
      const k = drawn();
      return k ? `? ${text(app.lots.face(k))}` : c.at() === ANY ? machineName(ANY) : text(c.at());
    },
    lead: c.at() === ANY ? "試合が終わるたびに引き直す" : "撃墜されるたびに、自軍の戦力がコストの分だけ減る",
    focus: () => {
      const k = drawn();
      app.show(!k ? c.at() : app.lots.still(k) ? app.lots.face(k) : ANY);
    },
    panel: () => {
      const k = drawn();
      if (k) return drawnPanel(app, k, (i) => armsPanel(i, keys));
      if (c.at() !== ANY) return open() ? traitPanel(c.at()) : armsPanel(c.at(), keys);
      return anyPanel(own ? "決めると、どれかの機体に決まる。全機が一巡するまで、同じ機体は出ない" : seat ? "決めると、どれかの機体に決まる" : "試合が始まるときに、どれかの機体に決まる", ROSTER.map(machineName), own ? app.lots.gone.map(machineName) : []);
    },
    table: {
      heads: [...COSTS.map(String), "?"], columns: [...COSTS.map((x) => ROSTER.filter((i) => MACHINES[i]!.cost === x)), [ANY]], name: machineName, at: c.at, pick: c.set, done: (v) => seat && app.lots.choose(seat, v), hit: () => {
        const k = drawn();
        return k && app.lots.face(k);
      },
    },
  });
}

export function burstRow(c: Choice): Row {
  return row(c, {
    value: () => burstName(c.at()), lead: "ゲージが半分溜まると使える。満タンまで待つと長く続く", panel: () => burstPanel(c.at()),
    table: { columns: line(upTo(BURSTS.length)), name: burstName, at: c.at, pick: c.set },
  });
}

export function stageRow(c: Choice, lock?: number): Row {
  const v = c.at();
  return row(c, {
    value: () => stageName(c.at()), lead: v === ANY || !lock ? "" : "金の帯は、選んだ機体の弾が誘導する距離", panel: () => (v === ANY ? anyPanel("出撃のたびに選び直す", STAGES.map((s) => s.kana)) : stagePanel(v, lock)),
    table: { columns: line([...upTo(STAGES.length), ANY]), name: stageName, at: c.at, pick: c.set },
  });
}

export function levelRow(c: Choice): Row {
  return row(c, {
    value: () => CPU.levels[c.at()]!.name, lead: "反応の遅れと、狙いの確かさが変わる", panel: () => levelPanel(c.at()),
    table: { columns: line(upTo(CPU.levels.length)), name: (v) => CPU.levels[v]!.name, at: c.at, pick: c.set },
  });
}

export function deviceRow(app: App, k: "devA" | "devB", label: string, head = ""): Row {
  const f = app.form;
  const id = DEVICES[f[k]]!;
  return {
    id: k, label, ...(head ? { head } : {}), value: () => `${DEVICE_NAME[id]}${app.devices.ready(id) ? "" : "(未接続)"}`,
    lead: "もう一人と同じものを選ぶと入れ替わる", panel: () => keysPanel(DEVICE_NAME[id], !isPad(id) ? "配置はメニューの「セッテイ」で変えられる" : app.devices.padName(id) || "つないでから一度ボタンを押すと使える", ACTIONS.map((a) => [ACTION_NAME[a], app.devices.label(id, a)])),
    change: (d) => {
      hand(f, k, (f[k] + d + DEVICES.length) % DEVICES.length);
      app.keep();
    },
  };
}
