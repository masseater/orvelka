import { share } from "#/pool.ts";
import { FIRED, SOON, hear, noticeOf, type Hearing, type Notice } from "./alarm.ts";

const ALARM = new URL("./alarm.ts", import.meta.url).href;
const DISTANCES = [24, 60, 120];
const WORST = 12;

const portion = (a: number, b: number): string => `${((100 * a) / Math.max(1, b)).toFixed(1)}%`;
const isLate = ({ lead, span }: Notice): boolean => lead < Math.min(SOON, span - 3);

export async function reportAlarms(games: number, level: number): Promise<void> {
  const heard = await share(
    ALARM,
    hear,
    Array.from({ length: games }, (_, i) => ({ seed: i + 1, level })),
  );
  const sum = (key: Exclude<keyof Hearing, "late">): number =>
    heard.reduce((n, h) => n + h[key], 0);
  const late = new Map<string, number>();
  for (const h of heard)
    for (const [id, n] of Object.entries(h.late)) late.set(id, (late.get(id) ?? 0) + n);
  const worst = [...late].sort((a, b) => b[1] - a[1]).slice(0, WORST);
  const slow = FIRED.flatMap((c) =>
    DISTANCES.flatMap((dist) => {
      const notice = noticeOf(c, dist);
      return notice && isLate(notice) ? [`${c.id}（${dist}m、${notice.lead}コマ前）`] : [];
    }),
  );
  const listed = (list: readonly string[]): string => list.join("  ") || "なし";
  console.log(`${games}試合、CPU の強さ${level}`);
  console.log(
    `避けられた攻撃のうち、当たる${SOON}コマ前までに知らせた  ${portion(sum("told"), sum("fair"))}（${sum("fair")}回。避けようのない${sum("hits") - sum("fair")}回は数えない）`,
  );
  console.log(`知らせている時間  ${portion(sum("shown"), sum("frames"))}`);
  console.log(`そのうち、動けない間  ${portion(sum("stuck"), sum("shown"))}`);
  console.log(`1分に知らせる回数  ${((3600 * sum("calls")) / sum("frames")).toFixed(1)}`);
  console.log(`遅れた技  ${listed(worst.map(([id, n]) => `${id} ${n}`))}`);
  console.log(`止まっている相手に当てて、遅れた技  ${listed(slow)}`);
}
