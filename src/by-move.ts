export const byMove = <Machine, T>(
  machines: Readonly<Record<string, Machine>>,
  of: (machine: Machine) => Readonly<Record<string, T>> | undefined,
): Readonly<Record<string, T>> =>
  Object.fromEntries(
    Object.entries(machines).flatMap(([id, machine]) =>
      Object.entries(of(machine) ?? {}).map(([move, value]) => [`${id}.${move}`, value]),
    ),
  );
