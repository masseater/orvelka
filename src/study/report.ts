import { CARDS, MACHINES, bladed, isMelee } from "#/tuning/index.ts";
import type { Edit } from "./bend.ts";
import type { Beat, Chain, Leg, Seat, Sheet, Trip, Use, Way } from "./sheet.ts";

const WAY: Record<Way, string> = {
  dash: "ダッシュ",
  step: "ステップ",
  morph: "変形",
  hop: "慣性ジャンプ",
  low: "慣性ジャンプ(低)",
  jump: "その場のジャンプ",
  let: "離して流れる",
  aim: "足を止める技",
  lunge: "突進する技",
};
const STATE: Record<string, string> = {
  ground: "地上",
  rise: "上昇",
  fall: "落下",
  dash: "ダッシュ",
  dashEnd: "ダッシュの終わり",
  step: "ステップ",
  stepEnd: "ステップの終わり",
  land: "着地の硬直",
  guard: "盾",
  guardHit: "盾で受けた",
  slide: "地上の滑り",
  act: "技",
  stagger: "よろけ",
  stun: "スタン",
  knock: "吹き飛び",
  down: "ダウン",
  getUp: "起き上がり",
  dead: "撃破",
  enter: "出撃",
  ukemi: "受け身",
  burst: "覚醒の開始",
  recoil: "弾かれ",
  morph: "変形",
  hurt: "被弾",
  dry: "ブースト切れ",
  end: "試合の終わり",
};
const COMMAND: Record<string, string> = {
  main: "射撃",
  sub: "サブ",
  spShot: "特射",
  spMelee: "特格",
  melee: "格闘",
  chargeShot: "射撃CS",
  chargeMelee: "格闘CS",
  dash: "ダッシュ",
  step: "ステップ",
  jump: "ジャンプ",
  guard: "盾",
  burst: "覚醒",
  morph: "変形",
};
const CAUSE: Record<Chain["cause"], string> = {
  land: "着地の硬直",
  dry: "ブースト切れの落下",
  act: "足を止めた技の途中",
  melee: "格闘の途中",
  fly: "変形中",
  move: "動いている間",
  still: "立ち止まり、歩き",
};
const OUT: Record<string, string> = {
  forced: "強制ダウン",
  ukemi: "受け身",
  kill: "撃破",
  "": "その他",
};
const LEAST = 3;
const NOTABLE = 2;
const DAY = new Intl.DateTimeFormat("ja-JP", {
  timeZone: "Asia/Tokyo",
  month: "numeric",
  day: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

interface Group {
  name: string;
  seats: readonly (readonly [Sheet, Seat])[];
  minutes: number;
}

export const sum = <T>(list: readonly T[], of: (v: T) => number): number =>
  list.reduce((n, v) => n + of(v), 0);
export const cut = (list: readonly number[], q: number): number => {
  const v = list.filter((n) => !Number.isNaN(n)).sort((a, b) => a - b);
  return v.length ? v[Math.min(v.length - 1, Math.floor(v.length * q))]! : Number.NaN;
};
const mid = (list: readonly number[]): number => cut(list, 0.5);
export const num = (v: number, digits = 0): string =>
  Number.isFinite(v) ? v.toFixed(digits) : "—";
export const pct = (a: number, b: number): string => (b ? `${num((100 * a) / b)}%` : "—");
export const table = (head: readonly string[], rows: readonly (readonly string[])[]): string =>
  [head, head.map(() => "---"), ...rows].map((r) => `| ${r.join(" | ")} |`).join("\n");
export const by = <T>(list: readonly T[], key: (v: T) => string): Map<string, T[]> => {
  const out = new Map<string, T[]>();
  for (const v of list) out.set(key(v), [...(out.get(key(v)) ?? []), v]);
  return out;
};
const top = <T>(list: readonly T[], key: (v: T) => string, most = 3): string =>
  [...by(list, key)]
    .sort((a, b) => b[1].length - a[1].length)
    .slice(0, most)
    .map(([k, v]) => `${k}${pct(v.length, list.length)}`)
    .join(" ");

export const arm = (id: string): string => {
  const c = CARDS.get(id);
  return c ? `${MACHINES[c.machine]!.kana} ${c.def.label}` : id;
};
const place = (id: string): string => STATE[id] ?? arm(id);
const next = (to: string): string => WAY[to as Way] ?? place(to);

const hurts = (v: unknown): boolean =>
  typeof v === "object" &&
  v !== null &&
  (("dmg" in v && Number(v.dmg) > 0) || Object.values(v).some(hurts));
const strikes = (id: string): boolean => {
  const d = CARDS.get(id)?.def;
  return d === undefined || isMelee(d) || hurts({ ...d, lever: undefined });
};

const group = (
  name: string,
  sheets: readonly Sheet[],
  pick: (sheet: Sheet, seat: Seat) => boolean,
): Group => {
  const seats = sheets.flatMap((s) =>
    s.seats.filter((q) => pick(s, q)).map((q) => [s, q] as const),
  );
  return { name, seats, minutes: sum(seats, ([, q]) => q.frames) / 3600 };
};
const practice = (s: Sheet): boolean => s.mode === "training" || s.mode === "drill";

function matches(sheets: readonly Sheet[]): string {
  const rows = [...by(sheets, (s) => s.mode || "以前のリプレイ")].map(([mode, list]) => [
    mode,
    `${list.length}`,
    num(sum(list, (s) => s.frames) / 3600, 1),
    `${list.filter((s) => s.won).length}`,
    `${list.filter((s) => s.won === false).length}`,
    `${list.filter((s) => !s.over).length}`,
    top(
      list.flatMap((s) => s.seats.filter((q) => q.who === "me")),
      (q) => MACHINES.find((m) => m.id === q.machine)?.kana ?? q.machine,
    ),
    top(
      list.flatMap((s) =>
        s.seats.filter(
          (q) =>
            q.who === "cpu" &&
            q.level >= 0 &&
            s.seats.some((o) => o.who === "me" && o.slot >> 1 !== q.slot >> 1),
        ),
      ),
      (q) => `強さ${q.level} `,
    ),
  ]);
  const screens = sheets.filter((s) => s.refresh > 0);
  const frames = sum(screens, (s) => s.frames);
  return `${table(["種類", "試合", "分", "勝ち", "負け", "途中でやめた", "自分の機体", "敵の CPU の強さ"], rows)}

画面の更新は中央値で ${num(1000 / mid(screens.map((s) => s.refresh)))}Hz。25ms を超えて遅れたコマは1分に ${num((3600 * sum(screens, (s) => s.late)) / frames, 1)} 回。`;
}

type Trials = readonly (readonly Edit[])[];
const COASTING: ReadonlySet<Way> = new Set<Way>(["hop", "low", "let"]);
const STEEP = 2;
const TAP = 15;
const trip = ({ way, from, to, n, same }: Leg): string => {
  if (way === "low" && to === "dash" && n <= TAP) return "ダッシュを続ける2回押しの1回目";
  if (way === "step") return `${WAY[way]}(${same ? "進んでいる向き" : "ほかの向き"})`;
  return COASTING.has(way) ? `${WAY[from as Way] ?? "その場"}→${WAY[way]}` : WAY[way];
};
const legsOf = (g: Group, coasting: boolean): [string, Leg[]][] => {
  const all = by(
    g.seats.flatMap(([, q]) =>
      q.legs.filter(
        (l) => COASTING.has(l.way) === coasting && l.to !== "end" && (l.way !== "aim" || l.v > 0.5),
      ),
    ),
    trip,
  );
  return [...all]
    .filter(([, list]) => list.length >= LEAST)
    .sort((a, b) => b[1].length - a[1].length);
};
const change = (list: readonly Leg[], k: number, of: keyof Trip): number => {
  const run = list.filter((l) => Number.isFinite(l.tried[k]?.[of]));
  return sum(run, (l) => l.tried[k]![of]) / sum(run, (l) => l[of]);
};
const span = (list: readonly number[]): string =>
  `${num(mid(list))} (${num(cut(list, 0.25))}〜${num(cut(list, 0.75))})`;
const kicked = (list: readonly Leg[]): string => {
  const run = list.filter((l) => l.v > 0.5);
  return run.length >= LEAST
    ? `${num(mid(run.map((l) => l.kick)), 2)} (${pct(run.filter((l) => l.kick < -0.02).length, run.length)})`
    : "—";
};
const steep = (list: readonly Leg[], of: "up" | "down"): Leg[] =>
  list.filter((l) => l[of] >= STEEP);
const height = (list: readonly Leg[], of: "up" | "down"): string => {
  const run = steep(list, of);
  return run.length >= LEAST
    ? `${run.length}回 ${of === "up" ? `${num(mid(run.map((l) => l.rise)))}F ` : ""}${span(run.map((l) => l[of]))}`
    : "—";
};
const kept = (list: readonly Leg[], at: "v15" | "v30"): string => {
  const long = list.filter((l) => Number.isFinite(l[at]) && l.v > 0.5);
  return long.length >= LEAST ? `${num(100 * mid(long.map((l) => l[at] / l.v)))}%` : "—";
};

function moves(groups: readonly Group[], trials: Trials, coasting: boolean): string {
  const rows = groups.flatMap((g) =>
    legsOf(g, coasting).map(([name, list]) => [
      name,
      g.name,
      `${list.length}`,
      num(mid(list.map((l) => l.v)), 2),
      kicked(list),
      span(list.map((l) => l.far)),
      num(mid(list.map((l) => l.n))),
      kept(list, "v15"),
      kept(list, "v30"),
      height(list, "up"),
      height(list, "down"),
      num(mid(list.map((l) => l.lean)), 1),
      top(list, (l) => next(l.to)),
      ...(trials.length === 1
        ? [`×${num(change(list, 0, "far"), 2)}`, `×${num(change(steep(list, "up"), 0, "up"), 2)}`]
        : []),
    ]),
  );
  return table(
    [
      "移動",
      "だれ",
      "回数",
      "入ったときの速さ",
      "1コマ後の速さの変化 (遅くなる割合)",
      "進んだ距離 m (半分が入る幅)",
      "続いたF",
      "15F後に残る速さ",
      "30F後",
      `${STEEP}m以上の上昇 (回数、上昇F、高さ m)`,
      `${STEEP}m以上の落下 (回数、高さ m)`,
      "レバー(進む向き1、逆-1)",
      "次の動き",
      ...(trials.length === 1 ? ["値を変えたときの距離の合計", "上昇の合計"] : []),
    ],
    rows,
  );
}

function airs(groups: readonly Group[]): string {
  return groups
    .map((g) => {
      const air = g.seats.map(([, q]) => q.air);
      const n = sum(air, (a) => a.n);
      return `${g.name}は、空中にいるコマの${pct(
        sum(air, (a) => a.fast),
        n,
      )}で巡航の8割より速く、平均は巡航の${pct(
        sum(air, (a) => a.sum),
        n,
      )}。`;
    })
    .join("");
}

function levers(g: Group, trials: Trials, of: keyof Trip): string {
  const ways = [...legsOf(g, true), ...legsOf(g, false)]
    .map(([name, list]) => [name, of === "up" ? steep(list, of) : list] as const)
    .filter(([, list]) => list.length >= LEAST);
  const shift = (list: readonly Leg[], k: number): number => {
    const v = change(list, k, of);
    return Number.isNaN(v) ? 0 : 100 * (v - 1);
  };
  const most = (r: { by: readonly number[] }): number => Math.max(...r.by.map(Math.abs));
  const rows = trials
    .map(([edit], k) => ({ path: edit!.path, by: ways.map(([, list]) => shift(list, k)) }))
    .filter((r) => most(r) >= NOTABLE)
    .sort((p, q) => most(q) - most(p));
  return table(
    ["半分にした値", ...ways.map(([name]) => name)],
    rows.map((r) => [
      r.path,
      ...r.by.map((v) => (Math.abs(v) < 0.5 ? "" : `${v > 0 ? "+" : ""}${num(v)}%`)),
    ]),
  );
}

function landings(groups: readonly Group[]): string {
  const rows = groups.map((g) => {
    const lands = g.seats.flatMap(([, q]) => q.lands);
    const held = lands.filter((l) => l.held);
    const caught = g.seats.flatMap(([s, q]) =>
      s.chains.filter((c) => c.on === q.slot && c.cause === "land"),
    );
    return [
      g.name,
      num(lands.length / g.minutes, 1),
      num(sum(lands, (l) => l.lag) / lands.length, 1),
      pct(lands.filter((l) => l.left <= 0).length, lands.length),
      num(100 * mid(lands.map((l) => l.left))) + "%",
      num(mid(lands.map((l) => l.air))),
      num(sum(lands, (l) => l.ops) / lands.length, 1),
      pct(held.length, lands.length),
      num(mid(held.map((l) => l.idle))),
      num(
        cut(
          held.map((l) => l.idle),
          0.9,
        ),
      ),
      pct(lands.filter((l) => l.eyes > 0).length, lands.length),
      pct(caught.length, lands.length),
      num(sum(caught, (c) => c.dmg) / caught.length),
    ];
  });
  return table(
    [
      "だれ",
      "1分の回数",
      "硬直F",
      "使い切り",
      "残りブースト",
      "空中F",
      "1回の空中でのダッシュとステップ",
      "硬直の間に押した",
      "押したとき、解けてから動くまでF",
      "その遅い1割F",
      "赤ロックで見られていた",
      "取られた",
      "取られたときのダメージ",
    ],
    rows,
  );
}

function tumbles(groups: readonly Group[]): string {
  const rows = groups.flatMap((g) => {
    const all = g.seats.flatMap(([, q]) => q.fells);
    const could = all.filter((f) => !f.hard && (f.n > 24 || f.to === "ukemi"));
    return all.length
      ? [
          [
            g.name,
            `${all.length}`,
            `${could.length}`,
            pct(could.filter((f) => f.to === "ukemi").length, could.length),
            num(mid(could.filter((f) => f.to === "ukemi").map((f) => f.n))),
            pct(could.filter((f) => f.to === "down").length, could.length),
          ],
        ]
      : [];
  });
  return rows.length
    ? table(
        ["だれ", "吹き飛ばされた", "受け身を取れた場面", "取った", "取るまでF", "そのまま倒れた"],
        rows,
      )
    : "吹き飛ばされていない。";
}

function refusals(g: Group): string {
  const total = new Map<string, { n: number; lost: number; empty: number; wait: number }>();
  for (const [, q] of g.seats)
    for (const [k, v] of Object.entries(q.asks)) {
      const t = total.get(k) ?? { n: 0, lost: 0, empty: 0, wait: 0 };
      total.set(k, {
        n: t.n + v.n,
        lost: t.lost + v.lost,
        empty: t.empty + v.empty,
        wait: t.wait + v.wait,
      });
    }
  const rows = [...total]
    .filter(([, v]) => v.lost + v.empty > 1)
    .sort((a, b) => b[1].lost + b[1].empty - a[1].lost - a[1].empty)
    .slice(0, 18)
    .map(([k, v]) => {
      const [where, cmd] = k.split(">") as [string, string];
      return [
        place(where),
        COMMAND[cmd] ?? cmd,
        `${v.n}`,
        pct(v.lost, v.n),
        pct(v.empty, v.n),
        num(v.wait / Math.max(1, v.n - v.lost - v.empty), 1),
      ];
    });
  return rows.length
    ? table(
        ["押したとき", "操作", "場面の数", "出なかった", "弾やブーストが無い", "出るまでF"],
        rows,
      )
    : "無い。";
}

const usesOf = (g: Group, blade: boolean): Map<string, Use[]> =>
  by(
    g.seats.flatMap(([, q]) => q.uses.filter((u) => bladed(u.id) === blade)),
    (u) => u.id,
  );

const often = (uses: Map<string, Use[]>): [string, Use[]][] =>
  [...uses].filter(([, list]) => list.length >= LEAST).sort((a, b) => b[1].length - a[1].length);
const rate = (list: readonly Use[]): string => pct(list.filter((u) => u.hits).length, list.length);
const listed = (
  head: readonly string[],
  rows: readonly (readonly string[])[],
  all: number,
): string =>
  `${rows.length ? table(head, rows) : "無い。"}${all > rows.length ? `\n\n${LEAST}回に満たない ${all - rows.length} 種は省いた。` : ""}`;

function arms(g: Group, cpu: Group): string {
  const versus = g !== cpu;
  const theirs = usesOf(cpu, false);
  const uses = usesOf(g, false);
  const rows = often(uses).map(([id, list]) => {
    const mine = g.seats.flatMap(([, q]) =>
      CARDS.get(id) && MACHINES[CARDS.get(id)!.machine]!.id !== q.machine ? [] : [q],
    );
    const missed = list.filter((u) => !u.hits);
    const share = (end: Use["end"]): string =>
      pct(missed.filter((u) => u.end === end).length, missed.length);
    const full = mine.filter((q) => id in q.full || id in q.bare);
    const harm = strikes(id);
    return [
      arm(id),
      `${list.length}`,
      num(list.length / (sum(mine, (q) => q.frames) / 3600), 1),
      num(mid(list.map((u) => u.far))),
      pct(list.filter((u) => u.red).length, list.length),
      ...(harm
        ? [
            rate(list),
            ...(versus ? [rate(theirs.get(id) ?? [])] : []),
            num(sum(list, (u) => u.dmg) / list.length),
            (["off", "green", "cut", "dodge", "guard"] as const).map(share).join(" / "),
            num(mid(missed.filter((u) => u.end === "dodge").map((u) => u.near)), 1),
          ]
        : Array<string>(versus ? 5 : 4).fill("—")),
      pct(
        sum(full, (q) => q.full[id] ?? 0),
        sum(full, (q) => q.frames),
      ),
      pct(
        sum(full, (q) => q.bare[id] ?? 0),
        sum(full, (q) => q.frames),
      ),
    ];
  });
  return listed(
    [
      "武装",
      "回数",
      "1分の回数",
      "撃った距離 m",
      "赤ロック",
      "命中",
      ...(versus ? ["CPU の命中"] : []),
      "1回のダメージ",
      "外れた理由(撃つ前に中断 / 緑 / 誘導切り / 避け / 盾)",
      "避けられた弾の近さ m",
      "弾が満タンだった時間",
      "0発だった時間",
    ],
    rows,
    uses.size,
  );
}

function bursts(groups: readonly Group[]): string {
  const rows = groups.map((g) => {
    const all = (of: keyof Seat["ex"]): number => sum(g.seats, ([, q]) => q.ex[of]);
    return [
      g.name,
      pct(
        all("ready"),
        sum(g.seats, ([, q]) => q.frames),
      ),
      num(all("used") / g.seats.length, 2),
      `${all("tried")}`,
      `${all("missed")}`,
    ];
  });
  return table(
    [
      "だれ",
      "使えた時間",
      "1試合に使った回数",
      "使えるときに3つ同時に押した",
      "そのうち覚醒と読まれなかった",
    ],
    rows,
  );
}

function blades(g: Group, cpu: Group): string {
  const versus = g !== cpu;
  const theirs = usesOf(cpu, true);
  const uses = usesOf(g, true);
  const rows = often(uses).map(([id, list]) => {
    const hit = list.filter((u) => u.hits);
    return [
      arm(id),
      `${list.length}`,
      num(mid(list.map((u) => u.far))),
      pct(list.filter((u) => u.red).length, list.length),
      rate(list),
      ...(versus ? [rate(theirs.get(id) ?? [])] : []),
      num(sum(hit, (u) => u.dmg) / hit.length),
      num(sum(hit, (u) => u.stage + 1) / hit.length, 1),
      pct(hit.filter((u) => u.slip).length, hit.length),
      top(list, (u) => next(u.to) || "最後まで"),
    ];
  });
  return listed(
    [
      "格闘",
      "回数",
      "出した距離 m",
      "赤ロック",
      "命中",
      ...(versus ? ["CPU の命中"] : []),
      "当てたときのダメージ",
      "進んだ段",
      "途中で抜けられた",
      "終わり方",
    ],
    rows,
    uses.size,
  );
}

function wounds(g: Group): string {
  const list = g.seats.flatMap(([s, q]) => s.chains.filter((c) => c.on === q.slot));
  const all = sum(list, (c) => c.dmg);
  const share = (key: (c: Chain) => string, most: number): string =>
    [...by(list, key)]
      .map(([k, v]) => [k, v.length, sum(v, (c) => c.dmg)] as const)
      .sort((a, b) => b[2] - a[2])
      .slice(0, most)
      .map(([k, n, d]) => `${k} ${pct(d, all)}(${n}回)`)
      .join("、");
  return `1分に ${num(all / g.minutes)}。原因は ${share((c) => CAUSE[c.cause], 7)}。始まりの技は ${share((c) => arm(c.path[0] ?? ""), 8)}。見ていない敵からが ${pct(
    sum(
      list.filter((c) => c.blind),
      (c) => c.dmg,
    ),
    all,
  )}。`;
}

function chains(groups: readonly Group[]): string {
  const rows = groups.map((g) => {
    const list = g.seats.flatMap(([s, q]) => s.chains.filter((c) => c.by === q.slot));
    const long = list.filter((c) => c.hits > 1);
    const paths = [...by(long, (c) => c.path.map((id) => CARDS.get(id)?.def.label ?? id).join("→"))]
      .sort((a, b) => b[1].length - a[1].length)
      .slice(0, 4)
      .map(([k, v]) => `${k} ${v.length}回 ${num(sum(v, (c) => c.dmg) / v.length)}`);
    return [
      g.name,
      num(list.length / g.minutes, 1),
      num(sum(list, (c) => c.dmg) / list.length),
      num(sum(list, (c) => c.dmg) / g.minutes),
      top(list, (c) => OUT[c.out]!, 4),
      paths.join("、"),
    ];
  });
  return table(
    ["だれ", "1分に当て始めた数", "1回のダメージ", "1分のダメージ", "終わり方", "多かったつなぎ"],
    rows,
  );
}

function hours(groups: readonly Group[]): string {
  const keys = [...new Set(groups.flatMap((g) => g.seats.flatMap(([, q]) => Object.keys(q.time))))];
  const total = (g: Group, k: string): number => sum(g.seats, ([, q]) => q.time[k] ?? 0);
  const live = (g: Group): number => sum(keys, (k) => total(g, k));
  const rows = keys
    .map((k) => ({ k, share: groups.map((g) => total(g, k) / live(g)) }))
    .filter((r) => r.share.some((v) => v >= 0.005))
    .sort((a, b) => b.share[0]! - a.share[0]!)
    .map(({ k, share }) => [STATE[k] ?? k, ...share.map((v) => pct(v, 1))]);
  const range = groups.map((g) => {
    const bins = g.seats.reduce<number[]>(
      (o, [, q]) => q.range.map((n, i) => n + (o[i] ?? 0)).concat(o.slice(q.range.length)),
      [],
    );
    const n = sum(bins, (v) => v);
    let run = 0;
    const half = bins.findIndex((v) => (run += v) >= n / 2) * 25;
    return `${g.name}は、狙った相手までの距離の中央値が${half}〜${half + 25}m、赤ロックは${pct(
      sum(g.seats, ([, q]) => q.red),
      n,
    )}、サーチの切り替えは1分に${num(sum(g.seats, ([, q]) => q.turns) / g.minutes, 1)}回。`;
  });
  return `${table(["状態", ...groups.map((g) => g.name)], rows)}\n\n${range.join("")}`;
}

function ages(sheets: readonly Sheet[], commits: ReadonlyMap<number, string>): string {
  const rows = [...by(sheets, (s) => `${s.rev}`)].map(([rev, list]) => {
    const g = group("", list, (s, q) => q.who === "me" && !practice(s));
    const legs = (way: Way): number =>
      mid(g.seats.flatMap(([, q]) => q.legs.filter((l) => l.way === way).map((l) => l.far)));
    const air = g.seats.map(([, q]) => q.air);
    const taken = sum(g.seats, ([s, q]) =>
      sum(
        s.chains.filter((c) => c.on === q.slot),
        (c) => c.dmg,
      ),
    );
    return [
      commits.get(Number(rev)) ?? rev,
      DAY.format(Math.min(...list.map((s) => s.at))),
      `${list.length}`,
      pct(list.filter((s) => s.won).length, list.filter((s) => s.won !== null).length),
      num(legs("hop")),
      num(legs("let")),
      num(legs("step")),
      pct(
        sum(air, (a) => a.fast),
        sum(air, (a) => a.n),
      ),
      num(sum(g.seats, ([, q]) => q.dealt) / g.minutes),
      num(taken / g.minutes),
      num(sum(g.seats, ([, q]) => q.clicks) / g.minutes, 1),
      num(mid(g.seats.flatMap(([, q]) => q.lands.filter((l) => l.held).map((l) => l.idle)))),
      kicked(g.seats.flatMap(([, q]) => q.legs.filter((l) => l.way === "step"))),
    ];
  });
  return table(
    [
      "版",
      "最初の試合",
      "試合",
      "勝率",
      "慣性ジャンプ m",
      "離して流れる m",
      "ステップ m",
      "速い時間",
      "1分に与えた",
      "1分に受けた",
      "1分の弾切れの空押し",
      "着地の硬直中に押して、解けてから動くまでF",
      "ステップの1コマ後の速さの変化 (遅くなる割合)",
    ],
    rows,
  );
}

function scenes(sheets: readonly Sheet[]): string {
  const word = ({ kind, id, v }: Beat): string => {
    if (kind === "do") return `${place(id)} ${num(v, 1)}`;
    if (kind === "hit" || kind === "hurt")
      return `[${kind === "hit" ? "当てた" : "受けた"} ${arm(id)} ${num(v)}]`;
    const [where, cmd] = id.split(">") as [string, string];
    return `[${COMMAND[cmd] ?? cmd}が${kind === "empty" ? "弾切れ" : "出ない"}(${place(where)})]`;
  };
  return sheets
    .flatMap((s) =>
      s.scenes.map(
        (q) =>
          `- ${DAY.format(s.at)} の試合 ${num(q.at / 60, 1)}秒: ${q.beats.map((b) => `${b.at > q.at ? "+" : ""}${b.at - q.at} ${word(b)}`).join("、")}`,
      ),
    )
    .join("\n");
}

export function report(
  sheets: readonly Sheet[],
  trials: Trials,
  commits: ReadonlyMap<number, string>,
): string {
  const bouts = sheets.filter((s) => !practice(s));
  const me = group("自分", bouts, (_, q) => q.who === "me");
  const drills = group("自分の練習", sheets, (s, q) => practice(s) && q.who === "me");
  const cpu = group("CPU", bouts, (_, q) => q.who === "cpu");
  const man = group("ほかの人", bouts, (_, q) => q.who === "man");
  const seen = (...list: Group[]): Group[] => list.filter((g) => g.seats.length);
  const self = me.seats.length ? me : cpu;
  const tried =
    trials.length === 1
      ? `(試した値 ${trials[0]!.map((e) => `${e.path}=${e.to}`).join("、")})`
      : "";
  const marked = sheets.some((s) => s.scenes.length);
  const parts: [string, string][] = [
    ["試合", matches(sheets)],
    [
      `慣性で進む区間${tried}`,
      `${moves(seen(me, drills, man, cpu), trials, true)}\n\n${airs(seen(me, drills, man, cpu))}`,
    ],
    [`そのほかの移動${tried}`, moves(seen(me, drills, man, cpu), trials, false)],
    ...(trials.length > 1
      ? (["far", "up"] as const).map((of): [string, string] => [
          `値ごとの、同じ操作で${of === "far" ? "進む距離" : "上がる高さ"}の変化`,
          levers(me.seats.length ? me : drills, trials, of),
        ])
      : []),
    ["着地", landings(seen(me, man, cpu))],
    ["受け身", tumbles(seen(me, man, cpu))],
    [`押したのに出なかった操作(${self.name})`, refusals(self)],
    [`射撃と特殊(${self.name})`, arms(self, cpu)],
    [`格闘(${self.name})`, blades(self, cpu)],
    ["覚醒", bursts(seen(me, man, cpu))],
    [`被弾(${self.name})`, wounds(self)],
    ["当てたつなぎ", chains(seen(me, man, cpu))],
    ["時間の使い方", hours(seen(me, man, cpu))],
    ...(new Set(sheets.map((s) => s.rev)).size > 1
      ? [["版ごと", ages(bouts, commits)] as [string, string]]
      : []),
    ...(marked
      ? [
          ["印を付けた場面(頭の数は印からのF、後ろの数は速さ m/F)", scenes(sheets)] as [
            string,
            string,
          ],
        ]
      : []),
  ];
  return parts.map(([name, text]) => `## ${name}\n\n${text}\n`).join("\n");
}
