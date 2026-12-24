import { SYSTEM } from "../tuning.ts";
import { ST, type Fighter } from "./state.ts";

const R = SYSTEM.react;

export const helpless = (f: Fighter): boolean => f.hard > 0 || f.yellow > 0 || f.hp <= 0;

export const rouseIn = (f: Fighter): number =>
  f.st !== ST.knock || helpless(f) ? Infinity : Math.max(0, R.knockLock - f.sf, f.sd - f.sf, Math.ceil(f.vy / R.knockGravity));

export const plunge = (f: Fighter, vy = f.vy, ahead = 0): number =>
  Math.max(f.sf + ahead < f.sd && !helpless(f) ? -R.aloft.sink : -R.knockSink, vy - R.knockGravity);
