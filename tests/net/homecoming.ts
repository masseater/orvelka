import type { Sailor } from "./sailor.ts";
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

export function homecoming(seed: number, n: number, heir: boolean, gap: number, trouble: Trouble): { fell: number; lost: number; united: boolean } {
  const v = voyage(seed, wifi, n);
  const late = v.crew[heir ? 0 : 1]!;
  let host: Sailor | undefined;
  if (heir) v.underway(3000, () => v.sea.isolate(late.id, v.sea.now + 2500));
  v.underway(9000, () => v.sea.isolate(late.id, v.sea.now + 10000));
  v.underway(9000 + 10000 + gap, () => {
    host = v.crew.find((c) => c.room.hosting && c !== late)!;
    trouble(v, host);
  });
  v.sea.sail(6000 + 9000 + 10000 + 5000 + 4000);
  const rest = v.crew.filter((c) => c !== late && c !== host);
  return { fell: Math.max(...rest.map((c) => c.fell)), lost: Math.max(...rest.map((c) => dropped(c, seatOf(c)))), united: united(v.crew.filter((c) => !c.dead)) };
}
