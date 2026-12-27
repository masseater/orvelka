import { followOneHost, lostInputs, onlineMatch, wifi, type OnlineMatch } from "./match.ts";
import type { Quality } from "./network.ts";
import type { Player } from "./player.ts";

export type Trouble = (match: OnlineMatch, who: Player) => void;

export const vanishes: Trouble = ({ network }, who) => {
  who.dead = true;
  network.vanish(who.id);
};

export const leaves: Trouble = (_, who) => {
  who.dead = true;
  who.room.leave();
};

export const freezes =
  (ms: number, onWakeFirst: "読む" | "描く"): Trouble =>
  ({ network }, who) => {
    who.frozenUntil = Math.floor((network.now + ms) / 2) * 2 + Number(onWakeFirst === "読む");
  };

export const losesLine =
  (ms: number, way: "声" | "耳" | "両方" = "両方"): Trouble =>
  ({ network, players }, who) => {
    const until = network.now + ms;
    network.cutFromSite(who.id, until);
    for (const p of players)
      if (p !== who) {
        if (way !== "耳") network.block(who.id, p.id, until);
        if (way !== "声") network.block(p.id, who.id, until);
      }
  };

export const reloads =
  (ms: number): Trouble =>
  ({ network, players }, who) => {
    network.vanish(who.id);
    who.frozenUntil = network.now + ms;
    network.at(network.now + ms, () => {
      who.reload();
      for (const p of players) if (p !== who) network.connect(p.id, who.id);
    });
  };

interface Damage {
  rewound: number;
  lostInputs: number;
  united: boolean;
}

function damageToOthers({ players }: OnlineMatch, struck: readonly (Player | undefined)[]): Damage {
  const others = players.filter((p) => !struck.includes(p));
  return {
    rewound: Math.max(...others.map((p) => p.rewound)),
    lostInputs: Math.max(...others.map(lostInputs)),
    united: followOneHost(players.filter((p) => !p.dead)),
  };
}

export interface ReturnScene {
  seed: number;
  n: number;
  hostWasReplaced: boolean;
  gap: number;
  trouble: Trouble;
  siteUnreachable?: boolean;
}

export function hostFailsAroundReturn({
  seed,
  n,
  hostWasReplaced,
  gap,
  trouble,
  siteUnreachable = false,
}: ReturnScene): Damage {
  const cutAt = 9000;
  const cutFor = 10000;
  const match = onlineMatch(seed, wifi, n);
  const { network, players, afterStart } = match;
  network.siteUnreachable = siteUnreachable;
  const returning = players[hostWasReplaced ? 0 : 1]!;
  let host: Player | undefined;
  if (hostWasReplaced) afterStart(3000, () => network.isolate(returning.id, network.now + 2500));
  afterStart(cutAt, () => network.isolate(returning.id, network.now + cutFor));
  afterStart(cutAt + cutFor + gap, () => {
    host = players.find((p) => p.room.isHost && p !== returning)!;
    trouble(match, host);
  });
  match.runTo(cutAt + cutFor + 9000);
  return damageToOthers(match, [returning, host]);
}

export const HEIR_RETURNS: Record<
  string,
  (gap: number) => { startsBefore: number; trouble: Trouble }
> = {
  固まっていた画面が動き出す: (gap) => ({
    startsBefore: 3000,
    trouble: freezes(3000 + gap, "読む"),
  }),
  "眠っていた PC が起きる": (gap) => ({
    startsBefore: 3000,
    trouble: (_, who) => who.sleep(3000 + gap),
  }),
  読み直していたページが戻る: (gap) => ({ startsBefore: 3000, trouble: reloads(3000 + gap) }),
  切れていた回線が戻る: (gap) => ({ startsBefore: 4000, trouble: losesLine(4000 + gap) }),
  回線も切れる: (gap) => ({ startsBefore: -gap, trouble: losesLine(4000) }),
};

export interface HeirScene {
  seed: number;
  quality: Quality;
  n: number;
  hostFails: Trouble;
  nthInLine: number;
  heir: { startsBefore: number; trouble: Trouble };
}

export function hostFailsWhileHeirReturns({
  seed,
  quality,
  n,
  hostFails,
  nthInLine,
  heir,
}: HeirScene): Damage & { hostsAtOnce: number } {
  const hostFailsAt = 9000;
  const match = onlineMatch(seed, quality, n);
  const { network, players, afterStart } = match;
  network.run(5000);
  const line = [...players].sort((a, b) => a.room.no - b.room.no);
  const [host, struck] = [line[0]!, line[nthInLine]!];
  let hostsAtOnce = 0;
  const countHosts = (): void => {
    hostsAtOnce = Math.max(hostsAtOnce, line.filter((p) => p !== host && p.room.isHost).length);
    network.at(network.now + 10, countHosts);
  };
  afterStart(hostFailsAt - heir.startsBefore, () => heir.trouble(match, struck));
  afterStart(hostFailsAt, () => {
    hostFails(match, host);
    countHosts();
  });
  match.runTo(hostFailsAt + 10000);
  return { hostsAtOnce, ...damageToOthers(match, [host, struck]) };
}

export const sides = [
  ["参加した側", 1],
  ["部屋を作った側", 0],
] as const;

export const byRoomNumber = (a: Player, b: Player): number => a.room.no - b.room.no;

export const UNHARMED = { rewound: 0, lostInputs: 0, united: true };

export function cutHomeFromOutside(match: OnlineMatch, inside: Player[], last: number): void {
  const until = match.network.now + last;
  for (const p of inside) {
    match.network.cutFromSite(p.id, until);
    for (const other of match.players)
      if (!inside.includes(other)) match.network.cut(p.id, other.id, until);
  }
}
