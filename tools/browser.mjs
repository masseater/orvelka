import { createRequire } from "node:module";
const { BROWSER = "chromium", CHANNEL } = process.env;
const engines = createRequire("/")("playwright");
export const GPU = ["--enable-unsafe-webgpu", "--use-webgpu-adapter=swiftshader", "--use-angle=swiftshader", "--enable-features=Vulkan", "--use-vulkan=swiftshader", "--disable-vulkan-surface", "--ignore-gpu-blocklist"];
const FIREFOX = { "dom.webgpu.enabled": false, "webgl.force-enabled": true };
export const launch = (extra = [], { name = BROWSER, ...more } = {}) => engines[name].launch({ ...(name === "chromium" ? { channel: CHANNEL, args: [...GPU, ...extra] } : name === "firefox" ? { firefoxUserPrefs: FIREFOX } : {}), ...more });
