import type { Sailor } from "./sailor.ts";
import type { Weather } from "./sea.ts";
import { type Voyage, dropped, seatOf, united, voyage, wifi } from "./voyage.ts";

export type Trouble = (v: Voyage, who: Sailor) => void;

export const falls: Trouble = ({ sea }, who) => {
  who.dead = true;
  sea.vanish(who.id);
};

export const quits: Trouble = (_, who) => {
  who.dead = true;
  who.room.quit();
};

export const freezes = (last: number, order: "読む" | "描く"): Trouble => ({ sea }, who) => {
  who.frozen = Math.floor((sea.now + last) / 2) * 2 + Number(order === "読む");
};

export const breaks = (last: number, way: "声" | "耳" | "両方" = "両方"): Trouble => ({ sea, crew }, who) => {
  const until = sea.now + last;
  sea.fail(who.id, until);
  for (const c of crew) if (c !== who) {
    if (way !== "耳") sea.block(who.id, c.id, until);
    if (way !== "声") sea.block(c.id, who.id, until);
  }
};

export const reloads = (last: number): Trouble => ({ sea, crew }, who) => {
  sea.vanish(who.id);
  who.frozen = sea.now + last;
  sea.at(sea.now + last, () => {
    who.reload();
    for (const c of crew) if (c !== who) sea.connect(c.id, who.id);
  });
};

interface Spared {
  fell: number;
  lost: number;
  united: boolean;
}

const spared = (v: Voyage, struck: readonly (Sailor | undefined)[]): Spared => {
  const rest = v.crew.filter((c) => !struck.includes(c));
  return { fell: Math.max(...rest.map((c) => c.fell)), lost: Math.max(...rest.map((c) => (seatOf(c) < 0 ? 0 : dropped(c, seatOf(c))))), united: united(v.crew.filter((c) => !c.dead)) };
};

export function homecoming(seed: number, n: number, heir: boolean, gap: number, trouble: Trouble, mute = false): Spared {
  const v = voyage(seed, wifi, n);
  v.sea.mute = mute;
  const late = v.crew[heir ? 0 : 1]!;
  let host: Sailor | undefined;
  if (heir) v.underway(3000, () => v.sea.isolate(late.id, v.sea.now + 2500));
  v.underway(9000, () => v.sea.isolate(late.id, v.sea.now + 10000));
  v.underway(9000 + 10000 + gap, () => {
    host = v.crew.find((c) => c.room.hosting && c !== late)!;
    trouble(v, host);
  });
  v.sea.sail(6000 + 9000 + 10000 + 5000 + 4000);
  return spared(v, [late, host]);
}

export const MEANWHILE: Record<string, (gap: number) => [lead: number, trouble: Trouble]> = {
  "固まっていた画面が動き出す": (gap) => [-3000, freezes(3000 + gap, "読む")],
  "眠っていた PC が起きる": (gap) => [-3000, (_, who) => who.doze(3000 + gap)],
  "読み直していたページが戻る": (gap) => [-3000, reloads(3000 + gap)],
  "切れていた回線が戻る": (gap) => [-4000, breaks(4000 + gap)],
  "回線も切れる": (gap) => [gap, breaks(4000)],
};

export function succession(seed: number, weather: Weather, n: number, strike: Trouble, nth: number, [lead, trouble]: [number, Trouble]): Spared & { heirs: number } {
  const v = voyage(seed, weather, n);
  v.sea.sail(5000);
  const line = [...v.crew].sort((x, y) => x.room.no - y.room.no);
  const [host, who] = [line[0]!, line[nth]!];
  let heirs = 0;
  const count = (): void => {
    heirs = Math.max(heirs, line.filter((c) => c !== host && c.room.hosting).length);
    v.sea.at(v.sea.now + 10, count);
  };
  v.underway(9000 + lead, () => trouble(v, who));
  v.underway(9000, () => {
    strike(v, host);
    count();
  });
  v.sea.sail(6000 + 9000 + 6000 + 4000);
  return { heirs, ...spared(v, [host, who]) };
}
