import { describe, expect, test } from "vitest";
import { Room } from "../../src/net/room.ts";
import { type Table, admit, grant, openTable, sound } from "../../src/net/table.ts";
import { Sailor } from "./sailor.ts";
import { Sea } from "./sea.ts";
import { alike, fibre, finish, seatOf, voyage, wifi } from "./voyage.ts";

const even = (): number => 0.5;
const seats = (t: Table): (number | null)[] => t.seats.map((q) => q.no);

describe("部屋の決まり", () => {
  test("来た順に、味方と敵へ交互に座る", () => {
    const t = openTable("a", " あいうえおかきくけこさ ", 1);
    for (const id of ["b", "c", "d", "e"]) admit(t, id, id, 1);
    expect(seats(t)).toEqual([1, 3, 2, 4]);
    expect(t.members.map((m) => m.name)).toEqual(["あいうえおかきくけこ", "b", "c", "d", "e"]);
  });

  test("同じ画面の2人は味方どうしで座る", () => {
    const t = openTable("a", "a", 2);
    admit(t, "b", "b", 2);
    expect(seats(t)).toEqual([1, 1, 2, 2]);
    expect(t.seats.map((q) => q.hand)).toEqual([0, 1, 0, 1]);
  });

  test("席の移動は機体も一緒に動き、空いていない席へは座れない", () => {
    const t = openTable("a", "a", 1);
    const [a] = t.members;
    const b = admit(t, "b", "b", 1);
    grant(t, a!, { do: "pick", seat: 0, machine: 7, burst: 2 }, 1, even);
    expect(grant(t, a!, { do: "sit", seat: 2, hand: 0 }, 1, even)).toBe(false);
    expect(grant(t, a!, { do: "sit", seat: 3, hand: 0 }, 1, even)).toBe(true);
    expect(t.seats[3]).toMatchObject({ no: 1, machine: 7, burst: 2 });
    expect(grant(t, b, { do: "pick", seat: 3, machine: 1, burst: 0 }, 1, even)).toBe(false);
    expect(grant(t, b, { do: "pick", seat: 1, machine: 1, burst: 0 }, 1, even)).toBe(false);
    expect(grant(t, a!, { do: "pick", seat: 1, machine: 9, burst: 0 }, 1, even)).toBe(true);
    expect(grant(t, b, { do: "rule", rule: { level: 4 } }, 1, even)).toBe(false);
  });

  test("座っている全員の準備がそろうと試合が決まり、空席は CPU になる", () => {
    const t = openTable("a", "a", 1);
    const [a] = t.members;
    const b = admit(t, "b", "b", 1);
    grant(t, a!, { do: "ready", ready: true }, 1, even);
    expect(t.bout).toBeNull();
    grant(t, b, { do: "ready", ready: true }, 1, even);
    expect(t.bout!.seats).toEqual([1, null, 2, null]);
    expect(t.bout!.setup.slots.every((s) => s)).toBe(true);
    expect(grant(t, b, { do: "sit", seat: 3, hand: 0 }, 1, even)).toBe(false);
  });

  test("1対1では、席は2つだけになる", () => {
    const t = openTable("a", "a", 1);
    const [a] = t.members;
    admit(t, "b", "b", 1);
    const c = admit(t, "c", "c", 1);
    grant(t, a!, { do: "rule", rule: { duel: true } }, 1, even);
    expect(seats(t)).toEqual([1, null, 2, null]);
    expect(grant(t, c, { do: "sit", seat: 1, hand: 0 }, 1, even)).toBe(false);
    for (const m of t.members.slice(0, 2)) grant(t, m, { do: "ready", ready: true }, 1, even);
    expect(t.bout!.setup.slots.map((s) => !!s)).toEqual([true, false, true, false]);
  });

  test("壊れた部屋の記録は受け取らない", () => {
    const t = openTable("a", "a", 1);
    expect(sound(JSON.parse(JSON.stringify(t)))).toBe(true);
    for (const bad of [null, 3, {}, { ...t, seats: t.seats.slice(1) }, { ...t, turn: -1 }, { ...t, members: [{ no: "x" }] }, { ...t, rule: null }, { ...t, bout: { id: 1 } }, { ...t, done: [{}] }, { ...t, seats: t.seats.map((q) => ({ ...q, machine: 99 })) }]) expect(sound(bad)).toBe(false);
  });
});

describe("部屋の進行", () => {
  test("同じ部屋で3戦続け、勝ち数が全員の画面でそろう", () => {
    const v = voyage(101, fibre, 3);
    for (let n = 1; n <= 3; n++) {
      expect(v.sea.sail(v.sea.now + 400000, () => v.crew.every((c) => c.endings.length === n && !c.room.table!.bout))).toBe(true);
      v.sea.sail(v.sea.now + 1500);
      alike(v.crew);
      if (n < 3) for (const c of v.crew) c.wish({ do: "ready", ready: true });
    }
    const winners = v.crew[0]!.endings.map((e) => e.winner);
    expect(v.crew[2]!.room.table!.wins).toEqual([winners.filter((w) => w === 0).length, winners.filter((w) => w === 1).length]);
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

  test("版の違う相手と、9人目は断り、理由が伝わる", () => {
    const sea = new Sea(5, fibre);
    const board = (id: string, rev: number): Room => new Room(sea.port(id), { rev, name: id, hands: 1, opens: id === "h" ? 0 : Number.POSITIVE_INFINITY, lead: 1000, delay: () => 2, now: () => sea.now + 1e6, random: () => sea.random() });
    const rooms = ["h", "old", "b", "c", "d", "e", "f", "g", "i", "j"].map((id) => board(id, id === "old" ? 1 : 2));
    const step = (): void => {
      for (const r of rooms) r.tick();
      sea.at(sea.now + 50, step);
    };
    step();
    for (const [i, r] of rooms.entries()) if (i) sea.at(i * 300, () => sea.connect("h", r.wire.me));
    sea.sail(8000);
    expect(rooms[1]!.refused).toBe("rev");
    expect(rooms[9]!.refused).toBe("full");
    expect(rooms[0]!.table!.members.length).toBe(8);
    expect(rooms[8]!.no).toBeGreaterThan(0);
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
