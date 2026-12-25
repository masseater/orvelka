import { readFileSync } from "node:fs";
import { PARTS, PER_MS, unpacked, type Drawing, type PackedTable } from "#/frames/index.server.ts";

const HITCH = 25;
const SPANS = [0, 2, 5, 10, 20, 40, 80, Infinity];
const half = (l: readonly number[]): number => l.toSorted((a, b) => a - b)[l.length >> 1] ?? NaN;

export async function tellFrames(text: string): Promise<void> {
  const all = JSON.parse(text) as (Drawing<PackedTable> | { bouts: unknown })[];
  const drawn = (await Promise.all(all.filter((p) => "table" in p).map(unpacked))).sort(
    (a, b) => a.at - b.at || a.from - b.from,
  );
  const sum = new Map<string, { time: number; late: number; worst: number }>();
  for (const d of drawn) {
    const { table: t, rows, made, sweeps, long, looks } = d;
    let at = 0;
    const usual = Object.fromEntries(
      PARTS.map((p) => [p, half([...t[p]].map((v) => v / PER_MS))]),
    ) as Record<(typeof PARTS)[number], number>;
    console.log(
      `\n### ${new Date(d.at).toISOString()} ${d.from + 1}試合目 ${rows}コマ ${d.gpu} 中央値 間隔${half([...t.gap]) / PER_MS} js${half([...t.js]) / PER_MS} gpu${half([...t.gpu]) / PER_MS} looks ${looks.map((l) => `${l.row}:${l.width}x${l.height}@${l.scale}`).join(" ")} 片づけ${sweeps.length}`,
    );
    const lines: string[] = [];
    for (let i = 0; i < rows; i++) {
      const gap = t.gap[i]! / PER_MS;
      at += gap;
      const k = SPANS.findLastIndex((s) => s * 1000 <= at);
      const key = `${d.from ? "2試合目から" : "1試合目"} ${SPANS[k]}〜${SPANS[k + 1]}秒`;
      const s = sum.get(key) ?? { time: 0, late: 0, worst: 0 };
      s.time += gap;
      if (gap > HITCH) {
        s.late++;
        s.worst = Math.max(s.worst, gap);
        const was = i - 1;
        const over = PARTS.map((p) => [p, t[p][was]! / PER_MS - usual[p]] as const)
          .filter(([, v]) => v > 1.5)
          .sort((a, b) => b[1] - a[1])
          .map(([p, v]) => `${p}+${v.toFixed(1)}`)
          .join(" ");
        const news = made
          .filter((m) => m.row >= i - 2 && m.row <= i)
          .map((m) => `${m.type}:${m.name}`);
        const swept = sweeps.filter((r) => r >= i - 2 && r <= i).length;
        const slow = long
          .filter((l) => l.row >= i - 2 && l.row <= i)
          .flatMap((l) => l.scripts.map((c) => `${c.invoker}@${c.char} ${c.ms}ms`));
        lines.push(
          `${(at / 1000).toFixed(2)}秒 間隔${gap.toFixed(1)} js${(t.js[was]! / PER_MS).toFixed(1)}/${(t.js[i]! / PER_MS).toFixed(1)} gpu${(t.gpu[was]! / PER_MS).toFixed(1)}/${(t.gpu[i]! / PER_MS).toFixed(1)} ${over} ${news.length ? `作った ${news.slice(0, 5).join(",")}${news.length > 5 ? `ほか${news.length - 5}` : ""}` : ""} ${swept ? "片づけ" : ""} ${slow.join(" ")}`,
        );
      }
      sum.set(key, s);
    }
    console.log(lines.slice(0, 40).join("\n"));
  }
  console.log("\n### まとめ");
  for (const [key, s] of [...sum].sort(([a], [b]) => a.localeCompare(b, "ja", { numeric: true })))
    console.log(
      `${key}: ${(s.time / 60000).toFixed(2)}分 25ms超え ${s.late}回 1分に${((s.late * 60000) / s.time).toFixed(1)}回 最大${s.worst.toFixed(0)}ms`,
    );
}

if (process.argv[1]?.endsWith("frames.ts"))
  await tellFrames(readFileSync(process.argv[2]!, "utf8"));
