import type { Blueprint } from "./blueprint.ts";

const drawn = new Map<string, Blueprint>();
export async function blueprintOf(id: string): Promise<Blueprint> {
  const b =
    drawn.get(id) ?? ((await import(`./mech/${id}.ts`)) as { default: () => Blueprint }).default();
  drawn.set(id, b);
  return b;
}
