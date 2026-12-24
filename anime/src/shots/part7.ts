import * as THREE from "three";
import { I, P, breathe, hop, tremble } from "../acting.ts";
import * as cards from "../cards.ts";
import type { Reel } from "../film.ts";
import { type V3, blend, ease, hand, jolt, keys, lerp, mix3, on, ramp, rnd, wave, wob } from "../kit.ts";
import { dur, line, talk } from "../lines.ts";
import { boom, jets, stick, trail } from "../props.ts";
import { over } from "../rig.ts";
import { ball, cyl, merge, mesh } from "../geom.ts";
import { material } from "../shade.ts";
import type { World } from "../world.ts";
import { belly, dial, eyesOf, upright, v } from "./common.ts";
import { asleep, bunny, inside } from "./part4.ts";

export const winter = (w: World, o: Parameters<World["mood"]>[1] = {}, l: Parameters<World["mood"]>[2] = {}, name = "snow"): void => {
  w.show("arena");
  w.mood(name, o, l);
  w.arena.lamps(1);
  w.fx.smokeInk(0xfbfdff, 0xc9d6f7, 0x8d9bd4, 0x4a5890);
};
export const flakes = (w: World, o: Parameters<World["fx"]["snowfall"]>[2] = {}): void => w.fx.snowfall(w.stage.camera.position, w.t, { size: 0.055, wind: [1.3, -2.2, 0.5], box: [44, 24, 44], ...o });
export const beams = (w: World, k = 0.1): void => {
  for (const [x, z] of [[-73, -73], [73, -73], [73, 73], [-73, 73]] as [number, number][]) w.fx.shaft([x, 47, z], [x * 0.1, 0, z * 0.1], 2, 17, 0xcfdcff, k);
};

export const part7: Reel = (w) => {
  const { hero, fx, stage } = w;
  const D = dur;
  const n28 = line("N28"), n29 = line("N29"), n30 = line("N30"), a3 = line("A03");
  const slow = n28.subs[1]?.at ?? 1;
  const claps = (t: number): number => t * 1.5;
  const crowd = (t: number, k = 1): void => {
    w.arena.cheer(k, claps(t));
    w.versus("解体", "消防", 0.34, 0.8, String(96 - Math.floor(t)));
  };
  return [
    {
      id: "S32a", len: 0.7 + D("N27") + 0.4, say: [["N27", 0.7]],
      cue: [["snow_crowd", 0, 1], ["needle", 0.5, 0.6], ["cold_wind", 0, 0.8]],
      draw: (t, k) => {
        winter(w, {}, { bgBlur: 7, focus: [1.4, 7, 1], near: 3 });
        crowd(t);
        w.act(tremble(over(P.crouch!, { at: [0, 0, 0], yaw: 30, hips: [0, -2.4, -1.0], hipsTurn: [12, 0, 0] }), t, 0.5), "sharp");
        const o = dial(w, Math.max(0, 1.2 * wob(t * 9, 3) * Math.exp(-t * 1.2) + 0.5 * Math.abs(wob(t * 7, 5))), "kg");
        stick(o, hero.rig.bones.hipL!, [2.0, -1.9, 0.3], [0, Math.PI / 2, 0], 0.32);
        upright(o);
        const d = o.position.clone(), n = new THREE.Vector3(0, 0, 1).applyQuaternion(o.quaternion), m = on(t, 0, 4, "lin");
        w.cam(31, [d.x + n.x * (1.25 - 0.1 * m) + 0.3, d.y + 0.1, d.z + n.z * (1.25 - 0.1 * m) + 0.35], [d.x - 0.02, d.y - 0.04, d.z + 0.06], -4);
        w.shade(d, 2);
        flakes(w, { size: 0.02, box: [9, 6, 9], wind: [0.8, -1.2, 0.3] });
      },
    },
    {
      id: "S32b", len: 0.35 + slow + 0.55, say: [["N28", 0.35]],
      cue: [["boost", 0, 1.3], ["beam", 0.3, 0.9, 0.5], ["beam", 0.62, 0.9, -0.4], ["beam", 0.95, 0.9, 0.5], ["snow_spray", 0, 1]],
      draw: (t, k) => {
        winter(w);
        crowd(t);
        const X = (u: number): number => 34 - u * 36, x = X(t);
        w.act(over(P.dash!, { at: [x, 0.3 + 0.05 * wave(t, 3), 0], yaw: -90, hipsTurn: [40, 0, 0], lean: [0, 0, 4 * wave(t, 1.1)] }), "sharp");
        jets(w, 1.15, t, { feet: 1 });
        trail(w, (u) => [X(u) + 2.0, 0, 0.9], t, { rate: 40, r: 0.75, dur: 0.75, from: -1, up: 1.1 });
        trail(w, (u) => [X(u) + 2.0, 0, -0.9], t, { rate: 40, r: 0.75, dur: 0.75, from: -1, up: 1.1, seed: 6 });
        fx.shot([x - 60, 3.4, -10], [x + 44, 1.2, 0.6], t - 0.3, { speed: 120, len: 12, w: 0.5, color: 0xff4a5e });
        fx.shot([x - 60, 3.4, 12], [x + 44, 2.0, 3.8], t - 0.62, { speed: 120, len: 12, w: 0.5, color: 0xffb040 });
        fx.shot([x - 60, 3.4, -4], [x + 44, 7.4, -3], t - 0.95, { speed: 120, len: 12, w: 0.5, color: 0xff4a5e });
        const s = Math.sin(t * 47) * 0.02;
        w.cam(47, [x - 7.4 + t * 1.6, 0.75 + s, 6.2], [x + 0.6, 2.0 + s, 0], 6);
        w.shade([x, 2, 0], 7);
        stage.look.streak = [0.09, 0.0];
        fx.streaks(0.7, t, [1, -0.05], { density: 0.36 });
        flakes(w, { wind: [36, -2, 0.5], size: 0.05 });
      },
    },
    {
      id: "S32c", len: n28.len - slow + 0.35,
      cue: [["skid", 0, 1.1], ["servo", 0.1, 0.7]],
      draw: (t, k) => {
        winter(w, {}, { bgBlur: 5, focus: [6, 30, 0.8], near: 5 });
        crowd(t);
        const go = 7 * (1 - ease.out3(ramp(t, 0, 1.1))), stop = on(k, 0.75, 1.4);
        const X = (u: number): number => 7 * (1 - ease.out3(ramp(u, 0, 1.1)));
        w.act(tremble(over(blend(P.skate!, P.ready!, stop), { at: [go, 0, 0], yaw: -52, head: [-6 + 12 * stop, 12, 0] }), t, 0.6 * (1 - stop)), k < 0.9 ? "sharp" : "plain", { look: [0, -0.5 * stop] });
        jets(w, 0.9 * (1 - ramp(t, 0, 0.5)), t, { feet: 1 });
        trail(w, (u) => [X(u) + 0.9, 0, -0.9], t, { rate: 26, r: 0.6, dur: 1.0, from: -0.3, till: 0.7, up: 0.6 });
        const h = hand(t, 0.01, 4);
        w.cam(33, [-4.6 + h[0], 1.75 + h[1], 5.8], [go * 0.55 + 0.1, 2.3, 0], 3 * (1 - stop));
        w.shade([go, 2, 0], 5);
        flakes(w, { wind: [1.3 + 16 * (1 - ramp(t, 0, 1.0)), -2.2, 0.5] });
      },
    },
    {
      id: "S33a", len: 1.75, cue: [["fall_air", 0, 1], ["slam", 0.46, 1.5]],
      draw: (t, k) => {
        winter(w, { sun: [-0.6, 0.6, 0.45] });
        crowd(t);
        const T = 0.46, d = k - T, y = t < T ? 11 * (1 - (t / T) ** 2) : 0;
        const p = d < 0 ? blend(P.fall!, P.touch!, ramp(k, 0.1, T)) : hop(k, { up: -2, down: T, high: 9, soft: 0 }).pose;
        w.act(over(p, { at: [0, y, 0], yaw: -12 }), d < 0 ? "sharp" : "wide");
        if (d >= 0) {
          fx.dust([0, 0, 0], d, { n: 46, r: 1.25, speed: 17, rise: 2.6, dur: 2.1, seed: 5, ring: 1.6, arc: [2.35, 6.75] });
          fx.dust([0, 0, 0], d - 0.02, { n: 26, r: 0.62, speed: 7, rise: 0.5, dur: 1.2, seed: 9, ring: 1.3 });
        }
        stage.look.impact = d >= 0 && d < 0.09 ? 1 : 0;
        stage.look.impactA = 0x10142c;
        stage.look.impactB = 0xcfe0ff;
        const s = d >= 0 ? jolt(t - T, 0.07, 6, 11) : 0;
        w.cam(42, [-1.7, 0.42 + Math.abs(s), 7.6], [-0.1, 2.15 + s, 0], -3);
        w.shade([0, 2, 0], 7);
        beams(w);
        flakes(w);
        if (d >= 0) w.shout("どすん", { x: 0.5, y: 0.22, size: 350, rot: 0.05, k: ease.back(ramp(k, T, T + 0.12)) * (1 + 0.04 * Math.exp(-d * 4)), font: "Dela", fill: "#e6eeff", grow: 0.05 });
      },
    },
    {
      id: "S33b", len: 1.7, cue: [["lock", 0.0, 0.8], ["beam_near", 0.36, 1.3], ["explode", 0.52, 1.4], ["hit_metal", 0.52, 1.2]],
      draw: (t, k) => {
        winter(w, { sun: [0.5, 0.6, 0.6] });
        crowd(t);
        const T = 0.52, d = k - T, back = d > 0 ? ease.out(ramp(d, 0, 0.7)) : 0;
        w.act(over(d < 0 ? P.slam! : blend(P.hit!, P.kneel!, on(d, 0.45, 0.95)), { at: [-1.6 * back, 0, -2.2 * back], yaw: 34, lean: [d > 0 ? -16 * Math.sin(Math.PI * ramp(d, 0, 0.8)) : 0, 0, 0] }), d < 0 ? "tiny" : "shut", { look: [0.5, 0] });
        fx.shot([26, 3.0, 24], [0.2, 2.2, 0.6], t - 0.36, { speed: 230, len: 40, w: 0.95, color: 0xff4a5e });
        fx.shot([-30, 3.4, 18], [-0.3, 1.9, 0.6], t - 0.4, { speed: 230, len: 40, w: 0.95, color: 0xffb040 });
        boom(w, [0.3, 2.4, 0.9], d, { size: 0.95, seed: 7, dark: true });
        if (d > 0 && d < 0.5) w.lamp(0, [0.6, 2.6, 1.8], 7, 0xff8a50, 1.6 * Math.exp(-d * 5));
        stage.look.impact = d >= 0 && d < 0.05 ? 1 : 0;
        stage.look.impactA = 0x240a12;
        stage.look.impactB = 0xffe0b0;
        if (k < T) fx.focus(0.7, 3 + Math.floor(t * 12), { at: [0.5, 0.5] });
        const s = d > 0 ? jolt(d, 0.05, 6, 12) : 0;
        w.cam(38, [2.6, 1.1 + s, 8.8], [0.0, 2.15 + s, 0], 2);
        w.shade([0, 2, 0], 6);
        flakes(w);
      },
    },
    {
      id: "S33c", len: 0.35 + n29.len + 0.25, say: [["N29", 0.35]],
      cue: [["servo_strain", 0.15, 0.8], ["cold_wind", 0, 0.7]],
      draw: (t, k) => {
        winter(w, {}, { bgBlur: 5, focus: [5, 26, 0.8], near: 4 });
        crowd(t);
        const up = on(k, 0.2, 1.0), sure = n29.subs[1]?.at ?? 2;
        const nod = Math.sin(Math.PI * ramp(k, 0.35 + sure, 0.35 + sure + 0.4));
        w.act(tremble(over(blend(P.kneel!, P.crouch!, up), { at: [0, 0, 0], yaw: 18, head: [lerp(26, -4, up) + 10 * nod, lerp(0, -10, up), 0] }), t, 0.35 * (1 - up)), k < 0.4 ? "shut" : "sharp", { look: [-0.2, -0.1] });
        fx.plume([-0.9, 2.6, -0.5], t + 3, { rate: 6, r: 0.26, up: [0.5, 1.2, -0.1], dur: 1.7, spread: 0.35, seed: 3 });
        fx.plume([0.9, 1.4, 0.0], t + 3, { rate: 4, r: 0.2, up: [0.5, 1.1, -0.1], dur: 1.5, spread: 0.3, seed: 8 });
        const e = eyesOf(w), h = hand(t, 0.01, 5);
        w.cam(35, [-1.5 + h[0], 1.75 + h[1], 5.3], [0.1, 2.05, 0], -2);
        w.shade([0, 2, 0], 4);
        flakes(w);
        void e;
      },
    },
    {
      id: "S33d", len: 0.3 + n30.len + 0.1, say: [["N30", 0.3]],
      cue: [["fall_air", 0, 0.7], ["servo_strain", 0.9, 0.9], ["rust_creak", 1.4, 0.9]],
      draw: (t, k) => {
        winter(w, { sun: [0.62, 0.5, 0.42] }, { bgBlur: 7, focus: [4.5, 18, 1], near: 4 });
        crowd(t);
        const L = 0.3 + n30.len + 0.1, y = lerp(5.2, 1.3, ramp(t, 0, L));
        const try1 = Math.max(Math.sin(Math.PI * ramp(k, 0.9, 1.25)), Math.sin(Math.PI * ramp(k, 1.55, 1.85)), Math.sin(Math.PI * ramp(k, 2.2, 2.45)));
        w.act(tremble(over(P.fall!, { at: [0, y, 0], yaw: 26, knees: 16, footL: { at: [0.5, 0.35 + 0.35 * try1, 0.3], yaw: 12, pitch: 16, toe: -12 } }), t, 0.9), "wide");
        jets(w, 0.5 + 0.4 * wave(t, 7), t, { feet: 1, back: 0 });
        const kn = hero.rig.spot("kneeL", [0, 0, 0]);
        w.cam(30, [kn.x + 3.1, kn.y - 0.3, kn.z - 0.9], [kn.x - 0.1, kn.y - 0.12, kn.z - 0.1], 5);
        w.shade(kn, 3);
        fx.streaks(0.4, t, [0.05, -1], { density: 0.2 });
        flakes(w, { wind: [1, 9, 0.5], size: 0.03, box: [16, 12, 16] });
      },
    },
    {
      id: "S33e", len: 1.85, cue: [["slam", 0.12, 1.5], ["beam_near", 0.5, 1.2], ["explode", 0.62, 1.5], ["hit_metal", 0.62, 1.2]],
      draw: (t, k) => {
        winter(w, { sun: [-0.5, 0.6, 0.6] });
        crowd(t);
        const T = 0.12, H = 0.62, d = k - T, e = k - H, y = t < T ? 1.6 * (1 - t / T) : 0, f = e > 0 ? ease.out(ramp(e, 0, 0.8)) : 0;
        w.act(over(d < 0 ? P.touch! : e < 0 ? P.slam! : blend(P.hit!, P.kneel!, on(e, 0.5, 1.0)), { at: [2.2 * f, y, -1.8 * f], yaw: -26 }), e < 0 ? "wide" : "shut");
        if (d >= 0) fx.dust([0, 0, 0], d, { n: 34, r: 1.0, speed: 14, rise: 1.8, dur: 1.7, seed: 12, ring: 1.6, arc: [2.35, 6.75] });
        fx.shot([-28, 3.0, 22], [-0.2, 2.2, 0.6], t - 0.48, { speed: 230, len: 40, w: 0.95, color: 0xff4a5e });
        fx.shot([24, 3.8, 22], [0.4, 2.6, 0.6], t - 0.5, { speed: 230, len: 40, w: 0.95, color: 0xffb040 });
        boom(w, [0, 2.2, 0.9], e, { size: 1.15, seed: 13, dark: true });
        if (e > 0 && e < 0.5) w.lamp(0, [0, 2.6, 2.0], 7, 0xff8a50, 1.6 * Math.exp(-e * 5));
        stage.look.impact = (d >= 0 && d < 0.05) || (e >= 0 && e < 0.06) ? 1 : 0;
        stage.look.impactA = 0x10142c;
        stage.look.impactB = e >= 0 ? 0xffe0b0 : 0xcfe0ff;
        const s = (d >= 0 ? jolt(d, 0.06, 7, 11) : 0) + (e >= 0 ? jolt(e, 0.06, 6, 12) : 0);
        w.cam(43, [-2.4, 0.6 + s, 8.4], [0.2, 2.1 + s, 0], -4);
        w.shade([0, 2, 0], 7);
        flakes(w);
        if (d >= 0 && e < 0.1) w.shout("どすん", { x: 0.36, y: 0.2, size: 300, rot: -0.08, k: ease.back(ramp(k, T, T + 0.1)), font: "Dela", fill: "#e6eeff", grow: 0.05 });
      },
    },
    {
      id: "S34", len: 0.6 + D("N31") + 0.7, say: [["N31", 0.6]],
      cue: [["rattle_can", 0.1, 1.2], ["cabin_empty", 0, 1]],
      draw: (t, k) => {
        const roll = 7 * wave(t, 0.42) + 2 * wave(t, 1.3);
        inside(w, t, { mood: "cabinCold", fov: 39, from: [0.16, 1.08, 1.5], look: [0, 0.46, 0.1], roll, warm: 0 });
        w.cabin.lamp.uniforms.uKind!.value[0].y = 0;
        w.lamp(0, [0.3, 1.3, 0.9], 2, 0xa8c0ff, 0.45);
        const tilt = Math.sin((t * 0.42 - 0.12) * 6.283);
        w.cabin.cushion.position.x = 0.075 * Math.sin((t * 0.42 - 0.18) * 6.283);
        w.cabin.cushion.rotation.y = 0.16 * tilt;
        w.cabin.bag.rotation.z = 0.5 * tilt;
        const g = w.prop("bolts", "cel", () => {
          const all = new THREE.Group(), m = material({ inks: { 0: { base: 0xc2c6d2, shade: 0x6d6c86, hi: 0xffffff, gloss: 1 } } });
          for (let i = 0; i < 3; i++) {
            const one = new THREE.Group();
            one.add(mesh(i === 2 ? new THREE.TorusGeometry(0.026, 0.012, 8, 6) : merge([{ g: cyl(0.03, 0.02, 6), m: 0, at: [0, 0.05, 0] }, { g: cyl(0.014, 0.1, 10), m: 0 }]), m));
            all.add(one);
          }
          void ball;
          return all;
        });
        g.children.forEach((o, i) => {
          const q = Math.sin((t * 0.42 - 0.2 - i * 0.03) * 6.283), x = Math.max(-0.4, Math.min(0.4, 0.62 * q + (i - 1) * 0.1));
          const hit = Math.abs(x) >= 0.4 ? 0 : 1;
          o.position.set(x, 0.14 + (i === 2 ? -0.02 : 0), 0.44 + i * 0.085 + 0.03 * Math.sin(t * 3 + i));
          o.rotation.set(Math.PI / 2, 0, -x * 30, "XYZ");
          if (i === 2) o.rotation.set(Math.PI / 2, 0, x * 30);
          o.position.y += 0.02 * hit * Math.abs(Math.sin(t * 19 + i * 2));
        });
        const s = Math.floor(t * 5);
        w.shout("がらがら", { x: 0.19 + 0.02 * (s % 2), y: 0.62, size: 118, rot: -0.1 + 0.05 * (s % 2), k: 1, font: "Rock", fill: "#c8d4ff", alpha: 0.92 * on(k, 0.1, 0.25), jit: 0.06 });
        void [belly, asleep, bunny, rnd, mix3, keys, cards, talk, I, breathe, v, a3];
      },
    },
    {
      id: "S35a", len: 2.5, cue: [["hop_toy", 0.1, 0.7], ["hop_toy", 0.36, 0.7], ["hop_toy", 0.62, 0.7], ["beam_near", 0.86, 1.1], ["explode", 0.96, 1.1], ["toy_fall", 1.4, 1]],
      draw: (t, k) => {
        winter(w, { sun: [0.4, 0.6, 0.65] });
        crowd(t);
        const T = 0.96, d = k - T, e = t - T;
        const z = d < 0 ? -11.5 + t * 7.4 : -11.5 + T * 7.4 + 3.2 * (1 - Math.exp(-e * 2.4)), fall = on(d, 0.0, 0.42, "in"), hopy = d > 0 ? Math.max(0, Math.sin(Math.PI * ramp(e, 0, 0.44))) * 0.9 : 0;
        bunny(w, [0.2, 0.86 * fall, z], 4, k, { run: d < 0 ? 1 : 0, lean: d < 0 ? 11 : lerp(11, 84, fall), hop: hopy, swing: d < 0 ? -0.2 : 0.5 * fall, look: d < 0 ? [-12, 0, 4 * wave(k, 1.9)] : [lerp(-12, -66, on(d, 0.1, 0.5)), 0, 12 * fall] });
        fx.shot([14, 5, -40], [0.4, 2.0, z], t - 0.82, { speed: 280, len: 40, w: 0.9, color: 0xff4a5e });
        boom(w, [0.3, 2.3, -11.5 + T * 7.4 - 0.8], d, { size: 0.8, seed: 21, dark: true });
        if (d > 0.4) fx.dust([0.2, 0, z + 0.8], d - 0.42, { n: 24, r: 0.7, speed: 6, rise: 0.9, dur: 1.5, seed: 8, ring: 1.5, arc: [2.0, 7.1] });
        const s = d > 0.42 ? jolt(d - 0.42, 0.05, 6, 11) : 0;
        w.cam(37, [-0.9, 0.62 + s, 6.6], [0.15, lerp(2.0, 1.25, on(t, T, T + 0.6)) + s, 0], -2);
        w.shade([0.2, 1.5, -2], 7);
        flakes(w);
      },
    },
    {
      id: "S35b", len: 0.35 + D("A03") + 0.35, say: [["A03", 0.35]],
      cue: [["siren", 0, 0.9], ["tick", 0.35 + (a3.subs[1]?.at ?? 2), 0.8], ["tick", 1.35 + (a3.subs[1]?.at ?? 2), 0.8], ["tick", 2.35 + (a3.subs[1]?.at ?? 2), 0.8]],
      draw: (t, k) => {
        winter(w);
        w.arena.cheer(1, claps(t));
        const at = 0.35 + (a3.subs[1]?.at ?? 2), left = 30 - Math.max(0, Math.floor(k - at)), blink = Math.floor(k * 4) % 2;
        const phase = k < at ? 0 : 1;
        w.board(`dire${phase}${left}${phase ? 0 : blink}`, (g, W, H) => {
          g.fillStyle = "#10162e";
          g.fillRect(0, 0, W, H);
          if (!phase) {
            cards.text(g, "残り戦力", "170px Dela", W / 2, H * 0.25, { fill: "#fff1c9" });
            for (const [y, n, c, q] of [[0.52, "解体・うさぎ", blink ? "#ff4a36" : "#7a2430", 0.09], [0.78, "消防・警備", "#e9a51c", 0.72]] as [number, string, string, number][]) {
              cards.text(g, n, "74px ZenK", W * 0.215, H * y, { fill: "#fff" });
              g.fillStyle = "rgba(255,255,255,.18)";
              g.fillRect(W * 0.41, H * y - 40, W * 0.53, 80);
              g.fillStyle = c;
              g.fillRect(W * 0.41, H * y - 40, W * 0.53 * q, 80);
            }
          } else {
            g.fillStyle = "#c8281e";
            g.fillRect(0, 0, W, H * 0.33);
            cards.text(g, "うさぎ　再出撃まで", "128px Dela", W / 2, H * 0.18, { fill: "#fff1c9", sx: 0.9 });
            cards.text(g, String(left), "470px Dela", W / 2, H * 0.67, { fill: "#fff" });
          }
        });
        w.act(breathe(over(P.kneel!, { at: [-2.5, 0, 1.5], yaw: 196, head: [-8, 0, 0] }), t), "sharp");
        const m = on(t, 0, 6, "lin");
        w.cam(31, [1.6, 1.0, 14.2 - m], [-0.4, 8.6 + m * 0.5, -30], 1);
        w.shade([-2.5, 2, 1.5], 5);
        stage.look.near = 8;
        flakes(w);
      },
    },
    {
      id: "S36", len: 4.0, say: [], cue: [["fall_chant", 0, 1], ["foe_step", 0.45, 1, -0.4], ["foe_step", 0.95, 1, 0.4], ["foe_step", 1.45, 1, -0.4], ["foe_step", 1.95, 1, 0.4], ["foe_aim", 2.6, 1]],
      draw: (t, k) => {
        winter(w, { sun: [0.2, 0.75, -0.62] });
        crowd(t);
        const go = on(k, 0.2, 2.2, "lin"), aim = on(k, 2.4, 2.8, "out"), st = Math.sin(k * Math.PI * 2) * (k < 2.2 ? 1 : 0);
        w.act(tremble(over(P.kneel!, { at: [0, 0, 0], yaw: 6, head: [lerp(16, -10, on(k, 0.8, 1.5)), 0, 0] }), t, 0.4), "sharp");
        const step = (s: number): Partial<Parameters<typeof w.foe>[1]> => ({ footL: { at: [0.4, Math.max(0, s) * 0.9, s * 1.7], yaw: 8 }, footR: { at: [-0.4, Math.max(0, -s) * 0.9, -s * 1.7], yaw: -8 } });
        const z = lerp(12.6, 8.8, go);
        w.foe("fire", { ...over(blend(P.stand!, P.aimR!, 0.35 + 0.65 * aim), { at: [-3.5, 0, z], yaw: 162 }), ...step(st) });
        w.foe("guard", { ...over(blend(P.stand!, P.aimR!, 0.35 + 0.65 * aim), { at: [4.0, 0, z + 0.6], yaw: 206 }), ...step(-st) });
        w.cam(39, [0.35, 1.0, 17.2 - 0.6 * on(t, 0, 4, "lin")], [0.1, 2.5, 0]);
        w.shade([0, 2, 6], 11);
        w.lamp(0, [0, 3.4, 2.4], 5, 0xe0e8ff, 0.5);
        stage.look.near = 8;
        beams(w, 0.13);
        flakes(w);
        const beat = (claps(t) + 0.02) % 1, pop = Math.exp(-beat * 4);
        for (const [i, x, y, s, r] of [[0, 0.36, 0.47, 118, -0.1], [1, 0.63, 0.44, 128, 0.08], [2, 0.5, 0.3, 158, -0.02]] as number[][]) if (claps(t) > i! + 0.0) w.shout("落ちろ!", { x: x!, y: y!, size: s! * (0.92 + 0.14 * pop), rot: r!, k: 1, font: "Dela", fill: "#f2f5ff", alpha: ramp(pop, 0.05, 0.35) });
      },
    },
    {
      id: "S37", len: 4.95 + D("N33") + 1.1, say: [["N32", 1.0], ["N33", 4.95]],
      cue: [["fall_chant", 0, 1, 0, { sink: 3.6 }], ["snore", 3.95, 0.9], ["snore", 4.95 + D("N33") + 0.1, 0.9]],
      draw: (t, k) => {
        winter(w);
        w.cam(40, [0, 30, 10], [0, 40, -40]);
        const g = w.over(), W = stage.w, H = stage.h, s = H / 1080;
        const go = ease.io5(ramp(t, 0.1, 3.7)), Y = go * 4300, beat = claps(t) % 1, pop = Math.exp(-beat * 4) * (1 - go);
        const mix = (a: number[], b: number[], q: number): string => `rgb(${a.map((x, i) => Math.round(lerp(x, b[i]!, q))).join()})`;
        const G = g.createLinearGradient(0, 0, 0, H);
        G.addColorStop(0, mix([44, 60, 118], [9, 8, 14], go));
        G.addColorStop(1, mix([22, 30, 66], [14, 9, 12], go));
        g.fillStyle = G;
        g.fillRect(0, 0, W, H);
        g.save();
        g.scale(s, s);
        g.translate(960, 0);
        const N = 40;
        for (let i = 0; i < N; i++) {
          const q = i / (N - 1), depth = 120 + q ** 1.05 * 3500, size = lerp(400, 34, q ** 0.62), y = depth - Y;
          if (y < -400 || y > 1500) continue;
          const x = (rnd(i * 3 + 1) - 0.5) * lerp(900, 1500, q), rot = (rnd(i * 5 + 2) - 0.5) * 0.24, lag = Math.exp(-((claps(t) + rnd(i)) % 1) * 4) * (1 - q);
          g.save();
          g.translate(x, y);
          g.rotate(rot + 0.02 * wob(k * 9 + i, i));
          g.scale(1 + 0.12 * lag, 1 + 0.12 * lag);
          g.globalAlpha = lerp(1, 0.12, q ** 0.8);
          g.font = `${size}px Dela`;
          g.textAlign = "center";
          g.textBaseline = "middle";
          g.lineJoin = "round";
          g.lineWidth = size * 0.13;
          g.strokeStyle = "#0b1028";
          g.strokeText("落ちろ!", 0, 0);
          g.fillStyle = mix([236, 241, 255], [92, 106, 170], q);
          g.fillText("落ちろ!", 0, 0);
          g.restore();
        }
        for (const [a, x, y, z] of [[3.95, -40, 500, 1], [4.95 + D("N33") + 0.1, 150, 420, 1.15]] as number[][]) {
          const u = ramp(k, a!, a! + 0.5), out = 1 - on(k, a! + 1.9, a! + 2.6);
          if (u <= 0) continue;
          const life = k - a!;
          g.save();
          g.translate(x! + life * 9, y! - life * 14);
          g.rotate(-0.05);
          g.globalAlpha = ease.out(u) * (a! > 4.5 ? 1 : out);
          g.shadowColor = "rgba(255,170,80,.9)";
          g.shadowBlur = 46 * s;
          g.fillStyle = "#ffd9a0";
          g.font = `${96 * z!}px Mincho`;
          g.textAlign = "center";
          g.textBaseline = "middle";
          g.fillText("……ぐう", 0, 0);
          g.restore();
        }
        g.restore();
        void pop;
      },
    },
  ];
};
