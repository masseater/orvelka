import { createServer } from "vite";

export async function serve() {
  if (process.env.URL) return { url: process.env.URL, close: async () => {} };
  const s = await createServer({ root: `${import.meta.dirname}/..`, logLevel: "error", server: { port: 0, host: "127.0.0.1", hmr: false, watch: null } });
  await s.listen();
  return { url: `http://127.0.0.1:${s.httpServer.address().port}/`, close: () => s.close() };
}
