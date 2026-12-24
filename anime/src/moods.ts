import { HEAVENS } from "./sets/sky.ts";
import { hex, light } from "./shade.ts";
import type { Look } from "./stage.ts";

export interface Mood {
  sky: keyof typeof HEAVENS;
  sun: [number, number, number];
  key: number;
  amb: number;
  up: number;
  down: number;
  fog: [number, number, number, number];
  rim: [number, number, [number, number, number]];
  bounce: [number, number];
  look: Partial<Look>;
  snow?: number;
  snowCel?: number;
}

export const MOODS: Record<string, Mood> = {
  noon: { sky: "noon", sun: [0.55, 0.7, 0.45], key: 0xfffaea, amb: 0xb4c0ee, up: 0xa8c4f0, down: 0xb09c90, fog: [0xcfe4f2, 0.6, 16, 130], rim: [0xffffff, 0, [-0.6, 0.3, -0.7]], bounce: [0xe0b890, 0.18], look: { cast: 0x7a78ac, para1: [0xfff0c8, 0.1], paraDir: [0.6, 0.8, 0.0, -0.1], bloom: 0.45, diff: 0.24 } },
  fight: { sky: "noon", sun: [-0.5, 0.75, 0.35], key: 0xfffaea, amb: 0xa8b4ea, up: 0xa0c0f0, down: 0xb8a490, fog: [0xd8e6ee, 0.5, 30, 170], rim: [0xffffff, 0.35, [0.7, 0.3, -0.6]], bounce: [0xe0c8a0, 0.2], look: { cast: 0x7a78ac, bloom: 0.55, diff: 0.24, para1: [0xfff0c8, 0.08], paraDir: [-0.6, 0.8, 0.0, -0.1] } },
  dusk: { sky: "dusk", sun: [-0.72, 0.36, -0.42], key: 0xffd6a0, amb: 0xc0a0d2, up: 0xb8a0d8, down: 0xc89a80, fog: [0xf0b48c, 0.62, 36, 210], rim: [0xffd9a0, 0.75, [-0.7, 0.35, -0.5]], bounce: [0xff9a60, 0.3], look: { cast: 0x86689c, para1: [0xffa860, 0.2], paraDir: [-0.75, 0.7, -0.1, -0.1], para2: [0x9080c0, 0.16], bloom: 0.62, diff: 0.32 } },
  street: { sky: "dawn", sun: [0.6, 0.55, 0.5], key: 0xfff2d6, amb: 0xb0b4e4, up: 0xb0c4ea, down: 0xb8a494, fog: [0xf4ead8, 0.55, 14, 90], rim: [0xffffff, 0, [-0.6, 0.3, -0.7]], bounce: [0xe8c098, 0.2], look: { cast: 0x7c78a8, para1: [0xffe8b8, 0.16], paraDir: [0.6, 0.8, -0.05, -0.1], bloom: 0.5, diff: 0.28 } },
  evening: { sky: "dusk", sun: [-0.7, 0.32, 0.45], key: 0xffc98c, amb: 0xb898d0, up: 0xa890d0, down: 0xc08a78, fog: [0xf2b890, 0.6, 14, 90], rim: [0xffd9a0, 0.4, [-0.7, 0.2, -0.4]], bounce: [0xff9a60, 0.25], look: { cast: 0x7c6498, para1: [0xffa860, 0.2], paraDir: [-0.75, 0.6, -0.1, -0.1], para2: [0x7a70b8, 0.18], bloom: 0.6, diff: 0.32 } },
  garageDay: { sky: "dawn", sun: [0.24, 0.5, 0.83], key: 0xfff0d0, amb: 0xc4c4e6, up: 0xa0a6d0, down: 0xa8948c, fog: [0xffe8c8, 0.16, 12, 60], rim: [0xfff2d0, 0.55, [0.2, 0.3, 0.9]], bounce: [0xffe0b0, 0.2], look: { cast: 0x5c5a8c, para1: [0xfff0c8, 0.14], paraDir: [0.5, 0.6, -0.05, -0.1], bloom: 0.7, diff: 0.34, bgLine: 0.5 } },
  garageEve: { sky: "dusk", sun: [-0.45, 0.3, 0.84], key: 0xffc080, amb: 0xc8a8d2, up: 0xa08cc0, down: 0xa87c84, fog: [0xf6b888, 0.2, 10, 60], rim: [0xffd090, 0.7, [-0.4, 0.25, 0.86]], bounce: [0xff9a60, 0.3], look: { cast: 0x5e4c84, para1: [0xffa050, 0.2], paraDir: [-0.6, 0.5, -0.05, -0.1], bloom: 0.7, diff: 0.36, bgLine: 0.5 } },
  garageNight: { sky: "night", sun: [-0.35, 0.72, 0.6], key: 0xa0b4ee, amb: 0x7880c8, up: 0x4a5698, down: 0x443f70, fog: [0x26305c, 0.2, 10, 60], rim: [0xffd8a0, 0.5, [0.5, 0.6, 0.2]], bounce: [0xffb070, 0.1], look: { cast: 0x4a4a84, para1: [0x6a80d8, 0.1], paraDir: [-0.6, 0.6, -0.05, -0.1], bloom: 0.8, diff: 0.36, bgLine: 0.5, contrast: 0.2 } },
  cabin: { sky: "dusk", sun: [0.14, 0.2, 0.97], key: 0xfff0cc, amb: 0xdcb4b8, up: 0xc49cab, down: 0xa07a84, fog: [0xffe8c8, 0, 10, 40], rim: [0xffe0b0, 0.3, [0, 0.8, -0.5]], bounce: [0xffa060, 0.1], look: { cast: 0x6a4a78, bloom: 0.6, diff: 0.36, bgLine: 0.5, near: 3, kuwa: 3, para1: [0xffd090, 0.1], paraDir: [0, 1, -0.1, -0.1] } },
  cabinCold: { sky: "snow", sun: [0.16, 0.24, 0.96], key: 0x9ab0ea, amb: 0x7a84c8, up: 0x5a68a8, down: 0x484a80, fog: [0x26305c, 0, 10, 40], rim: [0xbcd0ff, 0.3, [0, 0.8, -0.5]], bounce: [0x6080c0, 0.1], look: { cast: 0x3c4484, bloom: 0.5, diff: 0.3, bgLine: 0.5, near: 3, kuwa: 3, sat: 0.82, contrast: 0.2 } },
  room: { sky: "night", sun: [-0.2, 0.7, 0.5], key: 0x8a9ae0, amb: 0x8088cc, up: 0x5a66b0, down: 0x4a4a80, fog: [0x202848, 0, 10, 40], rim: [0xb8d0ff, 0.6, [0.1, 0.5, -0.9]], bounce: [0x6080c0, 0.1], look: { cast: 0x4a4a90, bloom: 0.6, diff: 0.36, bgLine: 0.55, near: 3, kuwa: 3.2 } },
  rain: { sky: "rain", sun: [0.3, 0.85, 0.4], key: 0xdde4ea, amb: 0xa4aeca, up: 0x98a8c0, down: 0x7c8090, fog: [0x9aa6b0, 0.85, 20, 120], rim: [0xf0f6ff, 0.5, [0, 0.9, -0.3]], bounce: [0x8090a0, 0.1], look: { cast: 0x7c82a0, sat: 0.78, bloom: 0.4, diff: 0.3 } },
  autumn: { sky: "autumn", sun: [0.62, 0.5, 0.42], key: 0xffeec8, amb: 0xb4a8d8, up: 0xa8bce0, down: 0xb8987c, fog: [0xf2e2c8, 0.6, 26, 170], rim: [0xfff0d0, 0.3, [-0.6, 0.3, -0.7]], bounce: [0xe8b070, 0.2], look: { cast: 0x84709c, para1: [0xffd9a0, 0.14], paraDir: [0.6, 0.8, -0.05, -0.1], bloom: 0.5, diff: 0.3 } },
  nightGame: { sky: "night", sun: [0.45, 0.82, 0.35], key: 0xf0f2ff, amb: 0x8a94d8, up: 0x5a68b0, down: 0x5a5c88, fog: [0x2a3464, 0.75, 34, 190], rim: [0xe0e8ff, 0.7, [-0.6, 0.6, -0.5]], bounce: [0x8090c0, 0.14], look: { cast: 0x4c5494, bloom: 0.8, diff: 0.3, contrast: 0.2 } },
  snow: { sky: "snow", sun: [0.45, 0.8, 0.4], key: 0xeef2ff, amb: 0x8c98dc, up: 0x5a6ab0, down: 0x7080b8, fog: [0x3c4a7c, 0.86, 26, 170], rim: [0xdfe8ff, 0.8, [-0.62, 0.55, -0.55]], bounce: [0x9ab0f0, 0.3], look: { cast: 0x5668b0, para1: [0x8fb0ff, 0.12], paraDir: [-0.6, 0.8, -0.05, -0.1], para2: [0x5060a8, 0.22], bloom: 0.8, diff: 0.32, contrast: 0.22, sat: 1.0 }, snow: 0.85, snowCel: 0.25 },
  hush: { sky: "snow", sun: [0.3, 0.7, 0.62], key: 0xe4eaff, amb: 0x949fe0, up: 0x5868b4, down: 0x5a68a8, fog: [0x36447a, 0.7, 30, 200], rim: [0xe8eeff, 0.9, [-0.5, 0.6, -0.6]], bounce: [0x9ab0f0, 0.2], look: { cast: 0x4c5aa4, para1: [0x9ab8ff, 0.1], paraDir: [-0.5, 0.8, -0.05, -0.1], bloom: 0.9, diff: 0.4, contrast: 0.12 }, snow: 0.85, snowCel: 0.4 },
};

export function setMood(m: Mood): void {
  light.uSun.value.set(...m.sun).normalize();
  light.uKey.value.copy(hex(m.key));
  light.uAmb.value.copy(hex(m.amb));
  light.uSky.value.copy(hex(m.up));
  light.uGround.value.copy(hex(m.down));
  const f = hex(m.fog[0]);
  light.uFog.value.set(f.x, f.y, f.z, m.fog[1]);
  light.uFogRange.value.set(m.fog[2], m.fog[3]);
  const r = hex(m.rim[0]);
  light.uRim.value.set(r.x, r.y, r.z, m.rim[1]);
  light.uRimDir.value.set(...m.rim[2]).normalize();
  const b = hex(m.bounce[0]);
  light.uBounce.value.set(b.x, b.y, b.z, m.bounce[1]);
  light.uSnow.value = m.snow ?? 0;
  light.uSnowCel.value = m.snowCel ?? 0;
}
