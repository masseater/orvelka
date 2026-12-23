import { STAGES } from "../../sim/stage.ts";
import { BURSTS, CPU, MACHINES } from "../../tuning.ts";
import { type KeyOf, anyPanel, armsPanel, burstPanel, levelPanel, stagePanel, traitPanel } from "../../ui/panels.ts";
import { ANY, COSTS, ROSTER } from "../form.ts";
import type { Row } from "../menu.ts";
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
export const machineName = (v: number): string => (v === ANY ? "おまかせ" : MACHINES[v]!.kana);
export const stageName = (v: number): string => (v === ANY ? "おまかせ" : STAGES[v]!.kana);
const burstName = (v: number): string => `${BURSTS[v]!.name} ${BURSTS[v]!.reading}`;

const row = ({ at: _at, set: _set, ...own }: Choice, more: Partial<Row>): Row => ({ ...more, ...own });

export function machineRow(app: App, c: Choice, { any = false, keys, behind }: { any?: boolean; keys?: KeyOf | undefined; behind?: () => number } = {}): Row {
  const v = c.at();
  return row(c, {
    value: () => (c.at() === ANY ? "おまかせ" : `${MACHINES[c.at()]!.kana} ${MACHINES[c.at()]!.cost}`),
    lead: "撃墜されるたびに、自軍の戦力がコストの分だけ減る", focus: () => app.show(v === ANY ? (behind?.() ?? ROSTER[0]!) : v),
    panel: () => (v === ANY ? anyPanel("出撃のたびに選び直す。敵の2機は同じ機体にならない", ROSTER.map(machineName)) : app.menu.cell ? traitPanel(v) : armsPanel(v, keys)),
    table: { heads: [...COSTS.map(String), ...(any ? ["?"] : [])], columns: [...COSTS.map((x) => ROSTER.filter((i) => MACHINES[i]!.cost === x)), ...(any ? [[ANY]] : [])], name: machineName, at: c.at, pick: c.set },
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
