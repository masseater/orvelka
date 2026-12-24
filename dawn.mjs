import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
const [file, how = ""] = process.argv.slice(2);
const at = createRequire(pathToFileURL(`${process.env.RUNNER_TEMP}/driver/`)).resolve("webgpu");
const { create, globals } = await import(pathToFileURL(at).href);
Object.assign(globalThis, globals);
const book = JSON.parse(readFileSync(file, "utf8"));
const gpu = create(["backend=d3d12", ...how.split(" ").filter(Boolean)]);
const a = await gpu.requestAdapter();
if (!a) { console.log("アダプターなし"); process.exit(0); }
const { vendor, architecture, device, description } = a.info;
console.log("==", how || "そのまま", "|", vendor, architecture, device, description);
const d = await a.requestDevice({ requiredFeatures: [...a.features].filter((f) => /shader-f16|float32-filterable|rg11b10ufloat-renderable|texture-compression-bc$|depth32float-stencil8|float32-blendable|clip-distances|dual-source/.test(f)), requiredLimits: { maxColorAttachmentBytesPerSample: Math.min(64, a.limits.maxColorAttachmentBytesPerSample) } });
d.addEventListener?.("uncapturederror", (e) => console.log("だめ(あとから)", String(e.error?.message).slice(0, 600)));
const modules = book.modules.map((m) => d.createShaderModule({ code: m.code }));
const layouts = book.layouts.map((entries) => d.createBindGroupLayout({ entries }));
const layout = (p) => (p.layout === "auto" ? "auto" : d.createPipelineLayout({ bindGroupLayouts: p.layout.map((x) => layouts[x]) }));
const jobs = [
  ...book.computes.map((p) => ({ name: `計算 ${p.compute.module}`, size: book.modules[p.compute.module].code.length, run: () => d.createComputePipelineAsync({ layout: layout(p), compute: { ...p.compute, module: modules[p.compute.module] } }) })),
  ...book.pipelines.map((p) => ({ name: p.label, size: p.fragment ? book.modules[p.fragment.module].code.length : 0, run: () => d.createRenderPipelineAsync({
    layout: layout(p), vertex: { ...p.vertex, module: modules[p.vertex.module] }, fragment: p.fragment ? { ...p.fragment, module: modules[p.fragment.module] } : undefined,
    primitive: p.primitive, depthStencil: p.depthStencil, multisample: p.multisample,
  }) })),
];
const rows = [];
const began = performance.now();
for (const j of jobs) {
  const t = performance.now();
  let bad = "";
  try { await j.run(); } catch (e) { bad = String(e.message ?? e).slice(0, 500); }
  rows.push({ ...j, ms: performance.now() - t, bad });
}
console.log("組み立て", rows.length, "合わせて", ((performance.now() - began) / 1000).toFixed(1), "秒、だめ", rows.filter((r) => r.bad).length);
for (const r of rows.toSorted((x, y) => y.ms - x.ms).slice(0, 25)) console.log("  ", r.ms.toFixed(0).padStart(6), "ms", r.name, r.size, "文字");
for (const r of rows.filter((x) => x.bad)) console.log("だめ", r.name, r.bad);
process.exit(0);
