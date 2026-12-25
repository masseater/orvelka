export function flagsOf(args: readonly string[]): Map<string, string> {
  return new Map(
    args
      .filter((a) => a.startsWith("--"))
      .map((a) => {
        const [key, value] = a.slice(2).split(/=(.*)/s);
        return [key!, value ?? "1"] as const;
      }),
  );
}
