import { roundOf } from "#/mech/index.server.ts";
import {
  BURSTS,
  CARDS,
  MACHINES,
  STAGES,
  isMelee,
  type BurstId,
  type Look,
  type MachineSpec,
  type ShotSpec,
} from "#/tuning/index.ts";

const STANDARD_LOOKS: ReadonlySet<Look> = new Set([
  "beam",
  "lance",
  "laser",
  "tracer",
  "bolt",
  "shell",
  "missile",
  "lob",
  "mine",
  "hook",
]);

export interface ShotEntry {
  id: string;
  label: string;
  look: Look;
  cardId: string;
  machine: number;
  spec: ShotSpec;
  body: string | undefined;
}

export interface EffectEntry {
  id: string;
  label: string;
  kind: "burst" | "hit" | "blast" | "guard" | "parry" | "clash" | "blade" | "demise" | "jets";
  burst?: BurstId;
}

export interface SceneEntry {
  id: string;
  label: string;
  kind: "app" | "bench";
  burst?: BurstId;
  stage?: number;
  machine?: number;
}

export const discoverMechs = (): MachineSpec[] => [...MACHINES].sort((a, b) => b.cost - a.cost);

export const discoverSupers = (): {
  id: string;
  label: string;
  machine: number;
  cardId: string;
}[] =>
  discoverMechs().flatMap((m) => {
    const machine = MACHINES.indexOf(m);
    const card = [...CARDS.values()].find((c) => c.machine === machine && c.weapon === "super");
    return card ? [{ id: m.id, label: `${m.name}  ${m.cost}`, machine, cardId: card.id }] : [];
  });

export const discoverStages = (): { id: string; label: string; stage: number }[] =>
  STAGES.map((s, stage) => ({ id: s.id, label: `${s.name}  ${s.kana}`, stage }));

function collectShots(cardId: string, machine: number, spec: ShotSpec, out: ShotEntry[]): void {
  const body = roundOf(cardId, spec.look);
  const massive = spec.look === "laser" && spec.radius >= 6;
  const standard = STANDARD_LOOKS.has(spec.look) && !spec.lure;
  const ownBody = body && body !== spec.look ? body : "";
  const id = standard
    ? `${spec.look}${ownBody ? `-${ownBody}` : ""}${massive ? "-heavy" : ""}`
    : `${spec.look}${ownBody ? `-${ownBody}` : ""}${spec.lure ? "-lure" : ""}${spec.look === "wave" && cardId.startsWith("foghorn.") ? "-bell" : ""}${spec.look === "spear" && cardId.startsWith("fid.") ? "-thread" : ""}`;
  const labelParts = [
    spec.look.toUpperCase(),
    ownBody ? ownBody.toUpperCase() : "",
    massive ? "HEAVY" : "",
    spec.lure ? "LURE" : "",
    `· ${cardId}`,
  ].filter(Boolean);
  out.push({ id, label: labelParts.join(" "), look: spec.look, cardId, machine, spec, body });
  if (spec.child) collectShots(cardId, machine, spec.child, out);
  if (spec.leave) collectShots(cardId, machine, spec.leave, out);
}

export function discoverShots(): ShotEntry[] {
  const all: ShotEntry[] = [];
  for (const card of CARDS.values()) {
    const spawns = isMelee(card.def)
      ? card.def.stages.flatMap((s) => s.spawns ?? [])
      : [...(card.def.spawns ?? []), ...(card.def.assist ?? []).flatMap((a) => a.spawns ?? [])];
    for (const sp of spawns) collectShots(card.id, card.machine, sp.shot, all);
  }
  const seen = new Map<string, ShotEntry>();
  for (const entry of all) {
    const prev = seen.get(entry.id);
    if (!prev || entry.spec.radius > prev.spec.radius) seen.set(entry.id, entry);
  }
  return [...seen.values()].sort(
    (a, b) =>
      Number(!STANDARD_LOOKS.has(a.look)) - Number(!STANDARD_LOOKS.has(b.look)) ||
      a.id.localeCompare(b.id),
  );
}

export function discoverEffects(): EffectEntry[] {
  return [
    ...BURSTS.map((b): EffectEntry => ({
      id: `burst-${b.id}`,
      label: `BURST ${b.name} (${b.reading})`,
      kind: "burst",
      burst: b.id,
    })),
    { id: "hit", label: "HIT", kind: "hit" },
    { id: "blast", label: "BLAST", kind: "blast" },
    { id: "guard", label: "GUARD", kind: "guard" },
    { id: "parry", label: "DEFLECT", kind: "parry" },
    { id: "clash", label: "CLASH", kind: "clash" },
    { id: "blade", label: "BLADE SLASH", kind: "blade" },
    { id: "demise", label: "DEMISE", kind: "demise" },
    { id: "jets", label: "BOOST JETS", kind: "jets" },
  ];
}

export function discoverScenes(): SceneEntry[] {
  const mechs = discoverMechs();
  return [
    { id: "title", label: "TITLE", kind: "bench" },
    { id: "select", label: "SELECT  2 ON 2", kind: "app" },
    { id: "versus", label: "VERSUS", kind: "bench" },
    { id: "dossier", label: "DOSSIER", kind: "app" },
    ...BURSTS.map((b, i): SceneEntry => ({
      id: `burst-${b.id}`,
      label: `BURST  ${b.name} ${b.reading}`,
      kind: "bench",
      burst: b.id,
      machine: MACHINES.indexOf(mechs[i % mechs.length]!),
    })),
    { id: "burst-aura", label: "BURST AURA", kind: "bench", burst: 0, machine: 0 },
    { id: "opening", label: "OPENING", kind: "bench", stage: 0 },
    ...STAGES.map((s, stage): SceneEntry => ({
      id: `battle-${s.id}`,
      label: `BATTLE  ${s.name}`,
      kind: "bench",
      stage,
    })),
    { id: "finish", label: "FINISH", kind: "bench", stage: 0 },
    { id: "victory", label: "VICTORY", kind: "bench", stage: 0 },
  ];
}
