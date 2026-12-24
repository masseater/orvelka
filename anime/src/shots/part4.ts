import * as THREE from "three";
import { I, P, breathe, hop, tremble } from "../acting.ts";
import { lesson, slip, suitIcon, text } from "../cards.ts";
import type { Reel } from "../film.ts";
import { type V3, blend, clamp, ease, hand, jolt, keys, lerp, mix3, on, ramp, rnd, wave, wob } from "../kit.ts";
import { dur, line, talk } from "../lines.ts";
import { boom, fistGo, jets, trail } from "../props.ts";
import { over, type Pose } from "../rig.ts";
import type { World } from "../world.ts";
import { eyesOf, porthole, v } from "./common.ts";

export const BAR = 1.5;

export function bunny(w: World, at: V3, yaw: number, t: number, o: { run?: number; swing?: number; hop?: number; look?: V3; lean?: number } = {}): void {
  const run = o.run ?? 1, q = t * Math.PI * 2 * 1.9, s = Math.sin(q), c = Math.cos(q), up = o.hop ?? 0, sw = o.swing ?? 0;
  w.rabbit.group.visible = true;
  w.rabbit.pose({
    at: [at[0], at[1] + Math.abs(s) * 0.34 * run + up, at[2]], yaw, lean: [o.lean ?? run * 11, 0, 0],
    hips: [0, -0.1 * run, 0], chest: [run * 4 + sw * 22, c * 9 * run - sw * 26, 0], head: o.look ?? [-run * 12, 0, wave(t, 1.9, 0.1) * 4 * run],
    footL: { at: [0, Math.max(0, s) * 0.4 * run + up * 0.1, -c * 0.62 * run], pitch: Math.max(0, s) * 26 * run }, footR: { at: [0, Math.max(0, -s) * 0.4 * run + up * 0.1, c * 0.62 * run], pitch: Math.max(0, -s) * 26 * run },
    handL: { at: [1.12, 1.08, 0.3 + c * 0.5 * run] },
    handR: { at: mix3([-1.05, 1.62, 0.42], [-0.45, 1.5, 1.15], sw), hint: [-1, -0.4, 0] }, hammer: [lerp(-26, 96, sw), 0, lerp(16, 0, sw)],
  });
}

export const asleep = (t: number, sway = 1): [Parameters<World["person"]>[1], Parameters<World["person"]>[2]] => {
  const b = Math.sin(t * 1.9);
  return [
    { ...I.sit, hips: [0, 0.05, 0], hipsTurn: [-8, 0, sway * 1.5 * Math.sin(t * 0.8)], spine: [6 + b * 1.2, 0, 2], chest: [2 + b * 1.4, 0, 0], neck: [8, 0, 8], head: [12 + b * 1.6, 9, 13 + sway * 2.2 * Math.sin(t * 0.8 + 0.6)], handL: { at: [0.05, 0.8 + b * 0.004, 0.23] }, handR: { at: [-0.05, 0.8 + b * 0.004, 0.23] } },
    { eyes: "sleep", mouth: "sleep", blush: 0.6 },
  ];
};

export function inside(w: World, t: number, o: { warm?: number; flash?: [number, number][]; from?: V3; look?: V3; fov?: number; roll?: number; mood?: string } = {}): void {
  w.show("cabin");
  let k = 0, tone = 0xffffff;
  for (const [at, c] of o.flash ?? []) {
    const d = t - at;
    const q = d < 0 || d > 0.5 ? 0 : Math.exp(-d * 7);
    if (q > k) {
      k = q;
      tone = c;
    }
  }
  const key = new THREE.Color(0xffe6c8).lerp(new THREE.Color(tone), k * 0.85).getHex();
  w.mood(o.mood ?? "cabin", o.mood ? {} : { key });
  w.cabin.front.visible = false;
  w.lamp(0, [0, 1.5, 0.2], 1.7, 0xffb878, 0.2 * (o.warm ?? 1));
  if (k > 0.02) w.lamp(1, [0.25, 1.15, 1.0], 2.2, tone, k * 0.8);
  w.cam(o.fov ?? 38, o.from ?? [0.1, 1.09, 1.4], o.look ?? [0, 1.02, 0], o.roll ?? 0);
  w.shade([0, 0.9, 0], 1.4);
}

export function dusk(w: World, o: Parameters<World["mood"]>[1] = {}, l: Parameters<World["mood"]>[2] = {}): void {
  w.show("arena");
  w.mood("dusk", o, l);
  w.arena.lamps(0.35);
}

export const calm = (p: Pose, t: number): Pose => breathe(p, t, 1);

export const part4: Reel = (w) => {
  const { hero, fx, stage } = w;
  const D = dur;
  const first = (go: number): void => w.board(`first${go}`, (g, W, H) => {
    g.fillStyle = go ? "#c8352a" : "#111a33";
    g.fillRect(0, 0, W, H);
    if (go) text(g, "出撃", "430px Dela", W / 2, H * 0.52, { fill: "#fff1c9" });
    else {
      text(g, "第一試合", "250px Dela", W / 2, H * 0.36, { fill: "#ffd24a" });
      text(g, "解体・うさぎ　対　消防・警備", "88px ZenK", W / 2, H * 0.74, { fill: "#fff" });
    }
  });
  const a1 = D("A01"), cry = line("A01").subs[1]?.at ?? a1 * 0.6;
  const hops = (t: number, o: { high?: number; at?: number } = {}): ReturnType<typeof hop> => {
    const n = Math.floor(t / BAR + 1e-6), p = t - n * BAR;
    const h = hop(p, { up: 0.5, down: BAR, high: o.high ?? 2.7, soft: 1, hang: 0.3, pre: 0.2 });
    if (p < 0.5) {
      const q = p < 0.27 ? blend(P.touch!, P.sink!, ease.io(ramp(p, 0, 0.27))) : blend(P.sink!, P.coil!, ease.io(ramp(p, 0.27, 0.46)));
      return { ...h, pose: q, since: p };
    }
    return h;
  };
  const kiss = (at: V3, t: number, seed: number, k = 1): void => {
    if (t < 0) return;
    fx.dust([at[0], 0, at[2]], t, { n: 18, r: 0.25 * k, speed: 1.9, rise: 0.2, dur: 1.5, seed, ring: 1.1 });
  };
  const miss = (from: V3, to: V3, t: number, color = 0xff4a5e): void => {
    fx.shot(from, to, t, { speed: 110, len: 10, w: 0.5, color });
  };

  return [
    {
      id: "S13a", len: 0.9 + cry, say: [["A01", 0.7]],
      cue: [["dusk_crowd", 0, 1], ["fanfare", 0, 0.8]],
      draw: (t) => {
        dusk(w);
        first(0);
        w.arena.cheer(1, t * 1.9);
        const m = on(t, 0, 3.4);
        w.cam(50, [8 - m * 3, 16.75 + m * 0.1, 80.6], [2, 5.5 + m * 2.2, 0]);
        w.prop("neighbours", "cel", () => w.arena.neighbours());
        w.arena.seat(stage.camera.position, 7, { eye: stage.camera.position, k: 0.25 });
        w.act(calm(over(P.stand!, { at: [1.6, 0, 26], yaw: 180 }), t), "sharp");
        bunny(w, [-2.4, 0, 26.6], 180, t, { run: 0 });
        w.foe("fire", breathe(over(P.stand!, { at: [-2.6, 0, -18], yaw: 4 }), t));
        w.foe("guard", breathe(over(P.stand!, { at: [2.4, 0, -18.4], yaw: -4 }), t + 0.7));
        w.shade([4, 6, 54], 40);
        stage.look.near = 26;
        stage.look.bgBlur = 0;
      },
    },
    {
      id: "S13b", len: a1 - cry + 1.7,
      cue: [["gong", a1 - cry + 0.35, 1.2], ["crowd_up", a1 - cry + 0.3, 1], ["servo", 0.3, 0.7], ["boost", a1 - cry + 0.95, 1.2]],
      draw: (t, k) => {
        dusk(w, { sun: [-0.5, 0.42, -0.75] });
        const G = a1 - cry + 0.35, go = G + 0.6;
        w.arena.cheer(1, t * 1.9);
        const down = on(k, 0.3, 0.9), run = Math.max(0, t - go);
        const z = 26 - 26 * run * run;
        w.act(tremble(over(blend(over(P.stand!, {}), P.coil!, down), { at: [1.6, 0, z], yaw: 180, head: [-10, 0, 0] }), t, down * 0.4), "sharp");
        w.ride(w.ina, { ...I.sit, head: [4, 0, 6] }, { eyes: k < 1.0 ? "half" : "sleep", mouth: "line" }, 1);
        if (k > go) jets(w, 1, t);
        trail(w, (u) => [1.6, 0, 26 - 26 * Math.max(0, u - go) ** 2], t, { rate: 30, r: 0.8, dur: 1, from: go });
        bunny(w, [-2.4, 0, 26.6 - 24 * run * run], 180, t, { run: run > 0 ? 1 : 0, look: [-6, k > 0.9 && k < 1.5 ? -24 : 0, 0] });
        w.cam(35, [-0.2 + t * 0.1, 0.95, 17.4 - t * 0.15], [-0.35, 2.35, 26.4], 2);
        w.shade([0, 2, 26], 7);
        stage.look.focus = [9, 60, 0.7];
        stage.look.bgBlur = 3;
        if (k >= G) w.shout("カーン!!", { x: 0.52, y: 0.17, size: 190, rot: -0.05, k: ease.back(ramp(k, G, G + 0.14)), font: "Dela", fill: "#ffe27a", grow: 0.06 });
      },
    },
    {
      id: "S14", len: 2.4,
      cue: [["boost", 0, 1], ["beam", 0.35, 0.9, 0.5], ["beam", 0.8, 0.9, -0.3], ["hit_ground", 0.95, 0.7], ["beam", 1.35, 1, 0.4], ["hop_toy", 0.5, 0.5], ["hop_toy", 1.02, 0.5], ["hop_toy", 1.55, 0.5]],
      draw: (t, k) => {
        dusk(w);
        w.arena.cheer(1, t * 1.9);
        const X = (u: number): number => 22 - u * 21;
        const x = X(t);
        w.act(over(P.dash!, { at: [x, 0.35 + 0.05 * wave(t, 2.2), 0], yaw: -90, lean: [0, 0, 3 * wave(t, 0.7)] }), "sharp");
        w.ride(w.ina, ...asleep(k), 1);
        jets(w, 1, t, { feet: 1 });
        trail(w, (u) => [X(u) + 2.2, 0, 0], t, { rate: 30, r: 0.7, dur: 0.9, from: -1 });
        bunny(w, [x + 5.4 - t * 0.5, 0, 3.4], -90, k, { run: 1 });
        trail(w, (u) => [X(u) + 6.6, 0, 3.4], t, { rate: 14, r: 0.42, dur: 0.7, from: -1, seed: 4 });
        miss([x - 60, 3.2, -9], [x + 30, 1.4, -2.4], t - 0.35);
        miss([x - 60, 3.6, 12], [x + 30, 2.0, 6.6], t - 0.8, 0xffb040);
        miss([x - 60, 3.0, -6], [x + 30, 4.6, 1.6], t - 1.35);
        w.cam(38, [x - 0.6 + t * 1.2, 1.35 + 0.02 * Math.sin(t * 40), 13.6], [x + 1.8, 2.15, 0], -4);
        w.shade([x, 2, 1.5], 9);
        stage.look.streak = [0.045, 0];
        fx.streaks(0.4, t, [1, 0], { density: 0.2 });
      },
    },
    {
      id: "S15a", len: 0.6 + D("N12") + 0.7, say: [["N12", 0.9]],
      cue: [["cabin_fight", 0, 1], ["snore", 0.5, 1], ["snore", 2.6, 1]],
      draw: (t, k) => {
        inside(w, t, { flash: [[0.7, 0xff5a5a], [1.7, 0xffd070], [2.35, 0xff5a5a], [3.4, 0xffd070]], from: [0.22 - t * 0.02, 1.1, 1.36], look: [0.02, 1.03, 0], fov: 37, roll: 3 * wave(t, 0.4) });
        const j = (a: number): number => (k > a ? jolt(k - a, 1, 6, 6) : 0);
        const q = j(0.7) + j(2.35);
        w.cabin.bag.rotation.z = 0.24 * wave(t, 0.7) + q * 0.3;
        const [p, m] = asleep(k);
        w.person(w.ina, { ...p, at: [q * 0.02, -0.16, -0.06] }, m);
      },
    },
    {
      id: "S15b", len: 1.35, cue: [["snore", 0.0, 0.7], ["servo_small", 0.45, 0.7], ["beam", 0.75, 0.7]],
      draw: (t, k) => {
        dusk(w, {}, { bgBlur: 8, focus: [4, 14, 1], near: 4 });
        w.arena.cheer(1, t * 1.9);
        const see = on(k, 0.42, 0.66);
        w.act(over(P.skate!, { at: [0, 0, 0], yaw: 200, head: [-14 + 22 * see, 6, 0] }), k < 0.38 ? "sharp" : "wide", { look: [0, -0.75 * see], wipeL: 4 + 20 * on(k, 0.42, 0.6), wipeR: 4 + 20 * on(k, 0.42, 0.6) });
        w.ride(w.ina, ...asleep(k), 1);
        jets(w, 0.7, t);
        const s = Math.sin(t * 41) * 0.008;
        w.cam(31, [-0.9, 2.35 + s, -5.1], [0.05, 2.85, 0], 4);
        w.shade([0, 2.8, 0], 4);
        fx.streaks(0.45, t, [1, 0.05], { density: 0.22 });
        stage.look.streak = [0.03, 0];
        if (k > 0.42) w.shout("?", { x: 0.7, y: 0.24, size: 200, rot: 0.14, k: ease.back(ramp(k, 0.42, 0.56)), font: "Rock", fill: "#fff" });
      },
    },
    {
      id: "S16a", len: 0.3 + D("N13") + 0.25, say: [["N13", 0.3]],
      cue: [["jump", 0.5, 1.1], ["boost", 0.5, 0.9]],
      draw: (t, k) => {
        dusk(w, { sun: [-0.72, 0.42, -0.42] });
        w.arena.cheer(1, t * 1.9);
        const L = 0.3 + D("N13") + 0.25;
        const h = hop(k, { up: 0.5, down: 0.5 + (L - 0.5) * 1.7, high: 8.6, soft: 0, hang: 0.4 });
        const y = hop(t, { up: 0.5, down: 0.5 + (L - 0.5) * 1.7, high: 8.6, soft: 0, hang: 0.4 }).y;
        w.act(over(h.pose, { at: [0, y, 0], yaw: 16 }), "sharp");
        w.ride(w.ina, ...asleep(k), 1);
        jets(w, h.thrust, t, { feet: 1 });
        if (t > 0.5) {
          fx.dust([0, 0, 0], k - 0.5, { n: 26, r: 0.8, speed: 6, dur: 1.5, seed: 3 });
          trail(w, (u) => [0, hop(u, { up: 0.5, down: 0.5 + (L - 0.5) * 1.7, high: 8.6, soft: 0, hang: 0.4 }).y - 0.8, -1.2], t, { rate: 18, r: 0.42, dur: 0.8, from: 0.5, till: 1.6, up: -0.4 });
        }
        const m = on(t, 0.4, 1.5);
        w.cam(lerp(44, 36, m), [3.6, 0.5, 8.2], [0.3, lerp(2.2, 9.0, m), 0], -5 * m);
        w.shade([0, 2 + y, 0], 7);
      },
    },
    {
      id: "S16b", len: 0.42 + 0.55 + D("N14") + 0.45, say: [["N14", 0.97]],
      cue: [["fall_air", 0, 0.8], ["slam", 0.42, 1.4], ["servo_strain", 0.7, 0.6]],
      draw: (t, k) => {
        dusk(w, { sun: [-0.72, 0.42, 0.36] });
        w.arena.cheer(0.6, t * 1.9);
        const T = 0.42, d = k - T;
        const y = t < T ? 9 * (1 - (t / T) ** 2) : 0;
        const p = d < 0 ? blend(P.fall!, P.touch!, ramp(k, 0.1, T)) : hop(k, { up: -2, down: T, high: 9, soft: 0 }).pose;
        w.act(over(p, { at: [0, y, 0], yaw: 14 }), d < 0 ? "sharp" : "wide");
        w.ride(w.ina, ...asleep(k), 1);
        if (d >= 0) {
          fx.dust([0, 0, 0], d, { n: 40, r: 1.15, speed: 15, rise: 1.6, dur: 1.9, seed: 5, ring: 1.6, arc: [2.35, 6.75] });
          fx.dust([0, 0, 0], d - 0.02, { n: 26, r: 0.62, speed: 6.5, rise: 0.5, dur: 1.2, seed: 9, ring: 1.3 });
          fx.sparksOut([0, 0.1, 0.6], d, { n: 22, speed: 9, color: 0xffe0a0, seed: 3 });
          w.arena.ground.uniforms.uScar!.value.set(0, 0, 0, 0);
        }
        stage.look.impact = d >= 0 && d < 0.09 ? 1 : 0;
        stage.look.impactA = 0x1a1424;
        stage.look.impactB = 0xffb23a;
        const s = d >= 0 ? jolt(t - T, 0.07, 6, 11) : 0;
        w.cam(42, [1.7, 0.42 + Math.abs(s), 7.4], [0.1, 2.15 + s, 0], 3);
        w.shade([0, 2, 0], 7);
        if (d >= 0) w.shout("どすん", { x: 0.5, y: 0.22, size: 330, rot: -0.05, k: ease.back(ramp(k, T, T + 0.12)) * (1 + 0.04 * Math.exp(-d * 4)), font: "Dela", fill: "#fff6e0", grow: 0.05, alpha: 1 - on(k, T + 1.25, T + 1.6) });
      },
    },
    {
      id: "S16c", len: 2.2, say: [["I03", 0.95]],
      cue: [["cabin_thud", 0, 1], ["cushion", 0.42, 0.8]],
      draw: (t, k) => {
        const T = 0.42, up = Math.sin(Math.PI * ramp(k, 0, T)) * 0.17, d = k - T;
        const b = d > 0 ? Math.exp(-d * 6) * Math.cos(d * 20) * 0.03 : 0;
        inside(w, t, { fov: 41, from: [0.1, 1.06 + jolt(t, 0.02, 6, 9), 1.42] });
        w.cabin.bag.position.y = 1.3 + up * 0.35;
        w.cabin.bag.rotation.z = 0.5 * Math.exp(-t * 1.4) * Math.cos(t * 7);
        w.cabin.cushion.position.y = 0.52 + up * 0.45;
        w.later(() => { w.cabin.bag.position.y = 1.3; });
        const turn = on(k, 0.9, 1.6);
        const [p, m] = asleep(k);
        const zz = lerp(13, -14, turn);
        w.person(w.ina, { ...p, at: [0.02 * turn, -0.16 + up - b, -0.06], neck: [8, 0, zz * 0.6], head: [12 - up * 60, lerp(9, -12, turn), zz], hipsTurn: [-8, turn * -8, turn * -3], handL: { at: [0.05 + up * 0.5, 0.8 + up * 0.8, 0.23] }, handR: { at: [-0.05 - up * 0.5, 0.8 + up * 0.8, 0.23] } }, { ...m, mouth: talk("I03", t - 0.95) > 0.3 ? "wave" : "sleep", brow: k < 1.4 ? 0.5 : 0 });
        w.ina.parts.cap!.position.y = Math.sin(Math.PI * ramp(k, 0.06, T + 0.14)) * 0.13;
        w.later(() => { w.ina.parts.cap!.position.y = 0; });
        if (k > 0.05 && k < 1.1) w.shout("ぽよん", { x: 0.79, y: 0.27, size: 120, rot: 0.12, k: ease.back(ramp(k, 0.05, 0.2)), font: "Rock", fill: "#fff", alpha: 1 - on(k, 0.9, 1.1) });
      },
    },
    {
      id: "S17", len: 0.55 + D("N15") + 0.75 + D("N16") + 0.55, say: [["N15", 0.55], ["N16", 0.55 + D("N15") + 0.75]],
      cue: [["servo_small", 0.1, 0.7], ["squeak_hammer", 1.3, 0.35, 0.7], ["servo_small", 0.55 + D("N15") + 0.2, 0.7]],
      draw: (t, k) => {
        dusk(w, { sun: [-0.62, 0.42, 0.62] }, { bgBlur: 4, focus: [8, 40, 0.9] });
        w.arena.cheer(0.8, t * 1.9);
        const mid = 0.55 + D("N15") + 0.2;
        const l = keys(k, [[mid, 0], [mid + 0.25, 1], [mid + 1.0, 1], [mid + 1.3, 0]]);
        const back = on(k, 0.55, 0.95);
        const p = blend(P.cringe!, over(P.cringe!, { hips: [0, -1.4, -0.3], head: [2, 26, 0], L: { a: [-20, 0, 24], b: [-60, 0, 0], grip: 0.6 }, R: { a: [-20, 0, 24], b: [-60, 0, 0], grip: 0.6 } }), back);
        w.act(tremble(over(blend(p, over(P.cringe!, { head: [26, 0, 0] }), l), { at: [0, 0, 0], yaw: 8 }), t, 0.5 * (1 - back)), k < 0.55 ? "tiny" : l > 0.5 ? "plain" : "bored", { look: [lerp(back * 0.6, 0, l), -0.7 * l], wipeL: 6 + 16 * l, wipeR: 6 + 16 * l });
        w.ride(w.ina, ...asleep(k), 1);
        const far = w.foe("guard", over(P.hit!, { at: [9.6 + Math.max(0, k - 1.36) * 5, Math.max(0, Math.sin((k - 1.36) * 2.4)) * 1.4 * (k > 1.36 ? 1 : 0), -11], yaw: -70, lean: [k > 1.36 ? -(k - 1.36) * 90 : 0, 0, 0] }));
        far.group.visible = k < 2.6;
        bunny(w, [6.6, 0, -11], 90, k, { run: 0, swing: keys(k, [[1.05, 0], [1.2, -0.3], [1.36, 1, "in"], [2.0, 1], [2.4, 0]]), hop: Math.max(0, Math.sin(Math.PI * ramp(k, 1.0, 1.5))) * 0.8 });
        if (k > 1.36) fx.sparksOut([8.6, 2.4, -10.5], k - 1.36, { n: 20, speed: 9, color: 0xffe27a, seed: 5 });
        if (k > 1.36 && k < 1.9) w.shout("ぴこっ", { x: 0.87, y: 0.36, size: 66, rot: 0.1, k: ease.back(ramp(k, 1.36, 1.48)), font: "Rock", fill: "#fff" });
        fx.plume([1.6, 0, -0.6], t + 4, { rate: 5, r: 0.34, up: [0.4, 0.9, 0], dur: 1.6, till: 5.2, spread: 0.8, seed: 2 });
        const h = hand(t, 0.01, 3);
        w.cam(33, [-0.9 + h[0], 1.75 + h[1], 7.6 - t * 0.12], [0.35, 2.2, 0]);
        w.shade([0, 2, 0], 6);
      },
    },
    {
      id: "S18a", len: D("N17") + 0.35, say: [["N17", 0.25]],
      cue: [["fall_air", 0, 0.5], ["damper_slow", 0.9, 0.9], ["servo_soft", 0.7, 0.8]],
      draw: (t, k) => {
        dusk(w, { sun: [-0.72, 0.42, 0.42] }, { bgBlur: 7, focus: [4.5, 18, 1], near: 4 });
        w.arena.cheer(0.8, t * 1.9);
        const L = D("N17") + 0.35;
        const y = lerp(2.6, 0.55, ease.out(ramp(t, 0, L)));
        const bend = on(k, 0.5, L);
        w.act(over(blend(P.hang!, P.fall!, bend), { at: [0, y, 0], yaw: 26, knees: 20, footL: { at: [0.5, lerp(2.0, 0.55, bend), lerp(0.4, 0.3, bend)], yaw: 12, pitch: lerp(30, 16, bend), toe: lerp(10, -12, bend) } }), "plain");
        w.warmth = 1;
        jets(w, 0.35 + 0.2 * wave(t, 5), t, { feet: 1, back: 0 });
        const kn = hero.rig.spot("kneeL", [0, 0, 0]);
        w.cam(30, [kn.x + 3.1, kn.y + 0.25, kn.z - 0.9], [kn.x - 0.1, kn.y - 0.12, kn.z - 0.1]);
        w.shade(kn, 3);
      },
    },
    {
      id: "S18b", len: 1.55 + D("N18") + 0.45, say: [["N18", 1.55]],
      cue: [["waltz_one", 0.55, 1], ["touch_soft", 0.55, 1], ["damper_slow", 0.65, 0.7]],
      draw: (t, k) => {
        dusk(w, { sun: [-0.72, 0.42, 0.36] });
        w.arena.cheer(0.8, t * 1.9);
        const T = 0.55, d = k - T;
        const y = 1.15 * (1 - ease.out(ramp(t, 0, T)));
        const p = d < 0 ? blend(P.fall!, P.touch!, ramp(k, 0, T)) : hop(k, { up: -2, down: T, high: 1, soft: 1 }).pose;
        w.act(calm(over(p, { at: [0, y, 0], yaw: 14 }), t), "plain", { look: [0, d < 0 ? -0.5 : -0.2], lid: 0.2 });
        w.ride(w.ina, ...asleep(k), 1);
        jets(w, d < 0 ? 0.4 : 0.4 * (1 - ramp(d, 0, 0.3)), t, { feet: 1, back: 0 });
        kiss([0, 0, 0.3], d, 6, 1.1);
        w.cam(36, [1.8, 0.4, 8.6 - on(t, 0, 3) * 0.5], [0.1, 1.95, 0], 1.5);
        w.shade([0, 2, 0], 6);
        if (d > 0.02) w.shout("……と", { x: 0.71, y: 0.815, size: 78, rot: -0.03, k: 0.9 + 0.1 * ramp(k, T, T + 0.2), alpha: on(k, T, T + 0.15) * (1 - on(k, T + 1.3, T + 1.7)), font: "Mincho", fill: "#fff", grow: 0 });
      },
    },
    {
      id: "S19", len: 0.95 + D("N19") + 0.65, say: [["N19", 0.95]],
      cue: [["beam_near", 0.4, 1.2, 0], ["explode_far", 0.72, 0.6, -0.8], ["servo_small", 1.7, 0.6], ["beam_slow", 0.75 + (line("N19").subs[1]?.at ?? 2.96), 1, 0]],
      draw: (t, k) => {
        const again = 0.95 + (line("N19").subs[1]?.at ?? 2.96) - 0.2;
        if (t >= again) {
          const u = t - again, x = -5.7 + u * 4.3, z = 2.5;
          dusk(w, { sun: [-0.6, 0.45, 0.62] }, { bgBlur: 4, focus: [6, 40, 0.8] });
          w.arena.cheer(0.8, 0.76 + u * 0.12);
          w.act(over(P.sink!, { at: [0, 0, 0], yaw: 6, head: [6, lerp(-15, 17, ramp(x - 1.4, -4.2, 4.2)), 0] }), x < 6.4 ? "wide" : "plain", { look: [lerp(-0.9, 0.9, ramp(x - 1.4, -3.4, 3.4)), 0.1] });
          w.ride(w.ina, ...asleep(1.6 + u * 0.3), 1);
          const e = eyesOf(w);
          fx.beam([x - 6.4, e.y - 0.62, z], [x, e.y - 0.62, z], 0.34, 0xff4a5e, u * 0.3);
          w.lamp(0, [Math.max(-4, Math.min(4, x - 1.6)), e.y - 0.5, z - 0.3], 4.2, 0xff5a64, 1.1 * ramp(x, -5, -2) * (1 - ramp(x, 7, 9.5)));
          fx.dust([0, 0, 0], 0.32 + u * 0.05, { n: 18, r: 0.55, speed: 6, rise: 0.6, dur: 1.5, seed: 4 });
          w.cam(30, [0.9 - u * 0.09, e.y - 0.25, 9.6 - u * 0.12], [0.1, e.y - 0.5, 0], 1.5);
          w.shade([0, 2, 0], 5);
          stage.look.near = 5;
          return;
        }
        dusk(w, { sun: [-0.6, 0.45, 0.62] });
        w.arena.cheer(0.8, t * 1.9);
        const T = 0.4, d = t - T;
        const see = on(k, 1.0, 1.35), next = on(k, 2.2, 2.6);
        w.act(calm(over(blend(P.sink!, P.ready!, on(k, 0.8, 1.9)), { at: [0, 0, 0], yaw: 42, head: [10 - 8 * see, lerp(-6, 52, see) - 96 * next, 0] }), t), d > 0 && k < 2.2 ? "wide" : "plain", { look: [lerp(0, 0.6, see) - 0.9 * next, 0] });
        w.ride(w.ina, ...asleep(k), 1);
        fx.shot([-40, 2.55, 5.4], [46, 2.35, 0.4], d, { speed: 240, len: 34, w: 1.0, color: 0xff4a5e });
        if (d > 0 && d < 0.34) {
          w.lamp(0, [2.2, 2.5, 2.6], 6, 0xff6a70, 1.4 * Math.exp(-d * 6));
          fx.streaks(0.7 * (1 - d / 0.34), t, [1, -0.03], { density: 0.3, color: 0xffb0b0 });
        }
        boom(w, [34, 2.5, 1.4], k - T - 0.3, { size: 1.5, seed: 4 });
        w.cam(38, [2.2, 1.7, 10.4], [0.9, 2.15, 0]);
        w.shade([0, 2, 0], 6);
      },
    },
    {
      id: "S20a", len: 0.4 + D("N20") + 0.35, say: [["N20", 0.4]],
      cue: [["jump_foe", 0.35, 0.8], ["slam", 1.5, 0.9], ["stamp", 0.4 + (line("N20").subs[1]?.at ?? 2.2) + 0.55, 1.2]],
      draw: (t, k) => {
        dusk(w, { sun: [-0.62, 0.45, 0.56] });
        const S = 0.4 + (line("N20").subs[1]?.at ?? 2.2) + 0.55, T = 1.5, hold = Math.min(k, T + 0.28), hs = Math.min(t, T + 0.28);
        w.arena.cheer(0.9, hs * 1.9);
        const h = hop(hold, { up: 0.35, down: T, high: 4.4, soft: 0, hang: 0.3 });
        const f = w.foe("guard", over(h.pose, { at: [lerp(-3.2, 1.0, ramp(hs, 0.35, T)), hop(hs, { up: 0.35, down: T, high: 4.4, soft: 0, hang: 0.3 }).y, 0], yaw: 40, gun: [50, 0, 0] }));
        f.eye(1);
        fx.dust([-3.2, 0, 0], hold - 0.35, { n: 18, r: 0.6, speed: 5, dur: 1.2, seed: 3 });
        fx.dust([1, 0, 0], hold - T, { n: 26, r: 0.85, speed: 13, rise: 1.0, dur: 1.7, seed: 6, ring: 1.6, arc: [2.5, 6.7] });
        w.cam(38, [2.6 - on(k, T, T + 1.2) * 0.5, 0.8, 10 - on(k, T, S) * 1.6], [lerp(0.1, -1.5, on(k, T, S)), lerp(2.4, 2.2, on(k, T, S)), 0], -2);
        w.shade([-0.5, 2, 0], 8);
        if (k > T + 0.28) {
          stage.look.sat = 0.55;
          stage.look.cast = 0x4a4a70;
        }
        if (k >= S) w.shout("着地", { x: 0.32, y: 0.37, size: 380, rot: -0.04, k: 2.4 - 1.4 * ease.out3(ramp(k, S, S + 0.13)), alpha: ramp(k, S, S + 0.06), font: "Dela", fill: "#ffd83a", grow: 0, jit: 0.01, wob: 0 });
      },
    },
    {
      id: "S20b", len: D("N21") + 0.75, say: [["N21", 0.3]],
      cue: [["chalk", 0.35, 0.8], ["land_icon", 0.3 + (line("N21").subs[1]?.at ?? 2) + 0.05, 0.8], ["lock", 0.3 + (line("N21").subs[2]?.at ?? 4), 0.9], ["pop_icon", 0.3 + (line("N21").subs[2]?.at ?? 4) + 0.75, 0.9], ["bowl", 0.3 + (line("N21").subs[3]?.at ?? 5) + 0.1, 0.8]],
      draw: (_, k) => {
        w.mood("noon");
        const g = w.over(), s = stage.h / 1080, W = stage.w / s, H = 1080, q = line("N21").subs.map((x) => x.at + 0.3);
        const tt = keys(k, [[0.05, 0.1, "lin"], [q[1]! - 0.02, 1.68, "lin"], [q[1]! + 0.6, 2.45, "lin"], [q[2]!, 2.88, "lin"], [q[2]! + 0.4, 3.3, "lin"], [q[3]!, 4, "lin"]]) as number;
        const hit = q[2]! + 0.75, eat = q[3]! - 0.05;
        g.save();
        g.scale(s, s);
        if (k < eat) {
          lesson(g, W, H, tt);
          if (k >= hit) {
            const u = k - hit, x = W * 0.56, y = H * 0.735 - H * 0.12;
            const R = H * (0.14 + 0.18 * ease.out3(ramp(u, 0, 0.3)));
            for (const [r, c, n] of [[1.25, "#ff5a48", 13], [0.9, "#ffd24a", 11], [0.5, "#fff6dc", 9]] as [number, string, number][]) {
              g.fillStyle = c;
              g.beginPath();
              for (let i = 0; i < n * 2; i++) {
                const a = (i / (n * 2)) * 6.283 + Math.floor(k * 12) * 0.3, rr = R * r * (i % 2 ? 0.62 : 1) * (0.9 + 0.2 * rnd(i + n));
                g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
              }
              g.fill();
            }
            text(g, "ちゅどん", "150px Rock", x, y - R * 1.35, { fill: "#fff", stroke: "#17324a", w: 26 });
          }
        } else {
          const u = k - eat, T = H * 0.7, bite = Math.floor(k * 5);
          g.fillStyle = "#17324a";
          g.fillRect(0, 0, W, H);
          g.strokeStyle = "rgba(150,200,230,.13)";
          g.lineWidth = 2;
          for (let i = 0; i < 41; i++) { g.beginPath(); g.moveTo(i * 48, 0); g.lineTo(i * 48, H); g.moveTo(0, i * 48); g.lineTo(W, i * 48); g.stroke(); }
          const seat = (i: number): [number, number] => [W * (0.21 + i * 0.29), (bite + i) % 2];
          ["#c8352a", "#4a5a9a", "#f3b51f"].forEach((body, i) => {
            const [x, up] = seat(i);
            suitIcon(g, x, T + 190 - up * 8 + 120 * (1 - ease.back(ramp(u, i * 0.09, i * 0.09 + 0.22))), 4.3, { line: "#0e2234", body });
          });
          g.fillStyle = "#17324a";
          g.fillRect(0, T + 30, W, H - T);
          g.fillStyle = "#5c3a34";
          for (const x of [0.12, 0.85]) g.fillRect(W * x, T + 40, 54, 150);
          g.fillStyle = "#a06a40";
          g.beginPath();
          g.roundRect(W * 0.06, T, W * 0.88, 56, 14);
          g.fill();
          for (const i of [0, 1, 2]) {
            const [x, up] = seat(i), y = T;
            g.fillStyle = "#fffdf4";
            g.beginPath();
            g.ellipse(x, y - 84, 92, 66, 0, 0, 7);
            g.fill();
            g.fillStyle = "#3f8fb0";
            g.beginPath();
            g.arc(x, y - 80, 106, 0, Math.PI);
            g.fill();
            g.fillRect(x - 40, y - 4, 80, 14);
            g.strokeStyle = "#ffcf5a";
            g.lineWidth = 13;
            g.lineCap = "round";
            for (const d of [0, 1]) {
              g.beginPath();
              g.moveTo(x + 28 + d * 24, y - 118 - up * 50);
              g.lineTo(x + 210 + d * 22, y - 270 - up * 60 + d * 26);
              g.stroke();
            }
            g.strokeStyle = "rgba(255,255,255,.55)";
            g.lineWidth = 8;
            for (const d of [-34, 16]) {
              g.beginPath();
              for (let n = 0; n <= 12; n++) g.lineTo(x + d + Math.sin(n * 0.8 + k * 6 + i) * 11, y - 172 - n * 9);
              g.stroke();
            }
          }
        }
        g.restore();
        void clamp;
      },
    },
    {
      id: "S21a", len: BAR * 2, cue: [["waltz", 0, 1], ["beam", 1.28, 0.6, -0.4], ["touch_soft", 1.5, 0.8]],
      draw: (t, k) => {
        dusk(w, { sun: [-0.62, 0.42, 0.56] });
        w.arena.cheer(1, t * 1.33);
        const X = (u: number): number => lerp(-5.2, 0.6, on(u, 0.5, 1.5, "lin")) + (u > 2 ? on(u, 2, 3, "lin") * 5 : 0);
        const h = hops(k), y = hops(t).y;
        w.act(over(h.pose, { at: [X(t), y, 0], yaw: 40 + 120 * on(k, 0.5, 1.5) + 120 * on(k, 2.0, 3.0) - 120 }), "plain");
        w.ride(w.ina, ...asleep(k), 1);
        jets(w, h.thrust * 0.6, t, { feet: 1, back: 0 });
        kiss([X(1.5), 0, 0.2], k - 1.5, 3);
        kiss([-5.2, 0, 0], k + 0.0, 5);
        miss([-34, 0.75, 6], [40, 0.3, -7], t - 0.93);
        miss([34, 5.5, 7], [-30, 5.0, -5], t - 1.36, 0xffb040);
        w.cam(41, [lerp(-3.4, 0.8, on(t, 0.3, 2.6)), 1.15, 11.4], [lerp(-3.6, 1.0, on(t, 0.3, 2.6)), 2.75, 0]);
        w.shade([X(t), 2.4, 0], 7);
      },
    },
    {
      id: "S21b", len: BAR * 2, cue: [["snore", 0.25, 0.7], ["snore", 1.75, 0.7]],
      draw: (t, k) => {
        inside(w, t, { flash: [[0.55, 0xffd070], [1.35, 0xff5a5a], [2.3, 0xffd070]], fov: 35, from: [-0.24, 1.1, 1.38], look: [0, 1.03, 0], roll: 4 * Math.sin((t / BAR) * Math.PI * 2) });
        const s = Math.sin((k / BAR) * Math.PI * 2);
        w.cabin.bag.rotation.z = 0.32 * Math.sin((t / BAR) * Math.PI * 2 - 0.5);
        const [p, m] = asleep(k, 0);
        w.person(w.ina, { ...p, at: [0.012 * s, -0.16 + 0.008 * Math.abs(s), -0.06], hipsTurn: [-8, 0, 3 * s], neck: [8, 0, 8 + 3 * s], head: [12, 9, 12 + 5 * s] }, m);
      },
    },
    {
      id: "S21c", len: BAR * 2, cue: [["beam", 1.1, 0.6, 0.5], ["touch_soft", 1.5, 0.8], ["beam", 1.32, 0.6, -0.5]],
      draw: (t, k) => {
        dusk(w, { sun: [-0.62, 0.52, 0.5] });
        w.arena.cheer(1, t * 1.33);
        const h = hops(k), y = hops(t).y, a = (u: number): number => on(u, 0.5, 1.5, "lin") * 2.1 + on(u, 2, 3, "lin") * 2.1;
        const at = (u: number): V3 => [Math.cos(a(u) + 2.4) * 2.6, 0, Math.sin(a(u) + 2.4) * 2.6];
        const p = at(t);
        w.act(over(h.pose, { at: [p[0], y, p[2]], yaw: -a(k) * 57.3 * 1.5 }), "plain");
        w.ride(w.ina, ...asleep(k), 1);
        jets(w, h.thrust * 0.5, t, { feet: 1, back: 0 });
        for (const [T, sd] of [[0, 2], [1.5, 4]] as [number, number][]) kiss(at(T + 0.01), k - T, sd, 1.2);
        const q = at(1.51);
        miss([-40, 0.6, q[2] - 14], [q[0] + 30, 0.5, q[2] + 12], t - 1.0);
        miss([q[0] + 16, 0.6, 44], [q[0] - 9, 0.5, -30], t - 1.18, 0xffb040);
        miss([36, 0.6, q[2] + 9], [-40, 0.5, q[2] - 9], t - 2.5);
        w.cam(43, [0.6 + p[0] * 0.4, 13.4, 6.4 + p[2] * 0.4], [p[0] * 0.62, 1.4, p[2] * 0.62 - 0.4], 6 * t - 8);
        w.shade([0, 1, 0], 8);
      },
    },
    {
      id: "S21d", len: BAR, cue: [["servo_small", 0.2, 0.6, 0.4], ["servo_small", 0.5, 0.6, -0.4]],
      draw: (t, k) => {
        dusk(w, { sun: [-0.5, 0.45, 0.7] }, { bgBlur: 6, focus: [7, 26, 1] });
        w.arena.cheer(1, t * 1.33);
        const a = on(k, 0.12, 0.36), b = on(k, 0.42, 0.66), tilt = on(k, 0.9, 1.15);
        w.foe("fire", over(P.ready!, { at: [-1.75, 0, 0], yaw: 12, chest: [-2, 0, 0], head: [-14, lerp(-8, 50, a), 10 * tilt], gun: [36, 0, 0], L: { a: [-30, 0, 20], b: [-50, 0, 0] } }));
        w.foe("guard", over(P.ready!, { at: [1.9, 0, -0.2], yaw: -12, chest: [-2, 0, 0], head: [-14, lerp(8, -50, b), -10 * tilt], gun: [36, 0, 0], L: { a: [-30, 0, 20], b: [-50, 0, 0] } }));
        w.cam(30, [0, 2.3, 9.6], [0, 2.75, 0]);
        w.shade([0, 2.4, 0], 5);
        if (k > 0.9) for (const [x, r] of [[0.3, -0.12], [0.72, 0.12]] as [number, number][]) w.shout("?", { x, y: 0.17, size: 150, rot: r, k: ease.back(ramp(k, 0.9, 1.04)), font: "Rock", fill: "#fff" });
      },
    },
    {
      id: "S21e", len: BAR * 2, say: [["N22", 0.35]],
      cue: [["touch_soft", 0, 0.8], ["fist_fire", 0.75, 1.2], ["hit_metal", 1.32, 1.1], ["explode", 1.5, 1.3]],
      draw: (t, k) => {
        dusk(w, { sun: [-0.7, 0.4, -0.2] });
        w.arena.cheer(1, t * 1.33);
        const F = 0.75, H = 1.32, d = t - F, rec = k > F ? Math.exp(-(k - F) * 5) : 0;
        const aim = on(k, 0.25, 0.55, "out");
        w.act(over(blend(P.sink!, over(P.aimR!, { R: { a: [-84 + rec * 24, 4, 6], b: [-4 - rec * 40, 0, 0], grip: 1 }, hips: [0, -1.4, -0.4 - rec * 0.8] }), aim), { at: [2.4, 0, 6], yaw: 188 }), "sharp");
        w.warmth = 1;
        const wr = hero.rig.spot("elbowR", [0, 0, 0]);
        const goal = v([-0.6, 2.5, -15]);
        const go = ease.in(ramp(t, F, H)), at = wr.clone().lerp(goal, go);
        hero.offHand(k >= F);
        if (d >= 0) {
          const dir = goal.clone().sub(wr).normalize();
          if (t < H) fistGo(w, at, [dir.x, dir.y, dir.z], t * 14, 1);
          trail(w, (u) => { const q = wr.clone().lerp(goal, ease.in(ramp(u, F, H))); return [q.x, q.y, q.z]; }, t, { rate: 40, r: 0.42, dur: 0.9, from: F, till: H, up: 0.2, spread: 0.12 });
          if (d < 0.1) fx.burst(wr, 1.8, 0xffd070, 1, 3, 10);
        }
        const e = Math.max(0, k - H);
        w.foe("fire", over(e > 0 ? P.hit! : P.ready!, { at: [-1.6 - e * 5, e > 0 ? Math.max(0, e * 5 - e * e * 5) : 0, -15 - e * 11], yaw: 10, lean: [-e * 80, 0, e * 30], gun: [40, 0, 0] }));
        w.foe("guard", over(e > 0 ? P.hit! : P.ready!, { at: [0.9 + e * 5, e > 0 ? Math.max(0, e * 6 - e * e * 5) : 0, -15.4 - e * 11], yaw: -10, lean: [-e * 90, 0, -e * 30], gun: [40, 0, 0] }));
        if (e > 0) {
          if (e < 0.12) fx.burst(goal, 5, 0xffffff, 1, 2 + Math.floor(e * 24), 12);
          boom(w, [-0.4, 2.2, -17], k - H - 0.16, { size: 2.2, seed: 6 });
          fx.smokeInk(0xffe2a0, 0xf08a3c, 0x6a4a58, 0x3a2434, 0.05);
        }
        stage.look.impact = e > 0 && e < 0.09 ? 1 : 0;
        stage.look.impactA = 0x14111c;
        stage.look.impactB = 0xf5b41d;
        w.cam(40, [4.7, 1.9, 13.2], [0.4, 2.5, -4], -4);
        w.shade([1, 2, 0], 13);
      },
    },
    {
      id: "S21f", len: Math.max(BAR, 0.35 + D("N22") - BAR * 2 + 0.8) + 0.4,
      cue: [["crowd_up", 0, 1.2], ["fist_dock", 0.5, 1], ["servo_small", 1.1, 0.5]],
      draw: (t, k) => {
        dusk(w, { sun: [-0.6, 0.42, 0.62] });
        w.arena.cheer(1, t * 2.2);
        w.versus("解体", "消防", 1, 0, "88");
        const T = 0.5, d = k - T;
        w.act(calm(over(P.stand!, { at: [0, 0, 0], yaw: 14, hips: [0, -0.3 - (d > 0 ? jolt(d, 0.5, 6, 3) : 0), 0], R: { a: [-62 + 30 * on(k, 0.7, 1.2), 0, 12], b: [-24, 0, 0], grip: 0.9 }, head: [2 + 22 * on(k, 1.0, 1.4), -6, 0] }), t), "plain", { look: [0, -0.6 * on(k, 1.0, 1.4)], lid: 0.2 });
        w.ride(w.ina, ...asleep(k), 1);
        const el = hero.rig.spot("elbowR", [0, 0, 0]), fo = hero.rig.spot("elbowR", [0, -1, 0]).sub(el).normalize();
        hero.offHand(k < T);
        if (k < T) {
          const at = el.clone().addScaledVector(fo, (1 - ramp(t, 0, T)) * 9).add(v([0, (1 - ramp(t, 0, T)) * 1.6, 0]));
          fistGo(w, at, [fo.x, fo.y, fo.z], 0, 0.6);
          trail(w, (u) => { const q = el.clone().addScaledVector(fo, (1 - ramp(u, 0, T)) * 9 + 0.8); return [q.x, q.y, q.z]; }, t, { rate: 30, r: 0.24, dur: 0.6, from: -0.2, till: T, up: 0.1, spread: 0.1 });
        } else fx.sparksOut(el, d, { n: 16, speed: 5, color: 0xffe0a0, seed: 3 });
        w.cam(36, [-1.6, 1.1, 8.6 - t * 0.15], [0.1, 2.5, 0], 2);
        w.shade([0, 2, 0], 6);
        void [wob, porthole];
      },
    },
    {
      id: "S22", len: 4.3,
      cue: [["printer", 0.15, 0.9], ["till", 2.55, 0.8]],
      draw: (t, k) => {
        w.mood("dusk");
        const g = w.over(), W = stage.w, H = stage.h, s = H / 1080;
        g.fillStyle = "#f0a848";
        g.fillRect(0, 0, W, H);
        g.fillStyle = "#e58a3c";
        for (let i = 0; i < 9; i++) { g.save(); g.translate(W * 0.5, H * 1.2); g.rotate((i - 4) * 0.36 + t * 0.03); g.beginPath(); g.moveTo(0, 0); g.lineTo(-170 * s, -2200 * s); g.lineTo(170 * s, -2200 * s); g.fill(); g.restore(); }
        g.save();
        g.scale(s, s);
        const n = Math.floor(ramp(k, 0.2, 3.0) * 74);
        slip(g, W / s / 2, lerp(300, 96, on(k, 0.1, 3.0, "lin")), 1180, [
          { a: "時給　座っているだけ", c: "1,500円" }, { a: "危険手当", c: "300円" }, { a: "着地の隙", b: "0回", c: "+500円", ink: "#1f6a4a", big: true }, { a: "いびき", b: "1回", c: "規定なし", ink: "#a8402a", big: true }, { a: "合計", c: "2,300円" },
        ], { title: "明細", to: "稲垣　様", typed: n, lh: 92 });
        g.restore();
      },
    },
  ];
};
