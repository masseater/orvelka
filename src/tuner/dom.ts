export const $ = <T extends Element = HTMLElement>(q: string): T => document.querySelector<T>(q)!;

export function button(
  text: string,
  on: boolean | null,
  go: () => void,
  cls = "",
): HTMLButtonElement {
  const b = document.createElement("button");
  b.type = "button";
  b.textContent = text;
  b.className = cls;
  if (on !== null) b.setAttribute("aria-pressed", String(on));
  b.onclick = go;
  return b;
}
