export function drawn(html: string): HTMLElement {
  const parsed = document.createElement("template");
  parsed.innerHTML = html;
  return parsed.content.firstElementChild as HTMLElement;
}

const same = (a: Element, b: Element): boolean =>
  a.tagName === b.tagName && a.getAttribute("data-now") === b.getAttribute("data-now");

export function patch(live: Element, next: Element): void {
  for (const { name, value } of next.attributes)
    if (live.getAttribute(name) !== value) live.setAttribute(name, value);
  for (const name of live.getAttributeNames())
    if (!next.hasAttribute(name)) live.removeAttribute(name);
  const had = [...live.childNodes];
  const want = [...next.childNodes];
  want.forEach((b, i) => {
    const a = had[i];
    if (!a) live.append(b);
    else if (a instanceof Element && b instanceof Element && same(a, b)) patch(a, b);
    else if (a.nodeType === b.nodeType && a.nodeType === Node.TEXT_NODE) {
      if (a.nodeValue !== b.nodeValue) a.nodeValue = b.nodeValue;
    } else a.replaceWith(b);
  });
  for (const a of had.slice(want.length)) a.remove();
}

export const esc = (s: string): string =>
  s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
