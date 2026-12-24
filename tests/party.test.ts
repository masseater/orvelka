import { describe, expect, it, vi } from "vitest";
import { Cpu } from "../src/ai/cpu.ts";
import { Helm } from "../src/app/helm.ts";
import { Ledger } from "../src/app/ledger.ts";
import { type News, Party, SLOWEST, fairDelay } from "../src/app/party.ts";
import { Recount } from "../src/app/recount.ts";
import { AUTO, SEATS } from "../src/net/timeline.ts";
import { NEUTRAL } from "../src/sim/input.ts";
import { type MatchSetup, type Slot, createWorld } from "../src/sim/state.ts";
import { hashWorld, stepWorld } from "../src/sim/world.ts";
import { Sea, type Weather } from "./net/sea.ts";

const CALM: Weather = { delay: 20, sway: 0, loss: 0, twice: 0 };
const PRESS = NEUTRAL | 16;

describe("操作を手放した席", () => {
  const helm = (deck: { hidden?: boolean; blurred?: boolean; busy?: boolean } = {}) => {
    let now = 0;
    const h = new Helm([1, 2, 3, 4], { now: () => now, hidden: () => !!deck.hidden, focused: () => !deck.blurred, busy: () => !!deck.busy });
    const after = (ms: number, word = NEUTRAL): number => {
      now += ms;
      return h.read(2, word);
    };
    h.read(2, NEUTRAL);
    return { h, after };
  };

  it("触らずにいると、その席の強さの CPU に任せ、何か押すとその場で戻る", () => {
    const { h, after } = helm();
    expect(after(14000)).toBe(NEUTRAL);
    expect(after(1500)).toBe(AUTO + 3);
    expect(h.relieved).toBe(true);
    expect(after(16, PRESS)).toBe(PRESS);
    expect(h.relieved).toBe(false);
    expect(after(14000)).toBe(NEUTRAL);
  });

  it("試合を通して一度も触らなかったときだけ、だれもいなかったと分かる", () => {
    const { h, after } = helm();
    expect(h.unmanned).toBe(false);
    after(16000);
    expect(h.unmanned).toBe(true);
    after(16, PRESS);
    after(16000);
    expect([h.relieved, h.unmanned]).toEqual([true, false]);
  });

  it.each([["画面を裏へ回した", { hidden: true }, 1000], ["別の窓を使っている", { blurred: true }, 3000], ["メニューを開いている", { busy: true }, 5000]] as const)("%s ときは早く任せる", (_, deck, wait) => {
    const { after } = helm(deck);
    expect(after(wait)).toBe(NEUTRAL);
    expect(after(100)).toBe(AUTO + 3);
  });
});

it("決着のあとに入力の記録から数え直すと、同じ結末と同じ内訳になる", () => {
  const setup: MatchSetup = { stage: 1, seed: 77, frames: 900, slots: [{ machine: 0, burst: 0 }, { machine: 4, burst: 1 }, { machine: 7, burst: 2 }, { machine: 11, burst: 3 }] };
  const w = createWorld(setup);
  const minds = SEATS.map((s) => new Cpu(s, 3, 9));
  const ledger = new Ledger();
  const words: number[][] = [[], [], [], []];
  while (!w.over) {
    const turn = minds.map((m) => m.think(w));
    turn.forEach((v, i) => words[i]!.push(v));
    ledger.before(w);
    stepWorld(w, turn);
    ledger.after(w);
  }
  const again = new Recount(setup, words);
  again.run(100);
  expect(again.done).toBe(false);
  while (!again.done) again.run(100);
  expect(hashWorld(again.world)).toBe(hashWorld(w));
  expect(JSON.stringify(again.ledger)).toBe(JSON.stringify(ledger));
});

interface Crew {
  sea: Sea;
  board: (id: string, more?: { name?: string; hands?: number; opens?: number; rev?: number; shift?: (rev: number) => Promise<boolean> }) => Party;
  sail: (ms: number, ...ships: Party[]) => News[];
  link: (...ids: string[]) => void;
}

function crew(weather: Partial<Weather> = {}): Crew {
  const sea = new Sea(3, { ...CALM, ...weather });
  const slot = (machine: number): Slot => ({ machine, burst: 0 });
  return {
    sea,
    board: (id, { name = id, hands = 1, opens = Number.POSITIVE_INFINITY, rev = 1, shift = async () => false } = {}) => new Party({
      code: "ABCDEF", founder: !opens, opens, name, hands: [slot(0), slot(1)].slice(0, hands), delay: 0, rev, shift, now: () => sea.now + 1e6, date: () => sea.now, random: () => sea.random(),
      reach: () => Promise.resolve({ ...sea.port(id), relays: { open: 3, all: 5 }, sighted: false, unmet: 0, blame: null, tend: () => undefined }),
    }),
    sail: (ms, ...ships) => {
      const news: News[] = [];
      const until = sea.now + ms;
      while (sea.now < until) {
        sea.sail(sea.now + 1000 / 60);
        for (const [i, p] of ships.entries()) for (const n of p.tick()) if (!i) news.push(n);
      }
      return news;
    },
    link: (...ids) => ids.forEach((a, i) => ids.slice(i + 1).forEach((b) => sea.connect(a, b))),
  };
}

describe("部屋にいる人", () => {
  it("ほかの全員と同時に切れたら、自分の回線が切れたと分かる。1人だけ切れたときは、その人の名前だけを出す", async () => {
    const { sea, board, sail, link } = crew();
    const all = [board("a", { opens: 0 }), board("b"), board("c")] as const;
    const [a, b, c] = all;
    await Promise.resolve();
    link("a", "b", "c");
    sail(1500, ...all);
    for (const p of all) p.wish({ do: "ready", ready: true });
    sail(1500, ...all);
    expect(all.map((p) => p.adrift)).toEqual([false, false, false]);
    sea.isolate("c", sea.now + 7000);
    sail(6500, ...all);
    expect(all.map((p) => p.adrift)).toEqual([false, false, true]);
    expect([a.bars(2), a.bars(3), b.bars(1), b.bars(3)]).toEqual([3, 0, 3, 0]);
    sail(1500, ...all);
    expect(c.adrift).toBe(false);
  });

  it("2人だけのときは、自分の回線が切れているほうにだけ、そう出す", async () => {
    const { sea, board, sail, link } = crew();
    const all = [board("a", { opens: 0 }), board("b")] as const;
    await Promise.resolve();
    link("a", "b");
    sail(1500, ...all);
    for (const p of all) p.wish({ do: "ready", ready: true });
    sail(1500, ...all);
    sea.isolate("a", sea.now + 7000);
    sail(6500, ...all);
    expect(all.map((p) => p.adrift)).toEqual([true, false]);
    sail(1500, ...all);
    expect(all.map((p) => p.adrift)).toEqual([false, false]);
  });

  it("試合にいなかった人は、試合が閉じると見学に回り、次の試合を待たせない", async () => {
    const { board, sail, link } = crew();
    const a = board("a", { opens: 0 });
    const b = board("b", { hands: 2 });
    await Promise.resolve();
    link("a", "b");
    sail(1500, a, b);
    for (const p of [a, b]) p.wish({ do: "ready", ready: true });
    sail(1000, a, b);
    b.rest();
    sail(1000, a, b);
    expect([0, 1].map((hand) => b.seat(hand))).toEqual([2, 3]);
    for (const p of [a, b]) p.wish({ do: "drop", bout: a.plan!.id, on: true });
    sail(1000, a, b);
    expect([0, 1].map((hand) => b.seat(hand))).toEqual([-1, -1]);
    expect(a.plan).toBe(null);
    a.wish({ do: "ready", ready: true });
    sail(1000, a, b);
    expect(a.plan!.seats).toEqual([1, null, null, null]);
  });

  it("切れているあいだに試合が無くなっていたら、全員で切り上げたのか、次の試合まで進んだのかを言い分ける", async () => {
    const { sea, board, sail, link } = crew();
    const a = board("a", { opens: 0 });
    const b = board("b");
    await Promise.resolve();
    link("a", "b");
    sail(1500, a, b);
    for (const p of [a, b]) p.wish({ do: "ready", ready: true });
    sail(1000, a, b);
    b.board(b.plan!, () => NEUTRAL);
    expect(b.calledOff).toBe(null);
    sea.isolate("b", sea.now + 10500);
    sail(9000, a, b);
    a.wish({ do: "drop", bout: a.plan!.id, on: true });
    sail(1000, a, b);
    expect([a.plan, b.calledOff]).toEqual([null, null]);
    sail(2500, a, b);
    expect(b.calledOff).toBe("dropped");
    for (const p of [a, b]) p.wish({ do: "ready", ready: true });
    sail(1000, a, b);
    expect(a.plan).not.toBe(null);
    expect(b.calledOff).toBe("missed");
  });

  it("決着を見たあとで、部屋の試合が別の進み方をしたと分かったら、その試合へもう一度乗る", async () => {
    const { board, sail, link } = crew();
    const a = board("a", { opens: 0 });
    const b = board("b");
    await Promise.resolve();
    link("a", "b");
    sail(1500, a, b);
    for (const p of [a, b]) p.wish({ do: "ready", ready: true });
    sail(1000, a, b);
    const voyage = b.board(b.call!, () => NEUTRAL);
    expect(b.call).toBe(null);
    vi.spyOn(voyage, "revised").mockReturnValue(true);
    b.tick();
    expect([b.strayed, b.call]).toEqual([true, voyage.plan]);
    b.board(b.call!, () => NEUTRAL);
    b.tick();
    expect([b.strayed, b.call]).toEqual([false, null]);
  });

  it("名前のない人は番号で、2人で遊ぶ PC は手ごとに呼び分ける。試合中は、切れている人の機体を CPU と呼ぶ", async () => {
    const { sea, board, sail, link } = crew();
    const a = board("a", { name: "", opens: 0 });
    const b = board("b", { name: "カワセミ", hands: 2 });
    await Promise.resolve();
    link("a", "b");
    sail(1500, a, b);
    a.wish({ do: "ready", ready: true });
    b.wish({ do: "ready", ready: true });
    sail(1500, a, b);
    const called = (here?: boolean): string[] => Object.values(a.names(a.plan!, here)).sort();
    const all = ["CPU", "カワセミ 1P", "カワセミ 2P", "ゲスト1"].sort();
    expect([called(), called(true)]).toEqual([all, all]);
    sea.cut("a", "b", sea.now + 6500);
    sail(6400, a, b);
    expect([called(), called(true)]).toEqual([all, ["CPU", "CPU", "CPU", "ゲスト1"]]);
    sail(1500, a, b);
    expect(called(true)).toEqual(all);
  });

  it("別の画面を見ていても、タブの名前で、部屋の人数と、自分の準備を待つ残り時間が分かる", async () => {
    const { board, sail, link } = crew();
    const a = board("a", { opens: 0 });
    const b = board("b");
    expect(a.heading).toBe("");
    await Promise.resolve();
    sail(100, a);
    expect(a.heading).toBe("1人");
    link("a", "b");
    sail(1500, a, b);
    expect([a.heading, b.heading]).toEqual(["2人", "2人"]);
    b.wish({ do: "ready", ready: true });
    sail(1000, a, b);
    expect([a.heading, b.heading]).toEqual(["あと60秒", "2人"]);
  });

  it("入室、切断、復帰、退室を、それぞれ1度だけ知らせる", async () => {
    const { sea, board, sail, link } = crew();
    const a = board("a", { opens: 0 });
    const b = board("b");
    await Promise.resolve();
    link("a", "b");
    expect(sail(3000, a, b).map((n) => n.what)).toEqual(["join"]);
    expect(a.bars(2)).toBe(3);
    sea.cut("a", "b", sea.now + 6500);
    expect(sail(6400, a, b).map((n) => n.what)).toEqual(["lost"]);
    expect(a.bars(2)).toBe(0);
    expect(sail(1500, a, b).map((n) => n.what)).toEqual(["back"]);
    b.close();
    expect(sail(1500, a).map((n) => n.what)).toEqual(["left"]);
  });

  it("長く切れて部屋から外された人が戻ると、互いに相手の入室として知らせ、自分の出入りは知らせない", async () => {
    const { sea, board, sail, link } = crew();
    const a = board("a", { opens: 0 });
    const b = board("b");
    await Promise.resolve();
    link("a", "b");
    sail(1500, a, b);
    sea.isolate("b", sea.now + 16000);
    sail(15900, a, b);
    expect(a.room!.table!.members.map((m) => m.no)).toEqual([1]);
    const news: string[] = [];
    const until = sea.now + 3000;
    while (sea.now < until) {
      sail(1000 / 60, a);
      news.push(...b.tick().map((n) => `${n.what} ${n.name}`));
    }
    expect(b.room!.no).toBe(3);
    expect(news).toEqual(["join a"]);
  });

  it.each([[0, 1], [10, 2], [35, 4], [90, 4]])("片道 %dms の相手がいると、入力の遅れは %d コマになる", async (delay, frames) => {
    const { board, sail, link } = crew({ delay });
    const a = board("a", { opens: 0 });
    const b = board("b");
    await Promise.resolve();
    sail(100, a, b);
    expect(fairDelay(a.room!)).toBe(0);
    link("a", "b");
    sail(3000, a, b);
    expect(fairDelay(a.room!)).toBe(frames);
  });

  it("入力の遅れは、機体の読み込みで固まっていた間ではなく、試合が始まる直前の回線で決まる", async () => {
    const { sea, board, sail, link } = crew({ delay: 10 });
    const a = board("a", { opens: 0 });
    const b = board("b");
    await Promise.resolve();
    link("a", "b");
    sail(3000, a, b);
    a.wish({ do: "ready", ready: true });
    b.wish({ do: "ready", ready: true });
    const line = (sway: number): void => [["a", "b"], ["b", "a"]].forEach(([from, to]) => sea.set(from!, to!, { ...CALM, delay: 10, sway }));
    line(300);
    sail(5000, a, b);
    line(0);
    expect(fairDelay(a.room!)).toBe(SLOWEST);
    const voyage = a.board(a.plan!, () => NEUTRAL);
    for (const p of [a, b]) p.room!.loaded(a.plan!.id);
    const until = sea.now + 9000;
    while (sea.now < until && voyage.world.frame < 1) {
      sail(16, a, b);
      voyage.step(voyage.due(sea.now + 1e6, 1000 / 60).steps, () => undefined);
    }
    expect(voyage.bout!.delay).toBe(2);
  });

  it("試合の途中で来た人は、見ると決めたときだけ画面が切り替わる", async () => {
    const { board, sail, link } = crew();
    const a = board("a", { opens: 0 });
    const b = board("b");
    await Promise.resolve();
    link("a", "b");
    sail(1500, a, b);
    a.wish({ do: "ready", ready: true });
    b.wish({ do: "ready", ready: true });
    sail(1000, a, b);
    expect(a.call).toBe(a.plan);
    expect(b.call?.id).toBe(a.plan!.id);
    const c = board("c");
    await Promise.resolve();
    link("c", "a", "b");
    sail(1500, a, b, c);
    expect(c.plan?.id).toBe(a.plan!.id);
    expect(c.call).toBe(null);
    c.watchBout();
    expect(c.call?.id).toBe(a.plan!.id);
    c.board(c.call!, () => NEUTRAL);
    expect(c.call).toBe(null);
  });

  it("相手が見つからない、中継へつながらない、直接つながらないを区別する", async () => {
    const sea = new Sea(3, CALM);
    const relays = { open: 0, all: 5 };
    const span = { ...sea.port("a"), relays, sighted: false, unmet: 0, blame: null as "own" | "far" | null, tend: () => undefined };
    const a = new Party({ code: "ABCDEF", founder: false, opens: Number.POSITIVE_INFINITY, name: "a", hands: [{ machine: 0, burst: 0 }], delay: 0, rev: 1, shift: async () => false, now: () => sea.now + 1e6, date: () => sea.now, random: () => 0.5, reach: () => Promise.resolve(span) });
    expect(a.stage).toBe("reaching");
    await Promise.resolve();
    expect(a.stage).toBe("seeking");
    expect(a.trouble).toBe(null);
    sea.sail(7000);
    expect(a.trouble).toBe("relay");
    relays.open = 3;
    expect(a.trouble).toBe(null);
    sea.sail(13000);
    expect(a.trouble).toBe("nobody");
    span.sighted = true;
    expect([a.trouble, a.sighted]).toEqual([null, true]);
    span.unmet = 1;
    expect(a.trouble).toBe("direct");
    span.blame = "far";
    expect(a.trouble).toBe("far");
    span.unmet = 0;
    a.found();
    a.tick();
    expect(a.stage).toBe("in");
    expect(a.trouble).toBe(null);
    span.unmet = 1;
    expect(a.trouble).toBe("far");
  });

  it("バージョンの違う部屋には、部屋のバージョンのページへ移って入る。そのページが無ければ、違うと伝える", async () => {
    const { board, sail, link } = crew();
    const asked: number[] = [];
    let answer: (gone: boolean) => void = () => undefined;
    const a = board("a", { opens: 0 });
    const b = board("b", { rev: 2, shift: (rev) => {
      asked.push(rev);
      return new Promise((done) => (answer = done));
    } });
    await Promise.resolve();
    link("a", "b");
    sail(1500, a, b);
    expect([b.stage, b.trouble, asked]).toEqual(["reaching", null, [1]]);
    answer(false);
    await Promise.resolve();
    await Promise.resolve();
    sail(1500, a, b);
    expect([b.stage, b.trouble, b.bars(1), asked]).toEqual(["refused", null, 0, [1]]);
    expect(b.state).toContain("refused");
  });

  it("通信の部品を読み込めないと、部屋に入れないことが分かる", async () => {
    const a = new Party({ code: "ABCDEF", founder: true, opens: 0, name: "a", hands: [{ machine: 0, burst: 0 }], delay: 0, rev: 1, shift: async () => false, now: () => 0, date: () => 0, random: () => 0.5, reach: () => Promise.reject(new Error("offline")) });
    await Promise.resolve();
    await Promise.resolve();
    expect(a.stage).toBe("failed");
    a.close();
  });
});
