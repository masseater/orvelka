import * as THREE from "three";
import { APART, I, LAP, P, breathe, tremble, walk } from "../acting.ts";
import type { Reel } from "../film.ts";
import { type V3, blend, ease, hand, jolt, keys, lerp, mix3, on, ramp, wave } from "../kit.ts";
import { dur, talk } from "../lines.ts";
import { stick } from "../props.ts";
import type { Reach } from "../doll.ts";
import { over } from "../rig.ts";
import type { World } from "../world.ts";
import { dial, eyesOf, pad, paperAd, porthole, upright, v } from "./common.ts";

const HOME: V3 = [-2.2, 0, -2.6];
const sitting = over(P.sit!, { at: HOME, yaw: 20 });

export function carry(w: World): void {
  stick(pad(w), w.ina.doll.bones.chest!, [0.092, -0.118, 0.172], [1.678, 0.303, -0.558], 0.82);
}
export const hug: { handL: Reach } = { handL: { at: [0.282, -0.111, 0.108], hint: [1, -0.2, 0.17], turn: [-42.9, -111.2, -47.2], on: "chest" } };
const DOWN: Reach = { at: [-0.25, -0.3, 0.09], hint: [-1, -0.2, -0.7], turn: [0, 50, 0], on: "chest" }, READ: Reach = { at: [-0.166, -0.047, 0.081], hint: [-1, -1.233, -0.489], turn: [-0.9, 135.7, 25.8], on: "chest" };
const raise = (k: number, low = DOWN, high = READ): Reach => ({ at: mix3(low.at!, high.at!, k), hint: mix3(low.hint!, high.hint!, k), turn: mix3(low.turn!, high.turn!, k), on: "chest" });

export const part3: Reel = (w) => {
  const { hero, fx, stage } = w;
  const i1 = dur("I01"), s1 = dur("S01"), i2 = dur("I02"), s2 = dur("S02"), i0 = dur("I00");
  const day = (): void => {
    w.show("garage");
    w.mood("garageDay");
    w.garage.open(0.33);
    w.garage.lit(0.08, 0.9);
    w.garage.chair.visible = false;
  };
  const reader = (t: number, o: Parameters<typeof w.person>[1] = {}, m: Parameters<typeof w.person>[2] = {}): void => {
    w.person(w.ina, { at: [0.2, 0, 2.2], yaw: 206, ...hug, handR: READ, ...o }, m);
    carry(w);
    stick(paperAd(w), w.ina.doll.bones.handR!, [-0.096, -0.273, 0.06], [0.22, 0.82, 2.585]);
    void t;
  };
  return [
    {
      id: "S10", len: 4.4,
      cue: [["morning", 0, 1], ["shutter", 0.1, 0.5], ["step_small", 1.05, 0.6], ["step_small", 1.45, 0.6], ["step_small", 1.85, 0.6], ["step_small", 2.25, 0.6], ["servo", 2.9, 0.6]],
      draw: (t, k) => {
        day();
        w.mood("garageDay", { sun: [0.3, 0.42, 0.86] });
        w.garage.open(0.02 + 0.36 * ease.io(ramp(k, 0.12, 1.15)));
        const go = ramp(k, 0.75, 2.6), z = lerp(8.3, 4.5, go);
        const w0 = walk(k, { hz: 1.25, stride: 0.13, lift: 0.05 });
        const stop = on(k, 2.45, 2.75);
        const duck = Math.sin(Math.PI * ramp(k, 0.9, 1.7));
        w.person(w.ina, blend({ ...w0, at: [1.0, 0, z], yaw: 186, spine: [duck * 20, 0, 0], head: [duck * 10, 0, 0], ...hug, handR: { at: [-0.26, 0.66, 0.05] } }, { at: [1.0, 0, z], yaw: 186, ...hug, handR: { at: [-0.2, 0.64, 0.1] }, head: [-14, 14, 0] }, stop), { eyes: "open", mouth: "line" });
        carry(w);
        const see = on(k, 2.85, 3.5);
        w.act(breathe(over(sitting, { yaw: -26, head: [16 - 12 * see, -8 + 30 * see, 0] }), t), "bored");
        const h = hand(t, 0.014, 4);
        const near = on(k, 0.2, 4.2);
        w.cam(42, [lerp(2.55, 2.3, near) + h[0], lerp(1.38, 1.34, near) + h[1], lerp(-6.55, -6.1, near)], [-1.2, 1.8, 2.1]);
        w.shade([-0.4, 1.5, 1.5], 8);
        fx.shaft([1.2, 3.0, 9.5], [-0.4, 0, 1.4], 2.6, 3.4, 0xffe9c0, 0.28);
        stage.look.near = 6;
      },
    },
    {
      id: "S11a", len: 0.5 + i1 + 0.3, say: [["I01", 0.5]],
      cue: [["cloth", 0.2, 0.4], ["paper", 1.7, 0.6]],
      draw: (t, k) => {
        day();
        const bow = Math.sin(Math.PI * ramp(k, 0.25, 1.05)), read = on(k, 1.35, 1.8);
        const m = talk("I01", t - 0.5);
        w.act(breathe(over(sitting, { head: [22, 8, 0] }), t), "bored");
        reader(t, { hipsTurn: [bow * 14, 0, 0], spine: [bow * 10, 0, 0], head: [lerp(-20, 14, read) + bow * 8, -4, 0], handR: raise(read) }, { eyes: "open", look: [0, read > 0.5 ? -0.5 : 0.7], mouth: m > 0.55 ? "a" : m > 0.22 ? "o" : "line", brow: 0.35 });
        const h = hand(t, 0.01, 6);
        w.cam(30, [-1.05 + h[0], 3.75 + h[1], -5.2], [-0.05, 0.98, 2.1], -2);
        w.shade([-0.6, 1.4, 0], 6.5);
        w.lamp(0, [0.0, 1.9, 1.2], 2.6, 0xffe2c0, 0.4);
      },
    },
    {
      id: "S11b", len: 0.55 + s1 + 0.45, say: [["S01", 0.55]],
      cue: [["servo_small", 0.1, 0.7]],
      draw: (t, k) => {
        day();
        const low = on(k, 0.05, 0.6);
        w.act(breathe(over(sitting, { hipsTurn: [6 + 6 * low, 0, 0], chest: [6 + 8 * low, 0, 0], head: [16 + 12 * low, 6, 0] }), t), "bored", { mouth: talk("S01", t - 0.55), look: [0.1, -0.35], wipeL: 4 });
        reader(t, { head: [-22, -4, 0] }, { eyes: "open", look: [0, 0.8] });
        const h = hand(t, 0.01, 8);
        w.cam(38, [1.25 + h[0], 0.98 + h[1], 3.35], [-1.25, 2.12, -1.2], 3);
        w.shade([-1, 1.5, 0], 6.5);
        stage.look.focus = [6, 30, 0.7];
        stage.look.near = 5;
      },
    },
    {
      id: "S11c", len: 0.7 + i2 + 0.55, say: [["I02", 0.7]],
      draw: (t, k) => {
        day();
        const m = talk("I02", t - 0.7), tilt = on(k, 0.55, 0.95, "back");
        reader(t, { head: [-10, -6 + 4 * tilt, -4 + 19 * tilt], neck: [0, 0, 7 * tilt], handR: raise(0.8) }, { eyes: k > 0.28 && k < 0.4 ? "sleep" : "open", look: [0.05, 0.6], mouth: m > 0.5 ? "a" : m > 0.2 ? "o" : tilt > 0.5 ? "smile" : "line", brow: 0.5 * tilt, blush: 0.6 });
        const h = hand(t, 0.006, 9);
        w.cam(27, [-0.62 + h[0], 1.62 + h[1], 0.62], [0.2, 1.2, 2.18]);
        w.shade([0.2, 1, 2.2], 2.2);
        w.lamp(0, [-0.3, 1.9, 1.3], 2.4, 0xffe2c0, 0.55);
        stage.look.focus = [1.6, 6, 1];
        stage.look.bgBlur = 9;
        stage.look.near = 3;
      },
    },
    {
      id: "S11d", len: 2.25 + s2 + 0.5, say: [["S02", 2.25]],
      cue: [["wiper", 1.0, 0.9], ["servo_small", 2.0, 0.6]],
      draw: (t, k) => {
        day();
        const wipe = 74 * Math.sin(Math.PI * ramp(k, 1.0, 1.5)), away = on(k, 1.85, 2.3);
        w.act(breathe(over(sitting, { head: [14 - 6 * away, 4 - 40 * away, 0] }), t), k < 1.75 ? "plain" : "bored", { mouth: talk("S02", t - 2.25), look: [lerp(0.1, -0.3, away), lerp(-0.4, 0, away)], wipeL: wipe, wipeR: wipe });
        const e = eyesOf(w), h = hand(t, 0.006, 10);
        w.cam(27, [-0.95 + h[0], 2.62 + h[1], 1.25], [-2.05, 2.86, -1.9]);
        w.shade([-2, 2, -2], 4);
        stage.look.focus = [4, 9, 0.8];
        stage.look.bgBlur = 6;
        void e;
      },
    },
    {
      id: "S12a", len: 0.9 + i0 + 0.55, say: [["I00", 0.75]],
      cue: [["hatch_open", 0, 0.9], ["cloth", 0.8, 0.5]],
      draw: (t, k) => {
        day();
        const open = on(k, 0, 0.5, "out"), bow = Math.sin(Math.PI * Math.min(1, ramp(k, 0.55, 0.55 + i0 + 0.55)));
        w.act(breathe(over(P.crouch!, { at: HOME, yaw: 46, hips: [0, -4.0, -1.4], head: [26, 6, 0], hatch: -118 * open, L: { a: [-30, 0, 20], b: [-44, 0, 0], grip: 0.15 }, R: { a: [-18, 0, 26], b: [-58, 0, 0], grip: 0.4 } }), t), "plain", { look: [0, -0.55] });
        w.person(w.ina, { at: [-0.55, 0, -0.95], yaw: 224, hipsTurn: [bow * 24, 0, 0], spine: [bow * 14, 0, 0], head: [-6 + bow * 14, 0, 0], ...hug, handR: { at: [-0.05, 0.74, 0.2] } }, { eyes: "open", mouth: talk("I00", t - 0.75) > 0.3 ? "a" : "line", look: [0, 0.3] });
        carry(w);
        const h = hand(t, 0.01, 11);
        w.cam(35, [1.85 + h[0], 1.35 + h[1], 1.35], [-1.35, 1.32, -1.9]);
        w.shade([-1.4, 1.2, -1.6], 4);
        stage.look.near = 5;
      },
    },
    {
      id: "S12b", len: 2.5,
      cue: [["cushion", 0.42, 0.9], ["hatch_close", 1.35, 1.1], ["lamp_on", 1.62, 0.8]],
      draw: (t, k) => {
        w.show("cabin");
        const shut = on(k, 0.95, 1.4, "in"), lit = k >= 1.62 ? (k < 1.75 ? 0.5 : 1) : 0;
        w.mood("cabin", { key: 0xfff0cc }, { sat: 0.92 + 0.1 * lit });
        const sit = on(k, 0.05, 0.45, "in"), bounce = k > 0.45 ? Math.exp(-(k - 0.45) * 5) * Math.cos((k - 0.45) * 17) : 0;
        w.cabin.front.visible = false;
        w.cabin.cushion.scale.set(1, 1 - 0.16 * bounce, 1);
        w.cabin.lamp.uniforms.uKind!.value[0].y = lit * 1.1;
        w.mood("cabin", { sun: [0.14 + shut * 0.05, 0.2, 0.97], key: lit ? 0xffe8da : new THREE.Color(0xe9f0ff).lerp(new THREE.Color(0x4a4670), shut).getHex(), amb: lit ? 0xd8a8a0 : new THREE.Color(0xaeb4dc).lerp(new THREE.Color(0x5c5c98), shut).getHex(), up: lit ? 0xc49c9b : 0x7480b0, down: lit ? 0xa07a84 : 0x505080 });
        w.lamp(0, [0, 1.5, 0.2], 1.7, 0xffc8a0, 0.15 * lit);
        const look = on(k, 1.75, 2.1);
        w.person(w.ina, { ...I.sit, at: [0, -0.16 + 0.15 * (1 - sit) - 0.022 * bounce, -0.06], hips: [0, 0.05, 0], hipsTurn: [-6 + 16 * (1 - sit), 0, 0], spine: [4, 0, 0], head: [lerp(8, -16, look), 0, 0], ...blend(APART, LAP, sit) }, { eyes: k > 1.62 && k < 1.72 ? "sleep" : "open", look: [0, look * 0.6], mouth: look > 0.5 ? "smile" : "line", blush: 0.6 });
        w.cam(44, [0.1, 1.08, 1.42 - 0.08 * on(t, 0, 2.5)], [0, 0.98, 0]);
        w.shade([0, 0.9, 0], 1.4);
      },
    },
    {
      id: "S12c", len: 1.9,
      cue: [["damper", 0.35, 1], ["servo_small", 1.1, 0.5]],
      draw: (_, k) => {
        day();
        const load = on(k, 0.35, 0.75, "out"), bob = k > 0.35 ? jolt(k - 0.35, 1, 5, 3.2) : 0;
        w.act(over(P.crouch!, { at: HOME, yaw: 30, hips: [0, -2.7 - 0.34 * load - 0.16 * bob, -1.1], hipsTurn: [12, 0, 0] }), "plain");
        w.warmth = 1;
        const kn = hero.rig.spot("kneeL", [0.4, 0.2, 1.2]);
        const o = dial(w, Math.max(0, Math.min(100, 58 * load + 9 * bob * load)), "kg");
        stick(o, hero.rig.bones.hipL!, [2.0, -1.9, 0.3], [0, Math.PI / 2, 0], 0.32);
        upright(o);
        const d = o.position.clone(), n = new THREE.Vector3(0, 0, 1).applyQuaternion(o.quaternion);
        w.cam(31, [d.x + n.x * 1.15 + 0.35, d.y + 0.12, d.z + n.z * 1.15 + 0.35], [d.x - 0.02, d.y - 0.05, d.z + 0.06], -4);
        w.shade(kn, 2);
        stage.look.near = 3;
      },
    },
    {
      id: "S12d", len: 2.3,
      cue: [["servo", 0.1, 0.9], ["eye_on", 0.2, 0.5]],
      draw: (t, k) => {
        day();
        const up = on(k, 0.1, 1.3), peek = on(k, 1.35, 1.7);
        const p = blend(over(P.crouch!, { hips: [0, -3.3, -1.1] }), over(P.stand!, { head: [10, 0, 0] }), up);
        w.act(breathe(over(p, { at: HOME, yaw: 24, head: [lerp(10, 26, peek), 0, 0] }), t), "plain", { look: [0, -0.6 * peek], lid: 0.2, wipeL: 5 });
        w.ride(w.ina, { ...I.sit, head: [-6, 0, 0] }, { eyes: "open", mouth: "smile", look: [0, 0.2] }, 1);
        hero.glint(0.4);
        const c = porthole(w);
        w.cam(38, [0.4, 1.5, 2.5], [-1.9, lerp(1.75, 2.42, up), -2.2], -3);
        w.shade([-2, 2, -2], 4);
        void [c, v, tremble, wave, ease, keys, fx];
      },
    },
  ];
};
