import { esc } from "#/html.ts";
import { icon } from "#/lettering/index.ts";
import { words } from "#/words.ts";
import "./fatal.css";

const RELOAD = words("読み込み直す", "Reload");

const traceOf = (e: unknown): string => {
  if (!(e instanceof Error)) return String(e);
  return e.stack?.includes(e.message) ? e.stack : `${e}\n${e.stack ?? ""}`;
};

export function fatal(said: string, cause: unknown, ways: readonly string[] = []): void {
  const el = document.createElement("section");
  el.className = "fatal";
  el.innerHTML = `<h1>${icon("warn")}${esc(said)}</h1>${ways.length ? `<ul>${ways.map((way) => `<li>${esc(way)}</li>`).join("")}</ul>` : ""}<button type="button">${RELOAD}</button><pre>${esc(traceOf(cause))}</pre>`;
  const again = el.querySelector("button")!;
  again.addEventListener("click", () => location.reload());
  document.body.append(el);
  again.focus();
}
