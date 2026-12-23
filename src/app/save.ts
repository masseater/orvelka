import type { Quality } from "../view/pipeline.ts";
import type { MatchSetup } from "../sim/state.ts";
import { type Bindings, defaultBindings } from "./devices.ts";

export interface Settings {
  quality: Quality;
  scale: number;
  shake: number;
  sfx: number;
  music: number;
  alerts: boolean;
  fps: boolean;
}

export interface SavedReplay {
  name: string;
  at: number;
  setup: MatchSetup;
  words: string;
  frames: number;
  hash: number;
  winner: number;
  rev?: number;
}

export interface SaveData {
  settings: Settings;
  bindings: Bindings;
  course: Record<string, number>;
  lessons: Record<string, number>;
  replays: SavedReplay[];
  last: Record<string, number>;
}

const KEY = "orvelka.save.v1";

const fresh = (): SaveData => ({
  settings: { quality: "mid", scale: 1, shake: 1, sfx: 0.8, music: 0.45, alerts: true, fps: false },
  bindings: defaultBindings(),
  course: {},
  lessons: {},
  replays: [],
  last: {},
});

function rebound(base: Bindings, saved: Partial<Record<keyof Bindings, Partial<Bindings[keyof Bindings]>>>): Bindings {
  const out = { ...base };
  for (const id of Object.keys(base) as (keyof Bindings)[]) {
    const old = saved[id];
    if (!old) continue;
    out[id] = { ...base[id], ...old };
    if (old.line === undefined && Object.values(old).includes(base[id].line)) {
      const taken = (Object.keys(old) as (keyof typeof old)[]).find((a) => old[a] === base[id].line)!;
      out[id][taken] = Object.values(old).includes(base[id].burst) ? "" : base[id].burst;
    }
  }
  return out;
}

export function load(): SaveData {
  const base = fresh();
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return base;
    const d = JSON.parse(raw) as Partial<SaveData>;
    return { ...base, ...d, settings: { ...base.settings, ...d.settings }, bindings: rebound(base.bindings, d.bindings ?? {}) };
  } catch {
    return base;
  }
}

export function store(d: SaveData): void {
  for (;;) {
    try {
      localStorage.setItem(KEY, JSON.stringify(d));
      return;
    } catch {
      if (!d.replays.length) return;
      d.replays.pop();
    }
  }
}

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
    let k = 0;
    for (;;) {
      const b = raw.charCodeAt(at++);
      v |= (b & 127) << k;
      if (b < 128) return v;
      k += 7;
    }
  };
  return [0, 1, 2, 3].map(() => {
    const out: number[] = [];
    const len = n();
    for (let i = 0; i < len; i += 2) {
      const c = n();
      const v = n();
      for (let k = 0; k < c; k++) out.push(v);
    }
    return out;
  });
}
