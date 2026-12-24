import { TUNES, type Tune } from "../audio/music.ts";
import type { MatchSetup, Slot } from "../sim/state.ts";
import { STAGES } from "../sim/stage.ts";
import { type BurstId, BURSTS, MACHINES } from "../tuning.ts";
import type { Quality } from "../view/pipeline.ts";
import { COURSES } from "./course.ts";
import { ACTIONS, type Bindings, DEVICES, barred, defaultBindings, isPad } from "./devices.ts";
import type { Past } from "./lots.ts";
import { type TrainingOptions, DUMMY, defaultTraining } from "./dummy.ts";
import { REV } from "./rev.ts";
import { clean } from "../net/table.ts";

export const QUALITIES: readonly Quality[] = ["low", "mid", "high"];
export const SCALES: readonly number[] = [0.5, 0.7, 0.85, 1];

export interface Settings {
  quality: Quality;
  scale: number;
  shake: number;
  rumble: number;
  sfx: number;
  music: number;
  tune: Tune | "";
  alerts: boolean;
  fps: boolean;
}

export interface Online {
  name: string;
  delay: number;
  hands: number;
}

export interface SavedReplay {
  name: string;
  at: number;
  setup: MatchSetup;
  words: string;
  frames: number;
  hash: number;
  winner: number;
  seat: number;
  rev: number;
  kept: boolean;
}

export interface SaveData {
  settings: Settings;
  bindings: Bindings;
  course: Record<string, number>;
  lessons: Record<string, number>;
  replays: SavedReplay[];
  last: Record<string, number>;
  lots: Past;
  training: TrainingOptions;
  online: Online;
}

export interface Shelf {
  getItem(k: string): string | null;
  setItem(k: string, v: string): void;
  removeItem(k: string): void;
}

const KEY = "orvelka.save.v1";
const LONGEST = 60 * 60 * 10;
export const RECENT = 10;
export const KEPT = 50;
export const DELAYS = 6;

type Loose = Record<string, unknown>;
const loose = (v: unknown): Loose => (typeof v === "object" && v !== null && !Array.isArray(v) ? (v as Loose) : {});
const between = (v: unknown, lo: number, hi: number, or: number): number => (typeof v === "number" && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : or);
const whole = (v: unknown, lo: number, hi: number): v is number => Number.isInteger(v) && (v as number) >= lo && (v as number) <= hi;
const flag = (v: unknown, or: boolean): boolean => (typeof v === "boolean" ? v : or);

const freshSettings = (): Settings => ({ quality: "mid", scale: 1, shake: 1, rumble: 1, sfx: 0.8, music: 0.55, tune: "", alerts: true, fps: false });

function settingsOf(raw: unknown): Settings {
  const d = loose(raw);
  const base = freshSettings();
  const want = between(d["scale"], 0, 1, base.scale);
  return {
    quality: QUALITIES.find((x) => x === d["quality"]) ?? base.quality,
    scale: [...SCALES].sort((a, b) => Math.abs(a - want) - Math.abs(b - want))[0]!,
    shake: between(d["shake"], 0, 1, base.shake), rumble: between(d["rumble"], 0, 1, base.rumble), sfx: between(d["sfx"], 0, 1, base.sfx), music: between(d["music"], 0, 1, base.music),
    tune: Object.keys(TUNES).find((k): k is Tune => k === d["tune"]) ?? base.tune,
    alerts: flag(d["alerts"], base.alerts), fps: flag(d["fps"], base.fps),
  };
}

function bindingsOf(raw: unknown): Bindings {
  const base = defaultBindings();
  const saved = loose(raw);
  for (const id of DEVICES) {
    const old = loose(saved[id]);
    const fits = (v: unknown): v is string => typeof v === "string" && (v === "" || (isPad(id) ? /^(b\d{1,2}|x\d[+-]|x9:\d)$/.test(v) : /^[A-Za-z][A-Za-z0-9]{0,30}$/.test(v) && !barred(v)));
    const given = ACTIONS.filter((a) => fits(old[a]) && (a === "pause" || old[a] !== "Escape"));
    const set = { ...base[id] };
    for (const a of given) set[a] = old[a] as string;
    const used = new Set<string>();
    const settle = (a: (typeof ACTIONS)[number]): void => {
      if (used.has(set[a])) set[a] = [base[id][a], base[id].burst].find((c) => !used.has(c) && !given.some((g) => set[g] === c)) ?? "";
      if (set[a]) used.add(set[a]);
    };
    given.forEach(settle);
    ACTIONS.filter((a) => !given.includes(a)).forEach(settle);
    base[id] = set;
  }
  return base;
}

function counts(raw: unknown, ids: readonly [string, number][]): Record<string, number> {
  const d = loose(raw);
  return Object.fromEntries(ids.filter(([id]) => typeof d[id] === "number" && (d[id] as number) > 0).map(([id, max]) => [id, Math.round(between(d[id], 0, max, 0))]));
}

function trainingOf(raw: unknown): TrainingOptions {
  const d = loose(raw);
  const base = defaultTraining();
  const out = { ...base, dummy: DUMMY.find((x) => x.id === d["dummy"] && x.id !== "play")?.id ?? base.dummy };
  for (const k of ["stun", "boost", "homing", "boxes", "heal", "ex"] as const) out[k] = flag(d[k], base[k]);
  return out;
}

function lotsOf(raw: unknown): Past {
  const d = loose(raw);
  const list = (v: unknown): number[] => [...new Set(Array.isArray(v) ? v.filter((x): x is number => whole(x, 0, MACHINES.length - 1)) : [])];
  return { own: list(d["own"]), rest: list(d["rest"]) };
}

function onlineOf(raw: unknown): Online {
  const d = loose(raw);
  return { name: clean(d["name"]), delay: whole(d["delay"], 0, DELAYS) ? d["delay"] : 0, hands: d["hands"] === 2 ? 2 : 1 };
}

export function replayOf(raw: unknown): SavedReplay | null {
  const d = loose(raw);
  const s = loose(d["setup"]);
  const slots = s["slots"];
  if (!whole(s["stage"], 0, STAGES.length - 1) || typeof s["seed"] !== "number" || !Number.isFinite(s["seed"]) || !Array.isArray(slots) || slots.length !== 4) return null;
  const seats = slots.map((x): Slot | null | undefined => {
    if (x === null) return null;
    const m = loose(x);
    return whole(m["machine"], 0, MACHINES.length - 1) && whole(m["burst"], 0, BURSTS.length - 1) ? { machine: m["machine"], burst: m["burst"] as BurstId } : undefined;
  });
  if (seats.includes(undefined) || !(seats[0] || seats[1]) || !(seats[2] || seats[3])) return null;
  if (typeof d["words"] !== "string" || !whole(d["frames"], 1, LONGEST) || typeof d["hash"] !== "number" || !whole(d["winner"], 0, 2)) return null;
  try {
    unpackWords(d["words"]);
  } catch {
    return null;
  }
  const setup: MatchSetup = { stage: s["stage"], seed: s["seed"], slots: seats as (Slot | null)[] };
  if (typeof s["training"] === "boolean") setup.training = s["training"];
  return {
    name: typeof d["name"] === "string" ? d["name"].slice(0, 40) : "リプレイ", at: between(d["at"], 0, 8.64e15, 0), setup, words: d["words"], frames: d["frames"], hash: d["hash"], winner: d["winner"],
    seat: whole(d["seat"], 0, 3) && seats[d["seat"]] ? d["seat"] : seats.findIndex((x) => x), rev: typeof d["rev"] === "number" ? d["rev"] : 0, kept: d["kept"] !== false,
  };
}

export function trim(list: readonly SavedReplay[]): SavedReplay[] {
  let [recent, kept] = [0, 0];
  return list.filter((r) => (r.kept ? kept++ < KEPT : recent++ < RECENT));
}

export function saveOf(raw: unknown): SaveData {
  const d = loose(raw);
  const last = loose(d["last"]);
  return {
    settings: settingsOf(d["settings"]),
    bindings: bindingsOf(d["bindings"]),
    course: counts(d["course"], COURSES.map((c) => [c.id, c.legs.length])),
    lessons: Object.fromEntries(Object.entries(loose(d["lessons"])).filter(([, v]) => v === 1)) as Record<string, number>,
    replays: (Array.isArray(d["replays"]) ? d["replays"] : []).map(replayOf).filter((r) => r !== null).slice(0, RECENT + KEPT),
    last: Object.fromEntries(Object.entries(last).filter(([, v]) => Number.isInteger(v))) as Record<string, number>,
    lots: lotsOf(d["lots"]),
    training: trainingOf(d["training"]),
    online: onlineOf(d["online"]),
  };
}

const local = (): Shelf | null => {
  try {
    return localStorage;
  } catch {
    return null;
  }
};

export function load(shelf: Shelf | null = local()): SaveData {
  try {
    return saveOf(JSON.parse(shelf?.getItem(KEY) ?? "null"));
  } catch {
    return saveOf(null);
  }
}

export function store(d: SaveData, shelf: Shelf | null = local()): "kept" | "trimmed" | "blocked" {
  const oldest = [...d.replays].reverse();
  const order = [...oldest.filter((r) => !r.kept), ...oldest.filter((r) => r.kept)];
  for (let n = 0; shelf && n <= order.length; n++) {
    const replays = d.replays.filter((r) => order.indexOf(r) >= n);
    try {
      shelf.setItem(KEY, JSON.stringify({ ...d, replays }));
    } catch {
      continue;
    }
    d.replays = replays;
    return n ? "trimmed" : "kept";
  }
  return "blocked";
}

export function wipe(shelf: Shelf | null = local()): void {
  try {
    shelf?.removeItem(KEY);
  } catch {
    return;
  }
}

export function watch(d: SaveData, changed: () => void): void {
  addEventListener("storage", (e) => {
    if (e.key !== KEY) return;
    Object.assign(d, load());
    changed();
  });
}

export const playable = (r: SavedReplay): boolean => r.rev === REV;

export function packWords(tracks: readonly (readonly number[])[]): string {
  const bytes: number[] = [];
  const n = (v: number): void => {
    while (v > 127) {
      bytes.push((v & 127) | 128);
      v >>>= 7;
    }
    bytes.push(v);
  };
  for (const t of tracks) {
    const runs: number[] = [];
    for (let i = 0; i < t.length;) {
      let j = i;
      while (j < t.length && t[j] === t[i]) j++;
      runs.push(j - i, t[i]!);
      i = j;
    }
    n(runs.length);
    for (const v of runs) n(v);
  }
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s);
}

export function unpackWords(s: string): number[][] {
  const raw = atob(s);
  let at = 0;
  const n = (): number => {
    let v = 0;
    for (let k = 0; k < 35; k += 7) {
      if (at >= raw.length) break;
      const b = raw.charCodeAt(at++);
      v |= (b & 127) << k;
      if (b < 128) return v;
    }
    throw new Error("入力の記録が途中で切れている");
  };
  return [0, 1, 2, 3].map(() => {
    const out: number[] = [];
    const len = n();
    for (let i = 0; i < len; i += 2) {
      const c = n();
      const v = n();
      if (c < 0 || out.length + c > LONGEST) throw new Error("入力の記録が長すぎる");
      for (let k = 0; k < c; k++) out.push(v);
    }
    return out;
  });
}
