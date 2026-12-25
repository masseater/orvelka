---
version: alpha
name: ORVELKA
description: 斜めに切った黒い面に、機体の絵と太い数字を大きく置く
omitted:
  - section: rounded
    reason: 角を丸めない
colors:
  primary: "#ffd21f"
  surface: "#0c0d12"
  on-surface: "#ffffff"
  own: "#1fc7ff"
  foe: "#ff3f58"
  recover: "#62cfa8"
  in-reach: "#7fe85a"
  burst:
    rush: "#ff6a3a"
    volley: "#62cfa8"
    current: "#ffb52a"
    holdfast: "#d9ccff"
typography:
  text-18: { fontFamily: M PLUS 1, fontSize: 18px, fontWeight: 800 }
  text-20: { fontFamily: M PLUS 1, fontSize: 20px, fontWeight: 800 }
  text-24: { fontFamily: M PLUS 1, fontSize: 24px, fontWeight: 800 }
  text-28: { fontFamily: M PLUS 1, fontSize: 28px, fontWeight: 800 }
  text-38: { fontFamily: M PLUS 1, fontSize: 38px, fontWeight: 800 }
  text-48: { fontFamily: M PLUS 1, fontSize: 48px, fontWeight: 800 }
  text-66: { fontFamily: M PLUS 1, fontSize: 66px, fontWeight: 800 }
  figure-26: { fontFamily: Sofia Sans Extra Condensed, fontSize: 26px, fontWeight: 900 }
  figure-34: { fontFamily: Sofia Sans Extra Condensed, fontSize: 34px, fontWeight: 900 }
  figure-42: { fontFamily: Sofia Sans Extra Condensed, fontSize: 42px, fontWeight: 900 }
  figure-52: { fontFamily: Sofia Sans Extra Condensed, fontSize: 52px, fontWeight: 900 }
  figure-74: { fontFamily: Sofia Sans Extra Condensed, fontSize: 74px, fontWeight: 900 }
  figure-128: { fontFamily: Sofia Sans Extra Condensed, fontSize: 128px, fontWeight: 900 }
  figure-178: { fontFamily: Sofia Sans Extra Condensed, fontSize: 178px, fontWeight: 900 }
  figure-330: { fontFamily: Sofia Sans Extra Condensed, fontSize: 330px, fontWeight: 900 }
spacing:
  gap: 6px
  edge: 44px
shape:
  lean: 0.21
  heading-lean: 0.16
motion:
  focus: { duration: 90ms, timingFunction: "cubic-bezier(0.33, 1, 0.68, 1)" }
  enter: { duration: 160ms, timingFunction: "cubic-bezier(0.33, 1, 0.68, 1)" }
---

# ORVELKA の画面

画面を1枚ずつ思い付きで作ると、角の丸い札、影、見出しの上の小さい英字、説明文が少しずつ混ざり、どのゲームの画面か分からなくなる。対戦中は明るい海と塩の上を機体が速く動くので、飾りが増えた分だけ、耐久や弾数を読むために敵から目を離す時間が延びる。

この文書に沿って作ると、別の日に別の人が作った画面でも同じゲームに見え、文章を読まなくても、何が選べて今なにが起きているかが絵と数字から分かる。

## Overview

斜めに切った黒い面に、機体の絵と太い数字を大きく置く。色は、意味を伝えるときだけ付ける。

![対戦中](design/battle.webp)
![機体選択](design/select.webp)
![ホーム](design/home.webp)
![設定](design/settings.webp)

ほかのゲームの画面と見分けが付くのは、次の4つがそろうからである。新しい画面にも4つとも入れる。

- 同じ向きに約12度傾いた黒い面
- 太い斜体の数字
- 1色で塗った地に立つ機体の絵か、動いているゲームの画面
- 1か所だけの黄

決まりどうしがぶつかったら、番号の小さいほうを守る。

1. 文章を読まずに分かる。
2. 機体がいちばん目立つ。
3. 角度、書体、色がほかの画面とそろう。

新しい画面は次の順に作る。

1. 主役を1つ決めて画面の半分を渡す。主役は、機体の絵、数字、動いているゲームの画面から選ぶ。
2. 残りを、よく使う順に大、中、小の3段に分けて置く。
3. 絵、数字、記号だけで伝わる文字を消す。
4. 1920×1080、1280×720、820×1100 の3つの大きさを、日本語と英語で撮る。4分の1に縮めても主役が最初に目に入り、選んでいる所が分かれば完成とする。

色、大きさ、傾き、時間の値は `src/lettering` にある。この文書の先頭の値がそれと食い違うと試験が落ち、画面の TypeScript に色、書体、影、丸い角、グラデーションを直接書くと検査が落ちる。足りない値は、使う理由をここに書いてから `src/lettering` に足し、`vp test run src/lettering -u` で先頭の値を書き直す。

## Colors

地は黒、字と数字は白。ほかの色は、下の表の意味があるときだけ使う。

| 色                  | 対戦中                                                                                 | 対戦していない画面                    |
| ------------------- | -------------------------------------------------------------------------------------- | ------------------------------------- |
| 黄 `primary`        | 注意と号令。オーバーヒート、減ったブーストと耐久、残り1機、狙ってきた敵、GO! と FINISH | 決定を押すと動く、いま選んでいる1か所 |
| 白 `on-surface`     | 字と数字。白い面は、いま使える物                                                       | 字と数字。白い面は、決めてある値      |
| 黒 `surface`        | すべての面                                                                             | すべての面                            |
| 水色 `own`          | 自分と相方                                                                             | 自分の組の席                          |
| 赤 `foe`            | 敵。自分の耐久や時間が残りわずか                                                       | 相手の組の席                          |
| 緑 `recover`        | 守った、戻った                                                                         | できた、済んだ                        |
| 黄緑 `in-reach`     | 狙いが付く距離に入ったロックの輪                                                       | 使わない                              |
| 覚醒の4色 `burst.*` | 覚醒の種類                                                                             | 覚醒の種類                            |

- 黄が2か所にあると、どちらを見ればよいか迷う。対戦していない画面の黄は1か所にし、決めてある値は白い面で示す。
- 色の見分けにくい人にも伝わるように、色には必ず形、位置、字のどれかを添える。自分の組は左、相手の組は右に置く。
- 色の付いた面に載せる字は黒にする。白い字と面の明るさの比は、黄の上で1.4、水色の上で2.0、赤の上で3.4しかなく読めない。
- 使えるかどうかは、黒い面の濃さで分ける。使える物は86%、使えない物は74%。使えない物の記号と字も、地との明るさの比を3より下げない。
- 機体の絵の後ろは、機体の体の色から離れた1色で塗る。黄に近い色は、選んでいる所と見分けが付かないので使わない。

## Typography

数字と欧文は Sofia Sans Extra Condensed の斜体900、日本語は M PLUS 1 の800。細い字は動いている場面の上で消えるので、これより細くしない。幅の狭い書体を選んだのは、同じ場所に数字をより大きく置くためである。

大きさは次の段階から選ぶ。値は高さ1080の画面での大きさで、18より小さい字は使わない。

| 段階                                | 使う所                             |
| ----------------------------------- | ---------------------------------- |
| `text-18` `text-20`                 | キーの名前、ユーザー名、操作の案内 |
| `text-24` `text-28`                 | 機体の名前、知らせの2行目          |
| `text-38` `text-48`                 | 撃破などの知らせ、項目の名前       |
| `text-66`                           | 画面の題、ステージの名前           |
| `figure-26` `figure-34` `figure-42` | 札の中の数、残りの秒               |
| `figure-52` `figure-74`             | 敵の耐久、残り時間、ブースト       |
| `figure-128` `figure-178`           | 主武装の残弾、自分の耐久           |
| `figure-330`                        | 始まりの号令                       |

- 主役の数字は、隣の字の3倍以上にする。自分の耐久は178、その上の機体名は28。
- 入らないときは、字を縮める前に言葉を短くするか消す。
- 欧文は日本語より小さく見えるので、同じ段階を指定すると1.3倍で描かれる。
- 場面に直接置く字には黒い縁を付ける。黒い面に載せた字には付けない。
- 覚醒は、漢字1字を太さ900で面いっぱいに置き、紋章として扱う。英語でも漢字のまま使う。

## Layout

対戦中は中央を機体と敵のために空け、情報を縁に寄せる。目を動かす先が毎回同じになるように、置き場所は変えない。

| 場所     | 置くもの                                   |
| -------- | ------------------------------------------ |
| 左下     | 自分の耐久と覚醒。すぐ上に相方             |
| 下の中央 | ブースト                                   |
| 右下     | 武装                                       |
| 上の中央 | 残り時間と両方の戦力。前から来る攻撃の警告 |
| 右上     | 敵2機、角にレーダー                        |
| 左上     | 撃破などの知らせ                           |

対戦していない画面では、選べる物を絵で全部並べ、スクロールと奥の階層を増やさない。同じ大きさの札を並べるとどれも同じ重さに見えるので、よく使う物ほど大きくする。

並んだ面のすき間は `gap`。画面の下の縁からは `edge` だけ離し、左右は、傾いた面の角が縁に触れない所まで離す。

## Elevation & Depth

手前と奥は、黒い面の濃さと重なりで分ける。影、発光、ぼかし、ガラスは使わない。選んでいる機体の絵だけは、頭や武器が枠から飛び出してよい。

## Shapes

面は、上の辺を右へずらした平行四辺形だけを使う。ずらす幅は高さの0.21倍で、傾きは約12度。ゲージ、札、キー、選ぶ絵、区切りも同じ向きと角度にすると、別々に作った画面がつながって見える。

- 輪郭線、鋲、目盛り、図面の線、座標、架空の型番で飾らない。
- 円は、向きと距離を表すレーダー、ロックの輪、攻撃の種類の印だけに使う。
- 日本語を傾けるのは、撃破、ステージの名前、画面の題のような大きい見出しだけにする。

## Motion & Micro-interaction

- 選ぶ所が動く時間は `focus`、面が入る時間は `enter`。どちらも速く出てから止まる。待たされると操作が遅く感じられるので、これより長くしない。
- 決めた瞬間は白く光らせる。撃つ、減る、戻るときは、その数字だけを弾ませる。
- 点滅を続けるのは、放っておくと損をするときだけにする。オーバーヒート、残りわずかの耐久、次に落ちると負ける戦力ゲージ、撃ち切った主武装がこれに当たる。
- 画面の4分の1を超える面は、1秒に3回より速く点滅させない。

## Voice & Content Strategy

- 絵、形、色で伝わらないことだけを字にする。画面の説明、操作の説明、「〜できます」「〜を選んでください」は書かない。
- 機体、武装、ステージに、詩的な一言や宣伝文を付けない。
- 項目の名前は名詞にし、押すと何かが起きる所は「出撃」「戻る」のように起きることを1語で書く。
- READY、GO!、FINISH、TIME UP、CLEAR、DOWN、LAST、OVERHEAT は、どの言語でも欧文のまま出す。ほかの言葉は `words(日本語, 英語)` に両方を渡す。
- 失敗を伝えるときは、起きたことと、次に押すところを出す。

## Components

| 部品         | 形                                                                                 | 使う所                             |
| ------------ | ---------------------------------------------------------------------------------- | ---------------------------------- |
| 面           | 黒い平行四辺形                                                                     | 字と数字の下                       |
| 機体の絵     | 胸から上。顔を画面の内側へ向け、機体ごとの1色の上に置く                            | 機体を選ぶ所、編成、読み込み、結果 |
| 機体の札     | 左の端に敵味方の色とコスト、右に耐久、下の辺に耐久の帯。狙っている敵だけ全体を塗る | 対戦中、編成                       |
| キーの札     | 白い面に実際のキーの名前。使えないときは黒い面。溜める物は札の中の帯が伸びる       | 武装、操作の案内                   |
| 武装の記号   | 弾や刃の動きを表す白い絵。武装の名前の代わりに置く                                 | 対戦中、技の一覧                   |
| 知らせ       | 左から入る黒い面。端の帯が、起こした側の色                                         | 撃破、背水、持ち直し               |
| 選んでいる所 | 黄の面か黄の枠。絵は少し大きくなる                                                 | 対戦していない画面                 |

```yaml
components:
  slab: { backgroundColor: "{colors.surface}", textColor: "{colors.on-surface}" }
  key-cap: { backgroundColor: "{colors.on-surface}", textColor: "{colors.surface}" }
  chosen: { backgroundColor: "{colors.on-surface}", textColor: "{colors.surface}" }
  focus: { backgroundColor: "{colors.primary}", textColor: "{colors.surface}" }
  own-chip: { backgroundColor: "{colors.own}", textColor: "{colors.surface}" }
  foe-chip: { backgroundColor: "{colors.foe}", textColor: "{colors.surface}" }
```

## Do's and Don'ts

- 主役より目立つ物を同じ画面に置かない。2つ目立つと、どちらも読むのが遅れる。
- 数字で比べる物は同じ右端にそろえる。
- 敵味方の色を、ボタンや飾りに使わない。
- 角を丸めた札、小さい丸い札、影付きの箱を使わない。
- 見出しの上に小さい英字を置かない。全部大文字にして字間を広げた見出しも使わない。
- 画面を作ったら、対戦中の画面と並べて撮り、角度、書体、色がそろっているかを見る。
