import { MAT } from "#/mech/index.ts";
import type { V3 } from "#/vec.ts";
import { words } from "#/words.ts";
import type { Board } from "./board.ts";

const RAD = Math.PI / 180;

export interface Spot {
  x: number;
  z: number;
  yaw: number;
}

export interface Camp extends Spot {
  side: 1 | -1;
}

export interface Sight {
  eye: V3;
  look: V3;
  fov: number;
}

export interface StageSet extends Board {
  from: Sight;
  to: Sight;
  camps: readonly [Camp, Camp];
  ring: Spot;
}

const ring = (x: number, z: number, yaw: number): Spot => ({ x, z, yaw: yaw * RAD });
const camp = (x: number, z: number, yaw: number, side: 1 | -1): Camp => ({
  x,
  z,
  yaw: yaw * RAD,
  side,
});

export const SETS: Record<string, StageSet> = {
  saltpan: {
    word: words("シオノハラ", "SALTPAN"),
    plate: { tall: 22, deep: 1.6, face: MAT.mark, side: MAT.frame },
    mount: "wall",
    at: [197, 17, -88],
    yaw: -90 * RAD,
    from: { eye: [126, 2.6, -112], look: [196, 22, -70], fov: 66 },
    to: { eye: [98, 3.4, -94], look: [198, 11.5, -98], fov: 63 },
    camps: [camp(96, 164, -84, 1), camp(88, -172, -76, -1)],
    ring: ring(90, 130, 0),
  },
  drydock: {
    word: words("カラノセンキョ", "DRYDOCK"),
    plate: { tall: 20, deep: 3, face: MAT.trim, side: MAT.frame, back: MAT.frame },
    mount: "hang",
    at: [0, 35.6, 0],
    yaw: -11.6 * RAD,
    from: { eye: [-10, 4, 44], look: [-26, 41, 0], fov: 68 },
    to: { eye: [6, 5, 134], look: [0, 42, 0], fov: 47 },
    camps: [camp(4, 148, 30, 1), camp(-60, -168, 64, -1)],
    ring: ring(8, 196, 0),
  },
  whalefall: {
    word: words("クジラノオカ", "WHALEFALL"),
    plate: { tall: 20, deep: 3, face: MAT.heat, side: MAT.frame, back: MAT.frame },
    mount: "legs",
    at: [0, 17, -78],
    yaw: Math.PI,
    from: { eye: [-58, 13, -122], look: [-14, 32, -76], fov: 62 },
    to: { eye: [34, 15, -194], look: [2, 33, -70], fov: 47 },
    camps: [camp(4, -132, 180, 1), camp(-152, -74, -138, -1)],
    ring: ring(-240, 0, -90),
  },
  grid: {
    word: words("テストアリーナ", "TEST ARENA"),
    plate: { tall: 20, deep: 3, face: MAT.trim, side: MAT.frame, back: MAT.frame },
    mount: "legs",
    at: [0, 0, -120],
    yaw: 0,
    from: { eye: [-42, 12, -168], look: [0, 20, -120], fov: 60 },
    to: { eye: [28, 14, -220], look: [0, 20, -120], fov: 47 },
    camps: [camp(0, 140, 0, 1), camp(0, -140, 0, -1)],
    ring: ring(0, 160, 0),
  },
};
