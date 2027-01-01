import type { Desk } from "#/screens/index.ts";

type Lock = { lock?: (codes: string[]) => Promise<void>; unlock?: () => void };
const keyboard = (): Lock | undefined => (navigator as unknown as { keyboard?: Lock }).keyboard;

async function enter(): Promise<void> {
  const root = document.documentElement;
  const plain: FullscreenOptions = { navigationUI: "hide" };
  try {
    await root.requestFullscreen({ ...plain, keyboardLock: "browser" } as FullscreenOptions);
  } catch {
    await root.requestFullscreen(plain);
  }
  await keyboard()?.lock?.(["Escape"]);
}

export const desk: Desk = {
  get full() {
    return document.fullscreenElement !== null;
  },
  get slim() {
    return innerWidth / innerHeight < 1.5;
  },
  get tall() {
    return innerWidth <= innerHeight;
  },
  get canFull() {
    return document.fullscreenEnabled === true;
  },
  get page() {
    return location.href;
  },
  gesture: () => navigator.userActivation?.isActive ?? true,
  reload: () => location.reload(),
  fullscreen(on) {
    if (on) void enter().catch(() => undefined);
    else {
      keyboard()?.unlock?.();
      void document.exitFullscreen().catch(() => undefined);
    }
  },
  download(name, what) {
    const a = document.createElement("a");
    const url = URL.createObjectURL(
      typeof what === "string" ? new Blob([what], { type: "application/json" }) : what,
    );
    a.href = url;
    a.download = name;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  },
  pickFile(done) {
    const i = document.createElement("input");
    i.type = "file";
    i.accept = ".json,application/json";
    i.hidden = true;
    document.body.append(i);
    i.addEventListener("change", () => {
      void i.files?.[0]?.text().then(done, () => done(""));
      i.remove();
    });
    i.addEventListener("cancel", () => i.remove());
    i.click();
  },
  async copy(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      const t = document.createElement("textarea");
      t.value = text;
      document.body.append(t);
      t.select();
      const ok = document.execCommand("copy");
      t.remove();
      return ok;
    }
  },
};
