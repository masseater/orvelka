import balance from "../../BALANCE.md?raw";
import { el } from "./dom.ts";

const TITLES = ["## つなぎ\n", "## 方針：つなぎの強さ\n"];

const inline = (text: string): (string | HTMLElement)[] =>
  text.split("`").map((part, i) => (i % 2 ? el("code", "", part) : part));

const cells = (line: string): string[] =>
  line
    .split("|")
    .slice(1, -1)
    .map((c) => c.trim());

function table(lines: string[]): HTMLElement {
  const [head, , ...body] = lines.map(cells);
  return el(
    "div",
    "wide",
    el(
      "table",
      "",
      el("thead", "", el("tr", "", ...head!.map((c) => el("th", "", ...inline(c))))),
      el(
        "tbody",
        "",
        ...body.map((r) => el("tr", "", ...r.map((c, i) => el(i ? "td" : "th", "", ...inline(c))))),
      ),
    ),
  );
}

export function ruleView(): HTMLElement {
  const blocks = TITLES.flatMap((title) =>
    balance.slice(balance.indexOf(title)).split("\n## ")[0]!.split(/\n\n+/),
  ).map((b) => b.trim());
  return el(
    "section",
    "rule",
    ...blocks.filter(Boolean).map((b) => {
      const lines = b.split("\n");
      if (b.startsWith("|")) return table(lines);
      if (b.startsWith("- "))
        return el("ul", "", ...lines.map((l) => el("li", "", ...inline(l.slice(2)))));
      if (b.startsWith("#"))
        return el(b.startsWith("###") ? "h3" : "h2", "", b.replace(/^#+ /, ""));
      return el("p", "", ...inline(b));
    }),
  );
}
