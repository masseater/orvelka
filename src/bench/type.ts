import { loadTypeface } from "#/lettering/index.ts";

export async function type(): Promise<void> {
  await loadTypeface();
  const d = document.createElement("div");
  d.style.cssText =
    "font:700 44px Orvelka;color:#2b1a2e;background:#efe7da;padding:24px;width:1230px;line-height:1.35";
  d.innerHTML =
    "ORVELKA 0123456789<br>ABCDEFGHIJKLMNOPQRSTUVWXYZ<br><span style='font-weight:400'>HALYARD CUTWATER 650 12:34 +75% A/B → ×3 !?</span><br>アイウエオカキクケコサシスセソタチツテト<br>ナニヌネノハヒフヘホマミムメモヤユヨラリルレロワヲン<br><span style='font-weight:400'>ハリヤード カットウォーター ボラード ケッジ トレーニング</span><br>ガギグゲゴザジズゼゾダヂヅデドバビブベボパピプペポ";
  document.body.append(d);
}
