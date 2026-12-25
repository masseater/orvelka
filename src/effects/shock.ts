import { Vector3 } from "three/webgpu";
import type { V } from "#/render/index.ts";
import { groundAt } from "#/sim/index.ts";
import type { Stage } from "#/tuning/index.ts";
import { GLOW } from "./glows.ts";
import { BEHIND, type Kit } from "./kit.ts";

export interface Charge {
  tone: V;
  hard: boolean;
  k: number;
  t: number;
}

const LIVES = 3;
const JOINTS = 15;
const COARSE = 4;
const WHITE: V = [6.5, 6.2, 7];

const noise =
  (seed: number): ((n: number) => number) =>
  (n) => {
    const v = Math.sin(seed * 12.9898 + n * 78.233) * 43758.5453;
    return v - Math.floor(v);
  };

export function shock(
  kit: Kit,
  stage: Stage,
  limbs: readonly Vector3[],
  heart: Vector3,
  seed: number,
  { tone, hard, k, t }: Charge,
): void {
  const roll = noise(Math.floor(t / LIVES) + seed * 0.29);
  const fade = (hard ? 1 : 0.6 + 0.4 * k) * (1 - 0.28 * (t % LIVES));
  const arc = (p: Vector3, q: Vector3, swell: number, n: number, wide: number): void => {
    const out = p.clone().add(q).multiplyScalar(0.5).sub(heart);
    out.y *= 0.5;
    out.normalize().multiplyScalar(swell);
    const jut = (i: number, axis: number): number => {
      const u = i / COARSE;
      const [a, b] = [
        roll(n * 37 + Math.floor(u) * 3 + axis),
        roll(n * 37 + (Math.floor(u) + 1) * 3 + axis),
      ];
      return (a + (b - a) * (u % 1) - 0.5) * 3 + (roll(n * 53 + i * 3 + axis) - 0.5) * 0.9;
    };
    const pts = Array.from({ length: JOINTS }, (_, i) => {
      const u = i / (JOINTS - 1);
      const arch = Math.sin(u * Math.PI);
      const free = Math.min(1, arch * 2);
      return {
        x: p.x + (q.x - p.x) * u + out.x * arch + jut(i, 0) * free,
        y: p.y + (q.y - p.y) * u + out.y * arch + jut(i, 1) * free,
        z: p.z + (q.z - p.z) * u + out.z * arch + jut(i, 2) * free,
      };
    });
    kit.trails.add(
      pts,
      (u) => wide * (0.5 + 0.5 * Math.sin(u * Math.PI)),
      tone,
      () => 0.85 * fade,
    );
    kit.trails.add(
      pts,
      (u) => wide * 0.34 * (0.5 + 0.5 * Math.sin(u * Math.PI)),
      WHITE,
      () => fade,
    );
  };
  const n = Math.round(hard ? 5 + 4 * k : 3 + 5 * k);
  for (let i = 0; i < n; i++) {
    const [p, q] = [
      limbs[Math.floor(roll(i) * limbs.length)]!,
      limbs[Math.floor(roll(i + 40) * limbs.length)]!,
    ];
    if (p.distanceTo(q) > 3.5)
      arc(
        p,
        q,
        (hard ? 2.8 : 2) + 2.4 * roll(i + 80) * (0.4 + k),
        i + 1,
        (hard ? 0.42 : 0.36) * (0.7 + 0.6 * roll(i + 120)),
      );
  }
  if (!hard) return;
  for (let i = 0; i < 3; i++) {
    const a = roll(i + 160) * Math.PI * 2;
    const far = 5 + 5 * roll(i + 170);
    const [x, z] = [heart.x + Math.cos(a) * far, heart.z + Math.sin(a) * far];
    const y = groundAt(stage, x, z, heart.y + 4);
    if (heart.y - y < 16)
      arc(
        limbs[Math.floor(roll(i + 180) * limbs.length)]!,
        new Vector3(x, y + 0.3, z),
        1.2,
        i + 20,
        0.34,
      );
  }
}

export function crackle(
  kit: Kit,
  limbs: readonly Vector3[],
  heart: V,
  floor: number,
  { tone, hard, k, t }: Charge,
): void {
  const dim = (by: number): V => [tone[0] * by, tone[1] * by, tone[2] * by];
  if (t % 4 === 0)
    kit.glows.add(GLOW.orb, {
      at: heart,
      size: (hard ? 13 : 10) * (0.7 + 0.5 * k),
      color: tone,
      alpha: 0.2 + 0.4 * k,
      life: 6,
      hold: 0.45,
      front: -BEHIND,
    });
  const p = limbs[t % limbs.length]!;
  if (k > 0.5 && t % 2 === 0)
    kit.sparks([p.x, p.y, p.z], hard ? 4 : 2, 1.5, { color: dim(4), life: 18, size: 0.16, floor });
  if (t % 3 === 0) kit.lamps.flash(heart, dim(1 / 2.6), (hard ? 620 : 380) * (0.3 + k), 3);
}
