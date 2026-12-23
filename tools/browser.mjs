import { createRequire } from "node:module";
const { chromium } = createRequire("/")("playwright");
export const GPU = ["--enable-unsafe-webgpu", "--use-webgpu-adapter=swiftshader", "--use-angle=vulkan", "--enable-features=Vulkan", "--use-vulkan=swiftshader", "--disable-vulkan-surface", "--ignore-gpu-blocklist"];
export const launch = (extra = [], more = {}) => chromium.launch({ channel: process.env.CHANNEL, args: [...GPU, ...extra], ...more });
