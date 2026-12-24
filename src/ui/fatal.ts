import { icon } from "./icons.ts";
import { esc } from "./panels.ts";

export function fatal(title: string, lines: readonly string[], detail = ""): void {
  const el = document.createElement("section");
  el.className = "fatal";
  el.innerHTML = `<h1 class="draft">${title}</h1>${lines.map((t) => `<p class="fact">${icon(lines.length > 1 ? "aim" : "warn")}${t}</p>`).join("")}${detail ? `<pre>${esc(detail)}</pre>` : ""}<button type="button">読み込み直す</button>`;
  const again = el.querySelector("button")!;
  again.addEventListener("click", () => location.reload());
  document.body.append(el);
  again.focus();
}
