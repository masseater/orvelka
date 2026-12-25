import "./style.css";
import { Cpu } from "#/ai/index.ts";
import { fatal } from "#/fatal.ts";
import { loadTypeface } from "#/lettering/index.ts";
import type { BenchReport } from "#/match/index.ts";
import { BackgroundTicker } from "#/net/index.ts";
import { hideVersionInAddress } from "#/online/index.ts";
import { REV } from "#/replay/index.ts";
import { Opening, Shell } from "#/shell/index.ts";
import { createRenderer } from "#/stage/index.ts";
import { SYSTEM } from "#/tuning/index.ts";
import { words } from "#/words.ts";

hideVersionInAddress();
const q = new URLSearchParams(location.search);
const manual = q.has("manual");
const filming = q.has("film");
const GIVE_UP = 40;
const SAYS = words(
  {
    severed: "GPU との接続が切れた",
    blind: "画面を描けない",
    ways: [
      "新しい Chrome、Edge、Firefox、Safari で開く",
      "ブラウザの設定で、アクセラレーションを有効にする",
    ],
    absent: "機体を読み込めなかった",
    stopped: "エラーで止まった",
  },
  {
    severed: "Lost connection to the GPU",
    blind: "Can't draw the game",
    ways: [
      "Open it in a recent Chrome, Edge, Firefox or Safari",
      "Turn on graphics acceleration in your browser settings",
    ],
    absent: "Couldn't load the machines",
    stopped: "Stopped by an error",
  },
);

async function boot(): Promise<Shell | null> {
  const opening = new Opening(q);
  const [made] = await Promise.allSettled([createRenderer(false, q.has("gl")), loadTypeface()]);
  try {
    if (made.status === "rejected") throw made.reason;
    const renderer = made.value;
    renderer.domElement.className = "world";
    renderer.onDeviceLost = (info) => {
      if (info.reason !== "destroyed") fatal(SAYS.severed, info.message ?? "");
    };
    return new Shell(
      renderer,
      document.querySelector<HTMLElement>("#stage")!,
      document.querySelector<HTMLElement>("#ui")!,
      opening,
    );
  } catch (e) {
    console.warn(e);
    fatal(SAYS.blind, e, SAYS.ways);
    return null;
  }
}

const opened = (shell: Shell): Promise<boolean> =>
  shell.open().then(
    () => true,
    (e: unknown) => {
      console.warn(e);
      fatal(SAYS.absent, e);
      return false;
    },
  );

const handle = (shell: Shell, drive: (n: number, show?: boolean) => void) => ({
  get match() {
    return shell.match;
  },
  get sheet() {
    return shell.menu.spec && shell.menu.page !== "title" ? shell.menu : null;
  },
  get mode() {
    return shell.mode;
  },
  shell,
  sound: shell.sound,
  save: shell.save,
  SYSTEM,
  REV,
  drive,
  pilot: (slot: number, level: number, seed: number) => new Cpu(slot, level, seed),
});

declare global {
  interface Window {
    orvelka: ReturnType<typeof handle>;
    orvelkaBench?: BenchReport;
  }
}

if (filming)
  void (q.get("film") === "pv"
    ? import("#/trailer/index.ts").then(({ trailer }) => trailer())
    : import("#/film/index.ts").then(({ film }) => film()));
const shell = filming ? null : await boot();
if (!filming) document.querySelector("#boot")?.remove();
if (shell) {
  const isOpen = opened(shell);
  let failed = 0;
  const prints = document.createElement("div");
  prints.className = "fps";
  const times: number[] = [];

  const speedometer = (now: number): void => {
    if (!shell.save.settings.fps) return prints.remove();
    times.push(now);
    if (times.length > 61) times.shift();
    if (!prints.isConnected) document.body.append(prints);
    const ms = (now - times[0]!) / Math.max(1, times.length - 1);
    if (Math.floor(now / 250) !== Math.floor((times.at(-2) ?? 0) / 250))
      prints.textContent = `${(1000 / ms).toFixed(0)} fps  ${ms.toFixed(1)} ms${shell.scale < 1 ? `  ${Math.round(shell.scale * 100)}%` : ""}`;
  };

  const turn = (now: number, mute = false): void => {
    try {
      shell.tick(now, mute);
      failed = 0;
    } catch (e) {
      failed++;
      if (failed <= 3) console.error(e);
      if (failed === GIVE_UP) fatal(SAYS.stopped, e);
    }
    speedometer(now);
  };
  const loop = (now: number): void => {
    if (failed < GIVE_UP) requestAnimationFrame(loop);
    turn(now);
  };
  const pulse = new BackgroundTicker(() => {
    turn(performance.now(), true);
    keep();
  });
  const keep = (): void => {
    pulse.running =
      document.hidden && (shell.party !== null || shell.studio.busy) && failed < GIVE_UP;
  };
  document.addEventListener("visibilitychange", keep);
  let fake = 0;
  const drive = (n: number, show = true): void => {
    for (let i = 0; i < n; i++) {
      fake += 1000 / 60;
      turn(fake, !show || i < n - 1);
    }
  };

  if (!manual) requestAnimationFrame(loop);
  if (await isOpen) {
    window.orvelka = handle(shell, drive);
    if (manual) drive(2);
  }
}
