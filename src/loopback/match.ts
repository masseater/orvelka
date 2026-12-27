import { expect } from "vite-plus/test";
import { CPU_PLAYS } from "#/net/index.ts";
import { Network, type Quality } from "./network.ts";
import { Player, recomputedHash, type Traits } from "./player.ts";

export const fibre: Quality = { delay: 10, jitter: 2, loss: 0.002, duplicated: 0 };
export const wifi: Quality = { delay: 20, jitter: 12, loss: 0.01, duplicated: 0.001 };
export const phone: Quality = {
  delay: 35,
  jitter: 25,
  loss: 0.02,
  duplicated: 0.001,
  burst: { every: 4000, last: 150, delay: 120 },
};
export const abroad: Quality = { delay: 90, jitter: 10, loss: 0.01, duplicated: 0 };
export const awful: Quality = {
  delay: 60,
  jitter: 40,
  loss: 0.1,
  duplicated: 0.01,
  burst: { every: 3000, last: 250, delay: 250 },
};

const BOUT_STARTS_AT_MS = 6000;

export interface OnlineMatch {
  network: Network;
  players: Player[];
  afterStart: (ms: number, run: () => void) => void;
  runTo: (msAfterStart: number) => void;
}

export function onlineMatch(
  seed: number,
  quality: Quality,
  n: number,
  traits: Traits = {},
): OnlineMatch {
  const network = new Network(seed, quality);
  const players = ["a", "b", "c", "d", "e", "f"].slice(0, n).map(
    (id, i) =>
      new Player(network, id, {
        opensRoom: i === 0,
        clockOffset: i * 5000 * (i % 2 ? 1 : -0.1),
        clockSpeed: 1 + (i - 1.5) * 4e-5,
        getsReady: false,
        ...traits,
      }),
  );
  for (const [i, a] of players.entries())
    for (const b of players.slice(i + 1))
      network.at(i * 300 + 100, () => network.connect(a.id, b.id));
  network.at(2500, () =>
    players.forEach(
      (p) =>
        p.room.table?.seats.some((seat) => seat.no === p.room.no) &&
        p.request({ do: "ready", ready: true }),
    ),
  );
  return {
    network,
    players,
    afterStart: (ms, run) => network.at(BOUT_STARTS_AT_MS + ms, run),
    runTo: (ms) => void network.run(BOUT_STARTS_AT_MS + ms),
  };
}

export function finish({ network, players }: OnlineMatch, who = players): void {
  const ended = network.run(400000, () => who.every((p) => p.dead || p.endings.length));
  expect(ended).toBe(true);
  network.run(network.now + 8000);
}

export function expectSameResult(players: Player[], mayRepair = false): void {
  const [first] = players;
  const firstBout = first!.bouts.at(-1)!;
  const ends = players.map((p) => p.endings.at(-1));
  const { hash, winner } = ends[0]!;
  expect(ends.map((e) => [e?.hash, e?.winner])).toEqual(players.map(() => [hash, winner]));
  expect(recomputedHash(firstBout)).toBe(hash);
  for (const { bouts, room } of players) {
    const bout = bouts.at(-1)!;
    if (bout !== firstBout) {
      expect(bout.decidedUntil).toBe(firstBout.decidedUntil);
      for (let slot = 0; slot < bout.decided.length; slot++) {
        const a = bout.decided[slot]!;
        const b = firstBout.decided[slot]!;
        for (let f = 0; f < bout.decidedUntil; f++) {
          if (a.at(f) !== b.at(f)) expect(a.at(f), `slot ${slot} frame ${f}`).toBe(b.at(f));
        }
      }
    }
    if (!mayRepair) expect(bout.repairs).toBe(0);
    expect(room.table!.lastResult).toMatchObject({ winner, hash, disputed: false });
    expect(room.table!.bout).toBeNull();
    expect([room.host, room.table!.revision, room.table!.members]).toEqual([
      first!.room.host,
      first!.room.table!.revision,
      first!.room.table!.members,
    ]);
  }
}

const countInputs = (
  p: Player,
  slot: number,
  counts: (pressed: number, decided: number) => boolean,
): number => {
  const bout = p.bouts.at(-1)!;
  let n = 0;
  for (let f = 0; f < bout.decidedUntil; f++)
    if (counts(bout.pressed[slot]!.at(f), bout.decided[slot]!.at(f))) n++;
  return n;
};

export const framesPlayedByCpu = (p: Player, slot: number): number =>
  countInputs(p, slot, (_, decided) => decided >= CPU_PLAYS);
export const slotOf = (p: Player): number => p.bouts.at(-1)!.plan.seats.indexOf(p.room.no);
export const lostInputs = (p: Player): number =>
  slotOf(p) < 0
    ? 0
    : countInputs(p, slotOf(p), (pressed, decided) => pressed >= 0 && pressed !== decided);

export function expectUnharmed(players: Player[], when?: string): void {
  expect(
    players.map((p) => ({ rewound: p.rewound, lostInputs: lostInputs(p) })),
    when,
  ).toEqual(players.map(() => ({ rewound: 0, lostInputs: 0 })));
}

export const followOneHost = (players: Player[]): boolean => {
  const [host, ...rivals] = players.filter((p) => p.room.isHost);
  return !!host && !rivals.length && players.every((p) => p.room.host === host.room.no);
};
