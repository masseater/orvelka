import { SHOWCASES } from "./showcase.ts";

export const HERO = "halyard";
const STRIKER = "fid";
const RARE = { id: "harpoon", stage: "whalefall" } as const;
const STORY = ["hook", "landing", "dodge", "chain", "comeback"] as const;
export const TOGETHER = { pair: "saltpan", rescue: "drydock" } as const;

const TOUR = ["drydock", "whalefall", "saltpan"] as const;

export interface Campaign {
  stage: string;
  hero: string | null;
  crew: readonly string[];
  matches: number;
  roles: readonly string[];
}

const EVERYONE = SHOWCASES.map((s) => s.id);

export const CAMPAIGNS: readonly Campaign[] = [
  { stage: "drydock", hero: STRIKER, crew: EVERYONE, matches: 600, roles: ["strike"] },
  { stage: "saltpan", hero: HERO, crew: EVERYONE, matches: 6000, roles: STORY },
  { stage: RARE.stage, hero: RARE.id, crew: EVERYONE, matches: 1500, roles: [RARE.id] },
  ...TOUR.map((stage) => {
    const crew = SHOWCASES.filter((s) => s.stage === stage).map((s) => s.id);
    const solo = crew.filter((id) => id !== RARE.id);
    const joint = Object.entries(TOGETHER).flatMap(([role, at]) => (at === stage ? [role] : []));
    return { stage, hero: null, crew, matches: 800, roles: [...solo, ...joint] };
  }),
];

export const ROLES = CAMPAIGNS.flatMap((c) => c.roles);
