import type { Actor } from "#/motion/index.ts";
import { TEAM } from "#/render/index.ts";

const RIVAL: Record<
  string,
  { keep: number; wash: [number, number, number]; alt: [number, number, number] }
> = {
  halyard: { keep: 1, wash: [1, 1, 1], alt: [0.085, 0.1, 0.12] },
  cutwater: { keep: 0, wash: [0.25, 0.85, 1.2], alt: [1.1, 0.92, 0.6] },
  bollard: { keep: 0, wash: [0.75, 0.2, 0.13], alt: [1.3, 1.2, 1] },
  kedge: { keep: 0, wash: [2.1, 1.7, 1.05], alt: [0.3, 0.12, 0.08] },
  fresnel: { keep: 0, wash: [0.7, 2.6, 1.6], alt: [1, 0.9, 0.68] },
  semaphore: { keep: 0, wash: [0.35, 0.75, 0.9], alt: [0.85, 0.75, 0.5] },
  outrigger: { keep: 0, wash: [0.6, 0.8, 1.2], alt: [0.7, 0.62, 0.5] },
  davit: { keep: 0, wash: [2.3, 0.95, 0.25], alt: [0.55, 0.5, 0.42] },
};

export function dress(
  { rig: { uniforms, model } }: Actor,
  own: boolean,
  stage: string,
  twin = false,
): void {
  uniforms.side.value.set(TEAM[own ? 0 : 1].trim);
  uniforms.ink.value = own ? 0 : stage === "saltpan" ? 0.4 : 0.22;
  const rival = !own && twin ? RIVAL[model.id]! : null;
  uniforms.swap.value = rival ? 1 : 0;
  if (!rival) return;
  uniforms.keep.value = rival.keep;
  uniforms.wash.value.set(...rival.wash);
  uniforms.alt.value.set(...rival.alt);
}
