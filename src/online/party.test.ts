import { describe, expect, it, vi } from "vite-plus/test";
import { Cpu } from "#/ai/index.ts";
import { Network, connection, type Quality } from "#/loopback/index.ts";
import { CPU_PLAYS, SEATS } from "#/net/index.ts";
import { Ledger, Recount } from "#/records/index.ts";
import {
  NEUTRAL,
  createWorld,
  hashWorld,
  stepWorld,
  type MatchSetup,
  type Slot,
} from "#/sim/index.ts";
import { Autopilot } from "./autopilot.ts";
import { INPUT_DELAY_AT_MOST, Party, fairInputDelay, type News } from "./party.ts";

const CALM: Quality = { delay: 20, jitter: 0, loss: 0, duplicated: 0 };
const PRESS = NEUTRAL | 16;

describe("操作を手放した席", () => {
  const seat = (page: { hidden?: boolean; blurred?: boolean; inMenu?: boolean } = {}) => {
    let now = 0;
    const autopilot = new Autopilot([1, 2, 3, 4], {
      now: () => now,
      hidden: () => !!page.hidden,
      focused: () => !page.blurred,
      inMenu: () => !!page.inMenu,
    });
    const after = (ms: number, word = NEUTRAL): number => {
      now += ms;
      return autopilot.read(2, word);
    };
    autopilot.read(2, NEUTRAL);
    return { autopilot, after };
  };

  it("触らずにいると、その席の強さの CPU に任せ、何か押すとその場で戻る", () => {
    const { autopilot, after } = seat();
    expect(after(14000)).toBe(NEUTRAL);
    expect(after(1500)).toBe(CPU_PLAYS + 3);
    expect(autopilot.isFlying).toBe(true);
    expect(after(16, PRESS)).toBe(PRESS);
    expect(autopilot.isFlying).toBe(false);
    expect(after(14000)).toBe(NEUTRAL);
  });

  it("試合を通して一度も触らなかったときだけ、だれもいなかったと分かる", () => {
    const { autopilot, after } = seat();
    expect(autopilot.wasNeverSteered).toBe(false);
    after(16000);
    expect(autopilot.wasNeverSteered).toBe(true);
    after(16, PRESS);
    after(16000);
    expect([autopilot.isFlying, autopilot.wasNeverSteered]).toEqual([true, false]);
  });

  it.each([
    ["画面を裏へ回した", { hidden: true }, 1000],
    ["別の窓を使っている", { blurred: true }, 3000],
    ["メニューを開いている", { inMenu: true }, 5000],
  ] as const)("%s ときは早く任せる", (_, page, wait) => {
    const { after } = seat(page);
    expect(after(wait)).toBe(NEUTRAL);
    expect(after(100)).toBe(CPU_PLAYS + 3);
  });
});

it("決着のあとに入力の記録から数え直すと、同じ結末と同じ内訳になる", () => {
  const setup: MatchSetup = {
    stage: 1,
    seed: 77,
    frames: 900,
    slots: [
      { machine: 0, burst: 0 },
      { machine: 4, burst: 1 },
      { machine: 7, burst: 2 },
      { machine: 11, burst: 3 },
    ],
  };
  const world = createWorld(setup);
  const cpus = SEATS.map((slot) => new Cpu(slot, 3, 9));
  const ledger = new Ledger();
  const record: number[][] = [[], [], [], []];
  while (!world.over) {
    const words = cpus.map((cpu) => cpu.think(world));
    words.forEach((word, slot) => record[slot]!.push(word));
    ledger.before(world);
    stepWorld(world, words);
    ledger.after(world);
  }
  const recount = new Recount(setup, record);
  recount.run(100);
  expect(recount.done).toBe(false);
  while (!recount.done) recount.run(100);
  expect(hashWorld(recount.world)).toBe(hashWorld(world));
  expect(JSON.stringify(recount.ledger)).toBe(JSON.stringify(ledger));
});

interface Friends {
  network: Network;
  enter: (
    id: string,
    options?: {
      name?: string;
      hands?: number;
      openAfterMs?: number;
      rev?: number;
      moveToVersion?: (rev: number) => Promise<boolean>;
    },
  ) => Party;
  run: (ms: number, ...parties: Party[]) => News[];
  connect: (...ids: string[]) => void;
}

function friends(quality: Partial<Quality> = {}): Friends {
  const network = new Network(3, { ...CALM, ...quality });
  const slot = (machine: number): Slot => ({ machine, burst: 0 });
  return {
    network,
    enter: (
      id,
      {
        name = id,
        hands = 1,
        openAfterMs = Number.POSITIVE_INFINITY,
        rev = 1,
        moveToVersion = async () => false,
      } = {},
    ) =>
      new Party({
        code: "ABCDEF",
        founder: !openAfterMs,
        openAfterMs,
        name,
        hands: [slot(0), slot(1)].slice(0, hands),
        inputDelay: 0,
        rev,
        moveToVersion,
        now: () => network.now + 1e6,
        wallClock: () => network.now,
        random: () => network.random(),
        connect: () => Promise.resolve(connection(network, id)),
      }),
    run: (ms, ...parties) => {
      const newsOfFirst: News[] = [];
      const until = network.now + ms;
      while (network.now < until) {
        network.run(network.now + 1000 / 60);
        for (const [i, p] of parties.entries())
          for (const n of p.tick()) if (!i) newsOfFirst.push(n);
      }
      return newsOfFirst;
    },
    connect: (...ids) =>
      ids.forEach((a, i) => ids.slice(i + 1).forEach((b) => network.connect(a, b))),
  };
}

describe("部屋にいる人", () => {
  it("ほかの全員と同時に切れたら、自分の回線が切れたと分かる。1人だけ切れたときは、その人の名前だけを出す", async () => {
    const { network, enter, run, connect } = friends();
    const all = [enter("a", { openAfterMs: 0 }), enter("b"), enter("c")] as const;
    const [a, b, c] = all;
    await Promise.resolve();
    connect("a", "b", "c");
    run(1500, ...all);
    for (const p of all) p.request({ do: "ready", ready: true });
    run(1500, ...all);
    expect(all.map((p) => p.isCutOff)).toEqual([false, false, false]);
    network.isolate("c", network.now + 7000);
    run(6500, ...all);
    expect(all.map((p) => p.isCutOff)).toEqual([false, false, true]);
    expect([a.bars(2), a.bars(3), b.bars(1), b.bars(3)]).toEqual([3, 0, 3, 0]);
    run(1500, ...all);
    expect(c.isCutOff).toBe(false);
  });

  it("2人だけのときは、自分の回線が切れているほうにだけ、そう出す", async () => {
    const { network, enter, run, connect } = friends();
    const all = [enter("a", { openAfterMs: 0 }), enter("b")] as const;
    await Promise.resolve();
    connect("a", "b");
    run(1500, ...all);
    for (const p of all) p.request({ do: "ready", ready: true });
    run(1500, ...all);
    network.isolate("a", network.now + 7000);
    run(6500, ...all);
    expect(all.map((p) => p.isCutOff)).toEqual([true, false]);
    run(1500, ...all);
    expect(all.map((p) => p.isCutOff)).toEqual([false, false]);
  });

  it("試合にいなかった人は、試合が閉じると見学に回り、次の試合を待たせない", async () => {
    const { enter, run, connect } = friends();
    const a = enter("a", { openAfterMs: 0 });
    const b = enter("b", { hands: 2 });
    await Promise.resolve();
    connect("a", "b");
    run(1500, a, b);
    for (const p of [a, b]) p.request({ do: "ready", ready: true });
    run(1000, a, b);
    b.sitOutAfterBout();
    run(1000, a, b);
    expect([0, 1].map((hand) => b.seatOf(hand))).toEqual([2, 3]);
    for (const p of [a, b]) p.request({ do: "stop", bout: a.plan!.id, on: true });
    run(1000, a, b);
    expect([0, 1].map((hand) => b.seatOf(hand))).toEqual([-1, -1]);
    expect(a.plan).toBe(null);
    a.request({ do: "ready", ready: true });
    run(1000, a, b);
    expect(a.plan!.seats).toEqual([1, null, null, null]);
  });

  it("切れているあいだに試合が無くなっていたら、全員で切り上げたのか、次の試合まで進んだのかが分かる", async () => {
    const { network, enter, run, connect } = friends();
    const a = enter("a", { openAfterMs: 0 });
    const b = enter("b");
    await Promise.resolve();
    connect("a", "b");
    run(1500, a, b);
    for (const p of [a, b]) p.request({ do: "ready", ready: true });
    run(1000, a, b);
    b.enterBout(b.plan!, () => NEUTRAL);
    expect(b.calledOff).toBe(null);
    network.isolate("b", network.now + 10500);
    run(9000, a, b);
    a.request({ do: "stop", bout: a.plan!.id, on: true });
    run(1000, a, b);
    expect([a.plan, b.calledOff]).toEqual([null, null]);
    run(2500, a, b);
    expect(b.calledOff).toBe("stopped");
    for (const p of [a, b]) p.request({ do: "ready", ready: true });
    run(1000, a, b);
    expect(a.plan).not.toBe(null);
    expect(b.calledOff).toBe("missed");
  });

  it("決着を見たあとで、部屋の試合が別の進み方をしたと分かったら、その試合へもう一度乗る", async () => {
    const { enter, run, connect } = friends();
    const a = enter("a", { openAfterMs: 0 });
    const b = enter("b");
    await Promise.resolve();
    connect("a", "b");
    run(1500, a, b);
    for (const p of [a, b]) p.request({ do: "ready", ready: true });
    run(1000, a, b);
    const playback = b.enterBout(b.boutToEnter!, () => NEUTRAL);
    expect(b.boutToEnter).toBe(null);
    vi.spyOn(playback, "resultOverturned").mockReturnValue(true);
    b.tick();
    expect([b.resultOverturned, b.boutToEnter]).toEqual([true, playback.plan]);
    b.enterBout(b.boutToEnter!, () => NEUTRAL);
    b.tick();
    expect([b.resultOverturned, b.boutToEnter]).toEqual([false, null]);
  });

  it("名前のない人は番号で、2人で遊ぶ PC は手ごとに呼び分ける。試合中は、切れている人の機体を CPU と呼ぶ", async () => {
    const { network, enter, run, connect } = friends();
    const a = enter("a", { name: "", openAfterMs: 0 });
    const b = enter("b", { name: "カワセミ", hands: 2 });
    await Promise.resolve();
    connect("a", "b");
    run(1500, a, b);
    a.request({ do: "ready", ready: true });
    b.request({ do: "ready", ready: true });
    run(1500, a, b);
    const namesShown = (here?: boolean): string[] => Object.values(a.names(a.plan!, here)).sort();
    const all = ["CPU", "カワセミ 1P", "カワセミ 2P", "ゲスト1"].sort();
    expect([namesShown(), namesShown(true)]).toEqual([all, all]);
    network.cut("a", "b", network.now + 6500);
    run(6400, a, b);
    expect([namesShown(), namesShown(true)]).toEqual([all, ["CPU", "CPU", "CPU", "ゲスト1"]]);
    run(1500, a, b);
    expect(namesShown(true)).toEqual(all);
  });

  it("別の画面を見ていても、タブの名前で、部屋の人数と、自分の準備を待つ残り時間が分かる", async () => {
    const { enter, run, connect } = friends();
    const a = enter("a", { openAfterMs: 0 });
    const b = enter("b");
    expect(a.tabTitle).toBe("");
    await Promise.resolve();
    run(100, a);
    expect(a.tabTitle).toBe("1人");
    connect("a", "b");
    run(1500, a, b);
    expect([a.tabTitle, b.tabTitle]).toEqual(["2人", "2人"]);
    b.request({ do: "ready", ready: true });
    run(1000, a, b);
    expect([a.tabTitle, b.tabTitle]).toEqual(["あと60秒", "2人"]);
  });

  it("入室、切断、復帰、退室を、それぞれ1度だけ知らせる", async () => {
    const { network, enter, run, connect } = friends();
    const a = enter("a", { openAfterMs: 0 });
    const b = enter("b");
    await Promise.resolve();
    connect("a", "b");
    expect(run(3000, a, b).map((n) => n.what)).toEqual(["join"]);
    expect(a.bars(2)).toBe(3);
    network.cut("a", "b", network.now + 6500);
    expect(run(6400, a, b).map((n) => n.what)).toEqual(["lost"]);
    expect(a.bars(2)).toBe(0);
    expect(run(1500, a, b).map((n) => n.what)).toEqual(["back"]);
    b.close();
    expect(run(1500, a).map((n) => n.what)).toEqual(["left"]);
  });

  it("長く切れて部屋から外された人が戻ると、互いに相手の入室として知らせ、自分の出入りは知らせない", async () => {
    const { network, enter, run, connect } = friends();
    const a = enter("a", { openAfterMs: 0 });
    const b = enter("b");
    await Promise.resolve();
    connect("a", "b");
    run(1500, a, b);
    network.isolate("b", network.now + 26000);
    run(25900, a, b);
    expect(a.room!.table!.members.map((m) => m.no)).toEqual([1]);
    const news: string[] = [];
    const until = network.now + 3000;
    while (network.now < until) {
      run(1000 / 60, a);
      news.push(...b.tick().map((n) => `${n.what} ${n.name}`));
    }
    expect(b.room!.no).toBe(3);
    expect(news).toEqual(["join a"]);
  });

  it.each([
    [0, 1],
    [10, 2],
    [35, 4],
    [90, 4],
  ])("片道 %dms の相手がいると、入力の遅れは %d コマになる", async (delay, frames) => {
    const { enter, run, connect } = friends({ delay });
    const a = enter("a", { openAfterMs: 0 });
    const b = enter("b");
    await Promise.resolve();
    run(100, a, b);
    expect(fairInputDelay(a.room!)).toBe(0);
    connect("a", "b");
    run(3000, a, b);
    expect(fairInputDelay(a.room!)).toBe(frames);
  });

  it("入力の遅れは、機体の読み込みで固まっていた間ではなく、試合が始まる直前の回線で決まる", async () => {
    const { network, enter, run, connect } = friends({ delay: 10 });
    const a = enter("a", { openAfterMs: 0 });
    const b = enter("b");
    await Promise.resolve();
    connect("a", "b");
    run(3000, a, b);
    a.request({ do: "ready", ready: true });
    b.request({ do: "ready", ready: true });
    const setJitter = (jitter: number): void =>
      [
        ["a", "b"],
        ["b", "a"],
      ].forEach(([from, to]) => network.setQuality(from!, to!, { ...CALM, delay: 10, jitter }));
    setJitter(300);
    run(5000, a, b);
    setJitter(0);
    expect(fairInputDelay(a.room!)).toBe(INPUT_DELAY_AT_MOST);
    const playback = a.enterBout(a.plan!, () => NEUTRAL);
    for (const p of [a, b]) p.room!.reportLoaded(a.plan!.id);
    const until = network.now + 9000;
    while (network.now < until && playback.world.frame < 1) {
      run(16, a, b);
      playback.advance(playback.due(network.now + 1e6, 1000 / 60).steps, () => undefined);
    }
    expect(playback.bout!.inputDelay).toBe(2);
  });

  it("試合の途中で来た人は、見ると決めたときだけ画面が切り替わる", async () => {
    const { enter, run, connect } = friends();
    const a = enter("a", { openAfterMs: 0 });
    const b = enter("b");
    await Promise.resolve();
    connect("a", "b");
    run(1500, a, b);
    a.request({ do: "ready", ready: true });
    b.request({ do: "ready", ready: true });
    run(1000, a, b);
    expect(a.boutToEnter).toBe(a.plan);
    expect(b.boutToEnter?.id).toBe(a.plan!.id);
    const c = enter("c");
    await Promise.resolve();
    connect("c", "a", "b");
    run(1500, a, b, c);
    expect(c.plan?.id).toBe(a.plan!.id);
    expect(c.boutToEnter).toBe(null);
    c.watchOngoingBout();
    expect(c.boutToEnter?.id).toBe(a.plan!.id);
    c.enterBout(c.boutToEnter!, () => NEUTRAL);
    expect(c.boutToEnter).toBe(null);
  });

  it("相手が見つからない、中継へつながらない、直接つながらないを区別する", async () => {
    const network = new Network(3, CALM);
    const relays = { open: 0, all: 5 };
    const line = { ...connection(network, "a"), relays };
    const a = new Party({
      code: "ABCDEF",
      founder: false,
      openAfterMs: Number.POSITIVE_INFINITY,
      name: "a",
      hands: [{ machine: 0, burst: 0 }],
      inputDelay: 0,
      rev: 1,
      moveToVersion: async () => false,
      now: () => network.now + 1e6,
      wallClock: () => network.now,
      random: () => 0.5,
      connect: () => Promise.resolve(line),
    });
    expect(a.stage).toBe("reaching");
    await Promise.resolve();
    expect(a.stage).toBe("seeking");
    expect(a.trouble).toBe(null);
    network.run(7000);
    expect(a.trouble).toBe("relay");
    relays.open = 3;
    expect(a.trouble).toBe(null);
    network.run(13000);
    expect(a.trouble).toBe("nobody");
    line.foundSomeone = true;
    expect([a.trouble, a.foundSomeone]).toEqual([null, true]);
    line.unconnected = 1;
    expect(a.trouble).toBe("direct");
    line.refusingSide = "far";
    expect(a.trouble).toBe("far");
    line.unconnected = 0;
    a.openRoomHere();
    a.tick();
    expect(a.stage).toBe("in");
    expect(a.trouble).toBe(null);
    line.unconnected = 1;
    expect(a.trouble).toBe("far");
  });

  it("バージョンの違う部屋には、部屋のバージョンのページへ移って入る。そのページが無ければ、違うと伝える", async () => {
    const { enter, run, connect } = friends();
    const movedTo: number[] = [];
    let pageIsThere: (yes: boolean) => void = () => undefined;
    const a = enter("a", { openAfterMs: 0 });
    const b = enter("b", {
      rev: 2,
      moveToVersion: (rev) => {
        movedTo.push(rev);
        return new Promise((done) => (pageIsThere = done));
      },
    });
    await Promise.resolve();
    connect("a", "b");
    run(1500, a, b);
    expect([b.stage, b.trouble, movedTo]).toEqual(["reaching", null, [1]]);
    pageIsThere(false);
    await Promise.resolve();
    await Promise.resolve();
    run(1500, a, b);
    expect([b.stage, b.trouble, b.bars(1), movedTo]).toEqual(["refused", null, 0, [1]]);
    expect(b.displayState).toContain("refused");
  });

  it("通信の部品を読み込めないと、部屋に入れないことが分かる", async () => {
    const a = new Party({
      code: "ABCDEF",
      founder: true,
      openAfterMs: 0,
      name: "a",
      hands: [{ machine: 0, burst: 0 }],
      inputDelay: 0,
      rev: 1,
      moveToVersion: async () => false,
      now: () => 0,
      wallClock: () => 0,
      random: () => 0.5,
      connect: () => Promise.reject(new Error("offline")),
    });
    await Promise.resolve();
    await Promise.resolve();
    expect(a.stage).toBe("failed");
    a.close();
  });
});
