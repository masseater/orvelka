export function show(it: HTMLElement): void {
  document.querySelector("#boot")?.remove();
  Object.assign(it.style, { width: "100%", height: "100%", objectFit: "contain" });
  document.querySelector("#stage")!.replaceChildren(it);
}
