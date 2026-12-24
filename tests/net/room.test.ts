import { describe, expect, test } from "vitest";
import { Room } from "../../src/net/room.ts";
import { ANY, type Table, type Wish, admit, closeBout, dismiss, grant, hurry, openTable, sound, tardy } from "../../src/net/table.ts";
import type { Slot } from "../../src/sim/state.ts";
import { MACHINES, type BurstId } from "../../src/tuning.ts";
import { Sailor } from "./sailor.ts";
import { Sea } from "./sea.ts";
import { alike, fibre, finish, seatOf, voyage, wifi } from "./voyage.ts";

const even = (): number => 0.5;
const HOST = 1;
const slot = (machine: number, burst = 0): Slot => ({ machine, burst: burst as BurstId });
const seats = (t: Table): (number | null)[] => t.seats.map((q) => q.no);
const fill = (...sizes: number[]): Table => {
  const own = (k: number, n: number): Slot[] => Array.from({ length: n }, (_, i) => slot(k * 2 + i, i));
  const t = openTable("a", "a", own(0, sizes[0]!));
  sizes.slice(1).forEach((n, k) => admit(t, "bcdefgh"[k]!, "bcdefgh"[k]!, own(k + 1, n)));
  return t;
};
const ask = (t: Table, no: number, wish: Wish, random = even): boolean => grant(t, t.members.find((m) => m.no === no)!, wish, HOST, random);
const allReady = (t: Table): void => t.members.forEach((m) => seats(t).includes(m.no) && ask(t, m.no, { do: "ready", ready: true }));

describe("部屋の決まり", () => {
  test("来た順に、味方と敵へ交互に座る", () => {
    const t = openTable("a", " あいうえおかきくけこさ ", [slot(3)]);
    for (const id of ["b", "c", "d", "e"]) admit(t, id, id, [slot(1)]);
    expect(seats(t)).toEqual([1, 3, 2, 4]);
    expect(t.members.map((m) => m.name)).toEqual(["あいうえおかきくけこ", "b", "c", "d", "e"]);
  });

  test("同じ画面の2人は味方どうしで座る", () => {
    const t = fill(2, 2);
    expect(seats(t)).toEqual([1, 1, 2, 2]);
    expect(t.seats.map((q) => q.hand)).toEqual([0, 1, 0, 1]);
  });

  test("機体は人に付いて動き、ほかの人の機体と、部屋の親でない人の決まりは変えられない", () => {
    const t = fill(1, 1);
    expect(ask(t, 1, { do: "pick", hand: 0, pick: slot(7, 2) })).toBe(true);
    expect(ask(t, 1, { do: "sit", hand: 0, seat: 3 })).toBe(true);
    expect(seats(t)).toEqual([null, null, 2, 1]);
    expect(t.members[0]!.hands[0]).toMatchObject({ machine: 7, burst: 2 });
    expect(ask(t, 1, { do: "pick", hand: 1, pick: slot(1) })).toBe(false);
    expect(ask(t, 1, { do: "pick", hand: 0, pick: slot(99) })).toBe(false);
    expect(ask(t, 2, { do: "rule", rule: { level: 4 } })).toBe(false);
  });

  test("人のいる席へは入れ替わって座る。準備を済ませた人とは入れ替われない", () => {
    const t = fill(1, 1);
    expect(ask(t, 1, { do: "sit", hand: 0, seat: 2 })).toBe(true);
    expect(seats(t)).toEqual([2, null, 1, null]);
    ask(t, 2, { do: "ready", ready: true });
    expect(ask(t, 1, { do: "sit", hand: 0, seat: 0 })).toBe(false);
    expect(ask(t, 2, { do: "pick", hand: 0, pick: slot(5) })).toBe(false);
  });

  test("座っている全員の準備がそろうと試合が決まり、空席は決めた機体の CPU になる", () => {
    const t = fill(1, 1);
    ask(t, 1, { do: "rule", rule: { stage: 1, level: 0, crew: [ANY, 9, ANY, ANY] } });
    ask(t, 1, { do: "ready", ready: true });
    expect(t.bout).toBeNull();
    ask(t, 2, { do: "ready", ready: true });
    const { setup, seats: seated, levels } = t.bout!;
    expect(seated).toEqual([1, null, 2, null]);
    expect(setup.stage).toBe(1);
    expect(setup.slots.map((s) => s!.machine)).toEqual([0, 9, 2, expect.any(Number)]);
    expect(new Set(setup.slots.map((s) => s!.machine)).size).toBe(4);
    expect(levels).toEqual([2, 0, 2, 0]);
  });

  test("CPU だけの相手と戦う組では、味方の CPU は弱くならない", () => {
    const t = fill(1);
    ask(t, 1, { do: "rule", rule: { level: 0 } });
    allReady(t);
    expect(t.bout!.levels).toEqual([2, 2, 0, 0]);
  });

  test("決まりを変えると、準備はやり直しになる", () => {
    const t = fill(1, 1);
    ask(t, 2, { do: "ready", ready: true });
    expect(ask(t, 1, { do: "rule", rule: { stage: 2 } })).toBe(true);
    expect(t.seats.some((q) => q.ready)).toBe(false);
    ask(t, 2, { do: "ready", ready: true });
    expect(ask(t, 1, { do: "rule", rule: { stage: 2 } })).toBe(false);
    expect(t.seats[2]!.ready).toBe(true);
  });

  test("準備していない人が見学に回るか部屋を出ると、残りの準備がそろったことになる", () => {
    for (const leave of [(t: Table) => ask(t, 3, { do: "stand", hand: 0 }), (t: Table) => dismiss(t, 3, even)]) {
      const t = fill(1, 1, 1);
      for (const no of [1, 2]) ask(t, no, { do: "ready", ready: true });
      expect(t.bout).toBeNull();
      expect(leave(t)).toBe(true);
      expect(t.bout!.seats).toEqual([1, null, 2, null]);
    }
  });

  test("席に残った人が1人になると準備は外れ、CPU との試合が勝手に始まらない", () => {
    for (const leave of [(t: Table) => ask(t, 2, { do: "stand", hand: 0 }), (t: Table) => dismiss(t, 2, even)]) {
      const t = fill(1, 1);
      ask(t, 1, { do: "ready", ready: true });
      expect(leave(t)).toBe(true);
      expect([t.bout, t.seats[0]]).toEqual([null, { no: 1, hand: 0, ready: false }]);
      ask(t, 1, { do: "ready", ready: true });
      expect(t.bout!.seats).toEqual([1, null, null, null]);
    }
  });

  test("準備をした人がいるときだけ、残りの席を待たずに始められる", () => {
    const t = fill(1, 1, 1);
    hurry(t, even);
    expect([tardy(t), t.bout]).toEqual([[], null]);
    ask(t, 2, { do: "ready", ready: true });
    expect(tardy(t).map((q) => q.no)).toEqual([1, 3]);
    hurry(t, even);
    expect(t.bout!.seats).toEqual([1, 3, 2, null]);
    expect(tardy(t)).toEqual([]);
  });

  test("座れなかった人は席が空くと座り、見学を選んだ人は座らされない", () => {
    const t = fill(1, 1, 1, 1, 1, 1);
    expect(seats(t)).toEqual([1, 3, 2, 4]);
    ask(t, 5, { do: "stand", hand: 0 });
    ask(t, 3, { do: "stand", hand: 0 });
    expect(seats(t)).toEqual([1, 6, 2, 4]);
    dismiss(t, 2, even);
    expect(seats(t)).toEqual([1, 6, null, 4]);
    expect(ask(t, 5, { do: "sit", hand: 0, seat: 2 })).toBe(true);
  });

  test("見学から戻る人は、選んだ席が埋まっていればほかの空席に座り、どこも埋まっていれば空くのを待つ", () => {
    const t = fill(1, 1, 1, 1, 1);
    ask(t, 3, { do: "stand", hand: 0 });
    expect(seats(t)).toEqual([1, 5, 2, 4]);
    expect(ask(t, 3, { do: "sit", hand: 0, seat: 0 })).toBe(true);
    expect(ask(t, 3, { do: "sit", hand: 0, seat: 0 })).toBe(false);
    expect(seats(t)).toEqual([1, 5, 2, 4]);
    dismiss(t, 2, even);
    expect(seats(t)).toEqual([1, 5, 3, 4]);
    dismiss(t, 4, even);
    ask(t, 5, { do: "stand", hand: 0 });
    expect(ask(t, 5, { do: "sit", hand: 0, seat: 2 })).toBe(true);
    expect(seats(t)).toEqual([1, 5, 3, null]);
  });

  test("1対1では席は2つだけになり、2対2へ戻すと元の人数が座る", () => {
    const t = fill(1, 1, 1);
    ask(t, 1, { do: "rule", rule: { duel: true } });
    expect(seats(t)).toEqual([1, null, 2, null]);
    expect(ask(t, 3, { do: "sit", hand: 0, seat: 1 })).toBe(false);
    allReady(t);
    expect(t.bout!.setup.slots.map((s) => !!s)).toEqual([true, false, true, false]);
    closeBout(t, { bout: t.bout!.id, winner: 1, hash: 1 }, even);
    expect(t.members.map((m) => [m.wins, m.losses])).toEqual([[0, 1], [1, 0], [0, 0]]);
    ask(t, 1, { do: "rule", rule: { duel: false } });
    expect(seats(t)).toEqual([1, 3, 2, null]);
  });

  test("計算し直した人の申告は、前の申告と置き換わる", () => {
    const t = fill(1, 1);
    allReady(t);
    const said = (no: number, hash: number): boolean => ask(t, no, { do: "done", verdict: { bout: t.bout!.id, winner: 0, hash }, seal: 1 });
    expect([said(1, 5), said(2, 6), said(2, 6), said(2, 5)]).toEqual([true, true, false, true]);
    expect(t.done.map((d) => [d.no, d.verdict.hash])).toEqual([[1, 5], [2, 5]]);
    closeBout(t, { bout: t.bout!.id, winner: 0, hash: 5 }, even);
    expect(t.last!.split).toBe(false);
  });

  test("くじでは、待っていた人が先に座る", () => {
    const sea = new Sea(9, fibre);
    const random = (): number => sea.random();
    const t = fill(1, 1, 1, 1, 1, 1);
    ask(t, 1, { do: "rule", rule: { shuffle: true } });
    const played = new Map<number, number>();
    const partners = new Set<string>();
    for (let n = 0; n < 30; n++) {
      allReady(t);
      const now = t.bout!.seats as number[];
      const waited = [1, 2, 3, 4, 5, 6].filter((no) => !now.includes(no));
      for (const no of now) played.set(no, (played.get(no) ?? 0) + 1);
      partners.add([now[0]!, now[1]!].sort().join());
      closeBout(t, { bout: t.bout!.id, winner: 0, hash: 1 }, random);
      expect(waited.every((no) => seats(t).includes(no))).toBe(true);
    }
    expect([...played.values()].every((c) => c >= 15 && c <= 25)).toBe(true);
    expect(partners.size).toBeGreaterThan(8);
  });

  test("試合の途中に来た人も、次の試合の席に着く", () => {
    const t = fill(1, 1);
    allReady(t);
    admit(t, "z", "z", [slot(4)]);
    expect(t.bout!.seats).toEqual([1, null, 2, null]);
    expect(seats(t)).toEqual([1, 3, 2, null]);
    expect(ask(t, 3, { do: "ready", ready: true })).toBe(false);
    expect(dismiss(t, 2, even)).toBe(false);
  });

  test("壊れた部屋の記録は受け取らない", () => {
    const t = fill(1, 2);
    allReady(t);
    expect(sound(JSON.parse(JSON.stringify(t)))).toBe(true);
    const hands = (h: unknown): unknown => ({ ...t, members: t.members.map((m) => ({ ...m, hands: h })) });
    const rule = (r: object): unknown => ({ ...t, rule: { ...t.rule, ...r } });
    for (const bad of [
      null, 3, {}, { ...t, seats: t.seats.slice(1) }, { ...t, turn: -1 }, { ...t, members: [{ no: "x" }] }, { ...t, rule: null }, { ...t, bout: { id: 1 } }, { ...t, done: [{}] }, { ...t, dropped: 1 },
      hands([]), hands([{ machine: 99, burst: 0, rests: false }]), hands([slot(1)]), rule({ stage: 40 }), rule({ crew: [0, 0, 0] }), rule({ crew: [0, 0, 0, MACHINES.length] }),
    ]) expect(sound(bad)).toBe(false);
  });
});

describe("部屋の進行", () => {
  const lobby = (seed: number): { sea: Sea; crew: Sailor[] } => {
    const sea = new Sea(seed, wifi);
    const crew = ["a", "b", "c", "d"].map((id, i) => new Sailor(sea, id, { opens: !i, ready: false }));
    for (const [i, c] of crew.entries()) for (const d of crew.slice(i + 1)) sea.at(100 + i * 300, () => sea.connect(c.id, d.id));
    sea.sail(3000);
    return { sea, crew };
  };
  const places = (crew: Sailor[]): unknown => crew.map(({ room }) => ({ no: room.no, seats: room.table!.seats.map((q) => q.no === room.no && (q.ready ? "ready" : "here")) }));

  test.each([1, 2, 3, 4])("部屋で待つあいだに%i人目の回線が12秒切れて戻っても、残っていた人の席と準備は変わらない", (n) => {
    const { sea, crew } = lobby(116 + n);
    const rest = crew.filter((_, i) => i !== n - 1);
    rest[1]!.wish({ do: "ready", ready: true });
    sea.sail(sea.now + 1000);
    const was = places(rest);
    sea.isolate(crew[n - 1]!.id, sea.now + 12000);
    sea.sail(sea.now + 16000);
    expect(places(rest)).toEqual(was);
    expect(new Set(crew.map((c) => c.room.host)).size).toBe(1);
  });

  const parted = ({ sea, crew }: { sea: Sea; crew: Sailor[] }): void => {
    const pairs = crew.flatMap((c, i) => crew.slice(i + 1).map((d) => [c.id, d.id] as const));
    for (const c of crew) sea.isolate(c.id, sea.now + 15000);
    sea.sail(sea.now + 10000);
    for (const [c, d] of pairs) sea.sever(c, d);
    sea.sail(sea.now + 5000);
    for (const [c, d] of pairs) sea.connect(c, d);
  };

  test("部屋で待つあいだに全員の回線が15秒切れ、つなぎ直しになっても、戻って2秒で全員が1つの部屋にそろう", () => {
    for (const seed of [126, 127, 128, 129]) {
      const { sea, crew } = lobby(seed);
      parted({ sea, crew });
      sea.sail(sea.now + 2000);
      expect(crew.map((c) => [c.room.host, c.room.table!.members.length]), `${seed}`).toEqual(crew.map(() => [crew.find((c) => c.room.hosting)!.room.no, 4]));
    }
  });

  test("戻って相手の部屋へ移ろうとした時に、その相手が消えても、10秒で自分の部屋を開き直す", () => {
    const { sea, crew } = lobby(130);
    const [a, b, ...rest] = crew;
    for (const c of rest) {
      c.dead = true;
      sea.vanish(c.id);
    }
    parted({ sea, crew: [a!, b!] });
    expect(sea.sail(sea.now + 2000, () => b!.room.host === a!.room.no)).toBe(true);
    a!.dead = true;
    sea.vanish(a!.id);
    expect(sea.sail(sea.now + 10000, () => b!.room.hosting)).toBe(true);
  });

  test("部屋を作った人が抜けると、残った3人は1秒で同じ人に従い、席と準備は変わらない", () => {
    const { sea, crew } = lobby(124);
    const rest = crew.slice(1);
    rest[1]!.wish({ do: "ready", ready: true });
    sea.sail(sea.now + 1000);
    const was = places(rest);
    crew[0]!.room.quit();
    crew[0]!.dead = true;
    sea.sail(sea.now + 1000);
    expect(places(rest)).toEqual(was);
    expect([new Set(rest.map((c) => c.room.host)).size, rest.filter((c) => c.room.hosting).length]).toEqual([1, 1]);
  });

  test("同じ部屋で3戦続け、勝ち数が全員の画面でそろう", () => {
    const v = voyage(101, fibre, 3);
    for (let n = 1; n <= 3; n++) {
      expect(v.sea.sail(v.sea.now + 400000, () => v.crew.every((c) => c.endings.length === n && !c.room.table!.bout))).toBe(true);
      v.sea.sail(v.sea.now + 1500);
      alike(v.crew);
      if (n < 3) for (const c of v.crew) c.wish({ do: "ready", ready: true });
    }
    const winners = v.crew[0]!.endings.map((e) => e.winner);
    const won = (side: number): number => winners.filter((w) => w === side).length;
    for (const c of v.crew) expect(c.room.table!.members.map((m) => [m.wins, m.losses])).toEqual([[won(0), won(1)], [won(1), won(0)], [won(0), won(1)]]);
    expect(new Set(v.crew[0]!.bouts.map((b) => b.plan.serial)).size).toBe(3);
  });

  test("1台に2人ずつの4人で戦える", () => {
    const v = voyage(103, wifi, 2, { hands: 2 });
    finish(v);
    alike(v.crew);
    expect(v.crew.map((c) => c.bouts[0]!.mine)).toEqual([[0, 1], [2, 3]]);
  });

  test("1対1で戦える", () => {
    const v = voyage(105, wifi, 2);
    v.sea.at(2000, () => v.crew[0]!.wish({ do: "rule", rule: { duel: true } }));
    finish(v);
    alike(v.crew);
    expect(v.crew[0]!.bouts[0]!.timeline.settled.fighters.length).toBe(2);
    expect(v.crew.map(seatOf)).toEqual([0, 2]);
  });

  const quay = (): { sea: Sea; board: (id: string, rev: number, opens?: number) => Room } => {
    const sea = new Sea(5, fibre);
    const rooms: Room[] = [];
    const step = (): void => {
      for (const r of rooms) r.tick();
      sea.at(sea.now + 50, step);
    };
    step();
    return { sea, board: (id, rev, opens = Number.POSITIVE_INFINITY) => {
      const r = new Room(sea.port(id), { rev, name: id, hands: [slot(0)], opens, lead: () => 1000, delay: () => 2, now: () => sea.now + 1e6, date: () => sea.now, random: () => sea.random() });
      rooms.push(r);
      return r;
    } };
  };

  test("バージョンの違う相手と、9人目は断り、理由が伝わる", () => {
    const { sea, board } = quay();
    const rooms = ["h", "old", "b", "c", "d", "e", "f", "g", "i", "j"].map((id) => board(id, id === "old" ? 1 : 2, id === "h" ? 0 : undefined));
    for (const [i, r] of rooms.entries()) if (i) sea.at(i * 300, () => sea.connect("h", r.wire.me));
    sea.at(rooms.length * 300 - 298, () => rooms[0]!.wish({ do: "ready", ready: true }));
    sea.sail(8000);
    expect(rooms[1]!.refused).toEqual({ rev: 2 });
    expect(rooms[9]!.refused).toBe("full");
    expect(rooms[0]!.table!.members.length).toBe(8);
    expect(rooms[8]!.no).toBeGreaterThan(0);
  });

  test("バージョンの違う部屋どうしは混ざらず、1人だけの部屋のほうが、相手に合わせる", () => {
    const { sea, board } = quay();
    const [h, b] = [board("h", 2, 0), board("b", 2)];
    sea.connect("h", "b");
    sea.sail(1000);
    const { host, reigns } = h;
    const [alone, late] = [board("alone", 1, 0), board("late", 1, 1500)];
    sea.connect("h", "alone");
    sea.connect("b", "late");
    h.wish({ do: "ready", ready: true });
    sea.sail(6000);
    b.wish({ do: "ready", ready: true });
    sea.sail(9000);
    for (const r of [alone, late]) expect([r.refused, r.table, r.me]).toEqual([{ rev: 2 }, null, undefined]);
    for (const r of [h, b]) expect([r.refused, r.table!.members.map((m) => m.name), r.host, r.reigns]).toEqual([null, ["h", "b"], host, reigns]);
  });

  test("バージョンの違う部屋に1人ずつ居るときは、片方だけが合わせる", () => {
    const { sea, board } = quay();
    const [x, y] = [board("x", 1, 0), board("y", 2, 0)];
    sea.connect("x", "y");
    sea.sail(3000);
    expect([x.refused, x.me?.name, y.refused, y.table]).toEqual([null, "x", { rev: 1 }, null]);
  });

  test("意味をなさない通信が混ざっても、試合は壊れない", () => {
    const v = voyage(107, wifi, 3);
    const noise = (): void => {
      const from = v.crew[v.sea.now % 2 < 1 ? 1 : 2]!;
      const junk = new Uint8Array(1 + Math.floor(v.sea.random() * 200)).map(() => Math.floor(v.sea.random() * 256));
      if (v.sea.random() < 0.5) junk[0] = 1;
      from.room.wire.fast("a", junk);
      const lines = ["{", "null", "3", '{"k":"table"}', '{"k":"wish","id":"b","hops":0,"asked":[null,{"n":-1}]}', '{"k":"hello","id":7}', '{"k":"table","line":{"opened":1,"root":1,"at":0,"reigns":[{}]},"at":0,"table":{}}'];
      from.room.wire.sure("a", lines[Math.floor(v.sea.random() * lines.length)]!);
      v.sea.at(v.sea.now + 200, noise);
    };
    v.sea.at(4000, noise);
    expect(v.sea.sail(400000, () => v.crew.every((c) => c.endings.length))).toBe(true);
    expect(new Set(v.crew.map((c) => c.endings[0]!.hash)).size).toBe(1);
  });

  test("全員が切り上げを選ぶと試合が終わり、勝敗は付かず、次の試合ができる", () => {
    const v = voyage(111, wifi, 3);
    const [a, b, c] = v.crew;
    const drop = (s: Sailor, on: boolean): void => s.wish({ do: "drop", bout: s.room.table!.bout!.id, on });
    expect(v.sea.sail(60000, () => v.crew.every((x) => x.steps > 600))).toBe(true);
    const first = a!.room.table!.bout!.id;
    drop(a!, true);
    drop(b!, true);
    v.sea.sail(v.sea.now + 1000);
    expect(c!.room.table!.dropped.length).toBe(2);
    drop(b!, false);
    v.sea.sail(v.sea.now + 1000);
    drop(c!, true);
    v.sea.sail(v.sea.now + 1000);
    expect(a!.room.table!.bout!.id).toBe(first);
    drop(b!, true);
    v.sea.sail(v.sea.now + 1000);
    for (const x of v.crew) {
      expect(x.room.table!.bout).toBeNull();
      expect(x.room.bout).toBeNull();
      expect(x.room.table!.last).toBeNull();
      expect(x.room.table!.members.every((m) => m.wins + m.losses === 0)).toBe(true);
      x.wish({ do: "ready", ready: true });
    }
    finish(v);
    alike(v.crew);
  });

  test("準備をした人がいれば、残りの人を待つのは60秒まで。だれかが動くと、そこから待ち直す", () => {
    const sea = new Sea(113, wifi);
    const crew = ["a", "b", "c"].map((id, i) => new Sailor(sea, id, { opens: !i, ready: false, skew: i * 5000 }));
    for (const [i, c] of crew.entries()) for (const d of crew.slice(i + 1)) sea.at(100, () => sea.connect(c.id, d.id));
    const left = (after: number): number[] => {
      sea.sail(sea.now + after);
      return crew.map((c) => (c.room.table!.bout ? 0 : Math.round(c.room.patience / 1000)));
    };
    expect(left(100000)).toEqual([NaN, NaN, NaN]);
    crew[1]!.wish({ do: "ready", ready: true });
    expect(left(40000)).toEqual([20, 20, 20]);
    crew[2]!.wish({ do: "pick", hand: 0, pick: slot(9) });
    expect(left(40000)).toEqual([20, 20, 20]);
    expect(left(21000)).toEqual([0, 0, 0]);
    expect(crew[2]!.room.table!.bout).toMatchObject({ seats: [1, 3, 2, null], setup: { slots: [{}, { machine: 9 }, {}, {}] } });
  });

  test("座らずに入った人も、途中で席に着ける", () => {
    const v = voyage(109, fibre, 2);
    const z = new Sailor(v.sea, "z", { ready: false });
    v.crew.push(z);
    for (const id of ["a", "b"]) v.sea.at(1200, () => v.sea.connect(id, "z"));
    v.sea.at(2000, () => z.wish({ do: "stand", hand: 0 }));
    v.sea.at(2200, () => z.wish({ do: "sit", seat: 3, hand: 0 }));
    finish(v);
    alike(v.crew);
    expect(v.crew.map(seatOf)).toEqual([0, 2, 3]);
  });
});
