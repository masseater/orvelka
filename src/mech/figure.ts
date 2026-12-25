import type { V2, V3 } from "#/vec.ts";
import { hull, lathe, slab, tube, type Poly } from "./poly.ts";

export interface Mass {
  poly: Poly;
  color: number;
  both: boolean;
}
export interface Blueprint {
  id: string;
  name: string;
  role: string;
  idea: string;
  shape: string;
  height: number;
  swatches: [number, string][];
  masses: Mass[];
}

export const one = (poly: Poly, color: number): Mass => ({ poly, color, both: false });
export const two = (poly: Poly, color: number): Mass => ({ poly, color, both: true });
export const plate = (profile: V2[], thick: number, at: V3, turn: V3 = [0, 0, 0]): Poly =>
  slab(profile, thick, 0, { inset: thick * 0.3 })
    .turn(...turn)
    .move(...at);
export const block = (rows: [y: number, w: number, d: number, z?: number][], x = 0): Poly =>
  hull(
    rows.map(([y, w, d, z]) => ({ y, w, d, z: z ?? 0, x, c: Math.min(w, d) * 0.22 })),
    0,
  );
const cone = (rows: V2[], axis: "x" | "y" | "z", at: V3, turn: V3 = [0, 0, 0], n = 20): Poly =>
  lathe(rows, n, 0, axis)
    .turn(...turn)
    .move(...at);
const hoop = (r: number, t: number, axis: "x" | "y" | "z", at: V3, turn: V3 = [0, 0, 0]): Poly =>
  lathe(
    [
      [r - t, -t],
      [r, -t],
      [r, t],
      [r - t, t],
      [r - t, -t],
    ],
    28,
    0,
    axis,
    [false, false],
  )
    .turn(...turn)
    .move(...at);

interface Figure {
  ankle: number;
  knee: number;
  hip: number;
  belt: number;
  bust: number;
  arm: number;
  gap: number;
  reach: number;
  upper: number;
  fore: number;
  limb: number;
  trunk: V2;
  foot: number;
  main: number;
  second: number;
  bone: number;
}

const figure = (f: Figure): Mass[] => {
  const g = f.limb;
  const elbow = f.arm - f.upper;
  const hand = elbow - f.fore;
  return [
    one(
      block([
        [f.hip - 0.6, f.trunk[0] * 0.6, f.trunk[1] * 0.7],
        [f.hip + 0.2, f.trunk[0] * 0.85, f.trunk[1] * 0.85],
        [f.belt, f.trunk[0] * 0.7, f.trunk[1] * 0.7],
      ]),
      f.bone,
    ),
    one(
      block([
        [f.belt, f.trunk[0] * 0.55, f.trunk[1] * 0.6],
        [f.belt + 1.2, f.trunk[0] * 0.6, f.trunk[1] * 0.65],
      ]),
      f.bone,
    ),
    one(
      block([
        [f.belt + 0.9, f.trunk[0] * 0.62, f.trunk[1] * 0.8],
        [(f.belt + f.bust) / 2 + 0.6, f.trunk[0], f.trunk[1]],
        [f.bust, f.trunk[0] * 0.72, f.trunk[1] * 0.7],
      ]),
      f.main,
    ),
    two(
      block(
        [
          [elbow, 0.8 * g, 0.9 * g],
          [f.arm - 0.3, 0.9 * g, g],
        ],
        f.reach,
      ),
      f.bone,
    ),
    two(
      block(
        [
          [hand, 1.1 * g, 1.2 * g],
          [elbow - f.fore * 0.4, 1.4 * g, 1.6 * g],
          [elbow + 0.1, 1.1 * g, 1.2 * g],
        ],
        f.reach + 0.1,
      ),
      f.main,
    ),
    two(
      block(
        [
          [hand - 1.2 * g, 0.6 * g, 0.9 * g],
          [hand, 0.8 * g, 0.9 * g],
        ],
        f.reach + 0.1,
      ),
      f.bone,
    ),
    two(
      block(
        [
          [f.knee + 0.7, 1.2 * g, 1.3 * g],
          [(f.knee + f.hip) / 2 + 0.3, 1.5 * g, 1.7 * g],
          [f.hip, 1.1 * g, 1.3 * g],
        ],
        f.gap,
      ),
      f.second,
    ),
    two(
      block(
        [
          [f.knee - 0.5, 1.0 * g, 1.2 * g],
          [f.knee + 0.6, 1.0 * g, 1.2 * g],
        ],
        f.gap + 0.05,
      ),
      f.bone,
    ),
    two(
      block(
        [
          [f.ankle, 1.2 * g, 1.4 * g],
          [(f.knee + f.ankle) / 2 + 0.5, 1.5 * g, 1.9 * g, -0.2],
          [f.knee - 0.4, 1.1 * g, 1.3 * g, -0.1],
        ],
        f.gap + 0.1,
      ),
      f.main,
    ),
    two(
      plate(
        [
          [-1.3 * f.foot, 0],
          [2.1 * f.foot, 0],
          [2.3 * f.foot, 0.4],
          [0.7 * f.foot, f.ankle],
          [-0.9 * f.foot, f.ankle],
          [-1.4 * f.foot, 0.6],
        ],
        1.25 * f.foot,
        [f.gap + 0.1, 0, 0],
      ),
      f.second,
    ),
  ];
};

const fresnel: Blueprint = {
  id: "fresnel",
  name: "FRESNEL",
  role: "3000 射撃・置きレンズ",
  idea: "灯台のレンズ。背の大きな輪が光を束ね、置いたレンズが別の角度から撃つ。",
  shape: "頭の後ろに立つ巨大な輪と、裾まで届く長い外套。上が円、下が長方形。",
  height: 20.4,
  swatches: [
    [0x26447a, "装甲 藍"],
    [0xdcd8cc, "装甲 白漆喰"],
    [0xe08a1c, "要所 琥珀"],
    [0xb08a48, "縁 真鍮"],
  ],
  masses: [
    ...figure({
      ankle: 1.4,
      knee: 5.6,
      hip: 9.6,
      belt: 10.8,
      bust: 15.2,
      arm: 14.2,
      gap: 1.25,
      reach: 2.9,
      upper: 2.85,
      fore: 2.8,
      limb: 1,
      trunk: [3.4, 2.6],
      foot: 0.95,
      main: 0x26447a,
      second: 0xdcd8cc,
      bone: 0x33323a,
    }),
    one(hoop(3.5, 0.42, "z", [0, 15.8, -2.4]), 0xb08a48),
    one(
      cone(
        [
          [1.2, -0.1],
          [1.2, 0.1],
          [0.02, 0.5],
        ],
        "z",
        [0, 15.8, -2.4],
      ),
      0xe08a1c,
    ),
    one(
      cone(
        [
          [0.8, 0],
          [1.2, 0.2],
          [1.0, 1.4],
          [1.3, 1.6],
          [0.4, 2.5],
          [0.05, 3.6],
        ],
        "y",
        [0, 15.8, 0],
      ),
      0x26447a,
    ),
    two(
      block(
        [
          [4.6, 1.5, 0.4, 1.7],
          [10.4, 1.0, 0.4, 0.95],
        ],
        0.9,
      ),
      0x26447a,
    ),
    two(
      plate(
        [
          [-1.0, 10.4],
          [1.0, 10.4],
          [1.3, 4.4],
          [-1.3, 4.4],
        ],
        0.4,
        [2.4, 0, 0],
      ),
      0x26447a,
    ),
    two(
      block(
        [
          [12.4, 1.6, 1.9],
          [14.8, 1.5, 2.2],
        ],
        3.3,
      ),
      0x26447a,
    ),
    one(
      tube(
        [
          [-3, 9, -1.5],
          [-3, 9, 8],
        ],
        0.4,
        0,
        10,
      ),
      0x33323a,
    ),
  ],
};

const fid: Blueprint = {
  id: "fid",
  name: "FID",
  role: "3000 格闘・連続機動",
  idea: "綱をほどく針。太刀ではなく一本の長い針と、頭から流れる綱のおさげ。",
  shape: "細い腰、尖った膝と踵、後ろへ流れるおさげ。どの端も針の先で終わる。",
  height: 18.8,
  swatches: [
    [0x8fbdd6, "装甲 氷青"],
    [0x2c3140, "装甲 墨紺"],
    [0xd3223c, "要所 紅"],
    [0xc8b07a, "綱 麻"],
  ],
  masses: [
    ...figure({
      ankle: 1.7,
      knee: 6.2,
      hip: 10,
      belt: 11,
      bust: 14.6,
      arm: 13.7,
      gap: 1.05,
      reach: 2.3,
      upper: 2.7,
      fore: 2.95,
      limb: 0.8,
      trunk: [2.6, 2.4],
      foot: 0.72,
      main: 0x8fbdd6,
      second: 0x2c3140,
      bone: 0x26282f,
    }),
    one(
      block([
        [14.8, 0.9, 1.2, 0.1],
        [15.9, 1.4, 2.2, 0.1],
        [17, 0.5, 1.0, -0.6],
      ]),
      0x8fbdd6,
    ),
    two(
      plate(
        [
          [0.7, 15.5],
          [-1, 16.5],
          [-2.6, 17],
          [-0.4, 15.2],
        ],
        0.16,
        [0.8, 0, 0],
      ),
      0xd3223c,
    ),
    one(
      tube(
        [
          [0, 16.4, -1],
          [0, 15.8, -3.4],
          [0, 13.9, -5],
          [0, 11.8, -5.8],
        ],
        0.42,
        0,
        8,
      ),
      0xc8b07a,
    ),
    two(
      plate(
        [
          [0.8, 7.7],
          [1.2, 6],
          [0.7, 4.6],
          [0.3, 6],
        ],
        0.8,
        [1.1, 0, 0],
      ),
      0xd3223c,
    ),
    two(
      plate(
        [
          [-0.5, 13.6],
          [-1.4, 13.6],
          [-5.2, 10.4],
          [-2.6, 11.8],
        ],
        0.2,
        [0.7, 0, 0],
        [0, -0.5, 0],
      ),
      0x8fbdd6,
    ),
    two(
      plate(
        [
          [0.7, 10.2],
          [-0.7, 10.2],
          [-1.6, 5.2],
          [0.1, 7.8],
        ],
        0.26,
        [1.7, 0, 0],
      ),
      0x8fbdd6,
    ),
    one(
      cone(
        [
          [0.22, -1.8],
          [0.24, 1],
          [0.44, 1.6],
          [0.36, 6],
          [0.03, 11],
        ],
        "z",
        [-2.5, 7.4, 0],
      ),
      0x9da3aa,
    ),
  ],
};

const sextant: Blueprint = {
  id: "sextant",
  name: "SEXTANT",
  role: "2500 射撃・子機",
  idea: "六分儀。背の目盛り扇から星針が離れ、相手の横へ回り込んで撃つ。",
  shape: "頭上へ開く扇と、扇を横切る一本の指針。燕尾の裾。",
  height: 20.4,
  swatches: [
    [0x8c5632, "装甲 マホガニー"],
    [0xe3d6bb, "装甲 象牙"],
    [0x2a86a6, "要所 瑠璃"],
    [0xb08a48, "縁 真鍮"],
  ],
  masses: [
    ...figure({
      ankle: 1.3,
      knee: 5.1,
      hip: 8.8,
      belt: 10,
      bust: 13.7,
      arm: 12.9,
      gap: 1.28,
      reach: 2.9,
      upper: 2.5,
      fore: 2.5,
      limb: 0.98,
      trunk: [3.3, 2.5],
      foot: 0.92,
      main: 0x8c5632,
      second: 0xe3d6bb,
      bone: 0x33323a,
    }),
    one(
      slab(
        [
          [-0.4, 12.4],
          [0.4, 12.4],
          [4.2, 17.4],
          [2.4, 18.8],
          [0, 19.2],
          [-2.4, 18.8],
          [-4.2, 17.4],
        ],
        0.3,
        0,
        { axis: "z", inset: 0.1 },
      ).move(0, 0, -2.6),
      0xe3d6bb,
    ),
    one(
      slab(
        [
          [-0.3, 12],
          [0.3, 12],
          [1.7, 19.4],
          [1.0, 19.6],
        ],
        0.3,
        0,
        { axis: "z", inset: 0.1 },
      ).move(0, 0, -3),
      0x2a86a6,
    ),
    one(
      block([
        [13.8, 1.0, 1.2, 0.2],
        [14.8, 1.6, 1.7, 0.2],
        [15.8, 1.0, 1.2, 0],
      ]),
      0x8c5632,
    ),
    two(
      block(
        [
          [11.4, 1.3, 1.7],
          [13.8, 1.5, 2.1],
        ],
        3.2,
      ),
      0x8c5632,
    ),
    two(
      slab(
        [
          [0.1, 9.4],
          [1.0, 9.4],
          [1.5, 4],
          [0.6, 4.6],
        ],
        0.26,
        0,
        { axis: "z", inset: 0.08 },
      )
        .turn(0.2, 0, 0)
        .move(0, 0, -2.8),
      0x8c5632,
    ),
    one(
      tube(
        [
          [-3, 8.4, -1.4],
          [-3, 8.4, 6.4],
        ],
        0.38,
        0,
        10,
      ),
      0x33323a,
    ),
  ],
};

const harpoon: Blueprint = {
  id: "harpoon",
  name: "HARPOON",
  role: "2500 格闘・投槍",
  idea: "捕鯨の銛撃ち。手の槍は投げれば無くなり、綱でたぐって取り戻す。",
  shape: "背から立つ2本の予備の銛と、身長を超える槍。肩に巻いた綱。",
  height: 17.4,
  swatches: [
    [0x6f1626, "装甲 牛血"],
    [0x3c3f45, "装甲 鉄灰"],
    [0xe9e2d0, "要所 鯨骨"],
    [0xc8b07a, "綱 麻"],
  ],
  masses: [
    ...figure({
      ankle: 1.3,
      knee: 4.9,
      hip: 8.4,
      belt: 9.7,
      bust: 13.7,
      arm: 12.6,
      gap: 1.5,
      reach: 3.3,
      upper: 2.5,
      fore: 2.65,
      limb: 1.15,
      trunk: [4.0, 3.0],
      foot: 1.05,
      main: 0x6f1626,
      second: 0x3c3f45,
      bone: 0x33323a,
    }),
    one(
      block([
        [13.4, 1.3, 1.5, 1],
        [14.4, 1.8, 1.9, 1],
      ]),
      0xe9e2d0,
    ),
    one(
      cone(
        [
          [1.6, 0],
          [1.7, 0.2],
          [0.9, 0.9],
          [0.05, 1.2],
        ],
        "y",
        [0, 14.5, 0.9],
      ),
      0x6f1626,
    ),
    two(
      block(
        [
          [11.2, 1.8, 2.2],
          [14, 1.9, 2.6],
        ],
        3.5,
      ),
      0x6f1626,
    ),
    one(hoop(1.4, 0.5, "x", [3.6, 13, 0]), 0xc8b07a),
    one(
      tube(
        [
          [-0.4, 8, -2.6],
          [-0.9, 17, -2.6],
        ],
        0.22,
        0,
        8,
      ),
      0x3c3f45,
    ),
    one(
      tube(
        [
          [1.4, 8, -2.6],
          [2, 18, -2.6],
        ],
        0.22,
        0,
        8,
      ),
      0x3c3f45,
    ),
    one(
      tube(
        [
          [-4.4, 1.5, 1.4],
          [-4.4, 16, 1.4],
        ],
        0.24,
        0,
        8,
      ),
      0x3c3f45,
    ),
    one(
      cone(
        [
          [0.5, 0],
          [0.9, 0.2],
          [0.04, 3],
        ],
        "y",
        [-4.4, 16, 1.4],
      ),
      0x8b8a88,
    ),
  ],
};

const fender: Blueprint = {
  id: "fender",
  name: "FENDER",
  role: "2000 近接・受け",
  idea: "岸壁の防舷材。ぶつかるために作られた体で受け止め、殴り返す。",
  shape: "球と輪の積み重ね。頭と同じ高さの両肩のタイヤ、太い前腕。",
  height: 15.4,
  swatches: [
    [0xe25a18, "装甲 救命橙"],
    [0xeee9de, "帯 白"],
    [0x24262b, "緩衝 黒ゴム"],
    [0x9b9893, "機械 鋼"],
  ],
  masses: [
    ...figure({
      ankle: 1.3,
      knee: 4.2,
      hip: 6.9,
      belt: 7.9,
      bust: 12.2,
      arm: 10.8,
      gap: 1.7,
      reach: 3.9,
      upper: 2.3,
      fore: 2.5,
      limb: 1.4,
      trunk: [5.0, 4.0],
      foot: 1.25,
      main: 0xe25a18,
      second: 0xeee9de,
      bone: 0x3b3a3d,
    }),
    one(
      cone(
        [
          [1.2, 0],
          [1.2, 0.8],
          [0.8, 1.6],
          [0.05, 1.9],
        ],
        "y",
        [0, 12.8, 0.4],
      ),
      0xe25a18,
    ),
    two(hoop(2, 0.75, "x", [4, 12.2, 0]), 0x24262b),
    two(
      cone(
        [
          [1.2, -0.4],
          [1.2, 0.4],
          [0.05, 0.8],
        ],
        "x",
        [4, 12.2, 0],
      ),
      0xe25a18,
    ),
    one(hoop(1.4, 0.45, "z", [0, 10.4, 2.4]), 0xeee9de),
    two(hoop(1.6, 0.45, "y", [4, 6.4, 0]), 0x24262b),
    two(hoop(1.6, 0.45, "y", [1.8, 2.2, -0.2]), 0x24262b),
  ],
};

const foghorn: Blueprint = {
  id: "foghorn",
  name: "FOGHORN",
  role: "2000 射撃・面制圧",
  idea: "霧笛。右肩の大ラッパで音の輪を広げ、霧で味方を隠す。",
  shape: "頭より大きな口を開けたラッパが片側に載る。もう片方は小ラッパ2本。",
  height: 17.6,
  swatches: [
    [0x8c979d, "装甲 霧灰"],
    [0x2f3a40, "装甲 鉄紺"],
    [0xe4b51e, "帯 警告黄"],
    [0x8c1f1f, "ラッパの内 赤"],
  ],
  masses: [
    ...figure({
      ankle: 1.3,
      knee: 4.8,
      hip: 7.9,
      belt: 9.1,
      bust: 12.9,
      arm: 11.8,
      gap: 1.48,
      reach: 3.1,
      upper: 2.35,
      fore: 2.4,
      limb: 1.12,
      trunk: [4.0, 2.9],
      foot: 1.05,
      main: 0x8c979d,
      second: 0x2f3a40,
      bone: 0x33323a,
    }),
    one(
      block([
        [13, 1.2, 1.4, 0.8],
        [14.2, 1.7, 1.9, 0.8],
        [15, 1.1, 1.3, 0.6],
      ]),
      0x8c979d,
    ),
    one(
      cone(
        [
          [0.6, -2.4],
          [0.66, 0],
          [0.8, 2],
          [1.3, 4.2],
          [2.2, 5.4],
        ],
        "z",
        [-2.3, 15.4, -1.2],
        [-0.24, 0, 0],
      ),
      0x8c1f1f,
    ),
    one(
      cone(
        [
          [0.3, 0],
          [0.4, 1.6],
          [1.05, 2.6],
        ],
        "z",
        [1.8, 14, -1.8],
      ),
      0xe4b51e,
    ),
    one(
      cone(
        [
          [0.24, 0],
          [0.32, 1.3],
          [0.8, 2],
        ],
        "z",
        [1.8, 15.2, -2],
      ),
      0xe4b51e,
    ),
    two(
      block(
        [
          [10.6, 1.4, 1.9],
          [13.2, 1.6, 2.2],
        ],
        3.3,
      ),
      0x8c979d,
    ),
    one(
      cone(
        [
          [0.5, 0],
          [0.5, 2.4],
          [0.4, 3],
          [1.2, 4.6],
        ],
        "z",
        [-3.4, 7, 0],
      ),
      0xe4b51e,
    ),
  ],
};

const limpet: Blueprint = {
  id: "limpet",
  name: "LIMPET",
  role: "1500 地走・設置",
  idea: "岩に張り付く傘貝。背の殻をかぶれば弾を弾き、置いた貝が代わりに撃つ。",
  shape: "全身の半分を占める円錐の殻。下から短い手足と飛び出した目。",
  height: 14.4,
  swatches: [
    [0x59602c, "装甲 海松色"],
    [0xc9c2a8, "装甲 貝殻"],
    [0xe07b94, "要所 珊瑚桃"],
    [0x33323a, "骨格 黒鉛"],
  ],
  masses: [
    ...figure({
      ankle: 1.1,
      knee: 3.4,
      hip: 5.4,
      belt: 6.3,
      bust: 9.2,
      arm: 8.2,
      gap: 1.6,
      reach: 2.6,
      upper: 1.95,
      fore: 2,
      limb: 1.0,
      trunk: [3.2, 2.4],
      foot: 1.05,
      main: 0xc9c2a8,
      second: 0x59602c,
      bone: 0x33323a,
    }),
    one(
      cone(
        [
          [4.2, -1.6],
          [4.0, -1.2],
          [2.2, 1.8],
          [0.5, 4.2],
          [0.05, 4.5],
        ],
        "y",
        [0, 9.8, -2.2],
        [-0.95, 0, 0],
        24,
      ),
      0x59602c,
    ),
    one(
      block([
        [9.2, 1.4, 1.5, 0.9],
        [10.2, 1.6, 1.6, 0.9],
      ]),
      0x59602c,
    ),
    two(
      tube(
        [
          [0.5, 10, 1.2],
          [0.8, 10.9, 1.8],
        ],
        0.32,
        0,
        10,
      ),
      0xe07b94,
    ),
    two(
      block(
        [
          [7.2, 1.3, 1.5],
          [9.2, 1.3, 1.6],
        ],
        2.7,
      ),
      0x59602c,
    ),
  ],
};

const semaphore: Blueprint = {
  id: "semaphore",
  name: "SEMAPHORE",
  role: "1500 支援・砲撃要請",
  idea: "手旗信号手。旗で砲撃を呼び、相方へ補給を送る。撃つより合図が仕事。",
  shape: "両手の旗、つばのない水兵帽、裾の広がったすね。胸に信号灯。",
  height: 17,
  swatches: [
    [0x2b3a68, "装甲 水兵紺"],
    [0xf0ece6, "装甲 白"],
    [0xd92b2b, "旗 赤"],
    [0xe8b92c, "旗 黄"],
  ],
  masses: [
    ...figure({
      ankle: 1.2,
      knee: 4.9,
      hip: 8.2,
      belt: 9.2,
      bust: 12.3,
      arm: 11.6,
      gap: 1.1,
      reach: 2.75,
      upper: 2.3,
      fore: 2.45,
      limb: 0.94,
      trunk: [3.4, 2.5],
      foot: 0.85,
      main: 0x2b3a68,
      second: 0xf0ece6,
      bone: 0x33323a,
    }),
    one(
      block([
        [12.5, 0.9, 1.1, 0.1],
        [13.4, 1.4, 1.5, 0.1],
        [14.2, 1.2, 1.3, 0],
      ]),
      0x2b3a68,
    ),
    one(
      cone(
        [
          [1.0, 0],
          [1.0, 0.4],
          [0.7, 0.5],
        ],
        "z",
        [0, 11, 1.2],
      ),
      0xf0ece6,
    ),
    one(
      cone(
        [
          [1.1, 0],
          [1.7, 0.3],
          [1.6, 0.7],
          [0.05, 0.9],
        ],
        "y",
        [0, 14.1, 0],
      ),
      0xf0ece6,
    ),
    two(
      block(
        [
          [1.2, 2.2, 2.6],
          [4.4, 1.1, 1.3],
        ],
        1.1,
      ),
      0x2b3a68,
    ),
    two(
      tube(
        [
          [2.6, 6.6, 0],
          [4.6, 13.4, 0],
        ],
        0.14,
        0,
        8,
      ),
      0x33323a,
    ),
    two(
      slab(
        [
          [3.7, 10.4],
          [4.6, 13.4],
          [7.4, 12.6],
          [6.5, 9.6],
        ],
        0.12,
        0,
        { axis: "z", inset: 0.02 },
      ),
      0xd92b2b,
    ),
  ],
};

export const EIGHT: readonly Blueprint[] = [
  fresnel,
  fid,
  sextant,
  harpoon,
  fender,
  foghorn,
  limpet,
  semaphore,
];
