export type RefusingSide = "own" | "far";

function refusesDirect(sdp: string): boolean {
  const outsidePorts = new Map<string, Set<string>>();
  for (const line of sdp.split("\n").filter((l) => l.startsWith("a=candidate:"))) {
    const [socket, , protocol, , address, port, , kind] = line.trim().split(" ") as [
      string,
      ...string[],
    ];
    if (kind !== "srflx" || protocol?.toLowerCase() !== "udp") continue;
    outsidePorts.set(socket, (outsidePorts.get(socket) ?? new Set()).add(`${address} ${port}`));
  }
  const udpNeverGetsOut = !outsidePorts.size;
  const portChangesByDestination = [...outsidePorts.values()].some((ports) => ports.size > 1);
  return udpNeverGetsOut || portChangesByDestination;
}

export const refusingSide = (own: string, far: string): RefusingSide | null =>
  refusesDirect(own) ? "own" : refusesDirect(far) ? "far" : null;
