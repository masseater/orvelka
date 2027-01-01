import { NEUTRAL, ST } from "#/sim/index.ts";
import { MACHINES } from "#/tuning/index.ts";
import type { Study } from "../screen.ts";
import { Duel } from "./duel.ts";
import { during, restNow } from "./knobs.ts";

const FOREVER = 220;
const SPAN = 60;
const XS = Array.from({ length: SPAN + 1 }, (_, i) => i);
const ALL = MACHINES.flatMap((m, i) => (m.draft ? [] : [i]));
type Way = "hold" | "chain" | "blow";
interface Gap {
  kind: string;
  frames: number;
}

const measured = (machine: number, way: Way): readonly Gap[] => {
  const duel = new Duel(machine);
  duel.play(way, "");
  const { foe, world } = duel;
  const gaps: Gap[] = [];
  let opener = "";
  let last: Gap | null = null;
  while (!duel.tick(NEUTRAL)) {
    const hit = world.events.find((e) => e.t === "hit" && e.a === foe.slot);
    if (last) last.frames++;
    if (!hit) continue;
    if (last) gaps.push(last);
    opener ||= hit.s;
    if ((way === "blow" && hit.s !== opener) || foe.state !== ST.stagger) return gaps;
    last = { kind: foe.reaction, frames: 0 };
  }
  return [];
};
const kept = new Map<string, readonly Gap[]>();
const gapsOf = (machine: number, way: Way): readonly Gap[] => {
  const key = `${way} ${machine} ${restNow()}`;
  const had = kept.get(key) ?? during(FOREVER, () => measured(machine, way));
  kept.set(key, had);
  return had;
};
const need = (machine: number, way: Way, extra: number): number => {
  const gaps = gapsOf(machine, way);
  return gaps.length
    ? Math.max(...gaps.map((g) => g.frames - (g.kind === "midStagger" ? extra : 0)))
    : NaN;
};

const WAYS = [
  { way: "chain", name: "ダッシュを挟んで撃つ" },
  { way: "blow", name: "ダッシュして斬る" },
  { way: "hold", name: "撃ち続ける" },
] as const;
const DRAWN = [
  { way: "chain", kind: "main", name: { text: WAYS[0].name, at: 24, tag: [-10, -2, "end"] } },
  { way: "hold", kind: "drift", name: { text: WAYS[2].name, at: 33, tag: [12, 12, "start"] } },
] as const;

export function studyOf(machine: number, base: number, mid: number): Study {
  const extra = mid - base;
  const linked = (way: Way, frames: number): number =>
    ALL.filter((i) => need(i, way, extra) <= frames).length;
  const line = (way: Way): [number, number][] => XS.map((x) => [x, linked(way, x)]);
  const crowd = linked("chain", FOREVER);
  const lines = {
    ...Object.fromEntries(DRAWN.map(({ way }) => [way, line(way)])),
    base: [
      [base, 0],
      [base, crowd + 1],
    ] as const,
  } as Study["lines"];
  const left = (way: Way): number => base - need(machine, way, extra);
  return {
    lines,
    rows: [
      ["動けない時間", base / 60, "秒", 2],
      ...WAYS.map(({ way, name }) => [`${name}ときの余り`, left(way), "コマ"] as const),
      ...WAYS.map(
        ({ way, name }) => [`${name}とつながる機体`, linked(way, base), `/ ${crowd}機`] as const,
      ),
    ],
    plot: (was) => ({
      span: SPAN,
      top: crowd + 2,
      xs: XS.filter((x) => x % 10 === 0).map((x) => [x, String(x)]),
      ys: [5, 10, crowd],
      note: `縦は100m先の敵へ強制ダウンまでつながる機体の数、横はよろけの長さ（コマ）`,
      lines: [
        { kind: "was", points: was.lines["base"]! },
        ...DRAWN.map(({ way, ...look }) => ({ ...look, points: lines[way]! })),
        { kind: "mark", points: lines["base"]! },
      ],
      grips: [
        {
          id: "base",
          name: `${base}コマ`,
          at: [base, crowd + 1],
          way: "x",
          tag: [12, 4, "start"],
          pull: (x) => x,
        },
      ],
    }),
  };
}
