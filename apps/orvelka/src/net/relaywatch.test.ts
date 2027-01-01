import { afterEach, beforeEach, expect, it, vi } from "vite-plus/test";
import { RelayWatch } from "./relaywatch.ts";

class FakeRelay extends EventTarget {
  readyState: number = WebSocket.CONNECTING;

  open(): void {
    this.readyState = WebSocket.OPEN;
    this.dispatchEvent(new Event("open"));
  }

  answer(): void {
    this.dispatchEvent(new Event("message"));
  }
}

const pc = { onLine: true };

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("navigator", pc);
  pc.onLine = true;
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

function watchedRelays() {
  let relays: FakeRelay[] = [];
  const opened: number[] = [];
  const openAll = (): void => {
    opened.push(performance.now());
    relays = [new FakeRelay(), new FakeRelay()];
  };
  openAll();
  const from = performance.now();
  const watch = new RelayWatch({
    getRelaySockets: () =>
      Object.fromEntries(relays.map((relay, i) => [`${i}`, relay as unknown as WebSocket])),
    setRelayConnectivity: (mode) => {
      if (mode === "auto") openAll();
      return "auto";
    },
  });
  return {
    watch,
    relays: () => relays,
    reopenedAt: () => opened.slice(1).map((at) => Math.round((at - from) / 1000)),
    wait: (ms: number) => {
      for (let k = 0; k < ms; k += 100) {
        vi.advanceTimersByTime(100);
        watch.reopenSilentRelays();
      }
    },
  };
}

it("相手が消えたのに中継が何も言わないときは、つながるまで全部を開き直す", () => {
  const { watch, relays, reopenedAt, wait } = watchedRelays();
  for (const relay of relays()) relay.open();
  wait(10000);
  expect([reopenedAt(), watch.connected]).toEqual([[], { open: 2, all: 2 }]);
  watch.expectAnswer();
  wait(20000);
  expect(reopenedAt()).toEqual([14, 19, 26]);
  expect(watch.connected.open).toBe(0);
  relays()[1]!.open();
  wait(100000);
  expect(reopenedAt()).toHaveLength(3);
});

it("相手が消えても、中継が答えていれば開き直さない", () => {
  const { watch, relays, reopenedAt, wait } = watchedRelays();
  relays()[0]!.open();
  wait(1000);
  watch.expectAnswer();
  wait(300);
  relays()[0]!.answer();
  wait(60000);
  expect(reopenedAt()).toEqual([]);
});

it("ひとりで待つあいだに中継が黙ったままなら、開き直す", () => {
  const { relays, reopenedAt, wait } = watchedRelays();
  relays()[0]!.open();
  wait(120000);
  expect(reopenedAt()).toEqual([]);
  wait(20000);
  expect(reopenedAt()[0]).toBe(130);
});

it("画面が止まっていた時間と、PC が回線から外れている時間は、待った時間に数えない", () => {
  const { watch, relays, reopenedAt, wait } = watchedRelays();
  relays()[0]!.open();
  wait(1000);
  watch.expectAnswer();
  wait(1000);
  vi.advanceTimersByTime(8000);
  watch.reopenSilentRelays();
  wait(3000);
  expect(reopenedAt()).toEqual([]);
  pc.onLine = false;
  wait(30000);
  expect(reopenedAt()).toEqual([]);
  pc.onLine = true;
  wait(5000);
  expect(reopenedAt()).toEqual([47]);
});
