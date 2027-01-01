import { createRequire } from "node:module";
import type { Browser, BrowserType, LaunchOptions } from "playwright-core";

const { BROWSER = "chromium", CHANNEL } = process.env;
const engineOf = (name: string): BrowserType =>
  (createRequire("/")("playwright") as Record<string, BrowserType>)[name]!;
export const GPU = [
  "--enable-unsafe-webgpu",
  "--use-webgpu-adapter=swiftshader",
  "--use-angle=swiftshader",
  "--enable-features=Vulkan",
  "--use-vulkan=swiftshader",
  "--disable-vulkan-surface",
  "--ignore-gpu-blocklist",
];
const FIREFOX = { "dom.webgpu.enabled": false, "webgl.force-enabled": true };
const madeFor = (name: string, extra: readonly string[]): LaunchOptions =>
  name === "chromium"
    ? { channel: CHANNEL, args: [...GPU, "--accept-lang=ja-JP", ...extra] }
    : name === "firefox"
      ? { firefoxUserPrefs: FIREFOX }
      : {};
export const launch = (
  extra: readonly string[] = [],
  { name = BROWSER, ...more }: LaunchOptions & { name?: string } = {},
): Promise<Browser> => engineOf(name).launch({ ...madeFor(name, extra), ...more });
