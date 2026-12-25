export const AIM_KEYS = ["at", "from", "away", "yaw", "pitch", "nose", "over", "place"] as const;
export const VOLLEY_KEYS = ["n", "gap", "ways", "fan", "row", "twin", "swap", "step", "each", "last"] as const;
export const BULLET_KEYS = ["look", "kind", "dmg", "corr", "down", "hit", "speed", "home", "radius", "life", "blast", "flinch", "every", "pierce", "delay", "shots", "hp", "relay", "seek", "around", "park", "crawl", "grow", "bend", "mirror", "hops", "hop", "soar", "renew", "slow", "lure", "unblockable", "run", "tall", "cling", "until", "rope", "wary", "phases"] as const;
export type AimKey = (typeof AIM_KEYS)[number];
export type VolleyKey = (typeof VOLLEY_KEYS)[number];
export type BulletKey = (typeof BULLET_KEYS)[number];
