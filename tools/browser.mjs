import { createRequire } from "node:module";
const { BROWSER = "chromium", CHANNEL } = process.env;
const { [BROWSER]: engine } = createRequire("/")("playwright");
export const GPU = ["--enable-unsafe-webgpu", "--use-webgpu-adapter=swiftshader", "--use-angle=swiftshader", "--enable-features=Vulkan", "--use-vulkan=swiftshader", "--disable-vulkan-surface", "--ignore-gpu-blocklist"];
export const launch = (extra = [], more = {}) => engine.launch({ ...(BROWSER === "chromium" ? { channel: CHANNEL, args: [...GPU, ...extra] } : {}), ...more });
