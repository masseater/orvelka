const ANSWER_WITHIN_MS = 1500;

let pcClockIsBehindBy = 0;

export const siteTime = (): number => Date.now() + pcClockIsBehindBy;

export async function reachSite(): Promise<boolean> {
  const answer = await fetch(location.href, {
    method: "HEAD",
    cache: "no-store",
    signal: AbortSignal.timeout(ANSWER_WITHIN_MS),
  }).catch(() => null);
  const siteDate = Date.parse(answer?.headers.get("date") ?? "");
  if (siteDate) pcClockIsBehindBy = siteDate - Date.now();
  return !!answer;
}
