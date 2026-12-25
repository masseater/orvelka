import { nextRandom } from "#/math.ts";
import { share } from "#/pool.ts";
import type { MatchSetup } from "#/sim/index.ts";
import { BURSTS, MACHINES, STAGES, machineIndex, type BurstId } from "#/tuning/index.ts";
import { CAMPAIGNS, type Campaign } from "./campaigns.ts";
import { Footage } from "./footage.ts";
import { JUDGES, debut, type Moment } from "./judges.ts";
import type { Take } from "./take.ts";

const BATCH = 10;
const SPARES = 6;

export interface Find extends Take {
  role: string;
  score: number;
}

interface Errand {
  campaign: Campaign;
  roles: readonly string[];
  from: number;
  matches: number;
}

function draw({ stage, hero, crew }: Campaign, lot: { seed: number }): MatchSetup {
  const roll = (n: number): number => Math.floor(nextRandom(lot) * n);
  const deck = crew.filter((id) => id !== hero);
  const pick = (): string => deck.splice(roll(deck.length), 1)[0]!;
  return {
    stage: STAGES.findIndex((s) => s.id === stage),
    slots: [hero ?? pick(), pick(), pick(), pick()].map((id) => ({
      machine: machineIndex(id),
      burst: roll(BURSTS.length) as BurstId,
    })),
    seed: roll(1e6),
  };
}

const best = (finds: readonly Find[], many: number): Find[] =>
  [...new Set(finds.map((f) => f.role))].flatMap((role) =>
    finds
      .filter((f) => f.role === role)
      .sort((a, b) => b.score - a.score)
      .slice(0, many),
  );

function watch(setup: MatchSetup, roles: readonly string[]): Find[] {
  const f = new Footage(setup);
  const slots = setup.slots.map((s): Take["slots"][number] => [MACHINES[s!.machine]!.id, s!.burst]);
  return roles.flatMap((role) => {
    const judge = JUDGES[role];
    const seat = judge ? 0 : slots.findIndex(([id]) => id === role);
    const top =
      seat < 0
        ? null
        : (judge ?? debut)(f, seat).reduce<Moment>((a, b) => (b.score > a.score ? b : a), {
            at: 0,
            score: 0,
          });
    return top?.at
      ? [
          {
            role,
            score: top.score,
            slots,
            stage: STAGES[setup.stage]!.id,
            seed: setup.seed,
            hash: f.hash,
            frames: f.frames,
            seat,
            at: top.at,
            ...(top.since ? { since: top.since } : {}),
          },
        ]
      : [];
  });
}

export function survey({ campaign, roles, from, matches }: Errand): Find[] {
  const lot = { seed: from };
  return best(
    Array.from({ length: matches }, () => watch(draw(campaign, lot), roles)).flat(),
    SPARES,
  );
}

export async function scout(wanted: readonly string[]): Promise<Find[]> {
  const errands = CAMPAIGNS.flatMap((campaign, c) => {
    const roles = campaign.roles.filter((role) => wanted.includes(role));
    const matches = Math.ceil(campaign.matches / BATCH);
    return roles.length
      ? Array.from({ length: matches }, (_, i) => ({
          campaign,
          roles,
          from: c * 1e6 + i,
          matches: BATCH,
        }))
      : [];
  });
  return best((await share(import.meta.url, survey, errands)).flat(), SPARES);
}
