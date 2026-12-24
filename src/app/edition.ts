import { linkTo } from "../net/code.ts";

const ANSWER = 1500;
const here = import.meta.url;
const shelf = new URL("./", here);
const home = new URL("../", shelf);

export function settleAddress(): void {
  if (location.pathname.startsWith(shelf.pathname)) history.replaceState(history.state, "", `${home.pathname}${location.search}${location.hash}`);
}

export async function openEdition(rev: number, code: string): Promise<boolean> {
  const page = new URL(`${rev}.html`, shelf);
  const there = await fetch(page, { method: "HEAD", cache: "no-store" }).then((r) => r.ok, () => false);
  if (there) location.replace(linkTo(code, `${page.href}${location.search}`));
  return there;
}

export async function outdated(): Promise<boolean> {
  const entry = document.querySelector("script[type=module][src]")!.getAttribute("src")!.split("/").at(-1)!;
  const page = await fetch(home, { cache: "no-store", signal: AbortSignal.timeout(ANSWER) }).then((r) => (r.ok ? r.text() : entry)).catch(() => entry);
  return !page.includes(entry);
}
