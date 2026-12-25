import {
  ACTIONS,
  ACTION_NAME,
  DEVICES,
  DEVICE_NAME,
  isPad,
  type DeviceId,
} from "#/controls/index.ts";
import { COSTS, ROSTER } from "#/mech/index.ts";
import {
  anyPanel,
  armsPanel,
  burstPanel,
  keysPanel,
  levelPanel,
  namePanel,
  stagePanel,
  type KeyOf,
  type Panel,
  type Row,
} from "#/menu/index.ts";
import { ANY } from "#/net/index.ts";
import { hand, type Seat } from "#/sortie/index.ts";
import { BURSTS, CPU, MACHINES, STAGES } from "#/tuning/index.ts";
import type { App } from "./app.ts";
import { dossier } from "./dossier.ts";

export interface Choice {
  id: string;
  label: string;
  head?: string;
  off?: string;
  at: () => number;
  set: (v: number) => void;
}

export const line = (list: readonly number[]): number[][] => list.map((v) => [v]);
export const upTo = (n: number): number[] => Array.from({ length: n }, (_, i) => i);
export const machineName = (v: number): string => (v === ANY ? "ランダム" : MACHINES[v]!.kana);
export const stageName = (v: number): string => (v === ANY ? "ランダム" : STAGES[v]!.kana);
const burstName = (v: number): string => `${BURSTS[v]!.name} ${BURSTS[v]!.reading}`;

const row = ({ at: _at, set: _set, ...own }: Choice, more: Partial<Row>): Row => ({
  ...more,
  ...own,
});

export const faceOf = ({ form, lots }: App, seat: Seat): number =>
  form[seat] === ANY ? lots.face(seat) : form[seat];
export const beside = (app: App, seat: Seat) => (): void =>
  app.show(app.form[seat] === ANY && !app.lots.still(seat) ? ANY : faceOf(app, seat));

export function drawnPanel(app: App, seat: Seat, show: (machine: number) => Panel): Panel {
  const i = app.lots.face(seat);
  return app.lots.still(seat) ? show(i) : namePanel(i);
}

export function machineRow(
  app: App,
  c: Choice,
  { seat, keys }: { seat?: Seat; keys?: KeyOf | undefined } = {},
): Row {
  const open = (): boolean => !!app.menu.cell && app.menu.row?.id === c.id;
  const drawn = (): Seat | null => (c.at() === ANY && seat && !open() ? seat : null);
  const text = (i: number): string => `${MACHINES[i]!.kana} ${MACHINES[i]!.cost}`;
  const settle = (v: number): void => {
    if (seat) app.lots.choose(seat, v);
  };
  const pick = (v: number): void => {
    c.set(v);
    settle(v);
  };
  return row(c, {
    more: () => {
      const k = drawn();
      if (k ? !app.lots.still(k) : c.at() === ANY) return null;
      const at = k ? app.lots.face(k) : c.at();
      return {
        text: "機体の紹介",
        act: () =>
          app.menu.open(
            dossier(app, {
              list: ROSTER,
              at,
              keys,
              ...(c.off
                ? {}
                : {
                    pick: (v) => {
                      pick(v);
                      app.menu.pop(true);
                    },
                  }),
            }),
          ),
      };
    },
    value: () => {
      const k = drawn();
      return k
        ? `?\u2009${text(app.lots.face(k))}`
        : c.at() === ANY
          ? machineName(ANY)
          : text(c.at());
    },
    focus: () => {
      const k = drawn();
      app.show(!k ? c.at() : app.lots.still(k) ? app.lots.face(k) : ANY);
    },
    panel: () => {
      const k = drawn();
      if (k) return drawnPanel(app, k, (i) => armsPanel(i, keys));
      if (c.at() !== ANY) return armsPanel(c.at(), keys);
      return anyPanel(ROSTER.map(machineName), seat === "me" ? app.lots.gone.map(machineName) : []);
    },
    table: {
      heads: [...COSTS.map(String), "?"],
      columns: [...COSTS.map((x) => ROSTER.filter((i) => MACHINES[i]!.cost === x)), [ANY]],
      name: machineName,
      at: c.at,
      pick: c.set,
      done: settle,
      hit: () => {
        const k = drawn();
        return k && app.lots.face(k);
      },
    },
  });
}

export function burstRow(c: Choice): Row {
  return row(c, {
    value: () => burstName(c.at()),
    panel: () => burstPanel(c.at()),
    table: { columns: line(upTo(BURSTS.length)), name: burstName, at: c.at, pick: c.set },
  });
}

export function stageRow(c: Choice, lock?: number): Row {
  const v = c.at();
  return row(c, {
    value: () => stageName(c.at()),
    panel: () => (v === ANY ? anyPanel(STAGES.map((s) => s.kana)) : stagePanel(v, lock)),
    table: { columns: line([...upTo(STAGES.length), ANY]), name: stageName, at: c.at, pick: c.set },
  });
}

export function levelRow(c: Choice): Row {
  return row(c, {
    value: () => CPU.levels[c.at()]!.name,
    panel: () => levelPanel(c.at()),
    table: {
      columns: line(upTo(CPU.levels.length)),
      name: (v) => CPU.levels[v]!.name,
      at: c.at,
      pick: c.set,
    },
  });
}

export const unplugged = (id: DeviceId): string => `${DEVICE_NAME[id]} をつないで、ボタンを押す`;

export function deviceRow(app: App, k: "devA" | "devB", label: string, head = ""): Row {
  const f = app.form;
  const id = DEVICES[f[k]]!;
  return {
    id: k,
    label,
    ...(head ? { head } : {}),
    value: () => `${DEVICE_NAME[id]}${app.devices.ready(id) ? "" : "　未接続"}`,
    panel: () =>
      keysPanel(
        DEVICE_NAME[id],
        !isPad(id) ? "" : app.devices.padName(id) || unplugged(id),
        ACTIONS.map((a) => [ACTION_NAME[a], app.devices.label(id, a)]),
      ),
    change: (d) => {
      hand(f, k, (f[k] + d + DEVICES.length) % DEVICES.length);
      app.keep();
    },
  };
}
