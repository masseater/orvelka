import { readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { build } from "vite-plus";
import { throughVite } from "#/runner.ts";
import { STAGES } from "#/tuning/index.ts";

const PAGE = "tuner.html";
const output = {
  entryFileNames: "[name].js",
  chunkFileNames: "[name].js",
  assetFileNames: "[name][extname]",
};
const HEARD = /^(sfx|more|cues)\b/;
const ELSEWHERE = STAGES.slice(1).map(({ id }) => `${id}.`);

export async function publish(name: string, out: string): Promise<void> {
  const { SCREENS, pick } = await throughVite<typeof import("./pick.ts")>("src/tuner/pick.ts");
  if (!SCREENS.includes(name) || !out)
    throw new Error(`node bin/tuner.ts <${SCREENS.join("|")}> <書き出し先>`);
  const { title, about, sound } = await pick(name);
  await build({
    base: "./",
    publicDir: false,
    define: { __SCREEN__: JSON.stringify(name) },
    plugins: [
      {
        name: "named",
        transformIndexHtml: (html) => ({
          html: html.replace(/<title>.*<\/title>/, `<title>${title}</title>`),
          tags: [{ tag: "meta", attrs: { name: "claude:search", content: about } }],
        }),
      },
    ],
    build: {
      target: "esnext",
      outDir: out,
      emptyOutDir: true,
      assetsInlineLimit: 0,
      chunkSizeWarningLimit: 3000,
      rollupOptions: { input: PAGE, output },
    },
    worker: { format: "es", rollupOptions: { output } },
  });
  for (const f of readdirSync(out)) {
    const spare =
      ELSEWHERE.some((id) => f.startsWith(id)) ||
      (/\.(mp3|json|jpg)$/.test(f) && !(sound && HEARD.test(f)));
    if (f.endsWith(".bin") && !spare)
      writeFileSync(`${out}/${f}.txt`, readFileSync(`${out}/${f}`).toString("base64"));
    if (spare || f.endsWith(".bin")) rmSync(`${out}/${f}`);
  }
  renameSync(`${out}/${PAGE}`, `${out}/index.html`);
}
