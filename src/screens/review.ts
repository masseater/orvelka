import { tintOf } from "#/faces/index.ts";
import { esc } from "#/html.ts";
import type { Result } from "#/match/index.ts";
import type { Page, Row } from "#/menu/index.ts";
import { CAUSE, clock, lessonOf, type Ledger, type Lesson, type Wound } from "#/records/index.ts";
import { bySlot, type World } from "#/sim/index.ts";
import { techOf } from "#/techniques.ts";
import { CARDS } from "#/tuning/index.ts";
import { words } from "#/words.ts";
import type { App } from "./app.ts";
import { portrait, titleHtml } from "./names.ts";
import { tideHtml } from "./tide.ts";
import "./review.css";

const SAYS = words(
  {
    title: "振り返り",
    taken: "受けたダメージ",
    best: "最大コンボ",
    caught: "着地を取った",
    gave: "着地を取られた",
  },
  {
    title: "REVIEW",
    taken: "DAMAGE TAKEN",
    best: "MAX COMBO",
    caught: "Landings punished",
    gave: "Punished on landing",
  },
);
const FALLS = 6;
const CAUSES = 3;
const CLIP = { before: 170, after: 70, over: 140 };

export interface Played {
  ended: Result;
  ledger: Ledger;
  world: World;
}

interface Moment {
  id: string;
  wound: Wound;
  eye: number;
  who: number;
  label: string;
}

export interface Angle {
  slot: number;
  lesson?: Lesson;
  moments: readonly Moment[];
}

const armOf = ({ source }: Wound): string => techOf(CARDS.get(source)!.def);

export const fallsOf = ({ wounds }: Ledger): Angle => ({
  slot: 0,
  moments: wounds
    .filter((o) => o.dead)
    .slice(-FALLS)
    .map((o, i) => ({ id: `fall${i}`, wound: o, eye: o.by, who: o.slot, label: armOf(o) })),
});

export function angleOf(ledger: Ledger, world: World, slot: number): Angle {
  const lesson = lessonOf(ledger, world, slot);
  const best = ledger.wounds
    .filter((o) => o.by === slot)
    .toSorted((a, b) => b.damage - a.damage)[0];
  const moments = lesson.scenes.map((o, i): Moment => ({
    id: `scene${slot}.${i}`,
    wound: o,
    eye: slot,
    who: o.by,
    label: armOf(o),
  }));
  if (best)
    moments.push({ id: `best${slot}`, wound: best, eye: slot, who: best.slot, label: SAYS.best });
  return { slot, lesson, moments };
}

function causesHtml({ rows, advice }: Lesson): string {
  const most = rows[0]?.damage ?? 1;
  return `<section class="causes"><h2>${SAYS.taken}</h2><ol>${rows
    .slice(0, CAUSES)
    .map(
      (r) =>
        `<li style="--v:${(r.damage / most).toFixed(3)}"><b>${esc(CAUSE[r.cause].name)}</b><i class="fig">×${r.count}</i><i class="fig">${r.damage}</i></li>`,
    )
    .join("")}</ol><ul>${advice
    .slice(0, 2)
    .map((t) => `<li><b>${esc(t)}</b></li>`)
    .join("")}</ul></section>`;
}

export function review(
  app: App,
  { ended: r, ledger, world }: Played,
  angles: readonly Angle[],
): Page {
  let at = 0;
  const machineOf = (slot: number): number => r.fighters.find((f) => f.slot === slot)!.machine;
  const play = ({ wound, eye }: Moment): void =>
    app.play({
      setup: r.replay.setup,
      humans: [],
      levels: [],
      mode: "replay",
      replay: r.replay,
      clip: {
        from: Math.max(1, wound.frame - CLIP.before),
        until: Math.min(r.frames + CLIP.over, wound.last + CLIP.after),
        slot: eye,
      },
    });
  return {
    id: "review",
    make: () => {
      const { slot, lesson, moments } = angles[at]!;
      const seat: Row[] =
        angles.length > 1
          ? [
              {
                id: "seat",
                label: SAYS.title,
                pick: { at: () => at, set: (v) => (at = v), of: angles.length },
              },
            ]
          : [];
      const tiles = moments.map((m): Row => ({ id: m.id, label: m.label, act: () => play(m) }));
      return {
        title: SAYS.title,
        rows: [...seat, ...tiles],
        first: tiles[0]!.id,
        lines: () => [...seat.map((s) => [s.id]), tiles.map((t) => t.id)],
        view: {
          name: "review",
          solid: true,
          html: () => {
            const me = lesson && bySlot(world, slot);
            const now = moments.find((m) => m.id === app.menu.row?.id)?.wound;
            const stat = (text: string, n: number): string =>
              `<li>${esc(text)}<i class="fig">${n}</i></li>`;
            return `<header class="bar">${titleHtml(SAYS.title)}${
              seat.length
                ? `<div class="eyes lean" data-id="seat">${angles.map((_, k) => `<b data-pick="${k}"${k === at ? ' class="on"' : ""}><span class="fig flat">${k + 1}P</span></b>`).join("")}</div>`
                : ""
            }${me ? `<ul>${stat(SAYS.caught, me.landingsCaught)}${stat(SAYS.gave, me.caughtOnLanding)}</ul>` : ""}</header>
${tideHtml({
  ledger,
  frames: r.frames,
  side: slot >> 1,
  eye: lesson && slot,
  shown: moments.map((m) => m.wound),
  now,
  machineOf,
})}<div class="lower">${lesson ? causesHtml(lesson) : "<i></i>"}<ol class="moments lean">${moments
              .map(
                ({ id, wound, who, label }, i) =>
                  `<li class="${wound.by >> 1 === slot >> 1 ? "own" : "foe"}" data-id="${id}" style="--tint:${tintOf(machineOf(who))};--i:${i}"><span class="cut">${portrait(machineOf(who), false)}</span><header><b class="chip"><span class="fig flat"><i class="turn more"></i>${clock(wound.frame)}</span></b>${wound.dead ? '<b class="chip"><span class="fig flat">DOWN</span></b>' : ""}</header><footer><i class="fig flat">${wound.damage}</i><b class="flat">${esc(label)}</b></footer></li>`,
              )
              .join("")}</ol></div>`;
          },
        },
      };
    },
  };
}
