import { Room } from "#/net/index.ts";
import { share } from "#/pool.ts";
import { lostInputs, wifi } from "./match.ts";
import { randomMishaps, type Season } from "./mishaps.ts";
import { Network } from "./network.ts";
import {
  HEIR_RETURNS,
  freezes,
  hostFailsAroundReturn,
  hostFailsWhileHeirReturns,
  leaves,
  losesLine,
  vanishes,
  type Trouble,
} from "./scenes.ts";

type Damage = ReturnType<typeof hostFailsAroundReturn>;
type Case = [name: string, play: (seed: number, gap: number) => Damage];

interface Sweep {
  gaps: number[];
  cases: Case[];
}

interface Spell {
  season: number;
  seed: number;
  until: number;
}

interface CaseOfSweep {
  sweep: string;
  index: number;
  seed: number;
}

interface Seen {
  view: string;
  bout: Room["bout"];
  decidedUntil: number;
}

const SEASONS: readonly [string, Season][] = [
  ["2〜5人、7秒までの障害", {}],
  ["2〜5人、70秒までの障害", { long: true }],
  ["5〜8人、7秒までの障害", { many: true }],
  ["5〜8人、70秒までの障害", { long: true, many: true }],
];
const HOST_TROUBLES: readonly [string, Trouble][] = [
  ["落ちる", vanishes],
  ["抜ける", leaves],
  ...[700, 1100, 1190, 1250, 1300, 1500, 1700, 2000, 2500].flatMap((ms) =>
    (["読む", "描く"] as const).map((first): [string, Trouble] => [
      `画面が${ms}ミリ秒固まり、起きてすぐ${first}`,
      freezes(ms, first),
    ]),
  ),
  ...(
    [
      ["声", "声だけが"],
      ["耳", "耳だけが"],
      ["両方", "回線が"],
    ] as const
  ).flatMap(([way, what]) =>
    [400, 700, 1000, 1190, 1300, 1500, 1700, 2000, 2300, 2600, 3000, 5000].map(
      (ms): [string, Trouble] => [`${what}${ms}ミリ秒切れる`, losesLine(ms, way)],
    ),
  ),
];
const range = (from: number, to: number, step: number): number[] =>
  Array.from({ length: (to - from) / step + 1 }, (_, i) => from + i * step);
export const SWEEPS: Record<string, Sweep> = {
  returns: {
    gaps: range(-1600, 400, 100),
    cases: HOST_TROUBLES.flatMap(([what, trouble]) =>
      [3, 4].flatMap((n) =>
        [false, true].map((hostWasReplaced): Case => [
          `${n}人、${hostWasReplaced ? "代わった" : "はじめの"}まとめ役の${what}`,
          (seed, gap) => hostFailsAroundReturn({ seed, n, hostWasReplaced, gap, trouble }),
        ]),
      ),
    ),
  },
  heirs: {
    gaps: range(0, 1600, 50),
    cases: (
      [
        ["落ちて", vanishes],
        ["回線が切れて", losesLine(6000)],
      ] as const
    ).flatMap(([how, hostFails]) =>
      Object.entries(HEIR_RETURNS).flatMap(([what, heirReturns]) =>
        [4, 5, 6].flatMap((n) =>
          [1, n - 1].map((nthInLine): Case => [
            `${n}人、まとめ役の${how}、${nthInLine}番目に代わる人の${what}`,
            (seed, gap) =>
              hostFailsWhileHeirReturns({
                seed: seed + gap,
                quality: wifi,
                n,
                hostFails,
                nthInLine,
                heir: heirReturns(gap),
              }),
          ]),
        ),
      ),
    ),
  },
};
const TOLERATED_REWIND = 15;
const OWN_LINE = new Map<boolean | null, string>([
  [true, "よい"],
  [false, "切れている"],
  [null, "-"],
]);

export function playSpell({ season, seed, until }: Spell): string {
  const [name, weather] = SEASONS[season]!;
  const unaffected = { ownLineKnown: { all: 0, harmed: 0 }, ownLineUnknown: { all: 0, harmed: 0 } };
  let matches = 0;
  let faults = 0;
  for (let k = seed; Date.now() < until; k++) {
    const { fault, log, players, affected, network } = randomMishaps(k, weather);
    const report = (what: string): void =>
      console.log(`${name} 種${k} ${players.length}人 ${what}\n  ${log.join(" / ")}`);
    matches++;
    if (fault) {
      faults++;
      report(fault);
    }
    for (const p of players) {
      if (affected.has(p) || !p.bouts.length) continue;
      const count = network.siteUnreachable ? unaffected.ownLineUnknown : unaffected.ownLineKnown;
      const lost = lostInputs(p);
      count.all++;
      if (p.rewound < 2 && !lost) continue;
      count.harmed++;
      report(
        `${p.id} の巻き戻り${p.rewound}コマ、消えた操作${lost}コマ${network.siteUnreachable ? "（自分の回線を確かめられない）" : ""}`,
      );
    }
  }
  const { ownLineKnown: known, ownLineUnknown: unknown } = unaffected;
  return `${name}: ${matches}件、食い違い${faults}件。障害のない人${known.all}人のうち、巻き戻るか操作が消えた人${known.harmed}人（自分の回線を確かめられないときは${unknown.all}人のうち${unknown.harmed}人）`;
}

export function playCase({ sweep, index, seed }: CaseOfSweep): Damage[] {
  const { gaps, cases } = SWEEPS[sweep]!;
  const [name, play] = cases[index]!;
  const damages = gaps.map((gap) => ({ gap, ...play(seed, gap) }));
  const notable = damages.filter((d) => d.rewound > TOLERATED_REWIND || d.lostInputs || !d.united);
  if (notable.length)
    console.log(
      `${name}: ${notable.map((d) => `${d.gap}ミリ秒で巻き戻り${d.rewound}、消えた操作${d.lostInputs}${d.united ? "" : "、ばらばら"}`).join(" / ")}`,
    );
  return damages;
}

const methodOf = <T extends object, K extends keyof T>(prototype: T, name: K): T[K] =>
  prototype[name];

export function trace(seed: number, season: Season): void {
  let clock: (() => number) | undefined;
  const at = methodOf(Network.prototype, "at");
  Network.prototype.at = function (this: Network, ...args) {
    if (this.base.delay) clock = () => this.now;
    return at.apply(this, args);
  };
  const before = new Map<Room, Seen>();
  const tick = methodOf(Room.prototype, "tick");
  Room.prototype.tick = function (this: Room) {
    tick.call(this);
    if (!this.succession || !clock) return;
    const { bout } = this;
    const decidedUntil = bout?.decidedUntil ?? 0;
    const last = before.get(this) ?? { view: "", bout: null, decidedUntil: 0 };
    const rewound = last.bout === bout ? last.decidedUntil - decidedUntil : 0;
    const view = `${this.no}番 まとめ役${this.host}${this.isHost ? "（自分）" : ""} 声が届く人[${this.heardOthers.map((m) => m.no)}] いない人[${this.others.filter((m) => this.isGone(m.no)).map((m) => m.no)}] 自分の回線${OWN_LINE.get(this.siteReached)}${bout?.over ? " 決着" : ""}`;
    if (view !== last.view || rewound > 0)
      console.log(
        `${Math.round(clock())} ${this.transport.me} ${view} 確定${decidedUntil}${rewound > 0 ? `（${rewound}コマ巻き戻り）` : ""} いま${Math.round(bout?.frameAt(this.options.now()) ?? 0)}`,
      );
    before.set(this, { view, bout, decidedUntil });
  };
  const { fault, log } = randomMishaps(seed, season);
  console.log(fault ?? "食い違いなし", log.join(" / "));
}

export async function mishaps(seconds: number, seed: number): Promise<void> {
  const until = Date.now() + seconds * 1000;
  const spells = SEASONS.map((_, season) => ({ season, seed: seed + season * 10000, until }));
  for (const line of await share(import.meta.url, playSpell, spells)) console.log(line);
}

export async function sweep(name: string, seed: number): Promise<void> {
  const cases = SWEEPS[name]!.cases.map((_, index) => ({ sweep: name, index, seed }));
  const damages = (await share(import.meta.url, playCase, cases)).flat();
  console.log(
    `${damages.length}件、まとまらない${damages.filter((d) => !d.united).length}件。続けていた人の巻き戻りは最大${Math.max(...damages.map((d) => d.rewound))}コマ、消えた操作は最大${Math.max(...damages.map((d) => d.lostInputs))}コマ`,
  );
}
