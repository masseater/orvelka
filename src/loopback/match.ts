import { Network, type Quality } from "./network.ts";
import { Player, type Traits } from "./player.ts";

export const wifi: Quality = { delay: 20, jitter: 12, loss: 0.01, duplicated: 0.001 };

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

export const slotOf = (p: Player): number => p.bouts.at(-1)!.plan.seats.indexOf(p.room.no);
export const lostInputs = (p: Player): number =>
  slotOf(p) < 0
    ? 0
    : countInputs(p, slotOf(p), (pressed, decided) => pressed >= 0 && pressed !== decided);

export const followOneHost = (players: Player[]): boolean => {
  const [host, ...rivals] = players.filter((p) => p.room.isHost);
  return !!host && !rivals.length && players.every((p) => p.room.host === host.room.no);
};
