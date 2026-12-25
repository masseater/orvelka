import { expect } from "vite-plus/test";
import { armsOf, cutBars, kinsOf, opensAt, type Arm, type Exit, type Link } from "#/links.ts";
import { spacing } from "#/menu/index.ts";
import {
  armOf,
  bySlot,
  createWorld,
  cutOpen,
  fixed,
  forkOpen,
  forksNow,
  moveKey,
  routeOpen,
  stageTiming,
  type Fighter,
} from "#/sim/index.ts";
import {
  CARDS,
  KIND,
  LEVERS,
  MACHINES,
  formAfter,
  isMelee,
  machineIndex,
  trunk,
  turnsOf,
  type ActionDef,
  type MeleeDef,
  type MoveCard,
  type MoveKey,
} from "#/tuning/index.ts";
import { dossierPanel, entriesOf } from "./dossier.ts";
import { GOALS, SIZE, TIP, planOf, termsOf, timingsOn, wide, type Chip } from "./plan.ts";

const ESCAPES = ["step", "jump", "morph"] as const;
const ARMS = ["main", "sub", "spShot", "spMelee"] as const;
const tip = (key: string): string => key.slice(key.lastIndexOf(".") + 1);
const movesOf = (machine: number): MoveCard[] =>
  [...CARDS.values()].filter(
    (c) => c.machine === machine && !c.fly && c.weapon !== "counter" && c.weapon !== "super",
  );
const keyOf = (d: ActionDef | MeleeDef): MoveKey => CARDS.get(d.id)!.key as MoveKey;

function doing(machine: number, card: MoveCard, mode: number): Fighter {
  const f = bySlot(
    createWorld({
      stage: 0,
      seed: 1,
      slots: [{ machine, burst: 0 }, null, { machine: 0, burst: 0 }, null],
    }),
    0,
  )!;
  Object.assign(
    f,
    isMelee(card.def)
      ? { action: null, meleeKey: tip(card.key), meleePhase: 1 }
      : { action: card.def, meleeKey: "" },
    { mode },
  );
  return f;
}

const atHand = (f: Fighter): Set<string> =>
  new Set(
    [undefined, ...LEVERS]
      .flatMap((lean) => [...ARMS, "melee" as const].map((by) => armOf(f, by, lean)))
      .flatMap((a) => (a ? [keyOf(a)] : [])),
  );

const TURNS = (["n", "f", "s", "b"] as const).map((k): MoveKey => `melee.${k}`);
const turns = (f: Fighter, k: string): boolean =>
  trunk(moveKey(f)) !== "melee" ||
  trunk(k) !== "melee" ||
  turnsOf(f.machine, f.mode, moveKey(f), f.meleeStage).some((to) => k === `melee.${to}`);

function opened(f: Fighter, card: MoveCard): string[] {
  const blade = !isMelee(card.def) && card.def.weapon === "melee";
  const out = ESCAPES.filter((e) =>
    card.weapon === "melee" && e === "step" ? false : (blade && e === "step") || routeOpen(f, e),
  ) as string[];
  for (const k of atHand(f)) if (turns(f, k) && routeOpen(f, k as MoveKey)) out.push(k);
  return [
    ...(fixed(f) ? [] : out),
    ...forksNow(f)
      .filter((b) => forkOpen(f, b))
      .map((b) => b.to.id),
  ].sort();
}

function drawn(links: readonly Link[], f: Fighter, def: ActionDef | MeleeDef): string[] {
  const swing = isMelee(def) ? stageTiming(f) : null;
  const reached = ({ when, until, fork }: Link): boolean => {
    if (f.moveFrame > until || (fork && !forksNow(f).some((b) => b.to.id === fork.to.id)))
      return false;
    if (when === "start") return true;
    if (when === "hit") return f.hitsLanded > 0;
    if (when === "last" && opensAt(def, when) === Infinity)
      return (
        f.hitsLanded > 0 &&
        (!swing ||
          (f.meleeStage === (def as MeleeDef).stages.length - 1 && f.moveFrame >= swing.past))
      );
    if (!swing) return f.moveFrame >= opensAt(def, when);
    return f.moveFrame >= (when === "fire" ? swing.at : Number(when));
  };
  return [
    ...new Set(
      links
        .filter(reached)
        .flatMap((l) =>
          l.fork
            ? [l.fork.to.id]
            : l.exit === "leave"
              ? [l.to]
              : (l.to === "melee" ? TURNS : l.into.map((c) => c.key)).filter(
                  (k) => atHand(f).has(k) && turns(f, k),
                ),
        ),
    ),
  ].sort();
}

function agree(machine: number, { cards, modes, key }: Arm, links: readonly Link[]): void {
  for (const mode of modes)
    for (const card of cards.filter((c) => c.mode < 0 || c.mode === mode)) {
      const f = doing(machine, card, mode);
      const { def } = card;
      for (const stage of isMelee(def) ? def.stages.keys() : [0])
        for (const hits of isMelee(def) || def.blow ? [0, 1] : [0]) {
          Object.assign(f, { meleeStage: stage, hitsLanded: hits });
          const link = isMelee(def) ? stageTiming(f).link : 1;
          const end = isMelee(def) ? stageTiming(f).end : def.total;
          for (let af = isMelee(def) || !hits ? link : opensAt(def, "fire"); af <= end; af++) {
            Object.assign(f, {
              moveFrame: af,
              mode: !isMelee(def) && af >= def.start ? formAfter(def, mode) : mode,
            });
            expect(
              drawn(
                links.filter((l) => l.modes.includes(mode)),
                f,
                def,
              ),
              `${MACHINES[machine]!.id} ${key} 形態${mode} ${stage + 1}段目 当たり${hits} ${af}F`,
            ).toEqual(opened(f, card));
          }
        }
    }
}

function hitsAgree(machine: number, a: Arm): void {
  const [card] = a.cards;
  const { def } = card!;
  if (!isMelee(def)) return;
  const all = def.stages.map((_, i) => i + 1);
  for (const l of a.links)
    if (l.fork) {
      const f = Object.assign(doing(machine, card!, l.modes[0]!), { burstLeft: 1 });
      const open = all.filter((n) =>
        forksNow(Object.assign(f, { meleeStage: n - 1 })).some((b) => b.to.id === l.fork!.to.id),
      );
      const said = /([\d・]+)段目/
        .exec(termsOf(machine, a, l))?.[1]
        ?.split("・")
        .map(Number);
      expect(
        said ? all.filter((n) => said.includes(n)) : [...new Set([...all.slice(0, -1), ...open])],
        `${def.id} ${l.fork.to.id}`,
      ).toEqual(open);
    }
}

export function linksMatch(machine: number): void {
  for (const a of armsOf(machine)) agree(machine, a, a.links);
  const { kins, shared } = kinsOf(machine);
  for (const k of kins)
    for (const a of k.strings) {
      agree(machine, a, [...k.links, ...shared]);
      hitsAgree(machine, a);
    }
}

export function cutsMatch(machine: number): void {
  const all = movesOf(machine);
  for (const charge of all) {
    const bars = cutBars(charge);
    if (!bars) continue;
    for (const from of all) {
      const f = doing(machine, from, Math.max(0, from.mode));
      Object.assign(f, { meleeStage: 0, moveFrame: 1 });
      if (!fixed(f))
        expect(cutOpen(f, charge.def as ActionDef), `${from.id} から ${charge.id}`).toBe(
          !bars.includes(from),
        );
    }
  }
}

export function pageHolds(machine: number): void {
  const m = MACHINES[machine]!;
  const entries = entriesOf(machine);
  expect(new Set(entries.map((e) => e.id)).size, m.id).toBe(entries.length);
  expect(
    entries.every((e) => e.label),
    m.id,
  ).toBe(true);
  const pages = entries.map((_, i) => dossierPanel(machine, i, (a) => `<${a}>`).html);
  for (const html of pages)
    expect(html, m.id).not.toMatch(/undefined|NaN|Infinity|\[object|<text[^>]*><\/text>/);
  const said = [
    m.name,
    m.kana,
    KIND[m.kind].name,
    m.character.plan,
    ...m.character.strong,
    ...m.character.weak,
    ...[...m.character.beats, ...m.character.fears]
      .map((id) => MACHINES[machineIndex(id)]!)
      .flatMap((x) => (x.draft ? [] : [x.kana])),
    m.actions.super.label,
    ...(m.morph ? [m.morph.name, ...Object.values(m.morph.arms).map((d) => d.label)] : []),
    ...m.branches.map((b) => b.to.label),
  ];
  for (const text of said) expect(pages[0], `${m.id} ${text}`).toContain(text);
  expect(pages[0], m.id).toContain(spacing(machine));
  const whole = pages.join("");
  for (const c of movesOf(machine))
    for (const text of [
      c.def.label,
      ...(c.weapon === "melee" ? [] : [(c.def.help ?? "").split("。").findLast(Boolean) ?? ""]),
    ])
      expect(whole, `${c.id} ${text}`).toContain(text);
}

interface Box {
  what: string;
  x: number;
  r: number;
  top: number;
  low: number;
}

const across = (list: readonly Box[], others: readonly Box[]): string[] =>
  list.flatMap((p) =>
    others
      .filter((q) => p.r > q.x && q.r > p.x && p.low > q.top && q.low > p.top)
      .map((q) => `${p.what} と ${q.what}`),
  );
const clashes = (list: readonly Box[]): string[] =>
  list.flatMap((p, k) => across([p], list.slice(k + 1)));

const CLEAR = 4;
const chipBox = (id: string, { x, y, w, k, terms, text, link }: Chip): Box => ({
  what: `${id} ${terms} ${text}`,
  x,
  r: x + w,
  top: y - (SIZE.chip / 2 + (link.exit === "leave" ? TIP : 0)) * k,
  low: y + (SIZE.chip / 2) * k,
});
const textBox = (
  id: string,
  { x, y, text }: { x: number; y: number; text: string },
  w = wide(text) * SIZE.note,
): Box => ({
  what: `${id} ${text}`,
  x,
  r: x + w,
  top: y - 12,
  low: y + (/[^\dF]/.test(text) ? 2 : 0),
});

export function figureFits(machine: number): void {
  const { id } = MACHINES[machine]!;
  const { k, tracks, blocks } = planOf(machine);
  const said = (exit: Exit | null): Box[] =>
    tracks.flatMap((t) =>
      timingsOn(t, exit, SIZE.edge / k).map((q) => textBox(`${id} ${t.arm.key}`, q)),
    );
  const rows = tracks.flatMap(({ arm, y, notes, name, chips }) => {
    const what = `${id} ${arm.key}`;
    const top = y - 10 - notes.length * 12;
    return [
      ...chips.map((c) => chipBox(what, c)),
      {
        what: `${what} の名前`,
        x: SIZE.label,
        r: SIZE.label + Math.max(name, ...notes.map((n) => wide(n) * SIZE.note)),
        top,
        low: top + 20 + notes.length * 21,
      },
    ];
  });
  const lines = (pad: number): Box[] =>
    tracks.flatMap(({ arm, y, bend, chips }) =>
      chips.flatMap(({ x, w, link: { exit } }) => {
        const level = y + (exit === "leave" ? -bend : bend);
        return exit === "leave" || exit === "fall"
          ? [
              {
                what: `${id} ${arm.key} の線`,
                x: x + w / 2 + 12,
                r: SIZE.edge / k,
                top: level - pad,
                low: level + pad,
              },
            ]
          : [];
      }),
    );
  expect(clashes([...rows, ...said(null), ...lines(0)])).toEqual([]);
  expect(across(said(null), lines(CLEAR))).toEqual([]);
  for (const { exit, name } of GOALS)
    expect(clashes([...rows, ...said(exit)]), `${name}を選んだとき`).toEqual([]);
  for (const { arm, from, name } of tracks)
    expect(from, `${id} ${arm.key} の帯`).toBeGreaterThan(SIZE.label + name);
  expect(
    Math.max(...tracks.map((t) => t.to), ...[...rows, ...said(null)].map((b) => b.r)) * k,
    id,
  ).toBeLessThanOrEqual(SIZE.edge + 0.01);
  expect(
    Math.max(...[...rows, ...[null, ...GOALS.map((g) => g.exit)].flatMap(said)].map((b) => b.low)) *
      k,
    id,
  ).toBeLessThanOrEqual(SIZE.tall);
  blocks.forEach((b, i) => {
    const next = blocks[i + 1];
    const what = `${id} ${b.name}`;
    const boxes = [
      ...b.words.map((w) => textBox(what, w, w.w)),
      ...b.chips.map((c) => chipBox(what, c)),
    ];
    expect(clashes(boxes)).toEqual([]);
    expect(b.y + b.tall, what).toBeLessThanOrEqual(
      next ? next.y - SIZE.ceiling - 8 : SIZE.tall + 1,
    );
    expect(Math.max(...boxes.map((x) => x.r)) * b.k, what).toBeLessThanOrEqual(
      SIZE.wide - SIZE.port,
    );
  });
}

export function figureReads(machine: number): void {
  const { id } = MACHINES[machine]!;
  const { k, tracks, blocks } = planOf(machine);
  expect(k, `${id} の${tracks.length}行の字の大きさ`).toBeGreaterThanOrEqual(0.85);
  for (const { arm, chips } of tracks)
    expect(
      k * Math.min(1, ...chips.map((c) => c.k)),
      `${id} ${arm.key} の札${chips.length}枚の字の大きさ`,
    ).toBeGreaterThanOrEqual(0.8);
  for (const b of blocks) expect(b.k, `${id} ${b.name} の字の大きさ`).toBeGreaterThanOrEqual(0.85);
}
