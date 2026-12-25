import { PARTS, PER_MS, type Drawing, type Part } from "#/frames/index.server.ts";
import type { Bout } from "#/records/index.ts";
import { MACHINES, STAGES } from "#/tuning/index.ts";
import { arm, by, cut, num, pct, sum, table } from "./report.ts";
import type { Use } from "./sheet.ts";

export interface Shown {
  drawing: Drawing;
  bout: Bout;
  uses: readonly Pick<Use, "id" | "at">[];
}

interface Row {
  gap: number;
  js: number;
  gpu: number;
  parts: Record<Part | "rest", number>;
  calls: number;
  triangles: number;
  frame: number;
}

interface Reel extends Shown {
  rows: Row[];
  names: string;
}

interface Risen {
  up: number;
  slack: number;
}

type Side = "gpu" | "js";

const HITCH = 25;
const MINUTE = 60000;
const STILL = 20;
const AFTER = 90;
const LEAST = 3;
const SURE = 2;
const CLEAR = 1.5;
const WORST = 20;
const SPANS = [0, 1, 5, 20, 50, 100, 200, 400];
const PART: Record<Part | "rest", string> = {
  mind: "CPU の思考",
  step: "戦闘の計算",
  look: "動きと見た目",
  render: "描く命令",
  hud: "HUD",
  sound: "音",
  rest: "ほか",
};
const MADE: Record<string, string> = {
  programs: "シェーダー",
  textures: "絵",
  renderTargets: "描く先",
};

const mean = (list: readonly number[]): number => sum(list, (v) => v) / list.length;
const half = (list: readonly number[]): number => cut(list, 0.5);
const ms = (v: number): string => num(v, 1);
const spread = (list: readonly number[]): string =>
  [0.5, 0.95, 0.99, 1].map((q) => ms(cut(list, q))).join(" / ");
const minutes = (rows: readonly Row[]): number => sum(rows, (r) => r.gap) / MINUTE;
const late = (rows: readonly Row[]): number => rows.filter((r) => r.gap > HITCH).length;
const drew = (rows: readonly Row[]): number[] => rows.flatMap((r) => (r.gpu ? [r.gpu] : []));
const risen = (list: readonly number[]): Risen => ({
  up: mean(list),
  slack: SURE * Math.sqrt(mean(list.map((v) => (v - mean(list)) ** 2)) / list.length),
});
const told = ({ up, slack }: Risen): string =>
  Number.isNaN(up) ? "—" : `${up > 0 ? "+" : ""}${num(up, 2)} ±${num(slack, 2)}`;

function reel(s: Shown): Reel {
  const { table: t, rows, looks } = s.drawing;
  let frame = 0;
  const list = Array.from({ length: rows }, (_, i): Row => {
    const [gap, js, gpu, ...parts] = (["gap", "js", "gpu", ...PARTS] as const).map(
      (c) => t[c][i]! / PER_MS,
    ) as [number, number, number, ...number[]];
    frame += t.steps[i]!;
    return {
      gap,
      js,
      gpu,
      parts: {
        ...(Object.fromEntries(PARTS.map((p, k) => [p, parts[k]!])) as Record<Part, number>),
        rest: js - sum(parts, (v) => v),
      },
      calls: t.calls[i]!,
      triangles: t.triangles[i]!,
      frame,
    };
  });
  return {
    ...s,
    rows: list,
    names: [
      ...new Set(
        looks.map((l) => `${l.width}×${l.height} 画質 ${l.quality} 細かさ ${num(100 * l.scale)}%`),
      ),
    ].join("、"),
  };
}

const HEAD = [
  "分",
  "コマの間隔",
  "GPU (中央値 / 95% / 99% / 最大)",
  "CPU (同)",
  "25ms 超え、1分に",
];
const weigh = (rows: readonly Row[]): string[] => [
  num(minutes(rows), 1),
  ms(half(rows.flatMap((r) => (r.gap ? [r.gap] : [])))),
  spread(drew(rows)),
  spread(rows.map((r) => r.js)),
  num(late(rows) / minutes(rows), 1),
];
const sorted = (groups: ReadonlyMap<string, Row[]>): string[][] =>
  [...groups]
    .sort((a, b) => half(drew(b[1])) - half(drew(a[1])))
    .map(([name, rows]) => [name, ...weigh(rows)]);
const pour = (list: readonly [string, readonly Row[]][]): Map<string, Row[]> =>
  new Map([...by(list, ([k]) => k)].map(([k, l]) => [k, l.flatMap(([, rows]) => rows)]));

function scenes(reels: readonly Reel[]): string {
  const scene = ({ frame }: Row, [, , , , frames, winner]: Bout): string =>
    !frame ? "開始演出" : winner >= 0 && frame >= frames ? "決着" : "試合";
  return table(
    ["場面", ...HEAD],
    sorted(pour(reels.flatMap((r) => [...by(r.rows, (row) => scene(row, r.bout))]))),
  );
}

function hours(reels: readonly Reel[]): string {
  const span = ({ drawing: { from } }: Reel): string => {
    const k = SPANS.findLastIndex((n) => n <= from);
    const [first, last] = [SPANS[k]! + 1, SPANS[k + 1]];
    return first === last ? `${first}試合目` : `${first}〜${last ?? ""}試合目`;
  };
  return table(
    ["続けた順", ...HEAD],
    [
      ...pour(
        reels.toSorted((a, b) => a.drawing.from - b.drawing.from).map((r) => [span(r), r.rows]),
      ),
    ].map(([name, rows]) => [name, ...weigh(rows)]),
  );
}

function inside(rows: readonly Row[]): string {
  const js = sum(rows, (r) => r.js);
  return table(
    ["CPU の仕事", "平均", "割合", "中央値 / 95% / 99% / 最大"],
    [...PARTS, "rest" as const].map((p) => [
      PART[p],
      num(mean(rows.map((r) => r.parts[p])), 2),
      pct(
        sum(rows, (r) => r.parts[p]),
        js,
      ),
      spread(rows.map((r) => r.parts[p])),
    ]),
  );
}

function passes(reels: readonly Reel[]): string {
  const all = reels.flatMap(({ drawing }) => drawing.passes.flatMap(({ list }) => list));
  const whole = sum(all, (p) => p.ms);
  const rows = [...by(all, (p) => `${p.name}${p.width ? ` ${p.width}×${p.height}` : ""}`)]
    .map(([name, list]) => ({ name, list, share: sum(list, (p) => p.ms) }))
    .sort((a, b) => b.share - a.share);
  return rows.length
    ? table(
        ["描く段", "測った回数", "割合", "中央値 / 95% / 99% / 最大"],
        rows.map(({ name, list, share }) => [
          name,
          `${list.length}`,
          pct(share, whole),
          spread(list.map((p) => p.ms / PER_MS)),
        ]),
      )
    : "段ごとの時間は取れていない。";
}

function crews(reels: readonly Reel[]): string {
  const level = (side: Side): Map<Reel, number> => {
    const own = new Map(
      reels.map((r) => [r, half(side === "gpu" ? drew(r.rows) : r.rows.map((q) => q.js))]),
    );
    const usual = new Map(
      [...by(reels, (r) => `${r.bout[0]}`)].map(([stage, list]) => [
        stage,
        mean(list.map((r) => own.get(r)!)),
      ]),
    );
    return new Map(reels.map((r) => [r, own.get(r)! - usual.get(`${r.bout[0]}`)!]));
  };
  const [gpu, js] = [level("gpu"), level("js")];
  const shift = (of: Map<Reel, number>, m: number): number => {
    const [on, off] = [true, false].map((has) =>
      reels.filter((r) => r.bout[2].includes(m) === has).map((r) => of.get(r)!),
    ) as [number[], number[]];
    return mean(on) - mean(off);
  };
  const rows = MACHINES.flatMap((m, i) => {
    const n = reels.filter((r) => r.bout[2].includes(i)).length;
    return n >= LEAST ? [{ name: m.kana, n, gpu: shift(gpu, i), js: shift(js, i) }] : [];
  }).sort((a, b) => b.gpu - a.gpu);
  return rows.length
    ? table(
        ["機体", "出た試合", "いる試合の GPU の増え方", "CPU の増え方"],
        rows.map((r) => [r.name, `${r.n}`, num(r.gpu, 2), num(r.js, 2)]),
      )
    : `${LEAST}試合に出た機体は、まだ無い。`;
}

function deeds(reels: readonly Reel[]): string {
  const rises = reels.flatMap(({ rows, uses }) =>
    uses.flatMap(({ id, at }) => {
      const i = rows.findIndex((r) => r.frame >= at);
      if (i < STILL || i + AFTER > rows.length) return [];
      const [before, after] = [rows.slice(i - STILL, i), rows.slice(i, i + AFTER)];
      const rise = (of: (list: readonly Row[]) => number[]): number =>
        mean(of(after)) - mean(of(before));
      return [{ id, gpu: rise(drew), js: rise((l) => l.map((r) => r.js)), late: late(after) }];
    }),
  );
  const usual = (AFTER * sum(reels, (r) => late(r.rows))) / sum(reels, (r) => r.rows.length);
  const rows = [...by(rises, (r) => r.id)]
    .filter(([, l]) => l.length >= LEAST)
    .map(([id, l]) => ({
      id,
      n: l.length,
      gpu: risen(l.map((r) => r.gpu)),
      js: risen(l.map((r) => r.js)),
      late: sum(l, (r) => r.late),
      usual: usual * l.length,
    }));
  const clear = rows
    .filter(
      (r) =>
        r.late - r.usual > CLEAR * SURE * Math.sqrt(Math.max(1, r.usual)) ||
        [r.gpu, r.js].some(({ up, slack }) => up > CLEAR * slack),
    )
    .sort((a, b) => b.gpu.up - a.gpu.up || b.js.up - a.js.up);
  return clear.length
    ? table(
        ["技", "回数", "GPU の増え方", "CPU の増え方", "25ms 超え (いつもの割合なら)"],
        clear.map((r) => [
          arm(r.id),
          `${r.n}`,
          told(r.gpu),
          told(r.js),
          `${r.late} (${num(r.usual, 1)})`,
        ]),
      )
    : "はっきり重くなる技は無い。";
}

function causeOf(
  { rows, drawing: { looks, made, sweeps, long } }: Reel,
  k: number,
  usual: Record<Part | "rest", number>,
  period: number,
): string {
  const was = rows[k - 1]!;
  const news = [
    ...by(
      made.filter((m) => m.row === k - 1 || m.row === k),
      (m) => MADE[m.type] ?? m.type,
    ),
  ].map(([kind, l]) => `${kind} ${l.length}`);
  const heavy = [...PARTS, "rest" as const].toSorted(
    (a, b) => was.parts[b] - usual[b] - was.parts[a] + usual[a],
  )[0]!;
  const script = long
    .find((l) => l.row === k - 1 || l.row === k)
    ?.scripts.toSorted((a, b) => b.ms - a.ms)[0];
  if (looks.some((l) => l.row && (l.row === k - 1 || l.row === k)))
    return "窓の大きさか細かさの切り替え";
  if (news.length) return `途中で作った(${news.join("、")})`;
  if (was.js > period) return `${PART[heavy]}${sweeps.includes(k - 1) ? "と記憶の片づけ" : ""}`;
  if (Math.max(was.gpu, rows[k - 2]?.gpu ?? 0) > period) return "GPU";
  if (sweeps.includes(k - 1)) return "記憶の片づけ";
  return script && script.ms > period / 2 ? `ほかの処理(${script.invoker})` : "このページの外";
}

function hitches(reels: readonly Reel[]): string {
  const all = reels.flatMap((r) => {
    const {
      rows,
      bout: [stage, seed],
    } = r;
    const usual = Object.fromEntries(
      [...PARTS, "rest" as const].map((p) => [p, half(rows.map((q) => q.parts[p]))]),
    ) as Record<Part | "rest", number>;
    const period = half(rows.flatMap((q) => (q.gap ? [q.gap] : [])));
    return rows.flatMap((q, k) =>
      k && q.gap > HITCH && q.gap > period * 1.5
        ? [
            {
              cause: causeOf(r, k, usual, period),
              gap: q.gap,
              js: rows[k - 1]!.js,
              gpu: rows[k - 1]!.gpu,
              where: `${STAGES[stage]!.kana} 種${seed} ${num(q.frame / 60, 1)}秒`,
              doing: r.uses
                .filter((u) => u.at <= q.frame && u.at > q.frame - STILL)
                .map((u) => arm(u.id))
                .join("、"),
            },
          ]
        : [],
    );
  });
  if (!all.length) return "遅れたコマは無い。";
  const time = sum(reels, (r) => minutes(r.rows));
  const causes = [...by(all, (h) => h.cause)]
    .sort((a, b) => b[1].length - a[1].length)
    .map(([cause, l]) => [
      cause,
      `${l.length}`,
      num(l.length / time, 2),
      ms(half(l.map((h) => h.gap))),
      ms(Math.max(...l.map((h) => h.gap))),
    ]);
  const worst = all
    .toSorted((a, b) => b.gap - a.gap)
    .slice(0, WORST)
    .map((h) => [ms(h.gap), h.cause, ms(h.js), ms(h.gpu || Number.NaN), h.where, h.doing || "—"]);
  return `${table(["原因", "回数", "1分に", "間隔の中央値", "最大"], causes)}\n\n${table(["間隔", "原因", "前のコマの CPU", "前のコマの GPU", "場面", "直前に出した技"], worst)}`;
}

export function drawings(shown: readonly Shown[]): string {
  const reels = shown.map(reel);
  const screens = [
    ...by(
      reels,
      (r) =>
        `${r.drawing.gpu || "名前の取れない GPU"}、${r.drawing.browser.match(/(Edg|Chrome|Firefox|Version)\/\d+/)?.[0] ?? r.drawing.browser}、${r.names}`,
    ),
  ];
  return screens
    .map(([screen, own]) => {
      const rows = own.flatMap((r) => r.rows);
      const swept = sum(own, (r) => r.drawing.sweeps.length) / minutes(rows);
      const parts: [string, string][] = [
        ["場面", scenes(own)],
        ["続けた長さ", hours(own)],
        ["CPU の内訳", inside(rows)],
        ["GPU の段", passes(own)],
        [
          "ステージ",
          table(
            ["ステージ", ...HEAD],
            sorted(pour(own.map((r) => [STAGES[r.bout[0]]!.kana, r.rows]))),
          ),
        ],
        ["機体", crews(own)],
        ["技", deeds(own)],
        ["遅れたコマ", hitches(own)],
      ];
      return `# 描画 ${screen}

${own.length}試合。描く命令は中央値で${num(half(rows.map((r) => r.calls)))}回、三角形は${num(half(rows.map((r) => r.triangles)))}千。記憶の片づけは1分に${num(swept, 1)}回。時間の単位は ms。

${parts.map(([name, text]) => `## ${name}\n\n${text}\n`).join("\n")}`;
    })
    .join("\n");
}
