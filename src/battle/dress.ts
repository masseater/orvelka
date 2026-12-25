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
  fid: { keep: 0, wash: [0.42, 0.36, 0.4], alt: [0.8, 0.5, 0.12] },
  sextant: { keep: 0, wash: [0.5, 0.8, 1.1], alt: [0.5, 0.42, 0.3] },
  harpoon: { keep: 0, wash: [0.7, 2.4, 2.2], alt: [0.14, 0.17, 0.22] },
  fender: { keep: 0, wash: [0.25, 0.7, 2.6], alt: [0.75, 0.7, 0.6] },
  foghorn: { keep: 0, wash: [2.4, 1.3, 0.55], alt: [1.3, 0.9, 0.5] },
  limpet: { keep: 0, wash: [1.5, 0.9, 1.7], alt: [0.2, 0.16, 0.2] },
  semaphore: { keep: 0, wash: [0.35, 0.75, 0.9], alt: [0.85, 0.75, 0.5] },
  ballast: { keep: 0, wash: [1.7, 0.75, 0.2], alt: [0.28, 0.26, 0.32] },
  skipjack: { keep: 0, wash: [1.5, 0.7, 0.5], alt: [0.14, 0.2, 0.3] },
  outrigger: { keep: 0, wash: [0.6, 0.8, 1.2], alt: [0.7, 0.62, 0.5] },
  capstan: { keep: 0, wash: [0.3, 0.95, 0.4], alt: [6, 5.6, 4.6] },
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
