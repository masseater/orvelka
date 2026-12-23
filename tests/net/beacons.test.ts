import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { Beacons } from "../../src/net/beacons.ts";

class Buoy extends EventTarget {
  readyState: number = WebSocket.CONNECTING;

  open(): void {
    this.readyState = WebSocket.OPEN;
    this.dispatchEvent(new Event("open"));
  }

  say(): void {
    this.dispatchEvent(new Event("message"));
  }
}

const deck = { onLine: true };

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("navigator", deck);
  deck.onLine = true;
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

function coast() {
  let buoys: Buoy[] = [];
  const opened: number[] = [];
  const raise = (): void => {
    opened.push(performance.now());
    buoys = [new Buoy(), new Buoy()];
  };
  raise();
  const from = performance.now();
  const beacons = new Beacons({
    getRelaySockets: () => Object.fromEntries(buoys.map((b, i) => [`${i}`, b as unknown as WebSocket])),
    setRelayConnectivity: (mode) => {
      if (mode === "auto") raise();
      return "auto";
    },
  });
  return {
    beacons, buoys: () => buoys, opened: () => opened.slice(1).map((at) => Math.round((at - from) / 1000)),
    tend: (ms: number) => {
      for (let k = 0; k < ms; k += 100) {
        vi.advanceTimersByTime(100);
        beacons.tend();
      }
    },
  };
}

it("相手が消えたのに中継が何も言わないときは、つながるまで全部を開き直す", () => {
  const { beacons, buoys, opened, tend } = coast();
  for (const b of buoys()) b.open();
  tend(10000);
  expect([opened(), beacons.lit]).toEqual([[], { open: 2, all: 2 }]);
  beacons.ask();
  tend(20000);
  expect(opened()).toEqual([14, 19, 26]);
  expect(beacons.lit.open).toBe(0);
  buoys()[1]!.open();
  tend(100000);
  expect(opened()).toHaveLength(3);
});

it("相手が消えても、中継が答えていれば開き直さない", () => {
  const { beacons, buoys, opened, tend } = coast();
  buoys()[0]!.open();
  tend(1000);
  beacons.ask();
  tend(300);
  buoys()[0]!.say();
  tend(60000);
  expect(opened()).toEqual([]);
});

it("ひとりで待つあいだに中継が黙ったままなら、開き直す", () => {
  const { buoys, opened, tend } = coast();
  buoys()[0]!.open();
  tend(120000);
  expect(opened()).toEqual([]);
  tend(20000);
  expect(opened()[0]).toBe(130);
});

it("画面が止まっていた時間と、PC が回線から外れている時間は、待った時間に数えない", () => {
  const { beacons, buoys, opened, tend } = coast();
  buoys()[0]!.open();
  tend(1000);
  beacons.ask();
  tend(1000);
  vi.advanceTimersByTime(8000);
  beacons.tend();
  tend(3000);
  expect(opened()).toEqual([]);
  deck.onLine = false;
  tend(30000);
  expect(opened()).toEqual([]);
  deck.onLine = true;
  tend(5000);
  expect(opened()).toEqual([47]);
});
