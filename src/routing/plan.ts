import { MACHINES, isMelee, machineIndex, trunk, type MoveKey, type When } from "#/tuning/index.ts";
import type { Change } from "./change.ts";
import type { Pair as Link } from "./pairs.ts";
import type { Beat, Scene } from "./play.ts";

export type Sort = Change["do"] | "keep";
export interface Card {
  id: string;
  sort: Sort;
  from: MoveKey;
  to: MoveKey;
  changes: readonly Change[];
  scene: Scene;
  use?: string;
  foe?: string;
  why?: string;
}
export interface Plan {
  machine: number;
  cards: readonly Card[];
}

interface Told {
  far: number;
  use: string;
  foe: string;
  why: string;
  when?: When;
  after?: readonly Beat[];
  dodge?: Scene["dodge"];
  wait?: number;
}
type Row = readonly [sort: Change["do"], from: MoveKey, to: MoveKey, told: Told];

const HITS: Beat = { do: "melee.n", on: "hit", mash: true };
const beatOf = (key: MoveKey): Beat => ({
  do: key,
  ...(trunk(key) === "melee" && { mash: true as const }),
});
const slides = (key: MoveKey, machine: number): boolean =>
  key === "main" && MACHINES[machine]!.id !== "sextant";

function cardOf(id: string, [sort, from, to, told]: Row): Card {
  const machine = machineIndex(id);
  const { far, use, foe, why, when, after = [], dodge, wait } = told;
  const on = wait ?? (when === "last" ? when : undefined);
  const air = slides(to, machine) || (id === "sextant" && from === "main" && to === "sub");
  return {
    id: `${id}-${from}-${to}`.replaceAll(".", "-"),
    sort,
    from,
    to,
    changes: [{ do: sort, from, to, ...(when && { when }) }],
    scene: {
      machine,
      far,
      beats: [beatOf(from), { ...beatOf(to), ...(on && { on }) }, ...after],
      ...(air && { air }),
      ...(dodge && { dodge }),
    },
    use,
    foe,
    why,
  };
}

const [CLOSE, APART] = [60, 100];
export function kept(machine: number, { a, b }: Link): Card {
  const [from, to] = [a.key as MoveKey, b.key as MoveKey];
  const shot = !isMelee(a.def) && !isMelee(b.def);
  const falls =
    shot && "move" in a.def && a.def.move === "stop" && "move" in b.def && b.def.move === "free";
  return {
    id: `kept-${machine}-${from}-${to}`,
    sort: "keep",
    from,
    to,
    changes: [],
    scene: {
      machine,
      far: shot ? APART : CLOSE,
      beats: [beatOf(from), beatOf(to)],
      ...(falls && { air: true as const }),
    },
  };
}

const ROWS: Record<string, readonly Row[]> = {
  halyard: [
    [
      "add",
      "main",
      "sub",
      {
        far: 175,
        dodge: "flee",
        use: "後ろへ逃げる敵を、左右のフィンで追う",
        foe: "ダッシュで前か後ろへ抜ける",
        why: "BD を挟むと赤ロックが切れて、フィンが追わない",
      },
    ],
    [
      "add",
      "main",
      "spShot.side",
      {
        far: 80,
        dodge: "shoot",
        use: "撃ち合いの中で KEDGE を呼び、相手の2発目を止める",
        foe: "呼び出された機体を先に撃つ",
        why: "撃つ手と呼ぶ手が別なのに、BD を1回払っている",
      },
    ],
    [
      "cut",
      "chargeMelee",
      "main",
      {
        far: 80,
        use: "火船を流して、すぐ降りる",
        foe: "溜めている間に近づく",
        why: "弾数がなく、溜めるたびに降りられる",
      },
    ],
  ],
  fresnel: [
    [
      "cut",
      "spMelee",
      "main",
      {
        far: 120,
        use: "盾レンズを張って、守られたまま降りる",
        foe: "降りた所へ格闘を入れる",
        why: "弾を止めたまま着地まで守れて、狙う隙がない",
      },
    ],
    [
      "cut",
      "spMelee.side",
      "main",
      {
        far: 120,
        use: "身代わり灯で弾を引き付けて降りる",
        foe: "降りた所へ格闘を入れる",
        why: "弾が像へ曲がる3秒半のうちに、着地まで済む",
      },
    ],
  ],
  fid: [
    [
      "add",
      "main",
      "sub",
      {
        far: 70,
        after: [HITS],
        use: "投げ針が当たった敵を、続けて縫い止めて格闘を入れる",
        foe: "1本目を盾で受ける",
        why: "同じ手で針を投げ続けるだけなのに、つながらない",
      },
    ],
    [
      "add",
      "main",
      "spMelee",
      {
        far: 80,
        dodge: "flee",
        wait: 35,
        after: [{ do: "melee.n", on: 10, mash: true }],
        use: "後ろへ逃げる敵を、綱滑りで追って格闘を入れる",
        foe: "滑ってくる先へ格闘を置く",
        why: "懐へ入る機体なのに、当てた後にいつも BD を1回払っている",
      },
    ],
    [
      "cut",
      "spShot.back",
      "main",
      {
        far: 80,
        use: "糸を引いて、すぐ降りる",
        foe: "降りた所を撃つ",
        why: "2.5秒ごとに弾が戻るので、ほぼすべての着地をごまかせる",
      },
    ],
  ],
  capstan: [
    [
      "add",
      "main",
      "spShot",
      {
        far: 120,
        dodge: "shoot",
        use: "撃ち合いで綱を絡め、相手の2発目を止めて足も鈍らせる",
        foe: "ダッシュで綱を抜ける",
        why: "撃った後に止める手がなく、BD で寄るしかない",
      },
    ],
    [
      "cut",
      "sub.back",
      "main",
      {
        far: 80,
        use: "弾を払って、そのまま撃ちながら降りる",
        foe: "払い終わりに合わせて撃つ",
        why: "弾数がなく、弾を払いながら何度でも降りられる",
      },
    ],
    [
      "add",
      "main",
      "spShot.side",
      {
        far: 80,
        after: [{ do: "sub" }],
        use: "撃った敵の後ろへ錨を打ち、巻胴を巻いて引き寄せる",
        foe: "錨が地面にある間に離れる",
        why: "巻く、引く、撃つを回す機体なのに、撃つ所で切れる",
      },
    ],
  ],
  sextant: [
    [
      "add",
      "main",
      "sub",
      {
        far: 215,
        dodge: "shoot",
        use: "撃ち合いで、撃ってすぐ落ちて撃ち返しを避ける",
        foe: "撃つ前の28コマに撃つ",
        why: "高く上がる機体なのに、撃った後に降りる手がない",
      },
    ],
    [
      "add",
      "main",
      "spMelee.back",
      {
        far: 215,
        dodge: "shoot",
        use: "撃ち返された弾を、後ろの空へ跳んで避ける",
        foe: "跳んだ先の着地を撃つ",
        why: "撃つと足が止まり、撃ち合いでは必ず1発もらう",
      },
    ],
  ],
  harpoon: [
    [
      "add",
      "main",
      "spShot",
      {
        far: 161,
        dodge: "step",
        wait: 35,
        use: "腕銛をステップで避けた終わりに、大銛を投げ込む",
        foe: "ステップの後に盾を張る",
        why: "BD を挟むと遅れて、次のステップで避けられる",
      },
    ],
    [
      "add",
      "main",
      "spMelee",
      {
        far: 120,
        dodge: "step",
        wait: 35,
        after: [HITS],
        use: "腕銛をステップで避けた終わりに網をかけ、格闘で飛び込む",
        foe: "ステップの後にもう一度ダッシュする",
        why: "撃つ腕と網を投げる腕が別なのに、続かない",
      },
    ],
  ],
  skipjack: [
    [
      "add",
      "main",
      "sub",
      {
        far: 120,
        dodge: "shoot",
        when: "last",
        use: "撃ち合いで石を足し、相手の2発目を止める",
        foe: "高く飛ぶ",
        why: "上を撃つ灯と下を走る石で挟めるのに、続かない",
      },
    ],
    [
      "add",
      "main",
      "spShot.side",
      {
        far: 170,
        dodge: "flee",
        when: "last",
        use: "後ろへ逃げる敵を、滑りながら照らし続ける",
        foe: "横へ切り返す",
        why: "赤ロックが短く、BD を挟むと切れて当たらない",
      },
    ],
    [
      "cut",
      "sub",
      "spShot",
      {
        far: 80,
        use: "石の後ろから大岩を転がす",
        foe: "高く飛ぶ",
        why: "どちらも地面を跳ねて追う弾で、同じ役目が続く",
      },
    ],
    [
      "cut",
      "spShot",
      "sub",
      {
        far: 80,
        use: "大岩の後ろから石を投げる",
        foe: "高く飛ぶ",
        why: "どちらも地面を跳ねて追う弾で、同じ役目が続く",
      },
    ],
  ],
  davit: [
    [
      "add",
      "main",
      "sub",
      {
        far: 80,
        after: [HITS],
        use: "飛び拳でよろけた敵を、両側から挟んで止める",
        foe: "拳を盾で受ける",
        why: "背中の腕を飛ばし続けるだけなのに、つながらない",
      },
    ],
    [
      "add",
      "main",
      "spMelee",
      {
        far: 80,
        dodge: "shoot",
        use: "撃ち返してくる敵へ、撃たれても止まらずに突っ込む",
        foe: "突進を横へ避ける",
        why: "殴る機体なのに、撃った後は毎回 BD で寄り直す",
      },
    ],
    [
      "hit",
      "spShot.back",
      "spMelee",
      {
        far: 60,
        dodge: "step",
        use: "引き寄せた敵を、四つ腕で跳ね上げる",
        foe: "掴みを避けて撃つ",
        why: "掴み損ねても、怯まない突進で隙を守れてしまう",
      },
    ],
  ],
  bollard: [
    [
      "add",
      "main",
      "spShot",
      {
        far: 120,
        dodge: "dash",
        when: "last",
        use: "横へダッシュして避けた敵を、続けて太い照射で焼く",
        foe: "ダッシュを途中で切り返す",
        why: "BD を挟むと遅れて、逃げ切られる",
      },
    ],
    [
      "add",
      "main",
      "sub",
      {
        far: 120,
        dodge: "shoot",
        when: "last",
        use: "撃ち合いの中でミサイルを足し、撃ち負けないようにする",
        foe: "ミサイルが止まった所でダッシュする",
        why: "落ちられない機体なのに、撃つたびに BD を1回払っている",
      },
    ],
    [
      "add",
      "main",
      "spMelee",
      {
        far: 120,
        dodge: "shoot",
        when: "last",
        use: "撃った直後の撃ち返しを、鋼板で受ける",
        foe: "鋼板が割れるまで撃つか、格闘で近づく",
        why: "受けながら撃ち合う機体なのに、撃った後に守れない",
      },
    ],
  ],
  fender: [
    [
      "add",
      "main",
      "sub",
      {
        far: 120,
        dodge: "flee",
        use: "後ろへ離れる敵を、左右から挟む",
        foe: "ダッシュで横へ抜ける",
        why: "BD を挟むと赤ロックが切れて、浮輪が曲がらない",
      },
    ],
    [
      "add",
      "main",
      "spMelee.side",
      {
        far: 100,
        dodge: "shoot",
        use: "撃った直後の撃ち返しを、横へ弾みながら弾く",
        foe: "弾んだ先の着地を撃つ",
        why: "受けた力で動く機体なのに、撃った後だけ受けられない",
      },
    ],
    [
      "cut",
      "spMelee.back",
      "main",
      {
        far: 80,
        use: "相方の所へ飛んで、そのまま降りる",
        foe: "降りた所を撃つ",
        why: "まわりの弾を受け止めたまま、着地まで守れる",
      },
    ],
  ],
  foghorn: [
    [
      "add",
      "main",
      "spShot",
      {
        far: 60,
        after: [HITS],
        use: "音の輪で止めた敵を、大霧笛で痺れさせて格闘へ入る",
        foe: "1つ目の輪を盾で受ける",
        why: "同じ拡声器を鳴らし続けるだけなのに、つながらない",
      },
    ],
    [
      "add",
      "main",
      "spShot.side",
      {
        far: 80,
        dodge: "shoot",
        use: "撃ち合いの中で FENDER を呼び、弾を止めながら前へ出す",
        foe: "FENDER をかわして、本体を撃つ",
        why: "撃つ手と呼ぶ手が別なのに、BD を1回払っている",
      },
    ],
    [
      "cut",
      "spShot",
      "spMelee",
      {
        far: 40,
        use: "大霧笛の隙を、怯まない共鳴爆音で守る",
        foe: "溜めている間に離れる",
        why: "どちらも近くの敵を痺れさせる音で、同じ役目が続く",
      },
    ],
    [
      "cut",
      "spMelee",
      "spShot",
      {
        far: 40,
        use: "痺れた敵を、もう一度痺れさせる",
        foe: "1つ目を避ける",
        why: "どちらも近くの敵を痺れさせる音で、同じ役目が続く",
      },
    ],
  ],
  kedge: [
    [
      "add",
      "main",
      "spMelee",
      {
        far: 210,
        dodge: "flee",
        when: "last",
        after: [{ do: "main" }],
        use: "遠くへ逃げる敵へ、長砲に替えて重い1発を撃つ",
        foe: "足が止まった所を撃ち返す",
        why: "2つの銃を持つ機体なのに、続けて使えない",
      },
    ],
  ],
  limpet: [
    [
      "add",
      "main",
      "sub",
      {
        far: 60,
        when: "last",
        use: "撃って止めた敵へ、這い貝を寄せる",
        foe: "上へ飛ぶ",
        why: "場所を作る機体なのに、撃つか置くかの片方しかできない",
      },
    ],
    [
      "add",
      "main",
      "spMelee",
      {
        far: 110,
        when: "last",
        dodge: "shoot",
        use: "撃った直後の撃ち返しを、殻で弾く",
        foe: "近づいて格闘を入れる",
        why: "全機でいちばん足が遅く、撃った後に避けられない",
      },
    ],
  ],
  ballast: [
    [
      "add",
      "main",
      "sub",
      {
        far: 40,
        dodge: "shoot",
        wait: 25,
        use: "連射でよろけさせた敵を、左右の弾の壁で挟む",
        foe: "連射を盾で受ける",
        why: "1発が軽いので、止めた後の大きな手が要る",
      },
    ],
    [
      "add",
      "main",
      "spMelee",
      {
        far: 80,
        dodge: "shoot",
        wait: 25,
        use: "撃ち合いから、怯まない突進で割り込む",
        foe: "突進を横へ避ける",
        why: "重い一発に撃ち負けるのに、割り込む手が続かない",
      },
    ],
    [
      "cut",
      "spShot",
      "main",
      {
        far: 90,
        use: "重りを積み替えて弾を戻し、そのまま降りる",
        foe: "積み替えを見て撃つ",
        why: "弾数がなく、弾を戻す隙と着地の隙がまとめて消える",
      },
    ],
    [
      "hit",
      "spMelee",
      "spShot",
      {
        far: 150,
        use: "吹き飛ばした後に、放った重りを積み直す",
        foe: "突進を避けて撃つ",
        why: "空振りした60コマの隙が、積み替えの20コマで消える",
      },
    ],
  ],
};

export const PLANS: readonly Plan[] = MACHINES.map(({ id }, machine) => ({
  machine,
  cards: (ROWS[id] ?? []).map((row) => cardOf(id, row)),
})).toSorted((a, b) => MACHINES[b.machine]!.cost - MACHINES[a.machine]!.cost);
