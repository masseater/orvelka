import type { MatchConfig } from "#/sortie/index.ts";
import { BOT } from "#/words.ts";

export interface Billed {
  slot: number;
  machine: number;
  burst: number;
  chip: string;
  user: string;
}

export function billing(cfg: MatchConfig): readonly [readonly Billed[], readonly Billed[]] {
  const users = cfg.names ?? cfg.replay?.names ?? {};
  const seat = cfg.humans[0]?.slot ?? cfg.replay?.seat ?? 0;
  const hands = cfg.humans.length ? cfg.humans.map((h) => h.slot) : cfg.replay ? [seat] : [];
  const all = cfg.setup.slots.flatMap((s, slot): Billed[] => {
    if (!s) return [];
    const hand = hands.indexOf(slot);
    const user = users[slot] === BOT ? "" : (users[slot] ?? "");
    const chip = hand >= 0 ? `${hand + 1}P` : user ? "" : BOT;
    return [{ slot, machine: s.machine, burst: s.burst, user, chip }];
  });
  const ours = (o: Billed): boolean => o.slot >> 1 === seat >> 1;
  const later = (o: Billed): number => (o.slot === seat ? 0 : 1);
  return [all.filter(ours).toSorted((a, b) => later(a) - later(b)), all.filter((o) => !ours(o))];
}
