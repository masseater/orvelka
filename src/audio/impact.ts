import { type ActionDef, CARDS, type Look, type MeleeDef, type ShotSpec, isMelee } from "../tuning.ts";
import { MIGHT, STRIKES } from "../view/strike.ts";

export type Impact = "cut" | "bash" | "scorch" | "chip" | "hit" | "snare";

const HOT: ReadonlySet<Look> = new Set<Look>(["beam", "lance", "flare", "laser"]);
const LIVE: ReadonlySet<string> = new Set(["kedge|lance", "bollard|lance", "capstan|lance", "outrigger|lance"]);
const LIT: ReadonlySet<string> = new Set(["fresnel|pulse", "skipjack|lamp"]);
const SMALL: ReadonlySet<Look> = new Set<Look>(["tracer", "needle", "dart"]);
const PINPRICK = 40;
const EDGED: ReadonlySet<string> = new Set(["halyard", "cutwater", "fid", "sextant", "harpoon", "semaphore", "skipjack"]);

export const armOf = (source: string, look: Look): string => `${source.split(".")[0]}|${look}`;
export const burning = (source: string, look: Look): boolean => LIT.has(armOf(source, look)) || (HOT.has(look) && !LIVE.has(armOf(source, look)));

const swung = (id: string, stage: number): Impact => {
  const might = MIGHT[id];
  const strike = STRIKES[id]?.[stage] ?? STRIKES[id]?.at(-1) ?? might?.strike ?? might?.last;
  return (strike ? strike.tool === "blade" || strike.tool === "pole" : EDGED.has(id.split(".")[0]!)) ? "cut" : "bash";
};

const chain = (s: ShotSpec | undefined): ShotSpec[] => (s ? [s, ...chain(s.child), ...chain(s.leave)] : []);
const landed = (id: string, s: ShotSpec): Impact => (s.look === "net" ? "snare" : s.look === "claw" ? "bash" : burning(id, s.look) ? "scorch" : SMALL.has(s.look) && s.dmg < PINPRICK ? "chip" : "hit");

export const shotsOf = (def: ActionDef | MeleeDef): ShotSpec[] => {
  if (isMelee(def)) return [];
  const own = (def.spawns ?? []).flatMap((q) => chain(q.shot));
  return own.length ? own : (def.assist ?? []).flatMap((h) => [...(h.spawns ?? []).flatMap((q) => chain(q.shot)), ...chain(h.shot)]);
};

const FLOWN: ReadonlyMap<string, Impact> = new Map([...CARDS.values()].flatMap(({ id, def }): [string, Impact][] => {
  if (isMelee(def)) return [];
  const helpers = def.assist ?? [];
  const shots = shotsOf(def);
  const worst = shots.reduce<ShotSpec | undefined>((a, b) => (a && a.dmg >= b.dmg ? a : b), undefined);
  if (worst) return [[id, landed(id, worst)]];
  const striker = helpers.find((h) => h.blow);
  return striker ? [[id, swung(striker.act, 0)]] : [];
}));

const CLUTCH: ReadonlySet<string> = new Set([...CARDS.values()].filter(({ def }) => shotsOf(def).some((s) => s.look === "claw" && (s.hit === "stun" || s.hit === "pull"))).map((c) => c.id));
export const clutches = (source: string): boolean => CLUTCH.has(source);

export const impactOf = (source: string, stage: number): Impact => FLOWN.get(source) ?? swung(source, stage);
