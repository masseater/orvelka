import { Cpu } from "../ai/cpu.ts";
import { Pulse } from "../net/pulse.ts";
import { SYSTEM } from "../tuning.ts";
import { fatal } from "../ui/fatal.ts";
import { loadTypeface } from "../ui/typeface.ts";
import "../ui/style.css";
import { createRenderer } from "../view/arena.ts";
import { Shell } from "./shell.ts";

const q = new URLSearchParams(location.search);
const manual = q.has("manual");
const GIVE_UP = 40;

async function boot(): Promise<Shell | null> {
  await loadTypeface();
  try {
    const renderer = await createRenderer(false, q.has("gl"));
    renderer.domElement.className = "world";
    renderer.onDeviceLost = (info) => {
      if (info.reason !== "destroyed") fatal("ビョウガ テイシ", ["GPU との接続が切れて、描画が止まった。設定とリプレイは残っている。"], String(info.message ?? ""));
    };
    return new Shell(renderer, document.querySelector<HTMLElement>("#stage")!, document.querySelector<HTMLElement>("#ui")!, q);
  } catch (e) {
    console.warn(e);
    fatal("エガケナイ", ["このブラウザか PC では、3D の描画(WebGPU か WebGL 2)を始められない。", "Chrome、Edge、Firefox、Safari の新しいバージョンで開くか、ブラウザの設定でハードウェア アクセラレーションを有効にする。"], e instanceof Error ? e.message : String(e));
    return null;
  }
}

const opened = (shell: Shell): Promise<boolean> => shell.open().then(() => true, (e: unknown) => {
  console.warn(e);
  fatal("トドカナイ", ["機体の形を読み込めなかった。通信を確かめてから、もう一度読み込む。設定とリプレイは残っている。"], e instanceof Error ? e.message : String(e));
  return false;
});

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
  shell, sound: shell.sound, save: shell.save, SYSTEM, drive, pilot: (slot: number, level: number, seed: number) => new Cpu(slot, level, seed),
});

declare global {
  interface Window {
    orvelka: ReturnType<typeof handle>;
  }
}

const shell = await boot();
document.querySelector("#boot")?.remove();
if (shell && (await opened(shell))) {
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
    if (Math.floor(now / 250) !== Math.floor((times.at(-2) ?? 0) / 250)) prints.textContent = `${(1000 / ms).toFixed(0)} fps  ${ms.toFixed(1)} ms`;
  };

  const turn = (now: number, mute = false): void => {
    try {
      shell.tick(now, mute);
      failed = 0;
    } catch (e) {
      failed++;
      if (failed <= 3) console.error(e);
      if (failed === GIVE_UP) fatal("トマッタ", ["同じ誤りが続いたので止めた。設定とリプレイは残っている。"], e instanceof Error ? (e.stack ?? e.message) : String(e));
    }
    speedometer(now);
  };
  const loop = (now: number): void => {
    if (failed < GIVE_UP) requestAnimationFrame(loop);
    turn(now);
  };
  const pulse = new Pulse(() => {
    if (keep()) turn(performance.now(), true);
  });
  const keep = (): boolean => (pulse.on = document.hidden && shell.party !== null && failed < GIVE_UP);
  document.addEventListener("visibilitychange", keep);
  let fake = 0;
  const drive = (n: number, show = true): void => {
    for (let i = 0; i < n; i++) {
      fake += 1000 / 60;
      turn(fake, !show || i < n - 1);
    }
  };

  window.orvelka = handle(shell, drive);
  if (manual) drive(2);
  else requestAnimationFrame(loop);
}
