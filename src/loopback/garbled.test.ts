import { describe, expect, test } from "vite-plus/test";
import {
  ANY,
  Room,
  admit,
  applyRequest,
  callBoutWhenReady,
  closeBout,
  currentReign,
  firstSuccession,
  isSuccession,
  isTable,
  newTable,
  removeMember,
  succeededBy,
  type Request,
  type Table,
} from "#/net/index.ts";
import { NEUTRAL } from "#/sim/index.ts";
import { fibre } from "./match.ts";
import { Network } from "./network.ts";

type Place = readonly string[];

const REV = 1;
const HOST = 1;
const WRONG_VALUES = [undefined, null, true, "x", ANY, 0.5, 1e15, [], {}];
const COUNTED_OR_READ_AS_YES_OR_NO = [
  "lastResult.disputed",
  "loaded.*",
  "rule.duel",
  "rule.shuffle",
  "wantToStop.*",
];
const hands = [{ machine: 3, burst: 1 as const }];
const half = (): number => 0.5;

const placesIn = (v: unknown, at: Place = []): Place[] => [
  at,
  ...(v && typeof v === "object"
    ? Object.entries(v).flatMap(([key, x]) => placesIn(x, [...at, key]))
    : []),
];
const valueAt = (v: unknown, place: Place): unknown =>
  place.reduce((x, key) => (x as Record<string, unknown>)[key], v);
const kindOf = (v: unknown): string =>
  Array.isArray(v) ? "list" : v === null ? "nothing" : typeof v;
const isWrongInsteadOf = (was: unknown, v: unknown): boolean =>
  typeof v === "number" || kindOf(v) !== kindOf(was);
const asSent = (v: unknown): unknown => JSON.parse(JSON.stringify(v ?? null));

function garbledAt(v: unknown, place: Place): unknown[] {
  return WRONG_VALUES.filter((wrong) => isWrongInsteadOf(valueAt(v, place), wrong)).map((wrong) => {
    if (!place.length) return asSent(wrong);
    const copy = structuredClone(v);
    (valueAt(copy, place.slice(0, -1)) as Record<string, unknown>)[place.at(-1)!] = wrong;
    return asSent(copy);
  });
}

function acceptedInsteadOf(
  v: unknown,
  isAccepted: (v: unknown) => boolean,
): Record<string, unknown[]> {
  expect(isAccepted(v)).toBe(true);
  const accepted: Record<string, unknown[]> = {};
  for (const place of placesIn(v)) {
    const name = place.map((key) => (/^\d+$/.test(key) ? "*" : key)).join(".");
    const values = garbledAt(v, place)
      .filter(isAccepted)
      .map((x) => valueAt(x, place));
    if (values.length) accepted[name] = [...new Set(values)];
  }
  return accepted;
}

function callBout(t: Table): number {
  for (const m of t.members) applyRequest(t, m, { do: "ready", ready: true }, HOST);
  callBoutWhenReady(t, half);
  return t.bout!.id;
}

function tableInSecondBout(...ids: [string, ...string[]]): Table {
  const t = newTable(ids[0], ids[0], hands);
  for (const id of [...ids.slice(1), "gone"]) admit(t, id, id, hands);
  closeBout(t, { bout: callBout(t), winner: 0, hash: 5 }, half);
  removeMember(t, t.members.at(-1)!.no);
  const bout = callBout(t);
  for (const request of [
    { do: "loaded", bout },
    { do: "stop", bout, on: true },
    { do: "finish", result: { bout, winner: 1, hash: 9 }, reign: 1 },
  ] satisfies Request[])
    applyRequest(t, t.members[0]!, request, HOST);
  t.startsAt = 0;
  return t;
}

const succession = succeededBy(firstSuccession(HOST, 100, 7), {
  host: HOST,
  support: 3,
  nthBout: 1,
  fromFrame: 50,
});

const ROLES = ["まとめ役", "まとめ役に従う人", "まだ部屋に入っていない人"] as const;

function roomOf(role: (typeof ROLES)[number]) {
  const network = new Network(5, { ...fibre, loss: 0 });
  const opensRoom = role === "まとめ役";
  const room = new Room(network.transport("me"), {
    rev: REV,
    name: "me",
    hands,
    openAfterMs: opensRoom ? 0 : Number.POSITIVE_INFINITY,
    leadTime: () => 100,
    inputDelay: () => 2,
    now: () => network.now,
    wallClock: () => network.now,
    random: half,
  });
  const them = network.transport("them");
  them.listen({
    connected: () => undefined,
    disconnected: () => undefined,
    receiveLossy: () => undefined,
    receiveReliable: () => undefined,
  });
  network.connect("me", "them");
  const goOn = (ms: number): void => {
    for (const until = network.now + ms; network.now < until;) {
      network.run(network.now + 50);
      room.tick();
      if (room.boutIsRunning)
        room.advanceBout(Math.max(0, Math.ceil(room.bout!.frameAt(network.now))), () => NEUTRAL);
    }
  };
  const receive = (letter: unknown): void => {
    them.sendReliable("me", JSON.stringify(letter));
    goOn(50);
  };
  if (role === "まとめ役に従う人")
    receive({ k: "table", rev: REV, succession, table: tableInSecondBout("them", "me") });
  if (opensRoom) {
    const ask = (n: number, request: Request): void =>
      receive({ k: "wish", id: "them", hops: 0, asked: [{ n, request }] });
    receive({ k: "hello", id: "them", hops: 0, rev: REV, name: "them", hands });
    room.request({ do: "ready", ready: true });
    ask(1, { do: "ready", ready: true });
    room.reportLoaded(room.table!.bout!.id);
    ask(2, { do: "loaded", bout: room.table!.bout!.id });
    goOn(200);
  }
  return { room, receive, goOn };
}

function lettersTo(room: Room): unknown[] {
  const bout = room.table?.bout?.id ?? 1;
  const requests: Request[] = [
    { do: "loaded", bout },
    { do: "stop", bout, on: true },
    {
      do: "finish",
      result: { bout, winner: 1, hash: 9 },
      reign: room.succession ? currentReign(room.succession).id : 1,
    },
    { do: "ready", ready: false },
    { do: "watch", hand: 0 },
    { do: "sit", hand: 0, seat: 1 },
    { do: "pick", hand: 0, pick: { machine: 2, burst: 0 } },
    {
      do: "rule",
      rule: { stage: 1, duel: true, cpuLevel: 1, shuffle: true, cpuMachines: [1, 2, 3, 4] },
    },
  ];
  const stronger = succeededBy(room.succession ?? succession, {
    host: HOST,
    support: 1e6,
    nthBout: 1,
    fromFrame: 0,
  });
  const table = { ...tableInSecondBout("them", "me"), revision: 1000 };
  return [
    { k: "hello", id: "them", hops: 0, rev: REV, name: "them", hands },
    { k: "hello", id: "far", hops: 1, rev: REV, name: "far", hands },
    ...requests.map((request, i) => ({
      k: "wish",
      id: "them",
      hops: 0,
      asked: [{ n: 100 + i, request }],
    })),
    { k: "claim", id: "them", hops: 0, claim: stronger },
    { k: "full", id: "me" },
    { k: "full", id: "far" },
    { k: "table", rev: REV, succession, table },
    { k: "table", rev: REV, succession: stronger, table },
    { k: "bye" },
  ];
}

describe("化けて届いた手紙", () => {
  test("部屋の記録は、どこか1か所でも形が違えば受け取らない", () => {
    const accepted = acceptedInsteadOf(tableInSecondBout("a", "b"), isTable);
    for (const place of COUNTED_OR_READ_AS_YES_OR_NO) delete accepted[place];
    const nothing = [undefined, null];
    expect(accepted).toEqual({
      bout: nothing,
      "bout.seats.*": [null],
      "bout.setup.slots.*": [null],
      lastResult: nothing,
      "seats.*.no": [null],
      startsAt: [null, ANY, 0.5, 1e15],
      "rule.stage": [ANY],
      "rule.cpuMachines.*": [ANY],
    });
  });

  test("まとめ役の交代の記録は、どこか1か所でも形が違えば受け取らない", () => {
    expect(acceptedInsteadOf(succession, isSuccession)).toEqual({});
  });

  test("交代の番号が0になって届いた記録でも、部屋に入っていない人は止まらずに席を受け取る", () => {
    const { room, receive } = roomOf("まだ部屋に入っていない人");
    const reigns = succession.reigns.map((r) => ({ ...r, id: 0 }));
    const table = tableInSecondBout("them", "me");
    receive({ k: "table", rev: REV, succession: { ...succession, reigns }, table });
    expect(room.me?.id).toBe("me");
  });

  test.each(ROLES)(
    "%s は、どの手紙のどこが化けていても止まらず、部屋の記録は正しい形のまま残る",
    (role) => {
      const letters = lettersTo(roomOf(role).room);
      for (const [i, letter] of letters.entries())
        for (const place of placesIn(letter)) {
          const { room, receive, goOn } = roomOf(role);
          for (const wrong of garbledAt(letter, place)) receive(wrong);
          goOn(500);
          if (room.table) expect(isTable(room.table), `${i} ${place.join(".")}`).toBe(true);
        }
    },
  );
});
