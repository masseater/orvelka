import * as THREE from "three";
import { I, P, breathe, hop, tremble } from "../acting.ts";
import * as cards from "../cards.ts";
import type { Foe } from "../cast/foe.ts";
import type { Reel } from "../film.ts";
import { type V3, blend, ease, hand, jolt, keys, lerp, mix3, on, ramp, wave, wob } from "../kit.ts";
import { dur, line, talk } from "../lines.ts";
import { ball, mesh } from "../geom.ts";
import { jets, stick, trail } from "../props.ts";
import { type Pose, over, reach } from "../rig.ts";
import { printed, sheet } from "../sets/prop.ts";
import { dress, material } from "../shade.ts";
import type { World } from "../world.ts";
import { belly, breadBag, eyesOf, upright, v } from "./common.ts";
import { BAR, asleep, inside } from "./part4.ts";
import { beams, flakes, winter as night } from "./part7.ts";
import { advert } from "./part8.ts";

type Bodies = Parameters<World["person"]>[1];
type Looks = Parameters<World["person"]>[2];

const winter = (...a: Parameters<typeof night>): void => {
  night(...a);
  advert(a[0], 1, 9);
};
const track = (w: World, which: "fire" | "guard", at: V3, to: THREE.Vector3, up = 1, more: Pose = {}): Foe => {
  const d = to.clone().sub(v([at[0], at[1] + 2.9, at[2]])), yaw = (Math.atan2(d.x, d.z) * 180) / Math.PI, pitch = (Math.atan2(d.y, Math.hypot(d.x, d.z)) * 180) / Math.PI;
  return w.foe(which, over(over(blend(P.stand!, P.aimR!, up), { at, yaw: yaw + 4, chest: [-pitch * 0.3, -10 * up, 0], head: [-4 - pitch * 0.5, 14 * up, 0], R: { a: [lerp(-14, -84 - pitch * 0.72, up), 4 * up, 6], b: [-4, 0, 0], grip: 1 } }), more));
};
const muzzle = (f: Foe): THREE.Vector3 => {
  f.group.updateMatrixWorld(true);
  return f.gun.localToWorld(new THREE.Vector3(0, 0.1, f.kind === "fire" ? 5.5 : 6.7));
};

export const part9: Reel = (w) => {
  const { hero, fx, stage } = w;
  const D = dur;
  const s7 = D("S07"), i13 = D("I13"), i14 = line("I14"), s8 = D("S08"), i15 = D("I15"), n36 = D("N36"), n37 = D("N37");
  const half = i14.subs[1]?.at ?? i14.len * 0.62;
  const mid: Bodies = { ...I.sit, head: [-6, 0, 0] };
  const rider = (o: Bodies = {}, m: Looks = {}): void => w.ride(w.ina, { ...mid, ...o }, { eyes: "open", mouth: "smile", blush: 0.9, ...m }, 1);
  const still = (o: Parameters<typeof flakes>[1] = {}): void => flakes(w, { wind: [0.25, -0.62, 0.1], sway: 0.22, size: 0.05, ...o });
  const aloft = (l: Parameters<World["mood"]>[2] = {}): void => {
    winter(w, {}, l, "hush");
    w.arena.cheer(0, 0, 1, new THREE.Vector3(0, 60, 0));
  };
  const HIGH = 66;
  const drift = (t: number): Pose => ({ hips: [0, 0.1 * Math.sin(t * 1.1), 0], hipsTurn: [6 + 1.5 * Math.sin(t * 0.9), 0, 2 * Math.sin(t * 0.7)], L: { a: [-16 + 3 * Math.sin(t * 0.9), 0, 62], b: [-30, 0, 0], grip: 0.25 }, R: { a: [-16 + 3 * Math.sin(t * 0.9 + 1), 0, 62], b: [-30, 0, 0], grip: 0.25 } });
  const snowy = (t: number, o: { eyes?: Looks["eyes"]; mouth?: Looks["mouth"]; brow?: number; look?: [number, number]; blush?: number } & { pose?: Bodies } = {}, view: { from?: V3; look?: V3; fov?: number } = {}): void => {
    inside(w, t, { fov: view.fov ?? 33, from: view.from ?? [0.14, 1.03, 1.72], look: view.look ?? [0.01, 1.0, 0] });
    w.mood("cabin", { sun: [0.1, 0.07, 1], key: 0xfff0e2, amb: 0xd0b4cc, up: 0xb0a0c8, down: 0x94809a });
    w.lamp(0, [0, 1.5, 0.2], 1.7, 0xffb878, 0.3);
    w.cabin.front.visible = true;
    const { pose, ...m } = o;
    w.person(w.ina, { ...I.sit, at: [0, -0.16, -0.06], hips: [0, 0.05, 0], hipsTurn: [-6, 0, 0], head: [-6, 0, 0], ...pose }, { eyes: "open", mouth: "smile", blush: 0.8, ...m });
    fx.snowfall(new THREE.Vector3(0, 1.1, 1.7), w.t, { size: 0.018, wind: [0.05, -0.16, 0], box: [3.2, 2.4, 1.4], sway: 0.05, soft: 0.5 });
  };
  const memory = (n: number, t: number, k: number): void => {
    const set = [
      { mood: { key: 0xffd9a8, amb: 0xe0b2a8, up: 0xd09a90, down: 0xa87870 }, tone: 0xffb878 },
      { mood: { key: 0xc6d2dc, amb: 0xa8acc4, up: 0x8c98b4, down: 0x787c98 }, tone: 0xffc890 },
      { mood: { key: 0xf6dcae, amb: 0xc8a8a4, up: 0xb49a98, down: 0x9a7868 }, tone: 0xffc070 },
    ][n]!;
    inside(w, t, { fov: 29, from: [[-0.3, 1.12, 1.42], [0.36, 1.2, 1.36], [0.02, 1.02, 1.42]][n] as V3, look: [0, 1.06, 0] });
    w.mood("cabin", set.mood, { sat: 0.86 });
    w.lamp(0, [0, 1.5, 0.2], 1.7, set.tone, 0.26);
    const land = 0.06, b = k > land ? Math.exp(-(k - land) * 3.4) * Math.sin((k - land) * 7) : 0;
    const open = on(k, 0.5, 0.66) * (1 - on(k, 1.12, 1.24));
    const [p] = asleep(k, 0.4);
    w.person(w.ina, { ...p, at: [0, -0.16 - 0.012 * b, -0.06] }, { eyes: open > 0.5 ? "peek" : "sleep", look: [0.1, 0.1], mouth: k > 0.62 ? "smile" : "sleep", open: 0.5, blush: 0.9 });
    w.cabin.cushion.scale.set(1, 1 - 0.1 * Math.max(0, b), 1);
    w.later(() => w.cabin.cushion.scale.set(1, 1, 1));
    w.cabin.bag.rotation.z = 0.1 * Math.sin(k * 4);
    if (n === 1) {
      w.stage.look.sat = 0.82;
    }
    const g = w.over(), W = stage.w, H = stage.h;
    const G = g.createRadialGradient(W / 2, H / 2, H * 0.46, W / 2, H / 2, H * 1.02);
    G.addColorStop(0, "rgba(255,246,228,0)");
    G.addColorStop(1, "rgba(255,246,228,.95)");
    g.fillStyle = G;
    g.fillRect(0, 0, W, H);
  };
  const dot = (i: number, at: V3, k: number): void => {
    fx.burst([at[0], at[1] + 0.03, at[2]], 0.42 * k, 0xff4030, 0.9 * k, i, 9);
  };
  const sinkTo = (k: number, T: number): Pose => (k < T ? blend(P.fall!, P.touch!, ease.io(ramp(k, T - 1.1, T - 0.1))) : blend(P.touch!, P.sink!, ease.io(ramp(k, T, T + 1.5))));
  return [
    {
      id: "S43a", len: 2.5, cue: [["foe_aim", 0.55, 1], ["servo_low", 1.5, 1], ["cold_wind", 0, 0.6]],
      draw: (t, k) => {
        winter(w, { sun: [0.35, 0.7, -0.62] });
        w.arena.cheer(0, 0, 1, new THREE.Vector3(0, 2, 0));
        const up = on(k, 0.4, 0.85, "out"), low = on(k, 1.45, 2.1);
        w.act(tremble(over(blend(over(P.stand!, { head: [-4, 0, 0] }), P.coil!, low), { at: [0, 0, 0], yaw: 4 }), t, 0.3 * low), "sharp");
        rider();
        const to = hero.rig.spot("chest", [0, 1, 0]);
        track(w, "fire", [3.4, 0, 14.5], to, up);
        track(w, "guard", [9.6, 0, 13], to, up);
        w.cam(36, [2.7 - t * 0.12, 1.15, -7.6], [1.75, 2.55, 6]);
        w.shade([0, 2, 6], 13);
        stage.look.near = 9;
        beams(w, 0.12);
        flakes(w, { wind: [0.7, -1.6, 0.2] });
      },
    },
    {
      id: "S43b", len: 1.75, cue: [["waltz_swell", 0.75, 1], ["jump", 0.75, 1.3], ["boost", 0.75, 1.1]],
      draw: (t, k) => {
        winter(w, { sun: [-0.5, 0.75, 0.5] });
        w.arena.cheer(0, 0, 1, new THREE.Vector3(0, 6, 0));
        const T = 0.75, d = t - T, y = d > 0 ? 30 * d * d + 6 * d : 0;
        const p = k < T ? blend(P.coil!, over(P.coil!, { hips: [0, -3.4, -1.0], chest: [18, 0, 0] }), on(k, 0, 0.6)) : blend(P.coil!, P.leap!, ease.out3(ramp(k, T, T + 0.2)));
        w.act(tremble(over(p, { at: [0, y, 0], yaw: -16 }), t, k < T ? 0.8 : 0), "sharp", { wipeL: 4, wipeR: 4 });
        rider({}, { eyes: "open", mouth: "smile" });
        jets(w, 1.35 * ramp(t, 0.5, T), t, { feet: 1 });
        if (d > 0) {
          fx.dust([0, 0, 0], d, { n: 44, r: 1.1, speed: 15, rise: 1.6, dur: 1.9, seed: 8, ring: 1.4, arc: [2.35, 6.75] });
          trail(w, (u) => [0, 30 * Math.max(0, u - T) ** 2 + 6 * Math.max(0, u - T) - 0.6, 0], t, { rate: 34, r: 0.7, dur: 1.0, from: T, up: 0 });
          fx.focus(0.5 * (1 - ramp(d, 0.2, 0.8)), 2 + Math.floor(t * 12), { at: [0.5, 0.6] });
        }
        const s = d > 0 ? jolt(d, 0.04, 7, 11) : 0;
        w.cam(44, [-2.5, 0.45 + Math.abs(s), 7.4], [0, 2.1 + Math.min(y * 0.62, 16) + s, 0], -3);
        w.shade([0, 2 + y * 0.6, 0], 7);
        beams(w, 0.12);
        flakes(w, { burst: [0, 0, 0], burstT: Math.max(0, d), power: 1 });
      },
    },
    {
      id: "S43c", len: 1.7, cue: [["rise_air", 0, 1]],
      draw: (t, k) => {
        winter(w, { fog: [0x3c4a7c, 0.45, 60, 240] });
        w.arena.cheer(0, 0, 1, new THREE.Vector3(0, 20, 0));
        const y = lerp(7, 39.5, ease.out(ramp(t, 0, 2.0)));
        w.act(over(blend(P.leap!, P.hang!, on(k, 0.5, 1.7)), { at: [0, y, 0], yaw: 24 + 26 * t, head: [-44, 0, 0] }), "plain", { bright: 1.1 });
        rider();
        jets(w, 1.2 * (1 - ramp(t, 1.0, 1.7)), t, { feet: 1 });
        const to = v([0, y, 0]);
        track(w, "fire", [-7, 0, 13], to);
        track(w, "guard", [9, 0, 11], to);
        trail(w, (u) => [0, lerp(7, 39.5, ease.out(ramp(u, 0, 2.0))) - 1, 0], t, { rate: 16, r: 0.8, dur: 1.5, from: -1.2, up: -0.6 });
        w.cam(52, [1.6, 45, 2.2], [0.1, 0, -0.6], 14 + t * 6);
        w.shade([0, y, 0], 5);
        stage.look.near = 14;
        flakes(w, { wind: [0.3, 3.5, 0.1], box: [40, 40, 40] });
      },
    },
    {
      id: "S44a", len: 3.6, cue: [["high_wind", 0, 1], ["fan_soft", 0.8, 0.8]],
      draw: (t, k) => {
        aloft({ bgBlur: 0 });
        const y = HIGH - 9 * Math.exp(-t * 1.5);
        w.act(over(over(P.hang!, drift(k)), { at: [0, y, 0], yaw: -28 + 5 * t, head: [-10, 0, 0] }), "plain");
        rider({}, { eyes: "open" });
        w.cam(38, [-15.5 + t * 0.35, HIGH + 7.5, 23], [1.4, HIGH - 3.6, 0]);
        w.shade([0, y, 0], 6);
        stage.look.near = 30;
        beams(w, 0.1);
        still({ box: [50, 34, 50], size: 0.07 });
      },
    },
    {
      id: "S44b", len: 0.75 + s7 + 0.75, say: [["S07", 0.75]], cue: [["servo_small", 0.3, 0.5]],
      draw: (t, k) => {
        aloft({ bgBlur: 5, focus: [4, 40, 0.8] });
        const dn = on(k, 0.25, 0.65);
        w.act(over(over(P.hang!, drift(k + 3)), { at: [0, HIGH, 0], yaw: 24, head: [lerp(-8, 26, dn), 4, 0] }), "soft", { mouth: talk("S07", t - 0.75), look: [0, -0.7 * dn], lid: k > 1.0 + s7 && k < 1.12 + s7 ? 0.95 : 0.22 });
        rider();
        const e = eyesOf(w), h = hand(t, 0.02, 4);
        w.cam(33, [e.x - 1.15 + h[0], e.y - 1.0 + h[1], e.z + 4.1], [e.x + 0.12, e.y - 0.52, e.z]);
        w.shade(e, 3);
        stage.look.near = 4.5;
        still();
      },
    },
    {
      id: "S44c", len: 0.55 + i13 + 0.6, say: [["I13", 0.55]],
      draw: (t, k) => {
        const m = talk("I13", t - 0.55), up = on(k, 0.2, 0.5);
        snowy(t, { look: [-0.5 + 0.5 * up, lerp(0.1, 0.7, up)], mouth: m > 0.45 ? "a" : m > 0.15 ? "i" : "smile", eyes: k > 0.3 && k < 0.42 ? "sleep" : "open", pose: { head: [-6 - 10 * up, -14 + 10 * up, 0], handL: { at: [0.06, 0.8, 0.25] }, handR: { at: [-0.06, 0.8, 0.25] } } });
      },
    },
    {
      id: "S44d", len: 0.4 + half + 0.05, say: [["I14", 0.4]],
      draw: (t, k) => {
        aloft({ bgBlur: 3, focus: [8, 70, 0.7] });
        const n = on(k, 0.9, 1.4);
        w.act(over(over(P.hang!, drift(k + 5)), { at: [0, HIGH, 0], yaw: 14, head: [22 - 4 * n, 6, 5 * n] }), "plain", { look: [0, -0.7] });
        rider({ head: [-20, 0, 0] }, { look: [0, 0.6], mouth: talk("I14", t - 0.4) > 0.35 ? "a" : "smile" });
        w.cam(34, [2.7 - t * 0.12, HIGH + 1.0, 8.6], [-0.15, HIGH + 2.25, 0]);
        w.shade([0, HIGH + 2, 0], 5);
        stage.look.near = 8;
        still();
      },
    },
    {
      id: "S44e", len: i14.len - half + 0.75,
      draw: (t, k) => {
        const m = talk("I14", t + half), end = i14.len - half, glad = on(k, end - 0.1, end + 0.2);
        snowy(t, { eyes: glad > 0.5 ? "smile" : "open", mouth: m > 0.45 ? "a" : m > 0.15 ? "i" : "smile", look: [0.05, 0.5], brow: 0.3, pose: { head: [-12, 6, 5], neck: [0, 0, 3] } }, { from: [-0.12, 1.07, 1.56], fov: 29, look: [0, 1.04, 0] });
      },
    },
    {
      id: "S45a", len: 1.35 + s8 + 0.7, say: [["S08", 1.35]], cue: [["wiper", 0.55, 0.9]],
      draw: (t, k) => {
        aloft({ bgBlur: 5, focus: [4, 40, 0.8] });
        const flick = Math.sin(Math.PI * ramp(k, 0.55, 0.95)), m = on(t, 0, 3, "lin");
        w.act(over(over(P.hang!, drift(k + 8)), { at: [0, HIGH, 0], yaw: 8, head: [18, 0, 0] }), k < 0.45 ? "plain" : k < 1.2 ? "tiny" : "wide", { look: [0, -0.5], wipeL: 58 * flick, wipeR: 58 * flick, mouth: talk("S08", t - 1.35), lid: k > 1.18 && k < 1.28 ? 0.95 : 0 });
        rider();
        const e = eyesOf(w);
        w.cam(lerp(30, 27, m), [e.x - 0.5, e.y - 0.35, e.z + 3.5], [e.x, e.y - 0.12, e.z]);
        w.shade(e, 2);
        stage.look.near = 3.6;
        still();
      },
    },
    {
      id: "S45b", len: 0.5 + i15 + 0.45, say: [["I15", 0.5]],
      draw: (t, k) => {
        const m = talk("I15", t - 0.5), side = on(k, 0.15, 0.4);
        snowy(t, { eyes: k > 0.2 && k < 0.32 ? "sleep" : "open", look: [-0.7 * side, 0.25], mouth: m > 0.45 ? "a" : m > 0.15 ? "i" : "smile", blush: 1, brow: -0.2, pose: { head: [-4, 16 * side, 6 * side], neck: [0, 0, 2] } }, { from: [0.1, 1.07, 1.52], fov: 28, look: [0, 1.05, 0] });
      },
    },
    { id: "S45c", len: BAR, cue: [["waltz_memory", 0, 1]], draw: (t, k) => memory(0, t, k) },
    { id: "S45d", len: BAR, cue: [["rain_in", 0, 0.5]], draw: (t, k) => memory(1, t, k) },
    { id: "S45e", len: BAR, draw: (t, k) => memory(2, t, k) },
    {
      id: "S46a", len: 2.9, say: [["N36", 1.45]], cue: [["fall_quiet", 0, 1], ["foe_servo", 0.2, 0.9]],
      draw: (t, k) => {
        winter(w, { sun: [0.2, 0.75, -0.62], fog: [0x3c4a7c, 0.7, 34, 190] });
        w.arena.cheer(0, 0, 1, new THREE.Vector3(0, 10, 0));
        const y = lerp(19.5, 10.2, ramp(t, 0, 2.9)), x = 1.1 * Math.sin(t * 1.3 + 0.4);
        w.act(over(blend(P.hang!, P.fall!, on(k, 0.2, 1.2)), { at: [x, y, 0], yaw: 4, head: [30, 0, 0] }), "plain", { look: [0, -0.8] });
        rider({}, { eyes: "open" });
        const to = v([x, y - 0.2, 0]);
        track(w, "fire", [-3.9, 0, 9.4], to);
        track(w, "guard", [4.4, 0, 10], to);
        w.cam(47, [0.25, 0.7, 17.4], [0.2, lerp(11.2, 8.0, on(t, 0, 2.9)), 0]);
        w.shade([0, 4, 7], 13);
        stage.look.near = 16;
        beams(w, 0.14);
        still({ wind: [0.4, -1.4, 0.2] });
      },
    },
    {
      id: "S46b", len: 2.1, cue: [["foe_servo", 0.1, 1], ["lock", 1.35, 0.9]],
      draw: (t, k) => {
        winter(w, { sun: [0.05, 0.98, 0.18] });
        const x = 0.7 * Math.sin(t * 1.9 + 0.3) * (1 - 0.6 * ramp(t, 1.0, 1.8)), z = 0.35 * Math.cos(t * 1.4), y = lerp(10.6, 6.4, ramp(t, 0, 2.1));
        w.act(over(P.fall!, { at: [x + 0.05 * y * 0, y, z], yaw: 4 }), "plain");
        const lag = (u: number, s: number): V3 => {
          const q = Math.max(0, u);
          return [0.7 * Math.sin(q * 1.9 + 0.3) * (1 - 0.6 * ramp(q, 1.0, 1.8)) + s * 0.5 * (1 - on(t, 0.6, 1.35)), 0, 0.35 * Math.cos(q * 1.4) + 0.4 * s * (1 - on(t, 0.6, 1.35)) - y * 0.18];
        };
        const a = lag(k - 0.16, 1), b = lag(k - 0.22, -1), jt = 0.03 * wob(t * 19, 3) * (1 - on(t, 1.2, 1.4));
        a[0] += jt;
        b[2] += jt;
        fx.beam([-9, 5.2, 11], a, 0.035, 0xff3a30, t, 0.75);
        fx.beam([10, 5.6, 11], b, 0.035, 0xff3a30, t, 0.75);
        dot(3, a, 1);
        dot(5, b, 1);
        w.cam(38, [2.6, 4.2, 5.4], [0, 0.1, -1.2], 5);
        w.shade([0, 4.6, 0], 7);
        still({ size: 0.035, box: [16, 10, 16] });
      },
    },
    {
      id: "S46c", len: 2.0, cue: [["beam_near", 0.28, 1.1, 0.5], ["beam_near", 0.42, 1.1, -0.5]],
      draw: (t, k) => {
        winter(w, { sun: [-0.4, 0.75, 0.55] });
        w.arena.cheer(0, 0, 1, new THREE.Vector3(0, 2, 0));
        const y = lerp(2.75, 1.5, ramp(t, 0, 2.0));
        w.act(over(P.fall!, { at: [0, y, 0], yaw: 18, head: [22, 0, 0] }), "plain", { look: [0, -0.8] });
        rider({}, { eyes: "sleep" });
        jets(w, 0.5, t, { feet: 1, back: 0 });
        fx.shot([44, 1.5, 11], [-66, 0.1, -16.5], t - 0.26, { speed: 190, len: 26, w: 0.62, color: 0xff4a5e });
        fx.shot([-46, 1.6, 12], [69, 0.2, -17.5], t - 0.4, { speed: 190, len: 26, w: 0.62, color: 0xffb040 });
        const f = Math.max(Math.exp(-Math.abs(t - 0.52) * 9), Math.exp(-Math.abs(t - 0.68) * 9));
        w.lamp(0, [0.2, 0.6, 1.2], 5, 0xff7a60, 1.1 * f);
        w.cam(41, [-3.2, 0.9, 10.2], [0.1, 2.95, 0], 2);
        w.shade([0, 2, 0], 7);
        stage.look.near = 9;
        still();
      },
    },
    {
      id: "S47a", len: 1.7 + n37 + 1.9, say: [["N37", 1.95]], cue: [["hush", 0, 1], ["waltz_end", 1.95 + n37 + 0.35, 1]],
      draw: (t, k) => {
        winter(w, { sun: [-0.45, 0.72, 0.6] }, { bgBlur: 7, focus: [3, 20, 1] }, "hush");
        const T = 1.55, y = k < T ? 0.84 * (1 - ease.io(ramp(t, -0.6, T)) * 1) : 0;
        w.act(over(sinkTo(k, T), { at: [0, y, 0], yaw: 10 }), "plain");
        w.warmth = 1;
        const c: V3 = [-1.75, 0.42, 3.3];
        w.cam(29, c, [0.12, 0.56, 0.35]);
        w.shade([0, 0.8, 0.2], 2.6);
        stage.look.near = 3.2;
        fx.snowfall(new THREE.Vector3(0, 1, 1), w.t, { size: 0.017, wind: [0, -0.36, 0], box: [7, 4, 7], sway: 0.0, soft: 0.35 });
        const flake = w.prop("flake", "cel", () => mesh(ball(0.036, 14), material({ inks: { 0: { base: 0xffffff, shade: 0xb9c6ee, line: 0.4 } } }), false));
        const land = T + n37 + 0.85, toe = hero.rig.spot("toeR", [0, 0.2, 0.9]);
        const q = Math.max(0, land - t);
        flake.position.set(toe.x + 0.06 * Math.sin(q * 3.2) * Math.min(1, q), toe.y + 0.03 + q * 0.42, toe.z + 0.05);
        flake.visible = q < 2.4;
      },
    },
    {
      id: "S47b", len: 2.5,
      draw: (t, k) => {
        const listen = on(k, 1.1, 1.5);
        snowy(t, { eyes: "sleep", mouth: "smile", blush: 1, pose: { head: [2 + 1.5 * Math.sin(k * 1.2), 0, 5 * listen], neck: [2, 0, 3 * listen] } }, { from: [0.0, 1.05, 1.6], fov: 30, look: [0, 1.02, 0] });
      },
    },
    {
      id: "S47c", len: 5.0,
      draw: (t, k) => {
        winter(w, { sun: [-0.4, 0.75, 0.5] }, {}, "hush");
        w.arena.cheer(0, 0, 1, new THREE.Vector3(0, 2, 0));
        w.act(breathe(over(P.sink!, { at: [0, 0, 0], yaw: 8, head: [18, 0, 0] }), t), "soft", { look: [0, -0.6] });
        rider({}, { eyes: "sleep" });
        const low = on(k, 1.0, 2.4);
        w.foe("fire", over(blend(P.aimR!, P.stand!, low), { at: [-5.4, 0, 5.4], yaw: 132, head: [4 * low, 0, 0] }));
        w.foe("guard", over(blend(P.aimR!, P.stand!, low), { at: [5.7, 0, 5.8], yaw: 230, head: [4 * low, 0, 0] }));
        w.cam(35, [0.4, 1.3 + 0.3 * on(t, 0, 5), 14.2 + 2.0 * on(t, 0, 5)], [0.1, 3.15, 0]);
        w.shade([0, 2, 3], 11);
        stage.look.near = 16;
        beams(w, 0.12);
        still();
        stage.look.fade = on(t, 4.2, 5.0, "lin");
      },
    },
    {
      id: "S48a", len: 10.4, cue: [["snow_street", 0, 1], ["paper_slap", 0.72, 0.9], ["paper_rub", 1.1, 0.7], ["servo", 2.6, 0.5]],
      draw: (t, k) => {
        w.show("street");
        w.mood("street", { sky: "dawn", snow: 0.8, snowCel: 0.5, key: 0xfff0dc, amb: 0xb4bcec, up: 0xb8c8f0, down: 0xb0b0cc, fog: [0xe8ecf6, 0.6, 14, 90] }, { bgBlur: 6, focus: [5, 26, 0.8] });
        w.street.flyers.visible = false;
        const press = on(k, 0.3, 0.72, "out3"), rub = on(k, 1.05, 2.0), off = on(k, 2.3, 3.3);
        let tip = mix3([1.1, 2.1, 1.2], [-0.08, 1.5, 0.25], press);
        tip = mix3(tip, [0.17, 1.53, 0.23], rub);
        tip = mix3(tip, [1.0, 1.25, 1.25], off);
        const crouched = over(P.crouch!, { hips: [0, -3.6, -1.2], hipsTurn: [16, 0, 0], chest: [8, 0, 0], head: [6, 30, 0], footL: { at: [0.8, 0, 0.8], yaw: 20 }, footR: { at: [-0.8, 0, 0.8], yaw: -20 }, L: { a: [-20, 0, 24], b: [-60, 0, 0], grip: 0.6 }, R: { a: [-60, 0, 24], b: [-34, 0, 0], grip: 0.02 }, knees: 30 });
        const see = on(k, 5.6, 6.2);
        w.act(breathe(over(crouched, { at: [2.3, 0, 1.2], yaw: -38, head: [10, lerp(36, 6, see), 0] }), k), "plain", { look: [lerp(-0.4, 0.4, see), -0.35], lid: k > 4.2 && k < 4.32 ? 0.95 : 0.16 });
        reach(hero.rig, "R", v(tip), { tip: [0.4, -1.55, 0], bone: "tipsR" });
        const strip = w.prop("strip", "cel", () => mesh(dress(new THREE.CylinderGeometry(0.2135, 0.2135, 0.135, 24, 1, true, -1.2, 2.4), 0), printed(sheet(1200, 330, (g, W, H) => {
          g.fillStyle = "#fffdf4";
          g.fillRect(0, 0, W, H);
          g.strokeStyle = "#c8281e";
          g.lineWidth = 18;
          g.strokeRect(16, 16, W - 32, H - 32);
          cards.text(g, "決まりました", "178px Yusei", W / 2, H * 0.53, { fill: "#c8281e" });
        }), { cel: true, line: 0.8, blank: true }), true));
        strip.visible = press > 0.3;
        const set = press > 0.97;
        strip.position.set(set ? 0 : tip[0] + 0.1, set ? 1.5 : tip[1] + 0.02, set ? 0 : tip[2] - 0.26);
        strip.rotation.set(0, set ? 0 : 0.3 * (1 - press), 0.11);
        w.person(w.ina, { ...I.stand, at: [0.78, 0, 1.75], yaw: lerp(-150, -120, on(k, 3.8, 4.4)), head: [-8 - 6 * see, 14 * see, 4], chest: [1.2 * Math.sin(k * 1.4), 0, 0], handL: { at: [0.1, 0.84, 0.24] }, handR: { at: [-0.1, 0.84, 0.24] } }, { eyes: "open", mouth: "smile", blush: 1 });
        stick(breadBag(w), w.ina.doll.bones.chest!, [0, -0.32, 0.2], [0.1, 0.4, 0], 0.95);
        const m = on(t, 2.4, 5.2, "io5");
        const c = mix3([-0.22, 1.66, 1.34], [-2.6, 1.5, 7.6], m), l = mix3([0, 1.58, 0.1], [0.55, 1.75, 0.2], m);
        w.cam(lerp(33, 37, m), c, l);
        w.shade([1.2, 2, 0.6], 7);
        stage.look.near = lerp(2.2, 9, m);
        flakes(w, { wind: [0.3, -0.7, 0.1], size: lerp(0.012, 0.04, m), box: [lerp(8, 34, m), lerp(6, 20, m), lerp(8, 34, m)] });
        stage.look.fade = 1 - on(t, 0, 0.7, "lin");
        const slide = ease.out3(ramp(k, 5.3, 5.75));
        if (slide > 0) {
          const g = w.over(), s = stage.h / 1080;
          g.save();
          g.scale(s, s);
          g.translate(lerp(-420, 392, slide), 560);
          g.rotate(-0.028);
          g.shadowColor = "rgba(30,16,50,.45)";
          g.shadowBlur = 30;
          g.shadowOffsetY = 12;
          g.fillStyle = "#f8dc6c";
          g.fillRect(-300, -330, 600, 660);
          g.shadowColor = "transparent";
          g.fillStyle = "#c8281e";
          g.fillRect(-300, -330, 600, 26);
          g.fillRect(-300, 304, 600, 26);
          for (const [d, c] of [[4, "#c8281e"], [0, "#1d1a22"]] as [number, string][]) cards.text(g, "中の人、急募", "92px Dela", d, -222 + d, { fill: c, sx: 0.94 });
          g.fillStyle = "#1d1a22";
          g.fillRect(-256, -146, 512, 5);
          ([["声", "Irodori-TTS"], ["楽器", "VSCO 2 CE"], ["物音", "Freesound"], ["絵と動き", "three.js"]] as [string, string][]).forEach(([a, b], i) => {
            cards.text(g, a, "40px ZenK", -252, -78 + i * 92, { fill: "#c8281e", align: "left" });
            cards.text(g, b, "44px ZenK", 254, -78 + i * 92, { fill: "#1d1a22", align: "right" });
          });
          g.restore();
        }
        stage.look.fade = Math.max(stage.look.fade, on(t, 10.0, 10.4, "lin"));
      },
    },
    {
      id: "S48b", len: 9.6,
      cue: [["printer", 0.25, 0.9], ["till", 2.7, 0.8], ["snore", 4.6, 1.3], ["pen", 6.0, 1], ["pen", 6.5, 1]],
      draw: (t, k) => {
        w.mood("snow");
        const g = w.over(), W = stage.w, H = stage.h, s = H / 1080;
        const G = g.createLinearGradient(0, 0, 0, H);
        G.addColorStop(0, "#26356e");
        G.addColorStop(1, "#5d74b8");
        g.fillStyle = G;
        g.fillRect(0, 0, W, H);
        for (let i = 0; i < 150; i++) {
          const a = Math.abs(Math.sin(i * 91.7) * 43758.5) % 1, b = Math.abs(Math.sin(i * 37.3) * 24634.6) % 1, c = Math.abs(Math.sin(i * 11.9) * 9631.2) % 1;
          g.fillStyle = `rgba(240,245,255,${0.35 + 0.5 * c})`;
          g.beginPath();
          g.arc(((a + 0.02 * Math.sin(t * (0.5 + b) + i)) % 1) * W, ((b + t * (0.02 + 0.03 * c)) % 1) * H, (3 + 6 * c) * s, 0, 7);
          g.fill();
        }
        g.save();
        g.scale(s, s);
        const n = Math.floor(ramp(k, 0.3, 3.0) * 74);
        cards.slip(g, W / s / 2, lerp(300, 118, on(k, 0.2, 3.0, "lin")), 1180, [
          { a: "時給　座っているだけ", c: "3,000円" }, { a: "着地の隙", b: "0回", c: "+500円", ink: "#1f6a4a", big: true }, { a: "いびき", b: "0回", c: "規定なし", ink: "#a8402a", big: true }, { a: "合計", c: "3,500円" },
        ], { title: "明細", to: "稲垣　様", typed: n, lh: 100, strike: { row: 2, k: ramp(k, 6.0, 7.0), with: "1回", w: 118 } });
        g.restore();
        const u = k - 4.6;
        if (u > 0) w.shout("ぐう", { x: 0.893 + u * 0.004, y: 0.42 - 0.012 * u, size: 124, rot: 0.08, k: 0.92 + 0.1 * Math.sin(u * 2), font: "Mincho", fill: "#ffe2b0", grow: 0, alpha: on(u, 0, 0.4) * (1 - on(u, 2.0, 2.8)) });
        stage.look.fade = Math.max(1 - on(t, 0, 0.4, "lin"), on(t, 9.0, 9.6, "lin"));
      },
    },
  ];
};
void [hop, keys, wave, belly, upright];
