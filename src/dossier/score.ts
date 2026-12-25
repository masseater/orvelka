import { expect } from "vite-plus/test";
import { BTN, isReacting } from "#/sim/index.ts";
import { push, type Bout, type Press } from "#/sparring/index.ts";
import { CARDS, MACHINES, isMelee, type Button, type Lever } from "#/tuning/index.ts";
import { endOf, nameOf, scoreOf, type Lane, type Line } from "./chains.ts";
import { faceOff, heldOf, swinging } from "./combos.ts";
import { dossierPanel, entriesOf, twinOf, type View } from "./dossier.ts";
import { followsOf } from "./follows.ts";
import { SIZE, wide } from "./plan.ts";

const SAID = /^(ステップ|ステ|ダッシュ)?(←→|↑|↓)?(溜)?([ABC+]+)$/;
const GRIPS: Record<string, Button | "super"> = {
  A: "main",
  B: "melee",
  "A+B": "sub",
  "A+C": "spShot",
  "B+C": "spMelee",
  "A+B+C": "super",
};
const WAYS: Record<string, Lever> = { "←→": "side", "↑": "fore", "↓": "back" };

interface Said {
  lead: string;
  charged: boolean;
  press: Press;
}

function readOf(text: string): Said {
  const [, lead = "", way, charged, grip] = SAID.exec(text) ?? [];
  if (!grip || !GRIPS[grip]) throw new Error(`読めない札 ${text}`);
  return {
    lead,
    charged: charged !== undefined,
    press: push(GRIPS[grip], way ? WAYS[way] : undefined),
  };
}

function perform(b: Bout, { lead, charged, press }: Said): void {
  if (lead === "ダッシュ") {
    for (const btn of [BTN.jump, 0, BTN.jump]) b.step({ btn, x: 0, y: 1 });
    b.wait(4, { btn: 0, x: 0, y: 1 });
  } else if (lead) for (const x of [1, 0, 1] as const) b.step({ btn: 0, x, y: 0 });
  if (charged) b.held = 0;
  else b.begin(press, 26);
}

const SLACK = 0.02;
const APART = [
  [70, 50],
  [38, 28],
  [1, 14],
] as const;
const spotsOf = ({ reach }: Line): number[] =>
  reach ? APART.filter(([least]) => reach >= least).map(([, apart]) => apart) : [28];

function play({ follow, card, press }: Lane, { spans }: Line, apart: number): Bout {
  const b = faceOff(
    {
      machine: card.machine,
      mode: Math.max(0, card.mode),
      held: heldOf(card),
      burst: follow.burst,
    },
    apart,
  );
  const kept = !isMelee(card.def) && card.def.loop ? readOf(press).press : undefined;
  const hold = (): Press | undefined => (isReacting(b.foe) ? undefined : kept);
  const hits = [...new Set(spans.flatMap((s) => s.beat.hits))].sort((p, q) => p - q);
  perform(b, readOf(press));
  for (const s of spans.slice(1)) {
    const said = readOf(s.text);
    const seen = hits.filter((h) => h <= s.since);
    for (
      let i = 0;
      i < 200 && (new Set(b.blows.map((k) => k.at)).size < seen.length || swinging(b));
      i++
    )
      b.step(hold());
    while (b.at < b.last + s.since - seen.at(-1)! - (said.lead ? 2 : 0)) b.step(hold());
    perform(b, said);
  }
  b.until((q) => q.forced >= 0 || !isReacting(q.foe), 200);
  return b;
}

export function playsAsWritten(machine: number): void {
  for (const lane of scoreOf(machine).lanes)
    for (const line of lane.lines) {
      const { damage, spans } = line;
      const ends = spotsOf(line)
        .map((apart) => play(lane, line, apart))
        .map(({ moves, dealt, forced }) => ({
          moves: moves.filter((m) => !m.auto && m.id.includes(".")).map((m) => m.id),
          damage: Math.abs(dealt - damage) > damage * SLACK ? dealt : damage,
          felled: forced >= 0,
        }));
      expect(
        ends,
        `${MACHINES[machine]!.id} ${lane.press} ${spans.map((s) => s.text).join(" ")}`,
      ).toContainEqual({ moves: spans.map((s) => s.beat.id), damage, felled: true });
    }
}

export function chainsFit(machine: number): void {
  const { x, band, lanes } = scoreOf(machine);
  expect(band, `${MACHINES[machine]!.id} の帯の高さ`).toBeGreaterThanOrEqual(SIZE.code);
  let low = 0;
  for (const lane of lanes) {
    const what = `${MACHINES[machine]!.id} ${lane.card.id}`;
    expect(SIZE.label + nameOf(lane), what).toBeLessThan(
      x - (lane.lines.some((l) => l.reach) ? 60 : 12),
    );
    for (const { spans, y, k, damage } of lane.lines) {
      expect(k, `${what} の札の字の大きさ`).toBeGreaterThanOrEqual(0.8);
      expect(y - band / 2, what).toBeGreaterThan(low);
      low = y + band / 2;
      spans.forEach((s, i) => {
        expect(s.w, `${what} ${s.text}`).toBeGreaterThanOrEqual(wide(s.text) * SIZE.code * k);
        expect(s.x, `${what} ${s.text}`).toBeGreaterThanOrEqual(
          i ? spans[i - 1]!.x + spans[i - 1]!.w : x,
        );
      });
      expect(
        endOf({ spans, y, k, damage, reach: 0 }) + 9 + String(damage).length * 20,
        what,
      ).toBeLessThanOrEqual(SIZE.wide);
    }
  }
  expect(low, MACHINES[machine]!.id).toBeLessThanOrEqual(SIZE.tall);
}

export function chainsHold(machine: number): void {
  const { id } = MACHINES[machine]!;
  const follows = followsOf(machine);
  expect(follows.length, id).toBeGreaterThan(0);
  for (const { quick, full } of follows)
    for (const { beats, damage } of [quick, ...(full ? [full] : [])])
      expect(
        beats.reduce((n, b) => n + b.damage, 0),
        id,
      ).toBe(damage);
  const entries = entriesOf(machine, "combo");
  expect(new Set(entries.map((e) => e.id)).size, id).toBe(entries.length);
  const pages = entries.map((_, i) => dossierPanel(machine, i, (a) => `<${a}>`, "combo").html);
  for (const html of pages)
    expect(html, id).not.toMatch(/undefined|NaN|Infinity|\[object|<text[^>]*><\/text>/);
  follows.forEach(({ quick, full }, i) => {
    for (const { beats, damage } of [quick, ...(full ? [full] : [])]) {
      expect(pages[0], id).toContain(`>${damage}</text>`);
      expect(pages[i + 1], id).toContain(`>${damage}</h2>`);
      for (const b of beats)
        expect(pages[i + 1], id).toContain(
          `<b>${CARDS.get(b.id)!.def.label}</b><em>${b.damage}</em>`,
        );
    }
  });
}

export function flipKeeps(machine: number): void {
  const VIEWS: readonly View[] = ["cancel", "combo"];
  for (const [i, view] of VIEWS.entries()) {
    const [here, there] = [entriesOf(machine, view), entriesOf(machine, VIEWS[1 - i])].map((list) =>
      list.map((e) => e.id),
    );
    for (const row of here!) {
      const to = twinOf(machine, row, VIEWS[1 - i]!);
      expect(there, `${MACHINES[machine]!.id} ${row}`).toContain(to);
      if (there!.includes(row)) expect(to).toBe(row);
    }
  }
}
