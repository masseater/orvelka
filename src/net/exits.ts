export type Side = "own" | "far";

function shut(sdp: string): boolean {
  const ways = new Map<string, Set<string>>();
  for (const line of sdp.split("\n").filter((l) => l.startsWith("a=candidate:"))) {
    const [base, , protocol, , address, port, , kind] = line.trim().split(" ") as [string, ...string[]];
    if (kind === "srflx" && protocol?.toLowerCase() === "udp") ways.set(base, (ways.get(base) ?? new Set()).add(`${address} ${port}`));
  }
  return !ways.size || [...ways.values()].some((w) => w.size > 1);
}

export const blame = (own: string, far: string): Side | null => (shut(own) ? "own" : shut(far) ? "far" : null);
