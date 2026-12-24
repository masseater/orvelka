import * as THREE from "three";
import { mesh } from "../geom.ts";
import { type Ink, type MatOptions, dress, material } from "../shade.ts";

export type Draw = (g: CanvasRenderingContext2D, w: number, h: number) => void;

export function sheet(w: number, h: number, draw: Draw): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d")!, w, h);
  const t = new THREE.CanvasTexture(c);
  t.anisotropy = 8;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  return t;
}

export const paint = (inks: Record<number, Ink>, o: Partial<MatOptions> = {}): THREE.ShaderMaterial => material({ kind: "paint", inks, ...o });

export const printed = (t: THREE.Texture, o: { glow?: number; dim?: number; cel?: boolean; line?: number; dry?: boolean; blank?: boolean } = {}): THREE.ShaderMaterial => material({
  kind: o.cel ? "cel" : "paint", dry: o.dry ?? true, crisp: "sharp",
  inks: { 0: { base: 0xffffff, glow: o.glow ?? 0, line: o.line ?? 1, extra: [0.5, 0, 1, 0.06] } },
  head: "uniform sampler2D uSheet;uniform float uDim;",
  paint: `vec4 sg=texture(uSheet,vUv2);if(sg.a<.5)discard;${o.blank ? "if(!gl_FrontFacing)sg.rgb=vec3(.95,.90,.78);" : ""}base=sg.rgb*uDim;shade=sg.rgb*vec3(.60,.56,.72)*uDim;`,
  uniforms: { uSheet: { value: t }, uDim: { value: o.dim ?? 1 } },
  side: THREE.DoubleSide,
});

export const board = (w: number, h: number, m: THREE.Material, at: [number, number, number], rot: [number, number, number] = [0, 0, 0]): THREE.Mesh => {
  const o = mesh(dress(new THREE.PlaneGeometry(w, h), 0), m, false);
  o.position.set(...at);
  o.rotation.set(...rot);
  return o;
};

export const seeded = (s: number): (() => number) => {
  let a = s >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
