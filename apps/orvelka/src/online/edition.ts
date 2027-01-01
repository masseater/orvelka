import { inviteLink } from "#/net/index.ts";

const ANSWER_WITHIN_MS = 1500;
const thisScript = import.meta.url;
const assets = new URL("./", thisScript);
const homePage = new URL("../", assets);

export function hideVersionInAddress(): void {
  if (location.pathname.startsWith(assets.pathname))
    history.replaceState(
      history.state,
      "",
      `${homePage.pathname}${location.search}${location.hash}`,
    );
}

export const editionPage = (rev: number): URL => new URL(`${rev}.html`, assets);

export async function openVersion(rev: number, code: string): Promise<boolean> {
  const page = editionPage(rev);
  const there = await fetch(page, { method: "HEAD", cache: "no-store" }).then(
    (r) => r.ok,
    () => false,
  );
  if (there) location.replace(inviteLink(code, `${page.href}${location.search}`));
  return there;
}

export async function isOutdated(): Promise<boolean> {
  const entry = document
    .querySelector("script[type=module][src]")!
    .getAttribute("src")!
    .split("/")
    .at(-1)!;
  const page = await fetch(homePage, {
    cache: "no-store",
    signal: AbortSignal.timeout(ANSWER_WITHIN_MS),
  })
    .then((r) => (r.ok ? r.text() : entry))
    .catch(() => entry);
  return !page.includes(entry);
}
