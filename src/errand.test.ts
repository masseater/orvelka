import { afterEach, expect, it, vi } from "vite-plus/test";

interface Letter {
  data: unknown;
}

class Hand {
  static hired: Hand[] = [];
  onmessage: ((e: Letter) => void) | null = null;
  onerror: ((e: { message: string; preventDefault(): void }) => void) | null = null;
  orders: unknown[] = [];
  gone = false;

  constructor() {
    Hand.hired.push(this);
  }

  postMessage(order: unknown): void {
    this.orders.push(order);
  }

  answer(data: unknown): void {
    this.onmessage!({ data });
  }

  fail(): void {
    this.onerror!({ message: "倒れた", preventDefault: () => undefined });
  }

  terminate(): void {
    this.gone = true;
  }
}

const settle = (): Promise<unknown> => vi.advanceTimersByTimeAsync(0);

async function office(threads: number) {
  vi.useFakeTimers();
  vi.resetModules();
  Hand.hired = [];
  vi.stubGlobal("Worker", Hand);
  vi.stubGlobal("navigator", { hardwareConcurrency: threads });
  const { Errands } = await import("./errand.ts");
  const errands = new Errands(() => new Hand() as unknown as Worker);
  return (order: string): Promise<string> =>
    errands.run<string, string>(
      order,
      (sent) => `裏 ${sent}`,
      () => `表 ${order}`,
    );
}

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it("終わった Worker は、次の用事に使い回し、用事が途切れたら片づける", async () => {
  const ask = await office(4);
  for (const order of ["一", "二"]) {
    const reply = ask(order);
    await settle();
    Hand.hired[0]!.answer(order);
    expect(await reply).toBe(`裏 ${order}`);
  }
  expect(Hand.hired.map((h) => h.orders)).toEqual([["一", "二"]]);
  expect(Hand.hired[0]!.gone).toBe(false);
  await vi.runAllTimersAsync();
  expect(Hand.hired[0]!.gone).toBe(true);
});

it("画面を動かす側に1つ残す数までしか同時に働かせず、あふれた用事は空いた順に回す", async () => {
  const ask = await office(3);
  const replies = ["一", "二", "三"].map(ask);
  await settle();
  expect(Hand.hired.map((h) => h.orders)).toEqual([["一"], ["二"]]);
  Hand.hired[1]!.answer("二");
  await settle();
  expect(Hand.hired.map((h) => h.orders)).toEqual([["一"], ["二", "三"]]);
  Hand.hired[0]!.answer("一");
  Hand.hired[1]!.answer("三");
  expect(await Promise.all(replies)).toEqual(["裏 一", "裏 二", "裏 三"]);
});

it("Worker が倒れたら、その用事は表で済ませ、次は新しい Worker に頼む", async () => {
  vi.spyOn(console, "warn").mockImplementation(() => undefined);
  const ask = await office(2);
  const [first, second] = ["一", "二"].map(ask);
  await settle();
  Hand.hired[0]!.fail();
  expect(await first).toBe("表 一");
  await settle();
  expect(Hand.hired.map((h) => [h.orders, h.gone])).toEqual([
    [["一"], true],
    [["二"], false],
  ]);
  Hand.hired[1]!.answer("二");
  expect(await second).toBe("裏 二");
});
