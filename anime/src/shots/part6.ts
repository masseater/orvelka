import * as THREE from "three";
import { I, P, breathe, walk } from "../acting.ts";
import type { Reel } from "../film.ts";
import { type V3, blend, ease, hand, jolt, lerp, mix3, on, ramp } from "../kit.ts";
import { dur, talk } from "../lines.ts";
import { leaf, stick } from "../props.ts";
import { over, reach } from "../rig.ts";
import { dress } from "../shade.ts";
import { mesh } from "../geom.ts";
import { printed } from "../sets/prop.ts";
import { belly, breadBag, leaves, pile, scatter, v } from "./common.ts";


export const part6: Reel = (w) => {
  const { hero, stage } = w;
  const a2 = dur("A02"), s4 = dur("S04"), i8 = dur("I08");
  const glass = document.createElement("canvas");
  glass.width = 1000;
  glass.height = 400;
  const seen = new THREE.CanvasTexture(glass);
  const reflect = (k: number, t: number): void => {
    const g = glass.getContext("2d")!;
    const G = g.createLinearGradient(0, 0, 0, 400);
    G.addColorStop(0, "#14121f");
    G.addColorStop(1, "#241c2c");
    g.fillStyle = G;
    g.fillRect(0, 0, 1000, 400);
    const D = g.createLinearGradient(0, 60, 0, 300);
    D.addColorStop(0, "#ffb46a");
    D.addColorStop(1, "#ffe2a8");
    g.fillStyle = D;
    g.fillRect(330, 62, 340, 226);
    g.fillStyle = "rgba(255,190,120,.42)";
    g.beginPath();
    g.moveTo(330, 288);
    g.lineTo(670, 288);
    g.lineTo(800, 400);
    g.lineTo(200, 400);
    g.fill();
    const s = lerp(1.25, 0.42, k), x = lerp(548, 512, k), foot = lerp(372, 296, k), step = Math.sin(t * 6.6);
    g.save();
    g.translate(x, foot);
    g.scale(s, s);
    g.fillStyle = "rgba(40,20,40,.4)";
    g.beginPath();
    g.ellipse(0, 26, 40, 60, 0, 0, 7);
    g.fill();
    g.fillStyle = "#5b5364";
    g.fillRect(-23, -66 + Math.max(0, step) * 7, 19, 66 - Math.max(0, step) * 14);
    g.fillRect(4, -66 + Math.max(0, -step) * 7, 19, 66 - Math.max(0, -step) * 14);
    g.fillStyle = "#efe6ea";
    g.beginPath();
    g.moveTo(-30, -168);
    g.quadraticCurveTo(0, -184, 30, -168);
    g.lineTo(40, -54);
    g.lineTo(-40, -54);
    g.fill();
    g.fillStyle = "#cfc3d4";
    g.fillRect(-46, -160, 15, 74);
    g.fillRect(31, -160, 15, 74);
    g.fillStyle = "#5d4038";
    g.beginPath();
    g.ellipse(0, -204, 38, 32, 0, 0, 7);
    g.fill();
    g.fillStyle = "#fffaf2";
    g.beginPath();
    g.ellipse(0, -226, 42, 27, 0, 0, 7);
    g.fill();
    g.fillStyle = "#8fb0dc";
    g.fillRect(-39, -218, 78, 7);
    g.restore();
    seen.needsUpdate = true;
  };
  const eve = (): void => {
    w.show("garage");
    w.mood("garageEve");
    w.garage.open(0.72);
    w.garage.lit(0.06, 0.75);
    w.garage.chair.visible = false;
  };
  const wrap = (): THREE.Mesh => w.prop("notice", "cel", () => mesh(dress(new THREE.CylinderGeometry(0.224, 0.224, 0.6, 24, 1, true, -1.02, 2.04), 0), printed(w.notice, { cel: true, line: 0.7 }), true));
  const old = (): void => {
    w.show("street");
    w.mood("autumn", { fog: [0xc9c6cc, 0.6, 12, 80] }, { bgBlur: 6, focus: [5, 26, 0.8] });
    w.street.flyers.visible = false;
    const u = w.street.leadMat.uniforms.uDim!;
    u.value = 0.8;
    w.later(() => {
      u.value = 1;
    });
  };
  return [
    {
      id: "S29a", len: 1.5 + a2 + 0.35, say: [["A02", 1.5]],
      cue: [["wind", 0, 1], ["slap_big", 0.86, 1], ["chime", 1.05, 0.7]],
      draw: (t, k) => {
        old();
        const hit = 0.88, d = t - hit;
        w.street.lead.rotation.set(d < 0 ? 0.02 * Math.sin(t * 5) : 0, 0, d < 0 ? 0.03 : -0.025);
        const n = wrap(), go = on(k, 0.68, hit, "in");
        n.visible = k > 0.6;
        n.position.set(lerp(0.5, 0, go), 1.6 + lerp(0.25, 0, go), lerp(1.5, 0, go));
        n.rotation.set(0, 0, lerp(-0.35, -0.025, go));
        n.scale.setScalar(d >= 0 && d < 0.06 ? 1.05 : 1);
        leaves(w, t + 2, [0, 0, -0.1], { box: [7, 3.6, 1.1], lie: 0 });
        const j = jolt(d, 0.03, 9, 12), push = on(t, 1.6, 1.5 + a2, "io");
        w.cam(lerp(33, 29, push), [-0.22 + j + 0.1 * push, 1.72 - 0.05 * push, 1.34], [0.0, 1.62 + j, 0.1]);
        w.shade([0, 1.6, 0.2], 1.6);
        stage.look.near = 2.2;
        if (d >= 0 && d < 0.75) w.shout("ばしん", { x: 0.76, y: 0.34, size: 165, rot: -0.12, k: ease.back(ramp(d, 0, 0.12)), font: "Rock", fill: "#1d1a22", grow: 0.1 });
      },
    },
    {
      id: "S29b", len: 3.7,
      cue: [["wind", 0, 1], ["paper_fall", 0.95, 1], ["servo_small", 0.75, 0.5]],
      draw: (t, k) => {
        old();
        wrap().position.set(0, 1.6, 0);
        wrap().rotation.set(0, 0, -0.025);
        wrap().scale.setScalar(1);
        const drop = 0.9, open = on(k, drop - 0.15, drop + 0.15), sag = on(k, 1.9, 2.9);
        const base = over(P.crouch!, { at: [2.3, 0, 1.2], yaw: -38, hips: [0, -3.6 - 0.3 * sag, -1.2], hipsTurn: [16, 0, 0], chest: [8 + 7 * sag, 0, 0], head: [10 + 10 * sag, 34 - 8 * sag, 0], knees: 30, footL: { at: [0.8, 0, 0.8], yaw: 20 }, footR: { at: [-0.8, 0, 0.8], yaw: -20 }, L: { a: [-46, 0, 20], b: [-62, 0, 0], c: [0, 84, 0], grip: lerp(0.34, 0.05, open) }, R: { a: [-60, 0, 24], b: [-34, 0, 0], grip: 0.3 } });
        w.act(breathe(base, t), k < 1.5 ? "tiny" : "sad", { look: [-0.4, -0.25] });
        reach(hero.rig, "R", v(mix3([0.75, 1.72, 1.0], [1.0, 0.85, 1.25], sag)), { tip: [0.4, -1.55, 0], bone: "tipsR" });
        const f = hero.rig.spot("fingersL", [-0.5, -0.3, 0]);
        const p = pile(w), left = 1 - ramp(k, drop, drop + 0.9);
        p.position.set(f.x, f.y + 0.06, f.z);
        p.rotation.set(0.25 * open, -0.5, 0.3 * open);
        p.scale.set(1, Math.max(0.05, left), 1);
        p.visible = left > 0.02;
        const one = w.prop("oneflyer", "cel", () => leaf(0.42, 0.588, 0.4, w.flyer, 0.6));
        stick(one, hero.rig.bones.tipsR!, [0.35, -1.0, 0.35], [0, 1.2, 0.2], 1);
        scatter(w, t - drop, [f.x, f.y + 0.05, f.z], [-1.9, 0, 0.5], 34);
        leaves(w, t + 6, [-0.6, 0, 1.2], { box: [12, 5, 6], lie: 0.3 });
        const h = hand(t, 0.012);
        w.cam(37, [-2.2 + h[0], 1.55 + h[1], 7.4], [1.45, 1.8, 0.2]);
        w.shade([0.6, 1.8, 0.8], 7);
        stage.look.near = 9;
      },
    },
    {
      id: "S30a", len: 1.0 + s4 + 0.7, say: [["S04", 1.0]],
      cue: [["evening", 0, 0.8]],
      draw: (t) => {
        eve();
        const m = talk("S04", t - 1.0);
        w.act(breathe(over(P.sit!, { at: [-2.3, 0, -2.3], yaw: 172, chest: [12, 0, 0], head: [16, 0, 0] }), t), "sad", { mouth: m, look: [-0.25, -0.35], bright: 0.8 });
        w.person(w.ina, { at: [0.95, 0, 3.3], yaw: 200, head: [-10, 6, 0], handL: { at: [0.07, 0.86, 0.24] }, handR: { at: [-0.07, 0.86, 0.24] } }, { eyes: "open", look: [0, 0.4], mouth: "smile", blush: 0.5 });
        stick(breadBag(w), w.ina.doll.bones.chest!, [0, -0.32, 0.2], [0.1, 0.4, 0], 0.95);
        const h = hand(t, 0.008, 1);
        w.cam(39, [-0.55 + h[0], 1.75 + h[1], -7.0 + 0.55], [-1.38, 1.72, 0], 0);
        w.shade([-1, 1.5, 0], 6.5);
        w.lamp(1, [-1.6, 2.8, -5.0], 3.6, 0xc8a8d0, 0.5);
        stage.look.near = 6;
        stage.look.bgBlur = 4;
      },
    },
    {
      id: "S30b", len: 0.75 + i8 + 1.7, say: [["I08", 0.75]],
      cue: [["cloth", 0.75 + i8 + 0.45, 0.6]],
      draw: (t, k) => {
        eve();
        const m = talk("I08", t - 0.75), e = 0.75 + i8, cap = on(k, e + 0.25, e + 0.6), done = on(k, e + 1.05, e + 1.35), tug = Math.sin(Math.PI * ramp(k, e + 0.6, e + 1.0));
        const up: V3 = [-0.15, 1.345, 0.2], low: V3 = [-0.07, 0.86, 0.24], lift = cap * (1 - done);
        w.person(w.ina, { at: [0.95, 0, 3.3], yaw: 200, head: [-8 + 14 * cap * (1 - 0.5 * done) + 10 * tug, 5, 3], neck: [4 * cap, 0, 0], handL: { at: [0.07, 0.86, 0.24] }, handR: { at: mix3(low, [up[0], up[1] - 0.025 * tug, up[2]], lift), hint: mix3([-0.3, -1, -0.2], [-1, -0.6, 0.4], lift), turn: [0, 0, -66 * lift] } }, { eyes: k > 0.3 && k < 0.42 ? "sleep" : cap > 0.4 && done < 0.5 ? "half" : "open", look: [0, k > 0.35 ? -0.1 : 0.5], mouth: m > 0.45 ? "a" : m > 0.18 ? "o" : k < 0.35 ? "smile" : k > e + 0.1 ? "smile" : "line", brow: 0.5, blush: 0.5 });
        w.ina.hat({ up: -0.012 * lift * tug, pitch: 9 * lift * tug + 3 * Math.max(lift, done) });
        stick(breadBag(w), w.ina.doll.bones.chest!, [0, -0.32, 0.2], [0.1, 0.4, 0], 0.95);
        const h = hand(t, 0.006, 2);
        w.cam(29, [0.4 + h[0], 1.36 + h[1], 1.35], [0.92, 1.2, 3.25]);
        w.shade([0.95, 1.1, 3.3], 2.2);
        w.lamp(0, [0.2, 1.8, 2.2], 2.4, 0xffd8c0, 0.5);
        stage.look.near = 3;
        stage.look.focus = [1.6, 5, 1];
        stage.look.bgBlur = 7;
      },
    },
    {
      id: "S30c", len: 4.6,
      cue: [["step_far", 0.35, 0.8], ["step_far", 0.85, 0.74], ["step_far", 1.35, 0.66], ["step_far", 1.85, 0.58], ["step_far", 2.35, 0.5], ["step_far", 2.85, 0.42], ["step_far", 3.35, 0.34], ["servo_small", 3.45, 0.4]],
      draw: (t, k) => {
        eve();
        const go = ramp(k, 0.2, 3.7), dip = on(k, 3.4, 4.1);
        reflect(go, k);
        w.act(breathe(over(P.sit!, { at: [-2.3, 0, -2.3], yaw: 172, chest: [12, 0, 0], head: [10 + 7 * dip, 0, 0] }), t), "sad", { look: [-0.1, -0.3 - 0.5 * dip], bright: 0.5 - 0.12 * dip, lid: 0.42 + 0.14 * dip });
        hero.mirror(seen, 0.92);
        const e = hero.rig.spot("head", [0, 0.92, 1.45]), h = hand(t, 0.004, 3);
        w.cam(27, [e.x + 0.42 + h[0], e.y - 0.12 + h[1], e.z - 1.72], [e.x + 0.015, e.y + 0.02, e.z + 0.2], 0);
        w.shade(e, 1.6);
        w.lamp(1, [e.x + 0.4, e.y + 0.3, e.z - 1.3], 2.2, 0xc8a8d0, 0.42);
        stage.look.near = 2.4;
      },
    },
    {
      id: "S31", len: 4.4,
      cue: [["lamp_off", 1.7, 0.9], ["fan_slow", 0, 0.7], ["fan_stop", 2.4, 0.7]],
      draw: (t, k) => {
        w.show("cabin");
        const off = k >= 1.7 && !(k >= 1.83 && k < 1.92);
        w.mood(off ? "cabinCold" : "cabin", off ? { key: 0x5a6cae, amb: 0x5a64a8 } : { key: 0xd8b890, amb: 0xb89cb0 });
        w.cabin.front.visible = false;
        w.cabin.lamp.uniforms.uKind!.value[0].y = off ? 0 : 1;
        if (!off) w.lamp(0, [0, 1.5, 0.25], 1.8, 0xffc070, 0.6);
        w.cabin.bag.rotation.z = 0.05 * Math.sin(t * 1.4) * Math.exp(-t * 0.4);
        const m = on(t, 0, 4.4, "lin");
        w.cam(33, [0.34 - 0.05 * m, 1.12, 1.5 - 0.16 * m], [0, 0.72, 0]);
        w.shade([0, 0.8, 0], 1.1);
        stage.look.near = 2;
        void belly;
      },
    },
  ];
};
void [I, walk, blend];
