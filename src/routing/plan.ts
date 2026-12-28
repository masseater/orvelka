import { isMelee, machineIndex, type Magazine, type MoveKey, type Route } from "#/tuning/index.ts";
import type { Change } from "./change.ts";
import type { Pair as Link } from "./pairs.ts";
import type { Beat, Scene } from "./play.ts";

export type Sort = "add" | "stay" | "cut" | "hit" | "load" | "keep";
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
  id: string;
  machine: number;
  frame: number;
  settled: readonly Change[];
  cards: readonly Card[];
}

interface Told {
  far: number;
  use: string;
  foe: string;
  why: string;
  after?: readonly Beat[];
  dodge?: Scene["dodge"];
  long?: number;
}
type Pair = readonly [from: MoveKey, to: MoveKey];

const HITS: Beat = { do: "melee.n", on: "hit", mash: true };

const planFor = (id: string): ((sort: Sort, pair: Pair, told: Told, as?: Change[]) => Card) => {
  const machine = machineIndex(id);
  return (sort, [from, to], { far, use, foe, why, after = [], dodge, long }, as) => {
    const air = sort === "stay" || (from !== "main" && to === "main");
    return {
      id: `${id}-${from}-${to}`.replaceAll(".", "-"),
      sort,
      from,
      to,
      changes: as ?? [{ do: sort as "add" | "stay" | "cut", from, to }],
      scene: {
        machine,
        far,
        beats: [{ do: from }, { do: to }, ...after],
        ...(air && { air }),
        ...(dodge && { dodge }),
        ...(long && { long }),
      },
      use,
      foe,
      why,
    };
  };
};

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
      beats: [{ do: from }, { do: to, ...(to === "melee.n" && { mash: true as const }) }],
      ...(falls && { air: true as const }),
    },
  };
}

const cw = planFor("cutwater");
const og = planFor("outrigger");
const sp = planFor("semaphore");
const sweep: Route[] = [
  ["spMelee", "fire", ["morph"]],
  ["spMelee", "hit", ["sub", "spShot.fore", "main", "melee"]],
];
const calls: Route[] = [["sub", "fire", ["main", "melee", "spShot", "spMelee.fore"]]];
const floats: Magazine = { mode: "each", max: 2, reload: 450 };

export const PLANS: readonly Plan[] = [
  {
    id: "cutwater",
    machine: machineIndex("cutwater"),
    frame: 11,
    settled: [
      { do: "cut", from: "sub", to: "spMelee" },
      { do: "cut", from: "sub", to: "spMelee.side" },
    ],
    cards: [
      cw("add", ["main", "sub"], {
        far: 60,
        after: [HITS],
        use: "掌砲が当たったら、BD を使わずに目の前へ引き寄せる",
        foe: "掌砲を避ける。外れた錨は46コマの隙になる",
        why: "近づく機体なのに、当てた後にいつも BD を1回払っている",
      }),
      cw("add", ["main", "spMelee"], {
        far: 100,
        after: [{ do: "melee.n", on: 20, mash: true }],
        dodge: "shoot",
        use: "撃ち返してくる敵の弾を割りながら、そのまま近づく",
        foe: "撃ち返さずに、盾を張る",
        why: "掌砲の後の30コマは盾を出せず、相打ちで止まる",
      }),
      cw("stay", ["spShot", "main"], {
        far: 100,
        use: "弾を止める波の後ろから、もう1発入れる",
        foe: "波をかわして、着地を撃つ",
        why: "当てた後に、隙のない着地まで付いてくる",
      }),
      cw("stay", ["spMelee", "main"], {
        far: 100,
        use: "盾で弾を割った直後に撃ち返す",
        foe: "突進が終わる所へ照射を置く",
        why: "7秒に1回、盾を張りながら安全に降りられる",
      }),
      cw("stay", ["spMelee.side", "main"], {
        far: 100,
        use: "横へ滑って避けながら撃つ",
        foe: "滑り終わりの着地を撃つ",
        why: "避ける、撃つ、降りるが1つの入力で済む",
      }),
      cw("cut", ["spShot.back", "main"], {
        far: 100,
        use: "投げた刃の2回の当たりに、もう1発足す",
        foe: "刃が戻るまでの間に撃つ",
        why: "刃が戻る前に構えを捨てる動きになり、着地の逃げ道も増える",
      }),
      cw("cut", ["sub", "spShot"], {
        far: 60,
        use: "引き寄せている敵へ波を撃つ",
        foe: "錨を避ける",
        why: "引き寄せた敵を押し流すので、効果がぶつかる。格闘の方が強い",
      }),
      cw("cut", ["spShot", "sub"], {
        far: 60,
        use: "波の後ろから錨を投げる",
        foe: "横へ避ける",
        why: "押し流した敵を引き戻すことになり、振り上げた剣も戻し直す",
      }),
      cw("cut", ["spShot", "spMelee"], {
        far: 60,
        use: "波の後ろを突進で追う",
        foe: "上へ逃げる",
        why: "波も突進も弾を止める。同じ役目が続くだけになる",
      }),
      cw("cut", ["spMelee", "sub"], {
        far: 60,
        use: "突進の途中で錨を投げる",
        foe: "横へ避ける",
        why: "盾の構えから錨を投げる腕へ戻す動きが大きい",
      }),
    ],
  },
  {
    id: "outrigger",
    machine: machineIndex("outrigger"),
    frame: 8,
    settled: [],
    cards: [
      og("add", ["main", "spShot.fore"], {
        far: 215,
        dodge: "flee",
        use: "後ろへ逃げる敵を、赤ロックを保ったまま照射で捕まえる",
        foe: "ステップで避けるか盾で防ぎ、止まっている88コマを撃つ",
        why: "BD を挟むと赤ロックが切れ、逃げる敵に当たらない",
      }),
      og(
        "load",
        ["spShot", "main"],
        {
          far: 100,
          long: 520,
          after: [
            { do: "jump", on: "calm" },
            { do: "spShot", on: 30 },
            { do: "main" },
            { do: "jump", on: "calm" },
            { do: "spShot", on: 30 },
            { do: "main" },
          ],
          use: "浮きを離すか戻すかして、撃ちながら降りる",
          foe: "2回使わせてから、次の着地を撃つ",
          why: "弾数がなく、すべての着地を守れてしまう",
        },
        [{ do: "load", from: "spShot", ammo: floats }],
      ),
      og("cut", ["spMelee", "spShot"], {
        far: 60,
        use: "払いを空振りした隙を、浮き展開で消す",
        foe: "空振りを撃つ",
        why: "振り回した腕木を戻さずに浮きを送り出し、隙だけが消える",
      }),
      og(
        "hit",
        ["spMelee", "sub"],
        {
          far: 60,
          use: "弾き飛ばした敵を、魚雷で追う",
          foe: "払いを空振りさせて撃つ",
          why: "空振りでも出るので、近づかれた時の失敗がなくなる",
        },
        [{ do: "swap", from: "spMelee", routes: sweep }],
      ),
      og(
        "hit",
        ["spMelee", "spShot.fore"],
        {
          far: 60,
          use: "弾き飛ばした敵を、照射で追う",
          foe: "払いを空振りさせて撃つ",
          why: "空振りから照射まで続き、近づいた側が損をする",
        },
        [{ do: "swap", from: "spMelee", routes: sweep }],
      ),
    ],
  },
  {
    id: "semaphore",
    machine: machineIndex("semaphore"),
    frame: 9,
    settled: [],
    cards: [
      sp("add", ["main", "sub"], {
        far: 120,
        use: "撃った旗をそのまま振り下ろし、真上から3発落とさせる",
        foe: "頭上に印が見えたら、BD で抜ける",
        why: "撃った後に旗を振るだけなのに、BD を1回払っている",
      }),
      sp("add", ["main", "sub.side"], {
        far: 120,
        use: "盾を張った敵へ、味方を斬り込ませる",
        foe: "ステップで避ける",
        why: "撃つか呼ぶかの片方しか選べず、手数が足りない",
      }),
      sp("add", ["main", "sub.back"], {
        far: 120,
        dodge: "shoot",
        use: "撃った直後の撃ち返しを、盾の味方に受けさせる",
        foe: "横へ回って、盾のない側から撃つ",
        why: "耐久470の機体が、撃った後に身を守れない",
      }),
      sp("stay", ["sub", "main"], {
        far: 120,
        use: "落ちてくる弾に合わせて撃つ",
        foe: "号令を見て、着地を撃つ",
        why: "8秒に1回ずつ、攻めながら安全に降りられる",
      }),
      sp("stay", ["sub.side", "main"], {
        far: 120,
        use: "斬り込む味方に合わせて撃つ",
        foe: "味方をかわして、着地を撃つ",
        why: "攻めの号令が、そのまま降りる手段になる",
      }),
      sp("stay", ["sub.back", "main"], {
        far: 120,
        use: "盾の味方の後ろから撃つ",
        foe: "盾の横から着地を撃つ",
        why: "盾で守られたまま降りられ、着地を狙えない",
      }),
      sp("stay", ["spMelee.fore", "main"], {
        far: 120,
        use: "煙の中から撃つ",
        foe: "突進の終わりを撃つ",
        why: "止まらない突進の終わりが隙にならない",
      }),
      sp("stay", ["chargeShot", "main"], {
        far: 120,
        use: "一斉砲撃でよろけた敵へ撃つ",
        foe: "溜めている間に近づく",
        why: "弾数がなく、溜めるたびに降りられる",
      }),
      sp("cut", ["spShot.back", "main"], {
        far: 120,
        use: "味方を補給してすぐに降りる",
        foe: "補給を見て撃つ",
        why: "補給に隙がなくなる。撃つ動きにもつながらない",
      }),
      sp("cut", ["sub", "spMelee"], {
        far: 60,
        use: "砲撃を呼んだ隙に、弾を払う",
        foe: "号令を見て撃つ",
        why: "振り下ろした旗を逆へ振り直す。号令の隙も消える",
      }),
      sp(
        "cut",
        ["sub.side", "spMelee"],
        {
          far: 60,
          use: "突撃を呼んだ隙に、弾を払う",
          foe: "号令を見て撃つ",
          why: "指した旗を逆へ振り直す。号令の隙も消える",
        },
        [{ do: "swap", from: "sub", routes: calls }],
      ),
      sp(
        "cut",
        ["sub.back", "spMelee"],
        {
          far: 60,
          use: "盾を呼んだ隙に、自分でも弾を払う",
          foe: "横へ回る",
          why: "盾と払いで、弾を止める役目が重なる",
        },
        [{ do: "swap", from: "sub", routes: calls }],
      ),
      sp("cut", ["spShot", "spMelee"], {
        far: 60,
        use: "信号弾の隙に、弾を払う",
        foe: "信号弾を見て撃つ",
        why: "信号弾の隙がなくなり、撃ち得になる",
      }),
    ],
  },
];
