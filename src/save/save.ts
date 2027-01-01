import { TUNES, type Tune } from "#/audio/index.ts";
import {
  ACTIONS,
  DEVICES,
  barred,
  defaultBindings,
  isPad,
  type Bindings,
} from "#/controls/index.ts";
import { SIDES } from "#/lettering/index.ts";
import { between, flag, loose, whole } from "#/loose.ts";
import { cleanName } from "#/net/index.ts";
import type { Quality } from "#/render/index.ts";
import { KEPT, RECENT, replayOf, type SavedReplay } from "#/replay/index.ts";
import { COURSES, PLAYERS, WATCHED, type Past } from "#/sortie/index.ts";
import { DUMMY, HULLS, defaultTraining, type TrainingOptions } from "#/training/index.ts";
import { CPU, MACHINES } from "#/tuning/index.ts";

export const QUALITIES: readonly Quality[] = ["low", "mid", "high"];
export const FITTED = 0;
export const SCALES: readonly number[] = [0.5, 0.7, 0.85, 1, FITTED];
export const SIZES: readonly number[] = [1, 1.1, 1.2, 1.3, 1.4];
export const REACHES: readonly number[] = [0.86, 1, 1.18];

export interface Settings {
  quality: Quality;
  scale: number;
  size: number;
  sides: number;
  shake: number;
  flash: number;
  reach: number;
  rumble: number;
  sfx: number;
  music: number;
  tune: Tune | "";
  alerts: boolean;
  superCam: boolean;
  fps: boolean;
}

export interface Online {
  name: string;
  delay: number;
  hands: number;
}

export interface Fits {
  battle: number;
  room: number;
}

export interface SaveData {
  crew: readonly string[];
  settings: Settings;
  fits: Fits;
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
const CREW: readonly string[] = MACHINES.map((m) => m.id);
const FIRST_CREW: readonly string[] = [
  "halyard",
  "cutwater",
  "bollard",
  "kedge",
  "fresnel",
  "fid",
  "sextant",
  "harpoon",
  "fender",
  "foghorn",
  "limpet",
  "semaphore",
  "ballast",
  "skipjack",
  "outrigger",
  "capstan",
  "davit",
];

export const DELAYS = 6;

const calm = (): boolean =>
  globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

export const freshSettings = (): Settings => ({
  quality: "mid",
  scale: FITTED,
  size: 1,
  sides: 0,
  shake: calm() ? 0 : 1,
  flash: calm() ? 0.5 : 1,
  reach: 1,
  rumble: 1,
  sfx: 0.8,
  music: 0.55,
  tune: "",
  alerts: true,
  superCam: true,
  fps: false,
});

const nearest = (list: readonly number[], want: number): number =>
  list.toSorted((a, b) => Math.abs(a - want) - Math.abs(b - want))[0]!;

function settingsOf(raw: unknown, aged: boolean): Settings {
  const d = loose(raw);
  const base = freshSettings();
  const want = between(d["scale"], 0, 1, base.scale);
  return {
    quality: QUALITIES.find((x) => x === d["quality"]) ?? base.quality,
    scale: aged && want === 1 ? FITTED : nearest(SCALES, want),
    size: nearest(SIZES, between(d["size"], 0, 9, base.size)),
    sides: whole(d["sides"], 0, SIDES.length - 1) ? d["sides"] : base.sides,
    shake: between(d["shake"], 0, 1, base.shake),
    flash: between(d["flash"], 0, 1, base.flash),
    reach: nearest(REACHES, between(d["reach"], 0, 9, base.reach)),
    rumble: between(d["rumble"], 0, 1, base.rumble),
    sfx: between(d["sfx"], 0, 1, base.sfx),
    music: between(d["music"], 0, 1, base.music),
    tune: Object.keys(TUNES).find((k): k is Tune => k === d["tune"]) ?? base.tune,
    alerts: flag(d["alerts"], base.alerts),
    superCam: flag(d["superCam"], base.superCam),
    fps: flag(d["fps"], base.fps),
  };
}

function bindingsOf(raw: unknown): Bindings {
  const base = defaultBindings();
  const saved = loose(raw);
  for (const id of DEVICES) {
    const old = loose(saved[id]);
    const fits = (v: unknown): v is string =>
      typeof v === "string" &&
      (v === "" ||
        (isPad(id)
          ? /^(b\d{1,2}|x\d[+-]|x9:\d)$/.test(v)
          : /^[A-Za-z][A-Za-z0-9]{0,30}$/.test(v) && !barred(v)));
    const given = ACTIONS.filter((a) => fits(old[a]) && (a === "pause" || old[a] !== "Escape"));
    const set = { ...base[id] };
    for (const a of given) set[a] = old[a] as string;
    const used = new Set<string>();
    const settle = (a: (typeof ACTIONS)[number]): void => {
      if (used.has(set[a]))
        set[a] =
          [base[id][a], base[id].burst].find(
            (c) => !used.has(c) && !given.some((g) => set[g] === c),
          ) ?? "";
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
  return Object.fromEntries(
    ids
      .filter(([id]) => typeof d[id] === "number" && (d[id] as number) > 0)
      .map(([id, max]) => [id, Math.round(between(d[id], 0, max, 0))]),
  );
}

function trainingOf(raw: unknown): TrainingOptions {
  const d = loose(raw);
  const base = defaultTraining();
  const out = {
    ...base,
    dummy: DUMMY.find((x) => x.id === d["dummy"] && x.id !== "play")?.id ?? base.dummy,
  };
  if (whole(d["level"], 0, CPU.levels.length - 1)) out.level = d["level"];
  out.hull = HULLS.find((v) => v === d["hull"]) ?? base.hull;
  for (const k of ["keys", "stun", "boost", "homing", "boxes", "heal", "ex"] as const)
    out[k] = flag(d[k], base[k]);
  return out;
}

function reseated(raw: unknown): Record<string, unknown> {
  const d = loose(raw);
  const crew: readonly unknown[] = Array.isArray(d["crew"]) ? d["crew"] : FIRST_CREW;
  const seat = (v: unknown): unknown => {
    if (!whole(v, 0, Infinity)) return v;
    const i = CREW.indexOf(crew[v] as string);
    return i < 0 ? null : i;
  };
  const seats = (v: unknown): unknown => (Array.isArray(v) ? v.map(seat) : v);
  const last = { ...loose(d["last"]) };
  for (const k of [...PLAYERS, ...WATCHED]) if (k in last) last[k] = seat(last[k]);
  const lots = loose(d["lots"]);
  const replays = d["replays"];
  return {
    ...d,
    last,
    lots: { own: seats(lots["own"]), rest: seats(lots["rest"]) },
    replays: Array.isArray(replays)
      ? replays.map((r) => {
          const setup = loose(loose(r)["setup"]);
          const slots = setup["slots"];
          if (!Array.isArray(slots)) return r as unknown;
          const moved = slots.map((s: unknown) =>
            s === null ? s : { ...loose(s), machine: seat(loose(s)["machine"]) },
          );
          return { ...loose(r), setup: { ...setup, slots: moved } };
        })
      : replays,
  };
}

function lotsOf(raw: unknown): Past {
  const d = loose(raw);
  const list = (v: unknown): number[] => [
    ...new Set(
      Array.isArray(v) ? v.filter((x): x is number => whole(x, 0, MACHINES.length - 1)) : [],
    ),
  ];
  return { own: list(d["own"]), rest: list(d["rest"]) };
}

function onlineOf(raw: unknown): Online {
  const d = loose(raw);
  return {
    name: cleanName(d["name"]),
    delay: whole(d["delay"], 0, DELAYS) ? d["delay"] : 0,
    hands: d["hands"] === 2 ? 2 : 1,
  };
}

export function saveOf(raw: unknown): SaveData {
  const d = reseated(raw);
  const last = loose(d["last"]);
  const fits = loose(d["fits"]);
  const pixels = (v: unknown): number => Math.round(between(v, 0, 1e9, 0));
  return {
    crew: CREW,
    settings: settingsOf(d["settings"], !("fits" in d)),
    fits: { battle: pixels(fits["battle"]), room: pixels(fits["room"]) },
    bindings: bindingsOf(d["bindings"]),
    course: counts(
      d["course"],
      COURSES.map((c) => [c.id, c.legs.length]),
    ),
    lessons: Object.fromEntries(
      Object.entries(loose(d["lessons"])).filter(([, v]) => v === 1),
    ) as Record<string, number>,
    replays: (Array.isArray(d["replays"]) ? d["replays"] : [])
      .map(replayOf)
      .filter((r) => r !== null)
      .slice(0, RECENT + KEPT),
    last: Object.fromEntries(Object.entries(last).filter(([, v]) => Number.isInteger(v))) as Record<
      string,
      number
    >,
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
