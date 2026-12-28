type Kid = Node | string | null | false | undefined;

export const $ = <T extends Element = HTMLElement>(at: string): T => document.querySelector<T>(at)!;

export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  cls = "",
  ...kids: Kid[]
): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  e.append(...kids.filter((k): k is Node | string => !!k));
  return e;
}

export function key(text: string, on: boolean | null, go: () => void, cls = ""): HTMLButtonElement {
  const b = el("button", cls, text);
  b.type = "button";
  if (on !== null) b.setAttribute("aria-pressed", String(on));
  b.onclick = go;
  return b;
}

export function shape(
  tag: string,
  at: Record<string, string | number>,
  ...kids: (Node | string)[]
): SVGElement {
  const e = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [k, v] of Object.entries(at)) e.setAttribute(k, String(v));
  e.append(...kids);
  return e;
}
