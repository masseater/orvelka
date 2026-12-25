import { cpus } from "node:os";
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";
import { FIRED, SOON, listen, noticeOf, type Hearing, type Notice } from "#/threats/index.ts";

if (!isMainThread) {
  const { seeds, level } = workerData as { seeds: number[]; level: number };
  parentPort!.postMessage(listen(seeds, level));
} else {
  const [games = "60", level = "3"] = process.argv.slice(2);
  const n = cpus().length;
  const parts = await Promise.all(
    Array.from(
      { length: n },
      (_, i) =>
        new Promise<Hearing>((ok, no) => {
          const seeds = Array.from({ length: +games }, (_, k) => k + 1).filter((k) => k % n === i);
          new Worker(new URL(import.meta.url), { workerData: { seeds, level: +level } })
            .on("message", ok)
            .on("error", no);
        }),
    ),
  );
  const sum = (key: Exclude<keyof Hearing, "late">): number =>
    parts.reduce((k, p) => k + p[key], 0);
  const share = (a: number, b: number): string => `${((100 * a) / Math.max(1, b)).toFixed(1)}%`;
  const late: Record<string, number> = {};
  for (const p of parts)
    for (const [id, k] of Object.entries(p.late)) late[id] = (late[id] ?? 0) + k;
  console.log(`${games}試合、CPU の強さ${level}`);
  console.log(
    `避けられた攻撃のうち、当たる${SOON}コマ前までに知らせた  ${share(sum("told"), sum("fair"))}（${sum("fair")}回。避けようのない${sum("hits") - sum("fair")}回は数えない）`,
  );
  console.log(`知らせている時間  ${share(sum("shown"), sum("frames"))}`);
  console.log(`そのうち、動けない間  ${share(sum("stuck"), sum("shown"))}`);
  console.log(`1分に知らせる回数  ${((3600 * sum("calls")) / sum("frames")).toFixed(1)}`);
  console.log(
    `遅れた技  ${
      Object.entries(late)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 12)
        .map(([id, k]) => `${id} ${k}`)
        .join("  ") || "なし"
    }`,
  );
  const isLate = ({ lead, span }: Notice): boolean => lead < Math.min(SOON, span - 3);
  const slow = FIRED.flatMap((c) =>
    [24, 60, 120].flatMap((dist) => {
      const notice = noticeOf(c, dist);
      return notice && isLate(notice) ? [`${c.id}（${dist}m、${notice.lead}コマ前）`] : [];
    }),
  );
  console.log(`止まっている相手に当てて、遅れた技  ${slow.join("  ") || "なし"}`);
}
