import { MACHINES } from "#/tuning/index.ts";

export const HERO = "halyard";
const STORY = ["hook", "landing", "dodge", "chain", "comeback"] as const;
export const TOGETHER = { pair: "whalefall", rescue: "drydock" } as const;

const TOUR = ["drydock", "whalefall", "saltpan"] as const;
export const ROSTER: readonly { id: string; stage: string }[] = MACHINES.filter(
  (m) => m.id !== HERO,
)
  .toSorted((a, b) => b.cost - a.cost)
  .map(({ id }, i) => ({ id, stage: TOUR[i % TOUR.length]! }));

export interface Campaign {
  stage: string;
  hero: string | null;
  crew: readonly string[];
  matches: number;
  roles: readonly string[];
}

export const CAMPAIGNS: readonly Campaign[] = [
  {
    stage: "saltpan",
    hero: HERO,
    crew: ROSTER.map((r) => r.id),
    matches: 6000,
    roles: STORY,
  },
  ...TOUR.map((stage) => {
    const crew = ROSTER.filter((r) => r.stage === stage).map((r) => r.id);
    const joint = Object.entries(TOGETHER).flatMap(([role, at]) => (at === stage ? [role] : []));
    return { stage, hero: null, crew, matches: 400, roles: [...crew, ...joint] };
  }),
];

export const ROLES = CAMPAIGNS.flatMap((c) => c.roles);
