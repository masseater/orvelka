import { describe, expect, test } from "vite-plus/test";
import {
  ANY,
  CPU_PLAYS,
  Room,
  admit,
  applyRequest,
  callBoutWhenReady,
  closeBout,
  isTable,
  newTable,
  notReadyYet,
  readyEveryone,
  removeMember,
  type Request,
  type Table,
} from "#/net/index.ts";
import type { Slot } from "#/sim/index.ts";
import { MACHINES, type BurstId } from "#/tuning/index.ts";
import {
  expectSameResult,
  fibre,
  finish,
  followOneHost,
  onlineMatch,
  slotOf,
  wifi,
} from "./match.ts";
import { Network } from "./network.ts";
import { Player, type Traits } from "./player.ts";

const even = (): number => 0.5;
const HOST = 1;
const slot = (machine: number, burst = 0): Slot => ({ machine, burst: burst as BurstId });
const seats = (t: Table): (number | null)[] => t.seats.map((q) => q.no);
const fill = (...sizes: number[]): Table => {
  const own = (k: number, n: number): Slot[] =>
    Array.from({ length: n }, (_, i) => slot(k * 2 + i, i));
  const t = newTable("a", "a", own(0, sizes[0]!));
  sizes.slice(1).forEach((n, k) => admit(t, "bcdefgh"[k]!, "bcdefgh"[k]!, own(k + 1, n)));
  return t;
};
const ask = (t: Table, no: number, request: Request): boolean => {
  const before = JSON.stringify(t);
  applyRequest(
    t,
    t.members.find((m) => m.no === no)!,
    request,
    HOST,
  );
  return JSON.stringify(t) !== before;
};
const allReady = (t: Table): void => {
  for (const m of t.members)
    if (seats(t).includes(m.no)) ask(t, m.no, { do: "ready", ready: true });
  callBoutWhenReady(t, even);
};

describe("部屋の決まり", () => {
  test("来た順に、味方と敵へ交互に座る", () => {
    const t = newTable("a", " あいうえおかきくけこさ ", [slot(3)]);
    for (const id of ["b", "c", "d", "e"]) admit(t, id, id, [slot(1)]);
    expect(seats(t)).toEqual([1, 3, 2, 4]);
    expect(t.members.map((m) => m.name)).toEqual(["あいうえおかきくけこ", "b", "c", "d", "e"]);
  });

  test("同じ画面の2人は味方どうしで座る", () => {
    const t = fill(2, 2);
    expect(seats(t)).toEqual([1, 1, 2, 2]);
    expect(t.seats.map((q) => q.hand)).toEqual([0, 1, 0, 1]);
  });

  test("機体は人に付いて動く。ほかの人の機体は変えられず、まとめ役でない人は部屋の決まりを変えられない", () => {
    const t = fill(1, 1);
    expect(ask(t, 1, { do: "pick", hand: 0, pick: slot(7, 2) })).toBe(true);
    expect(ask(t, 1, { do: "sit", hand: 0, seat: 3 })).toBe(true);
    expect(seats(t)).toEqual([null, null, 2, 1]);
    expect(t.members[0]!.hands[0]).toMatchObject({ machine: 7, burst: 2 });
    expect(ask(t, 1, { do: "pick", hand: 1, pick: slot(1) })).toBe(false);
    expect(ask(t, 1, { do: "pick", hand: 0, pick: slot(99) })).toBe(false);
    expect(ask(t, 2, { do: "rule", rule: { cpuLevel: 4 } })).toBe(false);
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
    ask(t, 1, { do: "rule", rule: { stage: 1, cpuLevel: 0, cpuMachines: [ANY, 9, ANY, ANY] } });
    ask(t, 1, { do: "ready", ready: true });
    expect(callBoutWhenReady(t, even)).toBe(false);
    ask(t, 2, { do: "ready", ready: true });
    expect(callBoutWhenReady(t, even)).toBe(true);
    const { setup, seats: seated, cpuLevels } = t.bout!;
    expect(seated).toEqual([1, null, 2, null]);
    expect(setup.stage).toBe(1);
    expect(setup.slots.map((s) => s!.machine)).toEqual([0, 9, 2, expect.any(Number)]);
    expect(new Set(setup.slots.map((s) => s!.machine)).size).toBe(4);
    expect(cpuLevels).toEqual([2, 0, 2, 0]);
  });

  test("CPU だけの相手と戦う組では、味方の CPU は弱くならない", () => {
    const t = fill(1);
    ask(t, 1, { do: "rule", rule: { cpuLevel: 0 } });
    allReady(t);
    expect(t.bout!.cpuLevels).toEqual([2, 2, 0, 0]);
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
    for (const leave of [
      (t: Table) => ask(t, 3, { do: "watch", hand: 0 }),
      (t: Table) => removeMember(t, 3),
    ]) {
      const t = fill(1, 1, 1);
      for (const no of [1, 2]) ask(t, no, { do: "ready", ready: true });
      expect([callBoutWhenReady(t, even), leave(t), callBoutWhenReady(t, even)]).toEqual([
        false,
        true,
        true,
      ]);
      expect(t.bout!.seats).toEqual([1, null, 2, null]);
    }
  });

  test("席に残った人が1人になると準備は外れ、CPU との試合が勝手に始まらない", () => {
    for (const leave of [
      (t: Table) => ask(t, 2, { do: "watch", hand: 0 }),
      (t: Table) => removeMember(t, 2),
    ]) {
      const t = fill(1, 1);
      ask(t, 1, { do: "ready", ready: true });
      expect([leave(t), callBoutWhenReady(t, even)]).toEqual([true, false]);
      expect(t.seats[0]).toEqual({ no: 1, hand: 0, ready: false });
      allReady(t);
      expect(t.bout!.seats).toEqual([1, null, null, null]);
    }
  });

  test("準備をした人がいるときだけ、残りの席を待たずに始められる", () => {
    const t = fill(1, 1, 1);
    readyEveryone(t);
    expect([notReadyYet(t), callBoutWhenReady(t, even)]).toEqual([[], false]);
    ask(t, 2, { do: "ready", ready: true });
    expect(notReadyYet(t).map((q) => q.no)).toEqual([1, 3]);
    readyEveryone(t);
    expect(callBoutWhenReady(t, even)).toBe(true);
    expect(t.bout!.seats).toEqual([1, 3, 2, null]);
    expect(notReadyYet(t)).toEqual([]);
  });

  test("座れなかった人は席が空くと座り、見学を選んだ人は座らされない", () => {
    const t = fill(1, 1, 1, 1, 1, 1);
    expect(seats(t)).toEqual([1, 3, 2, 4]);
    ask(t, 5, { do: "watch", hand: 0 });
    ask(t, 3, { do: "watch", hand: 0 });
    expect(seats(t)).toEqual([1, 6, 2, 4]);
    removeMember(t, 2);
    expect(seats(t)).toEqual([1, 6, null, 4]);
    expect(ask(t, 5, { do: "sit", hand: 0, seat: 2 })).toBe(true);
  });

  test("見学から戻る人は、選んだ席が埋まっていればほかの空席に座り、どこも埋まっていれば空くのを待つ", () => {
    const t = fill(1, 1, 1, 1, 1);
    ask(t, 3, { do: "watch", hand: 0 });
    expect(seats(t)).toEqual([1, 5, 2, 4]);
    expect(ask(t, 3, { do: "sit", hand: 0, seat: 0 })).toBe(true);
    expect(ask(t, 3, { do: "sit", hand: 0, seat: 0 })).toBe(false);
    expect(seats(t)).toEqual([1, 5, 2, 4]);
    removeMember(t, 2);
    expect(seats(t)).toEqual([1, 5, 3, 4]);
    removeMember(t, 4);
    ask(t, 5, { do: "watch", hand: 0 });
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
    expect(t.members.map((m) => [m.wins, m.losses])).toEqual([
      [0, 1],
      [1, 0],
      [0, 0],
    ]);
    ask(t, 1, { do: "rule", rule: { duel: false } });
    expect(seats(t)).toEqual([1, 3, 2, null]);
  });

  test("計算し直した人の申告は、前の申告と置き換わる", () => {
    const t = fill(1, 1);
    allReady(t);
    const report = (no: number, hash: number): boolean =>
      ask(t, no, { do: "finish", result: { bout: t.bout!.id, winner: 0, hash }, reign: 1 });
    expect([report(1, 5), report(2, 6), report(2, 6), report(2, 5)]).toEqual([
      true,
      true,
      false,
      true,
    ]);
    expect(t.results.map((d) => [d.no, d.result.hash])).toEqual([
      [1, 5],
      [2, 5],
    ]);
    closeBout(t, { bout: t.bout!.id, winner: 0, hash: 5 }, even);
    expect(t.lastResult!.disputed).toBe(false);
  });

  test("くじでは、待っていた人が先に座る", () => {
    const network = new Network(9, fibre);
    const random = (): number => network.random();
    const t = fill(1, 1, 1, 1, 1, 1);
    ask(t, 1, { do: "rule", rule: { shuffle: true } });
    const played = new Map<number, number>();
    const partners = new Set<string>();
    for (let n = 0; n < 30; n++) {
      allReady(t);
      const now = t.bout!.seats as number[];
      const waited = [1, 2, 3, 4, 5, 6].filter((no) => !now.includes(no));
      for (const no of now) played.set(no, (played.get(no) ?? 0) + 1);
      partners.add([now[0]!, now[1]!].sort((a, b) => a - b).join());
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
    expect(removeMember(t, 2)).toBe(false);
  });

  test("長く離れて部屋から外れた人も、戻ると勝ち負けの数と見学の選択を取り戻す", () => {
    const t = fill(1, 1, 1);
    allReady(t);
    closeBout(t, { bout: t.bout!.id, winner: 1, hash: 1 }, even);
    ask(t, 3, { do: "watch", hand: 0 });
    for (const no of [2, 3]) removeMember(t, no);
    const [b, c] = ["b", "c"].map((id) => admit(t, id, id, [slot(4)]));
    expect([b, c].map((m) => [m!.wins, m!.losses, m!.hands])).toEqual([
      [1, 0, [{ ...slot(4), watches: false }]],
      [0, 1, [{ ...slot(4), watches: true }]],
    ]);
    expect(isTable(JSON.parse(JSON.stringify(t)))).toBe(true);
  });

  test("壊れた部屋の記録は受け取らない", () => {
    const t = fill(1, 2);
    allReady(t);
    expect(isTable(JSON.parse(JSON.stringify(t)))).toBe(true);
    const hands = (h: unknown): unknown => ({
      ...t,
      members: t.members.map((m) => ({ ...m, hands: h })),
    });
    const rule = (r: object): unknown => ({ ...t, rule: { ...t.rule, ...r } });
    for (const bad of [
      null,
      3,
      {},
      { ...t, seats: t.seats.slice(1) },
      { ...t, revision: -1 },
      { ...t, members: [{ no: "x" }] },
      { ...t, rule: null },
      { ...t, bout: { id: 1 } },
      { ...t, results: [{}] },
      { ...t, wantToStop: 1 },
      hands([]),
      hands([{ machine: 99, burst: 0, watches: false }]),
      hands([slot(1)]),
      rule({ stage: 40 }),
      rule({ cpuMachines: [0, 0, 0] }),
      rule({ cpuMachines: [0, 0, 0, MACHINES.length] }),
    ])
      expect(isTable(bad)).toBe(false);
  });
});

describe("部屋の進行", () => {
  const lobby = (
    seed: number,
    ids = ["a", "b", "c", "d"],
    traits: Traits = {},
  ): { network: Network; players: Player[] } => {
    const network = new Network(seed, wifi);
    const players = ids.map(
      (id, i) =>
        new Player(network, id, {
          opensRoom: !i,
          getsReady: false,
          clockOffset: i * 5000,
          ...(i ? traits : {}),
        }),
    );
    for (const [i, p] of players.entries())
      for (const other of players.slice(i + 1))
        network.at(100 + i * 300, () => network.connect(p.id, other.id));
    network.run(3000);
    return { network, players };
  };
  const seatsAndReadiness = (players: Player[]): unknown =>
    players.map(({ room }) => ({
      no: room.no,
      seats: room.table!.seats.map((q) => q.no === room.no && (q.ready ? "ready" : "here")),
    }));

  test.each([1, 2, 3, 4])(
    "部屋で待つあいだに%i人目の回線が12秒切れて戻っても、全員の番号と席と準備は変わらない",
    (n) => {
      const { network, players } = lobby(116 + n);
      for (const p of players.slice(1, 3)) p.request({ do: "ready", ready: true });
      network.run(network.now + 1000);
      const was = seatsAndReadiness(players);
      network.isolate(players[n - 1]!.id, network.now + 12000);
      network.run(network.now + 16000);
      expect(seatsAndReadiness(players)).toEqual(was);
      expect(new Set(players.map((p) => p.room.host)).size).toBe(1);
    },
  );

  const calledSeats = (players: Player[]): unknown =>
    players.map((p) => p.room.table!.bout?.seats ?? null);

  test("準備していない人の回線が切れると、残りの全員が準備を済ませていても、20秒は戻るのを待ってから始める", () => {
    const { network, players } = lobby(131, ["a", "b", "c"]);
    const [a, b] = players;
    for (const p of [a!, b!]) p.request({ do: "ready", ready: true });
    network.isolate("c", Number.POSITIVE_INFINITY);
    network.run(network.now + 19000);
    expect(calledSeats([a!, b!])).toEqual([null, null]);
    network.run(network.now + 2000);
    expect(calledSeats([a!, b!])).toEqual([
      [1, null, 2, null],
      [1, null, 2, null],
    ]);
  });

  test.each([
    ["まとめ役", 0],
    ["もう1人", 1],
  ])(
    "相手が準備を済ませたあとで回線が切れ、それから%sが準備を押しても、1人では始まらず、戻ると2人の試合が始まる",
    (_, last) => {
      const { network, players } = lobby(132, ["a", "b"]);
      players[1 - last]!.request({ do: "ready", ready: true });
      network.run(network.now + 1000);
      network.isolate("b", network.now + 12000);
      network.at(network.now + 3000, () => players[last]!.request({ do: "ready", ready: true }));
      network.run(network.now + 12000);
      expect(calledSeats(players)).toEqual([null, null]);
      network.run(network.now + 4000);
      expect(calledSeats(players)).toEqual([
        [1, null, 2, null],
        [1, null, 2, null],
      ]);
    },
  );

  test("全員の準備がそろった瞬間にまとめ役の回線が切れ、1人だけ試合に入ってしまっても、戻ると全員の試合が始まる", () => {
    const { network, players } = lobby(134, ["a", "b", "c"]);
    const [a, ...rest] = players;
    for (const p of rest) p.request({ do: "ready", ready: true });
    network.run(network.now + 1000);
    network.isolate("a", network.now + 12000);
    a!.request({ do: "ready", ready: true });
    network.run(network.now + 12000);
    expect(calledSeats(players)).toEqual([[1, 3, 2, null], null, null]);
    network.run(network.now + 4000);
    expect(calledSeats(players)).toEqual(players.map(() => [1, 3, 2, null]));
    expect(new Set(players.map((p) => p.room.table!.bout!.id)).size).toBe(1);
  });

  test("切れているあいだに試合を切り上げられた人が戻っても、次の試合の準備を済ませたことにはならない", () => {
    const { network, players } = lobby(135, ["a", "b", "c"]);
    for (const p of players) p.request({ do: "ready", ready: true });
    network.run(network.now + 5000);
    network.isolate("c", network.now + 12000);
    network.run(network.now + 9000);
    for (const p of players.slice(0, 2))
      p.request({ do: "stop", bout: p.room.table!.bout!.id, on: true });
    network.run(network.now + 7000);
    expect(
      players.map(({ room }) => [
        room.table!.boutCount,
        room.table!.bout,
        room.table!.seats.some((q) => q.ready),
      ]),
    ).toEqual(players.map(() => [1, null, false]));
  });

  test("まとめ役が消えた直後に準備をやめると、次のまとめ役のもとでもやめたままになる", () => {
    const { network, players } = lobby(133, ["a", "b", "c"]);
    const [a, b, c] = players;
    c!.request({ do: "ready", ready: true });
    network.run(network.now + 1000);
    a!.dead = true;
    network.vanish("a");
    c!.request({ do: "ready", ready: false });
    network.run(network.now + 9000);
    expect([b!, c!].map(({ room }) => [room.host, room.table!.seats.some((q) => q.ready)])).toEqual(
      [
        [2, false],
        [2, false],
      ],
    );
  });

  const cutAndReconnectEveryone = ({
    network,
    players,
  }: {
    network: Network;
    players: Player[];
  }): void => {
    const pairs = players.flatMap((p, i) =>
      players.slice(i + 1).map((other) => [p.id, other.id] as const),
    );
    for (const p of players) network.isolate(p.id, network.now + 25000);
    network.run(network.now + 10000);
    for (const [c, d] of pairs) network.dropConnection(c, d);
    network.run(network.now + 15000);
    for (const [c, d] of pairs) network.connect(c, d);
  };

  test("部屋で待つあいだに全員の回線が25秒切れ、つなぎ直しになっても、戻って2秒で全員が1つの部屋にそろう", () => {
    for (const seed of [126, 127, 128, 129]) {
      const { network, players } = lobby(seed);
      cutAndReconnectEveryone({ network, players });
      network.run(network.now + 2000);
      expect(
        players.map((p) => [p.room.host, p.room.table!.members.length]),
        `${seed}`,
      ).toEqual(players.map(() => [players.find((p) => p.room.isHost)!.room.no, 4]));
    }
  });

  test("部屋で待つ6人全員の回線が切れ、組ごとにばらばらの時刻につながり直しても、最後の組がつながって3秒で全員が1つの部屋にそろう", () => {
    for (const seed of [236, 245, 509]) {
      const { network, players } = lobby(seed, ["a", "b", "c", "d", "e", "f"]);
      const cutAt = network.now;
      const everyoneIsBackAt = cutAt + 26500;
      for (const p of players) network.cutFromSite(p.id, cutAt + 25000);
      for (const [i, p] of players.entries())
        for (const other of players.slice(i + 1)) {
          const backAt = everyoneIsBackAt - network.random() * 1500;
          network.cut(p.id, other.id, backAt);
          network.at(cutAt + 10000, () => network.dropConnection(p.id, other.id));
          network.at(backAt, () => network.connect(p.id, other.id));
        }
      network.run(everyoneIsBackAt + 3000);
      expect(
        players.map((p) => [p.room.host, p.room.table!.members.length]),
        `${seed}`,
      ).toEqual(players.map(() => [players.find((p) => p.room.isHost)!.room.no, 6]));
    }
  });

  test("部屋を出た人の身元で、複製したタブがすぐ入り直しても、席に着く", () => {
    const { network, players } = lobby(137, ["a", "b", "c"]);
    const [a, b, c] = players;
    c!.room.leave();
    network.run(network.now + 500);
    c!.reload();
    for (const p of [a!, b!]) network.connect(p.id, c!.id);
    network.run(network.now + 3000);
    expect(players.map(({ room }) => room.table!.members.map((m) => m.id))).toEqual(
      players.map(() => ["a", "b", "c"]),
    );
    expect(
      players.map(({ room }) => room.table!.seats.some((seat) => seat.no === c!.room.no)),
    ).toEqual([true, true, true]);
  });

  test("1人がページを閉じたあとで、部屋を作った人の回線が切れて戻っても、閉じた人の返事を待たずに、2秒で残りの全員が1つの部屋にそろう", () => {
    const { network, players } = lobby(136);
    const [a, b, c, closed] = players;
    closed!.dead = true;
    network.vanish(closed!.id);
    network.isolate("a", network.now + 12000);
    network.run(network.now + 14000);
    expect(followOneHost([a!, b!, c!])).toBe(true);
  });

  test("戻って相手の部屋へ移ろうとした時に、その相手が消えても、10秒で自分の部屋を開き直す", () => {
    const { network, players } = lobby(130);
    const [a, b, ...rest] = players;
    for (const p of rest) {
      p.dead = true;
      network.vanish(p.id);
    }
    cutAndReconnectEveryone({ network, players: [a!, b!] });
    expect(network.run(network.now + 2000, () => b!.room.host === a!.room.no)).toBe(true);
    a!.dead = true;
    network.vanish(a!.id);
    expect(network.run(network.now + 10000, () => b!.room.isHost)).toBe(true);
  });

  test.each([
    ["部屋を作った人が抜けると、残った3人は1秒で次の人に従い", "a", 2, 2],
    ["参加した人が抜けても、残った3人は同じ人に従い続け", "d", 1, 1],
  ])("%s、席と準備は変わらない", (_, id, host, reigns) => {
    const { network, players } = lobby(124);
    const leaver = players.find((p) => p.id === id)!;
    const rest = players.filter((p) => p !== leaver);
    players[2]!.request({ do: "ready", ready: true });
    network.run(network.now + 1000);
    const was = seatsAndReadiness(rest);
    leaver.room.leave();
    leaver.dead = true;
    network.run(network.now + 1000);
    expect(seatsAndReadiness(rest)).toEqual(was);
    expect(
      rest.map(({ room }) => [room.host, room.reignCount, room.table!.members.length]),
    ).toEqual(rest.map(() => [host, reigns, 3]));
    expect(rest.filter((p) => p.room.isHost).length).toBe(1);
  });

  const isolate = (network: Network, p: Player): void => network.isolate(p.id, network.now + 10000);
  const freeze = (network: Network, p: Player): void => void (p.frozenUntil = network.now + 10000);

  test.each([
    ["つながっている", () => undefined, 1],
    ["画面が固まっている", freeze, 1],
    ["回線が切れている", isolate, 1],
    ["画面が固まっているまとめ役の", freeze, 0],
    ["回線が切れているまとめ役の", isolate, 0],
  ])("%s人へ、同じ手紙を何通も送らず、戻って1秒で全員の部屋の記録がそろう", (_, stop, n) => {
    const { network, players } = lobby(138);
    stop(network, players[n]!);
    const before = network.addressees.length;
    players[2]!.request({ do: "watch", hand: 0 });
    network.run(network.now + 10000);
    expect(
      network.addressees.slice(before).filter((to) => to === players[n]!.id).length,
    ).toBeLessThanOrEqual(n ? 1 : 8);
    network.run(network.now + 1000);
    expect(
      players.map(({ room }) => [room.host, room.table!.members[2]!.hands[0]!.watches]),
    ).toEqual(players.map(() => [players[0]!.room.host, true]));
  });

  test.each([
    ["部屋で待つあいだに5秒", 5000, false],
    ["試合の始まりを待つあいだに1.4秒", 1400, true],
  ])(
    "%s固まっただけでは、切れたことにならず、まとめ役も代わらない",
    (_, frozenMs, boutIsCalled) => {
      const { network, players } = lobby(143, ["a", "b", "c"]);
      const [host, ...others] = players;
      if (boutIsCalled) {
        for (const p of players) p.request({ do: "ready", ready: true });
        expect(network.run(network.now + 2000, () => others.every(({ room }) => !!room.bout))).toBe(
          true,
        );
      }
      host!.frozenUntil = network.now + frozenMs;
      network.run(network.now + frozenMs - 50);
      expect(others.map(({ room }) => [room.isHeard(host!.room.no), room.reignCount])).toEqual([
        [true, 1],
        [true, 1],
      ]);
    },
  );

  test("合図は、戦う人どうしには1コマに1つ、見学者には1秒に20、部屋で待つあいだは1秒に5しか送らない", () => {
    const { network, players } = lobby(156, ["a", "b", "c", "d", "e"]);
    const expectInOneSecond = (beats: number, bytesEachAtMost: number): void => {
      const before = { sent: network.sent, bytes: network.bytes };
      network.run(network.now + 1000);
      const sent = network.sent - before.sent;
      expect(Math.abs(sent / beats - 1)).toBeLessThan(0.05);
      expect((network.bytes - before.bytes) / sent).toBeLessThan(bytesEachAtMost);
    };
    expectInOneSecond(5 * 4 * 5, 70);
    for (const p of players) p.request({ do: "ready", ready: true });
    network.run(network.now + 6000);
    expectInOneSecond(4 * 3 * 60 + 2 * 4 * 20, 150);
  });

  test("まとめ役と1人しかつながっていなくても、頼んだことは残りの人を通って届き、部屋の中を回り続けない", () => {
    const { network, players } = lobby(142, ["a", "b", "c", "d", "e"]);
    for (const id of ["c", "d", "e"]) network.dropConnection("a", id);
    network.run(network.now + 1000);
    const before = network.addressees.length;
    players[2]!.request({ do: "watch", hand: 0 });
    network.run(network.now + 250);
    expect(players[0]!.room.table!.members.find((m) => m.id === "c")!.hands[0]!.watches).toBe(true);
    expect(network.addressees.length - before).toBeLessThan(40);
  });

  test("試合中に声は届くのに何も受け取れない人へ、部屋の記録を1秒に数通しか送らない", () => {
    const { network, players } = lobby(144);
    const [, deaf, asker] = players;
    for (const p of players) p.request({ do: "ready", ready: true });
    network.run(network.now + 6000);
    for (const p of players) if (p !== deaf) network.block(p.id, deaf!.id, network.now + 3000);
    const before = network.addressees.length;
    asker!.request({ do: "stop", bout: asker!.room.table!.bout!.id, on: true });
    network.run(network.now + 3000);
    expect(network.addressees.slice(before).filter((to) => to === deaf!.id).length).toBeLessThan(
      40,
    );
  });

  test("2人ずつに分かれた部屋は、端の1組しかつながらなくても、1つに戻る", () => {
    const { network, players } = lobby(145);
    const [a, b, c, d] = players;
    for (const p of [a, b]) for (const q of [c, d]) network.cut(p!.id, q!.id, network.now + 8000);
    network.run(network.now + 7900);
    expect(players.map(({ room }) => room.reignCount)).toEqual([1, 1, 2, 2]);
    for (const [p, q] of [
      [a, c],
      [a, d],
      [b, d],
    ])
      network.dropConnection(p!.id, q!.id);
    network.run(network.now + 8000);
    expect(followOneHost(players)).toBe(true);
  });

  test("2人と3人に分かれているあいだに、両側で同じ回数だけ部屋の記録が変わっても、つながり直すと、3人の側の記録に全員がそろう", () => {
    const { network, players } = lobby(149, ["a", "b", "c", "d", "e"]);
    const [a, b, c, d, e] = players;
    for (const p of [a, c])
      for (const q of [b, d, e]) network.cut(p!.id, q!.id, network.now + 8000);
    network.run(network.now + 7000);
    expect(players.map(({ room }) => room.reignCount)).toEqual([1, 2, 1, 2, 2]);
    while (b!.room.table!.revision > a!.room.table!.revision) {
      c!.request({ do: "pick", hand: 0, pick: slot(a!.room.table!.revision) });
      network.run(network.now + 100);
    }
    expect(new Set(players.map(({ room }) => room.table!.revision)).size).toBe(1);
    const { host } = b!.room;
    network.run(network.now + 3000);
    expect(players.map(({ room }) => room.host)).toEqual(players.map(() => host));
    expect(players.map(({ room }) => room.table!.members)).toEqual(
      players.map(() => b!.room.table!.members),
    );
  });

  test("遅れて届いた古い部屋の記録には、戻らない", () => {
    const { network, players } = lobby(151, ["a", "b", "c"]);
    const [a, , c] = players;
    const stage = (): number => c!.room.table!.rule.stage;
    network.setQuality("b", "c", { delay: 1500 });
    network.block("a", "c", network.now + 500);
    a!.request({ do: "rule", rule: { stage: 1 } });
    network.run(network.now + 600);
    a!.request({ do: "rule", rule: { stage: 2 } });
    expect(network.run(network.now + 1000, () => stage() === 2)).toBe(true);
    expect(network.run(network.now + 3000, () => stage() !== 2)).toBe(false);
  });

  test("遠回りして遅れて届いた頼みは、あとから頼んだことを取り消さない", () => {
    const { network, players } = lobby(154);
    const [host, , c] = players;
    const { no } = c!.room;
    network.dropConnection("a", "c");
    network.setQuality("d", "a", { delay: 1500 });
    network.run(network.now + 200);
    c!.request({ do: "watch", hand: 0 });
    network.run(network.now + 200);
    c!.request({ do: "sit", hand: 0, seat: 1 });
    const isSeated = (): boolean => host!.room.table!.seats.some((seat) => seat.no === no);
    expect(network.run(network.now + 300, isSeated)).toBe(true);
    expect(network.run(network.now + 3000, () => !isSeated())).toBe(false);
  });

  test("続けて頼んだことは、ページを読み直したあとでも、1つも抜けずに通る", () => {
    const { network, players } = lobby(139);
    const [a, , c] = players;
    const picked = (): number[] =>
      players.map(({ room }) => room.table!.members.find((m) => m.id === "c")!.hands[0]!.machine);
    const pickInARow = (first: number): void => {
      for (let i = 0; i < 6; i++)
        network.at(network.now + i * 15, () =>
          c!.request({ do: "pick", hand: 0, pick: slot(first + i) }),
        );
      network.run(network.now + 500);
    };
    pickInARow(1);
    expect(picked()).toEqual([6, 6, 6, 6]);
    c!.reload();
    for (const p of players) if (p !== c) network.connect(p.id, "c");
    network.run(network.now + 2000);
    pickInARow(5);
    expect(picked()).toEqual([10, 10, 10, 10]);
    expect(a!.room.table!.members.length).toBe(4);
  });

  test.each([
    [5, 5],
    [60, 20],
  ])("読み込みに%i秒かかる人がいると、%i秒待って始める", (loadingSeconds, waitedSeconds) => {
    const { network, players } = lobby(140, ["a", "b"], { loadingMs: loadingSeconds * 1000 });
    const { room } = players[0]!;
    for (const p of players) p.request({ do: "ready", ready: true });
    expect(network.run(network.now + 1000, () => !!room.table!.bout)).toBe(true);
    const calledAt = network.now;
    expect(network.run(calledAt + 60000, () => room.table!.startsAt !== null)).toBe(true);
    expect((network.now - calledAt) / 1000).toBeCloseTo(waitedSeconds, 0);
  });

  test("読み込みのあいだにまとめ役が部屋を出ても、残りの人の読み込みが終わるまで待って始める", () => {
    const { network, players } = lobby(155, ["a", "b", "c"], { loadingMs: 10000 });
    const [host, next] = players;
    const { room } = next!;
    for (const p of players) p.request({ do: "ready", ready: true });
    expect(network.run(network.now + 1000, () => !!room.table!.bout)).toBe(true);
    const calledAt = network.now;
    network.run(calledAt + 2000);
    host!.room.leave();
    expect(network.run(calledAt + 60000, () => room.table!.startsAt !== null)).toBe(true);
    expect((network.now - calledAt) / 1000).toBeCloseTo(10, 0);
  });

  test("試合の途中で部屋を出た人とは接続が切れ、その機体は0.5秒で CPU が動かす", () => {
    const { network, players } = lobby(141, ["a", "b", "c"]);
    const [a, , c] = players;
    for (const p of players) p.request({ do: "ready", ready: true });
    network.run(network.now + 6000);
    const { no } = c!.room;
    const { bout } = a!.room;
    c!.room.leave();
    const leftAt = bout!.frameAt(a!.clock());
    network.run(network.now + 1000);
    expect(a!.room.link(no)).toBeUndefined();
    expect(
      bout!.decided[bout!.plan.seats.indexOf(no)]!.at(Math.floor(leftAt) + 30),
    ).toBeGreaterThanOrEqual(CPU_PLAYS);
  });

  const inBout = (seed: number, ids: string[]): { network: Network; players: Player[] } => {
    const room = lobby(seed, ids);
    for (const p of room.players) p.request({ do: "ready", ready: true });
    room.network.run(room.network.now + 6000);
    return room;
  };

  test("試合の途中でまとめ役が部屋を出たら、ページの配信元に届かない回線でも、次の人が0.1秒で代わる", () => {
    const {
      network,
      players: [a, ...rest],
    } = inBout(146, ["a", "b", "c"]);
    network.siteUnreachable = true;
    a!.room.leave();
    network.run(network.now + 100);
    expect(rest.map(({ room }) => room.reignCount)).toEqual([2, 2]);
  });

  test.each([
    ["届く", false],
    ["届かない", true],
  ])(
    "ページの配信元に%s回線で、声の出なくなったまとめ役は、代わった人の声しか聞こえなくても、0.1秒で従う",
    (_, siteUnreachable) => {
      const {
        network,
        players: [a, b, c],
      } = inBout(150, ["a", "b", "c"]);
      network.siteUnreachable = siteUnreachable;
      network.block("a", "b", network.now + 5000);
      network.cut("a", "c", network.now + 5000);
      expect(network.run(network.now + 3000, () => b!.room.isHost || c!.room.isHost)).toBe(true);
      network.run(network.now + 100);
      expect(followOneHost([a!, b!, c!])).toBe(true);
    },
  );

  test("代わったばかりのまとめ役の声が1秒途切れても、残った人は名乗らない", () => {
    const {
      network,
      players: [a, b, c],
    } = inBout(147, ["a", "b", "c"]);
    a!.dead = true;
    network.vanish("a");
    expect(network.run(network.now + 3000, () => b!.room.isHost)).toBe(true);
    network.at(network.now + 1, () => network.block("b", "c", network.now + 1000));
    network.run(network.now + 2000);
    expect([b!, c!].map(({ room }) => [room.host, room.reignCount])).toEqual([
      [2, 2],
      [2, 2],
    ]);
  });

  test("2人ずつに分かれ、つながり直すと同時に片方の1人のページが落ちても、残った1人は2秒で相手の側に加わる", () => {
    const { network, players } = inBout(148, ["a", "b", "c", "d"]);
    const [a, b, c, d] = players;
    for (const p of ["a", "d"]) for (const q of ["b", "c"]) network.cut(p, q, network.now + 2500);
    network.run(network.now + 2500);
    expect(players.map(({ room }) => room.reignCount)).toEqual([1, 2, 2, 1]);
    d!.dead = true;
    network.vanish("d");
    network.run(network.now + 2000);
    expect(followOneHost([a!, b!, c!])).toBe(true);
  });

  test("試合の途中から来て次の席に着いた人は、部屋が分かれたとき、見学者として数えるので、出場者の多い側へまとまる", () => {
    const { network, players } = inBout(152, ["a", "b", "c"]);
    const late = new Player(network, "d", { getsReady: false });
    for (const p of players) network.connect(p.id, late.id);
    network.run(network.now + 2000);
    expect(players[0]!.room.table!.seats.map((seat) => seat.no)).toContain(late.room.no);
    for (const p of ["a", "d"]) for (const q of ["b", "c"]) network.cut(p, q, network.now + 2500);
    network.run(network.now + 4000);
    expect(followOneHost([...players, late])).toBe(true);
    expect(players[0]!.room.isHost).toBe(false);
  });

  test("間を空けて同じ部屋で3戦続け、勝ち数が全員の画面でそろう", () => {
    const match = onlineMatch(101, fibre, 3);
    for (let n = 1; n <= 3; n++) {
      expect(
        match.network.run(match.network.now + 400000, () =>
          match.players.every((p) => p.endings.length === n && !p.room.table!.bout),
        ),
      ).toBe(true);
      match.network.run(match.network.now + n * 4000);
      expectSameResult(match.players);
      if (n < 3) for (const p of match.players) p.request({ do: "ready", ready: true });
    }
    const winners = match.players[0]!.endings.map((e) => e.winner);
    const won = (side: number): number => winners.filter((w) => w === side).length;
    for (const p of match.players)
      expect(p.room.table!.members.map((m) => [m.wins, m.losses])).toEqual([
        [won(0), won(1)],
        [won(1), won(0)],
        [won(0), won(1)],
      ]);
    expect(new Set(match.players[0]!.bouts.map((bout) => bout.plan.nthBout)).size).toBe(3);
  });

  test("1台に2人ずつの4人で戦える", () => {
    const match = onlineMatch(103, wifi, 2, { hands: 2 });
    finish(match);
    expectSameResult(match.players);
    expect(match.players.map((p) => p.bouts[0]!.ownSlots)).toEqual([
      [0, 1],
      [2, 3],
    ]);
  });

  test("1対1で戦え、2人の結果がそろうまで待ち、そろうと0.5秒で部屋へ戻る", () => {
    const match = onlineMatch(105, wifi, 2);
    const wentBack = (): boolean => !match.players[0]!.room.table!.bout;
    match.network.at(2000, () => match.players[0]!.request({ do: "rule", rule: { duel: true } }));
    expect(match.network.run(400000, () => match.players.every((p) => p.bouts[0]?.over))).toBe(
      true,
    );
    expect(wentBack()).toBe(false);
    expect(match.network.run(match.network.now + 500, wentBack)).toBe(true);
    finish(match);
    expectSameResult(match.players);
    expect(match.players[0]!.bouts[0]!.timeline.settledWorld.fighters.length).toBe(2);
    expect(match.players.map(slotOf)).toEqual([0, 2]);
  });

  test("声は届くのに何も受け取れない人が残っていても、決着から5秒で部屋へ戻る", () => {
    const { network, players } = inBout(153, ["a", "b", "c"]);
    const [host, other, deaf] = players;
    for (const p of [host!, other!]) network.block(p.id, deaf!.id, 1e9);
    expect(network.run(400000, () => host!.bouts[0]!.over)).toBe(true);
    expect(network.run(network.now + 5100, () => !host!.room.table!.bout)).toBe(true);
    expect(host!.room.isHeard(deaf!.room.no)).toBe(true);
  });

  const bareRooms = (): {
    network: Network;
    enter: (id: string, rev: number, openAfterMs?: number) => Room;
  } => {
    const network = new Network(5, fibre);
    const rooms: Room[] = [];
    const step = (): void => {
      for (const room of rooms) room.tick();
      network.at(network.now + 50, step);
    };
    step();
    return {
      network,
      enter: (id, rev, openAfterMs = Number.POSITIVE_INFINITY) => {
        const room = new Room(network.transport(id), {
          rev,
          name: id,
          hands: [slot(0)],
          openAfterMs,
          leadTime: () => 1000,
          inputDelay: () => 2,
          now: () => network.now + 1e6,
          wallClock: () => network.now,
          random: () => network.random(),
        });
        rooms.push(room);
        return room;
      },
    };
  };

  test("バージョンの違う相手と、9人目は断り、理由が伝わる。まとめ役と直接つながらない人にも伝わる。断られた人が待つあいだ、手紙は1秒に数通しか流れない", () => {
    const { network, enter } = bareRooms();
    const rooms = ["h", "old", "b", "c", "d", "e", "f", "g", "i", "j", "far"].map((id) =>
      enter(id, id === "old" ? 1 : 2, id === "h" ? 0 : undefined),
    );
    for (const [i, room] of rooms.entries())
      if (i)
        network.at(i * 300, () =>
          network.connect(room.transport.me === "far" ? "b" : "h", room.transport.me),
        );
    network.at(rooms.length * 300 - 298, () => rooms[0]!.request({ do: "ready", ready: true }));
    network.run(8000);
    expect(rooms[1]!.refused).toEqual({ rev: 2 });
    expect([rooms[9]!.refused, rooms[10]!.refused]).toEqual(["full", "full"]);
    expect(rooms[0]!.table!.members.length).toBe(8);
    expect(rooms[8]!.no).toBeGreaterThan(0);
    const before = network.addressees.length;
    network.run(12000);
    expect(network.addressees.length - before).toBeLessThan(36);
  });

  test("まだ部屋のない8人が集まっても、入りたいという手紙を回し合わず、部屋が開くと全員が入る", () => {
    const { network, enter } = bareRooms();
    const rooms = "abcdefgh".split("").map((id, i) => enter(id, 1, i ? undefined : 4000));
    for (const [i, p] of rooms.entries())
      for (const q of rooms.slice(i + 1)) network.connect(p.transport.me, q.transport.me);
    network.run(3900);
    expect(network.addressees.length).toBeLessThan(200);
    network.run(5000);
    expect(rooms.map((room) => room.table?.members.length)).toEqual(rooms.map(() => 8));
  });

  test("バージョンの違う部屋どうしは混ざらず、1人だけの部屋のほうが、相手に合わせる", () => {
    const { network, enter } = bareRooms();
    const [h, b] = [enter("h", 2, 0), enter("b", 2)];
    network.connect("h", "b");
    network.run(1000);
    const { host, reignCount } = h;
    const [alone, late] = [enter("alone", 1, 0), enter("late", 1, 1500)];
    network.connect("h", "alone");
    network.connect("b", "late");
    h.request({ do: "ready", ready: true });
    network.run(6000);
    b.request({ do: "ready", ready: true });
    network.run(9000);
    for (const room of [alone, late])
      expect([room.refused, room.table, room.me]).toEqual([{ rev: 2 }, null, undefined]);
    for (const room of [h, b])
      expect([
        room.refused,
        room.table!.members.map((m) => m.name),
        room.host,
        room.reignCount,
      ]).toEqual([null, ["h", "b"], host, reignCount]);
  });

  test("バージョンの違う部屋に1人ずつ居るときは、片方だけが合わせ、そのあと同じバージョンの人が来ても部屋を開き直さない", () => {
    const { network, enter } = bareRooms();
    const [x, y] = [enter("x", 1, 0), enter("y", 2, 0)];
    network.connect("x", "y");
    network.run(3000);
    enter("late", 2);
    network.connect("y", "late");
    network.run(6000);
    expect([x.refused, x.me?.name, y.refused, y.table]).toEqual([null, "x", { rev: 1 }, null]);
  });

  test.each([
    [1, 2],
    [2, 1],
  ])(
    "まだ部屋に入っていないバージョン%iの人は、1人だけのバージョン%iの部屋に合わせる",
    (own, theirs) => {
      const { network, enter } = bareRooms();
      const [alone, newcomer] = [enter("alone", theirs, 0), enter("newcomer", own)];
      network.connect("alone", "newcomer");
      network.run(1000);
      expect([alone.refused, newcomer.refused]).toEqual([null, { rev: theirs }]);
    },
  );

  test("意味をなさない通信が混ざっても、試合は壊れない", () => {
    const match = onlineMatch(107, wifi, 3);
    const noise = (): void => {
      const from = match.players[match.network.now % 2 < 1 ? 1 : 2]!;
      const junk = new Uint8Array(1 + Math.floor(match.network.random() * 200)).map(() =>
        Math.floor(match.network.random() * 256),
      );
      if (match.network.random() < 0.5) junk[0] = 1;
      from.room.transport.sendLossy("a", junk);
      const lines = [
        "{",
        "null",
        "3",
        '{"k":"table"}',
        '{"k":"wish","id":"b","hops":0,"asked":[null,{"n":-1}]}',
        '{"k":"hello","id":7}',
        '{"k":"table","rev":1,"succession":{"roomOpenedAt":1,"roomId":1,"forgotten":0,"reigns":[{}]},"table":{}}',
      ];
      from.room.transport.sendReliable(
        "a",
        lines[Math.floor(match.network.random() * lines.length)]!,
      );
      match.network.at(match.network.now + 200, noise);
    };
    match.network.at(4000, noise);
    expect(match.network.run(400000, () => match.players.every((p) => p.endings.length))).toBe(
      true,
    );
    expect(new Set(match.players.map((p) => p.endings[0]!.hash)).size).toBe(1);
  });

  test("全員が切り上げを選ぶと試合が終わり、勝敗は付かず、次の試合ができる", () => {
    const match = onlineMatch(111, wifi, 3);
    const [a, b, c] = match.players;
    const wantStop = (p: Player, on: boolean): void =>
      p.request({ do: "stop", bout: p.room.table!.bout!.id, on });
    expect(match.network.run(60000, () => match.players.every((p) => p.steps > 600))).toBe(true);
    const first = a!.room.table!.bout!.id;
    wantStop(a!, true);
    wantStop(b!, true);
    match.network.run(match.network.now + 1000);
    expect(c!.room.table!.wantToStop.length).toBe(2);
    wantStop(b!, false);
    match.network.run(match.network.now + 1000);
    wantStop(c!, true);
    match.network.run(match.network.now + 1000);
    expect(a!.room.table!.bout!.id).toBe(first);
    wantStop(b!, true);
    match.network.run(match.network.now + 1000);
    for (const p of match.players) {
      expect(p.room.table!.bout).toBeNull();
      expect(p.room.bout).toBeNull();
      expect(p.room.table!.lastResult).toBeNull();
      expect(p.room.table!.members.every((m) => m.wins + m.losses === 0)).toBe(true);
      p.request({ do: "ready", ready: true });
    }
    finish(match);
    expectSameResult(match.players);
  });

  test("準備をした人がいれば、残りの人を待つのは60秒まで。だれかが動くと、そこから待ち直す", () => {
    const network = new Network(113, wifi);
    const players = ["a", "b", "c"].map(
      (id, i) =>
        new Player(network, id, { opensRoom: !i, getsReady: false, clockOffset: i * 5000 }),
    );
    for (const [i, p] of players.entries())
      for (const other of players.slice(i + 1))
        network.at(100, () => network.connect(p.id, other.id));
    const left = (after: number): number[] => {
      network.run(network.now + after);
      return players.map((p) => (p.room.table!.bout ? 0 : Math.round(p.room.msUntilReady / 1000)));
    };
    expect(left(100000)).toEqual([NaN, NaN, NaN]);
    players[1]!.request({ do: "ready", ready: true });
    expect(left(40000)).toEqual([20, 20, 20]);
    players[2]!.request({ do: "pick", hand: 0, pick: slot(9) });
    expect(left(40000)).toEqual([20, 20, 20]);
    expect(left(21000)).toEqual([0, 0, 0]);
    expect(players[2]!.room.table!.bout).toMatchObject({
      seats: [1, 3, 2, null],
      setup: { slots: [{}, { machine: 9 }, {}, {}] },
    });
  });

  test("座らずに入った人も、途中で席に着ける", () => {
    const match = onlineMatch(109, fibre, 2);
    const late = new Player(match.network, "z", { getsReady: false });
    match.players.push(late);
    for (const id of ["a", "b"]) match.network.at(1200, () => match.network.connect(id, "z"));
    match.network.at(2000, () => late.request({ do: "watch", hand: 0 }));
    match.network.at(2200, () => late.request({ do: "sit", seat: 3, hand: 0 }));
    finish(match);
    expectSameResult(match.players);
    expect(match.players.map(slotOf)).toEqual([0, 2, 3]);
  });
});
