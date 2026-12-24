import script from "../audio/script.json";
import voices from "../audio/lines.json";

export interface Line {
  id: string;
  who: string;
  out: boolean;
  len: number;
  subs: { text: string; at: number }[];
  env: number[];
}
const heard = voices as Record<string, { len: number; at: number[]; env: number[] }>;
const LINES: Record<string, Line> = {};
for (const s of script as { ids: string[]; who: string; out?: boolean; sub: string[] }[]) s.ids.forEach((id, i) => {
  const parts = s.sub[i]!.split("/");
  const v = heard[id];
  const size = parts.map((p) => p.replace(/[、。……!?\s]/g, "").length / 6.2 + 0.35);
  const len = v?.len ?? size.reduce((a, b) => a + b, 0);
  let at = 0;
  const subs = parts.map((text, k) => {
    const o = { text, at: v?.at[k] ?? at };
    at += size[k]!;
    return o;
  });
  LINES[id] = { id, who: s.who, out: s.out ?? false, len, subs, env: v?.env ?? [] };
});
export const line = (id: string): Line => {
  const l = LINES[id];
  if (!l) throw new Error(id);
  return l;
};
export const dur = (id: string): number => line(id).len;
export const talk = (id: string, t: number): number => {
  const l = line(id);
  if (t < 0 || t > l.len) return 0;
  if (!l.env.length) return 0.35 + 0.35 * Math.abs(Math.sin(t * 17)) * (Math.sin(t * 5.3) > -0.7 ? 1 : 0);
  return l.env[Math.floor(t * 24)] ?? 0;
};
