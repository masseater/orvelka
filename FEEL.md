# 手触りの基準

EXVS2 のシステムと数値、出典、この作品で使う値をまとめる。実装を動かして測った差は [docs/feel-diff.md](docs/feel-diff.md) に自動で書き出す。

## 出典の扱い

| 印 | 意味 |
| --- | --- |
| 2 | EXVS2(無印)を測った値 |
| XB / OB / IB | クロスブースト、オーバーブースト、インフィニットブーストの値 |
| MBON | 前作マキシブースト ON の値 |
| EX | 初代 EXVS の値 |
| 推定 | 出典が見つからず、遊んだ印象と周りの値から決めた値 |

[EXVS2 攻略 wiki のシステム](https://w.atwiki.jp/exvs2/pages/12.html)と[テクニック](https://w.atwiki.jp/exvs2/pages/292.html)は、制作環境からの取得を wiki が 403 で断るため本文を読めなかった。検索結果に出た抜粋だけを使い、フレーム単位の値は検証ブログと MBON のデータ集で補った。

## 移動とブースト

| 項目 | 元の値 | 版 | 出典 | 採用値 |
| --- | --- | --- | --- | --- |
| ブーストダッシュの回数 | 3000 は8、2500 は7、2000 と1500 は6 | 2 | [検証ブログ 移動系](https://www.dragonicfighter.net/entry/2019/10/02/083306) | 同じ |
| 後ろへのダッシュ | 3000 と2500 は1回減、速度は約1割減 | 2 | 同上 | 同じ |
| ダッシュの最長 | 約4.3秒、全機共通 | 2 | 同上 | 259F(4.3秒) |
| 上昇の最長 | 約2.5秒、全機共通 | 2 | 同上 | 150F |
| 上昇の速さ | 機体でまったく違う。使える時間は同じなので、届く高さが変わる | 2 | 同上 | 1F ごとに0.4〜1.6m。機体の `light` で決める(推定) |
| 上昇と落下の性格 | 上昇と落下の、それぞれの初速と速さ。4つを機体ごとに比べている | MBON | [上昇速度](https://w.atwiki.jp/gundamexvsmbon/pages/400.html)、[落下速度](https://w.atwiki.jp/gundamexvsmbon/pages/398.html) | 上昇の2つを「軽さ」、落下の2つを「浮き」にまとめる |
| 着地硬直、残り半分以上 | 19F / 20F / 26F | XB / MBON / 2 | [XB の計測](https://twilog.togetter.com/exvsdb/month-2103)、[MBON データ保管庫](https://exvsmbon.fc2.net/blog-entry-18.html)、[移動系の引用動画](https://www.dragonicfighter.net/entry/2019/10/02/083306) | 20F |
| 着地硬直、残りわずか | 30F / 28F | XB / 2 | 同上 | 30F(残量に応じて20Fから伸びる) |
| 着地硬直、使い切り | 40F / 41F / 42F | XB / MBON / 2 | 同上 | 41F |
| 覚醒中の着地 | 17F〜35F | MBON | [MBON データ保管庫](https://exvsmbon.fc2.net/blog-entry-18.html) | 17F〜35F |
| 着地硬直の間に押した操作 | 受け付ける長さは見つからない |  |  | どれだけ早く押しても、解けた瞬間に出る。ステップ、ダッシュ、ジャンプに続けて押した攻撃は、移動を消さずに、その後に続けて出る。ジャンプを3回以上連打してもダッシュが出る。斬って止まっている間に押した操作も同じ(推定) |
| 使い切って飛び続けた罰 | 25秒で操作不能 | 2 | [移動系](https://www.dragonicfighter.net/entry/2019/10/02/083306) | 25秒 |
| ダッシュ初速、巡航速度 | 機体の順位表だけ | MBON | [機動力](https://exvsmbon.fc2.net/blog-entry-1.html) | 2.1〜4.5 / 1.5〜2.7 m/F。機体ごとに決める(推定) |

2 の着地の26F は120fps で撮った動画からの推定で、XB の19F〜22F と食い違う。XB の計測者は硬直は前作から変わっていないと書いている。1F 単位で測っている MBON の値に寄せた。

## 機体ごとの動きの差

機体の動きは1つの「速さ」ではなく、別々に上下する性質の組で決まる。そのため、出足は速いのに続かない機体や、出足は鈍いのに走り続けると速い機体ができる。採用値は [docs/machines.md](docs/machines.md) の「動きの比較」にある。

| 項目 | 元の値 | 版 | 出典 | 採用値 |
| --- | --- | --- | --- | --- |
| 別々に比べている性質 | 上昇の長さと速さ、ダッシュの長さ、初速、続けた速さ、旋回、落下の初速と速さ | MBON | [データ保管庫](https://exvsmbon.fc2.net/blog-entry-1.html) | 長さは全機共通。ほかは機体ごとに別の値を持つ |
| 同じ距離をダッシュだけで進む時間 | 3.0〜4.1秒 | 2 | [機動力一覧](https://w.atwiki.jp/exvs2/pages/380.html) | 300m を1.8〜3.1秒 |
| 同上 | 2.4〜3.2秒 | MBON | [ダッシュの速さ](https://w.atwiki.jp/gundamexvsmbon/pages/392.html) | 同上 |
| ダッシュ中に曲がる大きさ | 機体の順位表だけ | MBON | [データ保管庫](https://exvsmbon.fc2.net/blog-entry-1.html) | 半径19〜120m(推定) |
| ステップの距離と速さ | 数値は見つからない |  |  | 26〜61m を16〜46F(推定) |

## ステップ

速さと距離の採用値は [docs/feel-diff.md](docs/feel-diff.md) にある。全機の基準は `src/tuning/rules.ts` の `step`、機体ごとの差は `legs` の `stride` と `snap` で決める。

| 項目 | 元の動き | 版 | 出典 | 採用 |
| --- | --- | --- | --- | --- |
| 機体の向き | 変わらない。向いたまま、入れた方向へ滑る | 2 / IB | [EXVS2 のシステム](https://w.atwiki.jp/exvs2/pages/12.html)、[IB のシステム](https://w.atwiki.jp/exvs2infiniteboost/pages/500.html) | 同じ。相手の方へ向き直るのは、攻撃を出したとき |
| 速さと距離 | 数値は見つからない |  |  | 出始めがいちばん速く、続けている間は一定の速さ(推定) |
| 動きながら踏む | 見つからない |  |  | どの向きへも、直前の1.25倍の速さで出る。上限は HALYARD で毎秒156m。距離は変わらない。ステップを続けて踏んでも速くならない(推定) |
| 終わったあとの勢い | 見つからない |  |  | すぐには止まらず、終わりの硬直の間は少しずつ遅くなる。空中では着地まで流れる(推定) |
| レバーを入れたまま | そのまま続く | XB / 2 | [XB の用語集](https://w.atwiki.jp/exvs2xb/pages/694.html)、[移動系](https://www.dragonicfighter.net/entry/2019/10/02/083306) | 長い距離まで続く(推定)。延びた分もブーストを使う |
| 誘導切り | 出始めの一瞬だけ。続けているあいだに撃たれた弾は曲がってくる | 2 | [移動系](https://www.dragonicfighter.net/entry/2019/10/02/083306) | 出始めの5F(推定) |
| 同じ方向へ続けて出す | 終わりの硬直が解けるまで出ない。別の方向へは、途中からでも出る | MBON | [MBON のシステム](https://w.atwiki.jp/gundamexvsmbon/pages/248.html) | 同じ。硬直は14F(推定)。ダッシュ、ジャンプ、攻撃を挟めば、解ける前でも出る |
| 消費 | ダッシュより重い | MBON | [MBON ガイド](https://sites.google.com/view/mbon-guide/movement) | 満タンの10.7%(推定) |
| 地上で踏む | 浮かず、終わると全回復。使い切ると浮いて着地する | 2 | [移動系](https://www.dragonicfighter.net/entry/2019/10/02/083306) | 同じ |
| 建物の端から外へ踏む | 見つからない |  |  | 高さを保ったまま横へ抜け、終わってから落ちる。着地の硬直や撃ち終わりに足場がなくなったときは、その場で落ち始める(推定) |

## 慣性

跳んだときの速さと飛距離を1F 単位で測った資料は見つからない。言葉で書かれた違いと、減るブーストの割合に合わせた。採用値の距離と角度は、HALYARD が11F ダッシュしてから跳んだときに測り、[docs/feel-diff.md](docs/feel-diff.md) に書き出してある。全機に共通の値は `src/tuning/rules.ts` の `inertia`、機体ごとの倍率は `src/tuning/machines/` の `legs` で決める。

| 項目 | EXVS での動き | 版 | 出典 | 採用 |
| --- | --- | --- | --- | --- |
| 引き継ぐ勢い | 直前の動作の勢いを持ったまま跳ぶ。ダッシュに限らない | 2 | [検証ブログ 移動系](https://www.dragonicfighter.net/entry/2019/10/02/083306) | 跳ぶ瞬間に速度を落とさない。ステップ、格闘の踏み込み、落下からも同じ。機体ごとの速さを超えた分は、跳んだあとに少しずつ消える |
| レバーを離して跳ぶ | 勢いのまま高く遠くへ跳ぶ | MBON | [MBON ガイド](https://sites.google.com/view/mbon-guide/movement) | 同じ。離しているあいだは、機体ごとの速さを着地まで保つ |
| レバーを入れたまま跳ぶ | 低く小さくなる | MBON | 同上 | 同じ。押した後4F までに離せば、高く跳ぶほうになる |
| 跳んだ後に進む向きへ入れる | さらに加速して伸びる | MBON / EX / FB | 同上、[初代の解説](https://ameblo.jp/gameotasite/entry-11095643162.html)、[FB のテクニック](https://w.atwiki.jp/arcgundamexvsfuvo/pages/194.html) | 同じ |
| 跳んだ後に横へ入れる | 機体が向きを変え、弧を描く | MBON | [MBON ガイド](https://sites.google.com/view/mbon-guide/movement) | 同じ |
| 跳んだ後に逆へ入れる | 見つからない |  |  | 離したときの半分以下で止まる(推定) |
| ダッシュを離す | 見つからない |  |  | すぐには止まらず、勢いのまま流れる(推定) |
| 壁に当たる | 見つからない |  |  | 壁に沿う勢いは残り、壁へ向かう勢いも少しの間残る。押し続けたまま縁を越えれば、その先へ進む(推定) |
| 足の止まる射撃 | 足は止まるが、慣性が乗って滑る。滑る量は武装で違う | 2 | [IB の用語集](https://w.atwiki.jp/exvs2infiniteboost/pages/172.html) | 同じ。技の `slip` で変える |
| 勢いの続き方 | 機体によって大きく違う | XB | [XB のテクニック](https://w.atwiki.jp/exvs2xb/pages/555.html) | 機体の `ride` で変える |
| 減るブースト | 1回で約30%。2回で約半分 | MBON / 2 | [MBON の立ち回り](https://note.com/yzqhad/n/n4d1bcd8f2ab4)、[EXVS2 の初心者講座](https://exes-mume.hatenablog.com/) | 22%。1500 は26% |
| 機体の差 | ダッシュの速さと勢いの乗り方は、別々に調整される | 2 | [2019/04/25 の修正の検証](https://www.dragonicfighter.net/entry/2019/05/09/082002) | 最も遠い FID が、最も短い LIMPET の約3.7倍 |

## 射撃と誘導

| 項目 | 元の値 | 版 | 出典 | 採用値 |
| --- | --- | --- | --- | --- |
| ビームの発生 | 一般は16F | MBON | [BR 系の発生と弾速](https://exvsmbon.fc2.net/blog-entry-4.html) | 16F |
| 同時押しの受付 | 何も起きない1F を挟む | MBON | [MBON データ保管庫](https://exvsmbon.fc2.net/blog-entry-18.html) | 3F 以内の追加入力で上書き |
| 覚醒の3つ同時押し | 受け付ける長さは見つからない |  |  | 6F 以内にそろえば出る。覚醒も覚醒技も使えないときは、2つの同時押しとして読む(推定) |
| ビームの威力、補正、ダウン値 | 75、-30%、2.0。3発で強制ダウン | 2 | [ダメージ計算](https://www.dragonicfighter.net/entry/2018/11/03/230142)、[検証](https://w.atwiki.jp/exvs2/pages/249.html) | 同じ |
| 赤ロックだけ誘導 | 緑は直進。真上と真下も緑 | MBON | [MBON ガイド](https://sites.google.com/view/mbon-guide/system-and-controls) | 同じ。40m より近い敵は、真上と真下でも赤。打ち上げた敵へ続けて撃てる(推定) |
| 射角の外 | 振り向いて撃ち、足が止まる | MBON | 同上 | 左右100度(推定) |
| 赤ロックの長さ | 機体ごとに決まり、長い順に S、A、B、C、D。万能機は B、格闘を狙う機体は C が多く、後ろから撃つ機体は A | IB | [赤ロック距離](https://w.atwiki.jp/exvs2infiniteboost/pages/592.html)、[Ex-S](https://w.atwiki.jp/exvs2infiniteboost/pages/157.html)、[アヴァランチエクシア](https://w.atwiki.jp/exvs2infiniteboost/pages/400.html) | [種別ごとに5段階](docs/definitions.md#種別ごとの基準)。メートルの値は推定 |
| 弾速、誘導の強さ | メートルの値は見つからない |  |  | 推定 |
| 1発ずつ戻る弾 | 減るたびに、何をしていても戻り始める | IB | [用語集](https://w.atwiki.jp/exvs2infiniteboost/pages/172.html) | 同じ。撃っている間も進む |
| 撃つ前の中断 | 弾は減らない | 2 | [テクニック](https://w.atwiki.jp/exvs2/pages/292.html) | 同じ。弾が出るまで8F を切ったステップ、ダッシュ、変形は中断にせず、動きながら撃つ |

## ロックの引き継ぎ

撃ち始めたロックが、どこまで続くか。

| 場面 | 元の動き | 版 | 出典 | 採用 |
| --- | --- | --- | --- | --- |
| 赤ロックで撃ち始める | 色はボタンを押した瞬間に決まる。発射までに緑へ逃げられても誘導する | 2 | [赤ロックのまとめ](https://www.dragonicfighter.net/entry/2019/10/20/164522) | 同じ |
| 緑ロックで撃ち始める | 押した時に敵がいた場所へ飛ぶ。途中で赤になっても誘導しない | 2 | 同上 | 同じ |
| キャンセルでつなぐ | ロックの色と相手を引き継ぐ。誘導と銃口補正は、切られていてもかけ直す | 2 / XB | 同上、[テクニック](https://w.atwiki.jp/exvs2xb/pages/555.html) | 同じ |
| 派生でつなぐ | 色と相手を引き継ぐ。誘導は、切られていたら切れたまま | XB | [テクニック](https://w.atwiki.jp/exvs2xb/pages/555.html) | 同じ |
| チャージショットで打ち切る | 何も引き継がない。その時のロックで新しく狙う | 2 / XB | 上の2つ | 同じ |
| ダッシュかステップを挟む | 何も引き継がない | XB | [テクニック](https://w.atwiki.jp/exvs2xb/pages/555.html) | 同じ |
| 撃っている最中にロックを替える | 弾も格闘も、始めた時の相手へ続く | 2 / XB | [EXVS2 のテクニック](https://w.atwiki.jp/exvs2/pages/292.html)、[XB のテクニック](https://w.atwiki.jp/exvs2xb/pages/555.html) | 弾、機体の向き、格闘、支援機、子機のどれも始めた時の相手 |
| 撃つ前にステップされる | 誘導だけでなく銃口補正も切れる | 2 | [移動系](https://www.dragonicfighter.net/entry/2019/10/02/083306) | 切られた時の場所へ撃つ。同じ技の残りの弾も同じ |
| 1つの技の途中で誘導をかけ直す | 武装による | XB | [テクニック](https://w.atwiki.jp/exvs2xb/pages/555.html) | 既定はかけ直さない。`rehome` と書いた武装だけ、1発ごとにかけ直す |

## 変形

| 項目 | EXVS での扱い | 版 | 出典 | 採用 |
| --- | --- | --- | --- | --- |
| 入力 | ブーストを押したまま、レバーを同じ方向へ2回 | 2 | [変形機体の解説](https://dengekionline.com/articles/8916/) | 同じ |
| 出せない動作 | 変形中はダッシュもステップもできない | 2 | 同上 | 同じ。ガードもジャンプも出ない |
| 昇る、降りる | ジャンプで昇り、2回押すと降りる。昇ってもブーストは余分に減らない | IB | [用語集](https://w.atwiki.jp/exvs2infiniteboost/pages/172.html)、[システム](https://w.atwiki.jp/exvs2infiniteboost/pages/500.html) | 同じ |
| 前へ2回入れる | ロックした相手の方へ急に向く | IB | [用語集](https://w.atwiki.jp/exvs2infiniteboost/pages/172.html) | 同じ。16F で最大144度 |
| 解いたとき | 大きく滑る。変形してすぐ解くことが移動の手段になる | IB | 同上 | 勢いのまま31〜45m 滑る。ダッシュの終わりの約2倍 |
| 飛び続けられる長さ | 7.7秒が標準。ダッシュは4秒前後 | IB | 同上 | 7.3秒。幅の広い OUTRIGGER だけ7.8秒 |
| 誘導 | 変形しても切れない | IB | 同上 | 同じ |
| 弱み | 軸が合うと、ふつうの射撃も避けきれない。2機に狙われると着地を取られる | 2 | [変形機体の解説](https://dengekionline.com/articles/8916/) | 規則で作る。変形中に避ける手段がないので、そのまま弱みになる |

## 押し続けて撃つ射撃

| 項目 | EXVS での扱い | 出典 | 採用 |
| --- | --- | --- | --- |
| 足 | 止めずに撃ち続ける | [ペイルライダー](https://w.atwiki.jp/exvs2infiniteboost/pages/359.html) | 同じ |
| よろけるまで | 3発か4発が多い | [DV](https://w.atwiki.jp/exvs2infiniteboost/pages/486.html)と[テスタロッサ](https://w.atwiki.jp/exvs2infiniteboost/pages/810.html)は3発、[カラミティ](https://w.atwiki.jp/exvs2infiniteboost/pages/131.html)は4発 | BALLAST は3発。空船のときは4発 |
| 強制ダウンまで | 13発が多い | [ハルート](https://w.atwiki.jp/exvs2infiniteboost/pages/334.html)、[カラミティ](https://w.atwiki.jp/exvs2infiniteboost/pages/131.html) | BALLAST は13発。OUTRIGGER は1発が重く、よろけは1発、強制ダウンは4発 |
| 弾の戻り方 | 撃ち切ってから全部戻る | [ペイルライダー](https://w.atwiki.jp/exvs2infiniteboost/pages/359.html) | BALLAST は同じ。OUTRIGGER は1.2秒に1発ずつ戻り、12発まで続けて撃てる |

## ブーストを使い切ったあとの動き

ダッシュもステップも出なくなり、着地の隙が最も長くなる。それでも動き続けられるかは、ブーストを使わない技と、技どうしのつなぎの多さで決まる。例は[使い切ったあとも数十秒飛び続ける機体](https://agunikai.jimdofree.com/2021/08/24/%E3%82%A8%E3%82%AF%E3%83%90%E3%82%A8%E3%83%AB/)と、[つなぎの多さで逃げる機体](https://anime-labo.net/gundam_vs_extreme2ob_beginner/)。

| 出せるもの | 出せないもの |
| --- | --- |
| 射撃、格闘、跳び上がって斬り下ろす格闘、ブーストを使わない特殊格闘、盾 | ダッシュ、ステップ、ジャンプ、変形、ブーストを使う特殊格闘 |

SKIPJACK は、ブーストを使わずに跳ねる特殊格闘と、レバーを入れて落ちると着地せずに跳ね返る性質で、使い切ったあとも動く。

## 格闘、被弾、防御

| 項目 | 元の値 | 版 | 出典 | 採用値 |
| --- | --- | --- | --- | --- |
| 横格闘が当たるまで | 11F〜21F | MBON | [横格の発生](https://exvsmbon.fc2.net/blog-entry-16.html) | 格闘機11F〜14F、万能13F、射撃機と支援機14F〜17F |
| 正面からの出し合い | 発生の早い格闘が勝つ。同時なら相打ちになり、当てた効果の重い側が有利 | 2 | [フリーダム](https://w.atwiki.jp/exvs2/pages/26.html)、[アヴァランチエクシア](https://w.atwiki.jp/exvs2/pages/167.html)、[百式](https://w.atwiki.jp/exvs2/pages/79.html) | 先に刃が出た方だけが当たる。同じフレームなら両方に当たる |
| 格闘初段 | 補正-20%(格闘機-18%)、ダウン値1.7 | 2 | [ダメージ計算](https://www.dragonicfighter.net/entry/2018/11/03/230142)、[覚醒](https://www.dragonicfighter.net/entry/2019/09/30/082740) | 同じ |
| 格闘を出し切ったダウン値 | 一般は3.0 | 2 | [覚醒](https://www.dragonicfighter.net/entry/2019/09/30/082740) | 3.3。初段を当て直してから出し切ると、ちょうど締めで5になる |
| 強制ダウン | ダウン値5 | 2 | [検証](https://w.atwiki.jp/exvs2/pages/249.html) | 5。初段と途中の段では4.9で止まり、締め、単発、射撃で落ちる |
| 覚醒技のダウン値 | 数値は見つからない |  |  | 先にどれだけ当てていても、最後の一撃まで入り、その一撃で必ず落ちる(推定) |
| 補正の下限 | 残り10%。端数は切り上げ | 2 | [ダメージ計算](https://www.dragonicfighter.net/entry/2018/11/03/230142) | 同じ |
| 補正のリセット | 動けるようになって2秒、または起き上がり | 2 | 同上 | 120F |
| キャンセル補正 | 一律-30% / -20%。通常射撃、溜め射撃、呼び出し、浮遊兵装、格闘は対象外 | 2 / IB | 同上、[IB のシステム](https://w.atwiki.jp/exvs2infiniteboost/pages/500.html) | -20%。[覚醒中はなし](https://w.atwiki.jp/exvs2infiniteboost/pages/34.html) |
| 350を超えた分 | -75% | 2 | [ダメージ計算](https://www.dragonicfighter.net/entry/2018/11/03/230142) | 同じ |
| 倒れた相手への追撃 | -75% | 2 | 同上 | 同じ |
| 根性補正 | 高コストの防御は最大-10%。ほかは画像だけ | 2 | 同上 | 高コストは同じ、ほかは推定 |
| 受け身の入力 | 吹き飛んでから一定の時間のあとに、ジャンプ。多くの格闘の締めで取れ、縦に回る飛び方では遅れて取れる | XB / IB | [XB の用語集](https://w.atwiki.jp/exvs2xb/pages/694.html)、[IB の用語集](https://w.atwiki.jp/exvs2infiniteboost/pages/172.html)、[電撃オンライン](https://dengekionline.com/articles/75837/) | 昇りきって落ち始めた瞬間から、ジャンプ。低く飛ばされたときも40F より早くは出ない。連続技の締めは52F、ダッシュ格闘は48F、射撃と支援機は60F まで出ず、そのあいだは毎秒30m より速くは落ちない。押してから45F のあいだと、押し続けているあいだは、出せるようになった瞬間に出る(時間は推定) |
| 受け身の効果 | 誘導を切り、ブーストを半分まで戻す | XB | 同上 | 同じ。無敵はなく、着地の隙で終わる |
| 受け身の動き | 上へ一度跳ねる | 2 | [移動系](https://www.dragonicfighter.net/entry/2019/10/02/083306) | レバーの方向へ約45m 跳ぶ。地面まで6m 未満なら約27m 滑る。レバーを入れなければその場(距離は推定) |
| 受け身を取れない間 | 縦や横の回転、跳ね返り、強制ダウン | OB | [OB の用語集](https://w.atwiki.jp/exvs2ob/pages/82.html)、[OB のシステム](https://w.atwiki.jp/exvs2ob/pages/593.html) | 叩きつけ、跳ね返り、強制ダウン |
| 起き上がり | 41F、跳ね起き31F | MBON | [MBON データ保管庫](https://exvsmbon.fc2.net/blog-entry-18.html) | 同じ |
| 跳ね起きる方向 | ジャンプかレバーで起き、レバーの方向へ跳ねる | IB / OB | [IB の用語集](https://w.atwiki.jp/exvs2infiniteboost/pages/172.html)、[OB の用語集](https://w.atwiki.jp/exvs2ob/pages/82.html) | 同じ。約34m(推定) |
| 起き上がりの無敵 | 動けるようになって47F。攻撃すると14F | MBON | 同上 | 同じ |
| 復帰時の無敵 | 47F | MBON | 同上 | 同じ |
| 盾の発生 | 0F。前方の斜め45度まで | EX | [シールド編](https://www.dragonicfighter.net/entry/2021/04/10/012511) | 0F、60度 |
| 盾の押し続け | ブースト50%まで | EX | 同上 | 50% |
| 盾の成立後 | 1秒は次の盾が出ない。2秒間は被ダメージ-10% | EX / 2 | 同上 | 同じ |
| 盾で格闘を受けた | 攻撃側が13F 有利 | MBON | [MBON データ保管庫](https://exvsmbon.fc2.net/blog-entry-18.html) | 13F |
| スタンの長さ | 90F | 2 | [鈍足武装の検証](https://www.dragonicfighter.net/entry/2020/01/26/220618) | 90F |
| よろけの長さ | 見つからない |  |  | 60F。連射でためたよろけは46F(推定)。当たったのを見て0.3秒遅れて次を押しても、100m 先へ届く長さ |

## 格闘の入力ごとの役割

入力ごとの役割は[初心者指南](https://w.atwiki.jp/exvs2infiniteboost/pages/452.html)による。初めて触る機体でも、入力から何が出るか予想できるように、全機をこの役割にそろえる。

| 入力 | EXVS での役割 | 例 | 採用 |
| --- | --- | --- | --- |
| N格闘 | 威力は高いが、まっすぐにしか伸びない | [ダリルバルデ](https://w.atwiki.jp/exvs2infiniteboost/pages/311.html)、[ストライクフリーダム](https://w.atwiki.jp/exvs2infiniteboost/pages/138.html) | 2段から4段。発生は横格と同じ |
| 横格闘 | 入力した側へ回り込む。威力は控えめ。射撃機でも2段以上ある | [Ex-S](https://w.atwiki.jp/exvs2/pages/135.html)と[ヘビーアームズ改](https://w.atwiki.jp/exvs2infiniteboost/pages/386.html)は2段、[ウイングゼロ(EW)](https://w.atwiki.jp/exvs2infiniteboost/pages/333.html)は3段 | 全機が2段以上。ふつうは最後の段で吹き飛ばす |
| 前格闘 | 発生と判定がよく、段数は少ない | [AGE-1 フルグランサ](https://w.atwiki.jp/exvs2infiniteboost/pages/93.html)は突き2段、[エクセリア](https://w.atwiki.jp/exvs2infiniteboost/pages/422.html)は1段 | その機体の格闘でいちばん早く出る |
| 後格闘 | 打ち上げ、格闘カウンター、飛び上がりなど、機体ごとに違う | [ガンダム](https://w.atwiki.jp/exvs2infiniteboost/pages/78.html)は格闘カウンター | 打ち上げ、踏みつけ、跳び上がって斬り下ろす、のどれか |
| ダッシュ格闘 | よく伸びる。敵の向こうへ走り抜ける斬り抜けが多い | [ダリルバルデ](https://w.atwiki.jp/exvs2infiniteboost/pages/311.html)は斬り抜け2段 | 斬り抜け。重い機体は体当たり |
| レバー入れ特殊格闘 | 前は飛び込み、横は回り込み、後ろは飛び上がりか守り | [エクシア](https://w.atwiki.jp/exvs2infiniteboost/pages/430.html)、[バルバトス](https://w.atwiki.jp/exvs2infiniteboost/pages/312.html)、[ゴッド](https://w.atwiki.jp/exvs2infiniteboost/pages/52.html) | 横は滑る移動、後ろは後ろへ跳ぶ移動 |

### 跳び上がって斬り下ろす格闘

後格闘の型の1つ。降りる手段と攻めの入り口を兼ねる。

| 項目 | EXVS での扱い | 出典 | 採用 |
| --- | --- | --- | --- |
| 動き | その場で跳び上がり、前斜め下へ降りながら斬る | [用語集](https://dengekionline.com/articles/79641/) | 同じ |
| 着地 | 地面に着く前後で隙が変わる。着いた瞬間にステップを踏めば隙が消える | [用語集 造語編](https://watch0513.hatenablog.com/entry/2020/07/07/154040) | 着いた瞬間からステップで抜けられる。抜けなければ、ふつうの着地と同じ長さの隙が残る |
| 使い切ったあと | 出せる。逃げる手段になる | [使い切ったあとの足掻き](https://agunikai.jimdofree.com/2021/08/24/%E3%82%A8%E3%82%AF%E3%83%90%E3%82%A8%E3%83%AB/) | 同じ |

## 派生技

派生は、技のモーション中に決まったボタンを押すと、その技からだけ出る技へ移る操作。[用語集](https://w.atwiki.jp/exvs2infiniteboost/pages/172.html)は、別の武装へつなぐキャンセルと分けて扱っている。

### 受け付けの規則

| 項目 | EXVS での扱い | 採用 |
| --- | --- | --- |
| 受け付ける間 | 技ごとに決まっていて、次の動作が始まると出せない | 同じ。早く押した入力は取っておき、受け付けが始まったコマで出す |
| 多段の段 | [イニブから](https://w.atwiki.jp/exvs2infiniteboost/pages/30.html)、各段の1ヒット目で出せる | 同じ |
| 命中 | 格闘からの派生は命中が条件。[フェニーチェ](https://w.atwiki.jp/exvs2infiniteboost/pages/46.html)や[百式](https://w.atwiki.jp/exvs2infiniteboost/pages/168.html)には空振りでも出る技がある | 格闘からは命中が条件。技ごとに空振りも許せる |
| 出せる段 | [バルバトス](https://w.atwiki.jp/exvs2infiniteboost/pages/312.html)のように、最終段を除くのがふつう | 最終段を除く |
| 補正 | キャンセル補正はかからない | 同じ |
| 弾 | [FA・ZZ](https://w.atwiki.jp/exvs2infiniteboost/pages/467.html)と[ヴァサーゴCB](https://w.atwiki.jp/exvs2infiniteboost/pages/291.html)は消費なし。[ケンプファー](https://w.atwiki.jp/exvs2infiniteboost/pages/215.html)はサブと分け合う | 格闘からの接射は消費なし。武装の続きを撃つ派生は、元の弾倉から減る |

### 格闘からの派生の型

どの機体がどの派生を持つかは [docs/machines.md](docs/machines.md)。

| 入力 | 型 | 動き | 終わり方 | 例 | 採用 |
| --- | --- | --- | --- | --- | --- |
| 前格闘 | 乱舞 | その場で斬り続けるので、もう一人の敵に邪魔されやすい | 途中のダウン値はほとんど増えず、最後に強制ダウン | [ルプスレクス](https://w.atwiki.jp/exvs2infiniteboost/pages/416.html)、[バルバトス](https://w.atwiki.jp/exvs2infiniteboost/pages/312.html)、[スサノオ](https://w.atwiki.jp/exvs2infiniteboost/pages/135.html)、[ダリルバルデ](https://w.atwiki.jp/exvs2infiniteboost/pages/311.html)、[クアンタ](https://w.atwiki.jp/exvs2infiniteboost/pages/438.html) | 前＋格闘に置く。1回押せば最後まで出る |
| 前格闘 | 斬り抜け | 短く、大きく動いて離れる | 打ち上げ | [デスティニー](https://w.atwiki.jp/exvs2ob/pages/482.html)、[バンシィ・ノルン](https://w.atwiki.jp/exvs2infiniteboost/pages/229.html)、[ジ・O](https://w.atwiki.jp/exvs2infiniteboost/pages/387.html) | 前には置かない。前を押せば乱舞、と決めて斬り抜けは横に置く |
| 後格闘 | 打ち上げ | 1段で短い | 受け身を取れない。落ちるまでのあいだに追撃するか離れる | [ユニコーン](https://w.atwiki.jp/exvs2infiniteboost/pages/251.html)、[クアンタ](https://w.atwiki.jp/exvs2infiniteboost/pages/438.html)、[エクシア](https://w.atwiki.jp/exvs2infiniteboost/pages/430.html)、[ガンダム](https://w.atwiki.jp/exvs2infiniteboost/pages/78.html) | 後ろ＋格闘に置く |
| 後格闘 | 叩きつけ | 1段か2段で短い | 地面で弾む | [レッドフレーム改](https://w.atwiki.jp/exvs2infiniteboost/pages/192.html)、[バルバトス](https://w.atwiki.jp/exvs2infiniteboost/pages/312.html) | 離れずに相方と追撃する、盾役の機体だけ |
| 後格闘 | 連続攻撃 | 長く動かない | 最後に吹き飛ばす | [ダハック](https://w.atwiki.jp/exvs2infiniteboost/pages/402.html)、[アルケー](https://w.atwiki.jp/exvs2infiniteboost/pages/398.html)、[ゴッド](https://w.atwiki.jp/exvs2infiniteboost/pages/52.html) | 置かない。長い連続攻撃は前にそろえる |
| 横格闘 | 斬り抜け、回り込み | 敵の横か後ろへ抜ける。持つ機体は少ない | 打ち上げるか、よろけのまま続ける | [ストライクフリーダム](https://w.atwiki.jp/exvs2infiniteboost/pages/138.html)、[∞ジャスティス](https://w.atwiki.jp/exvs2infiniteboost/pages/297.html) | 格闘で動き回る機体だけ、横＋格闘に置く |
| 射撃 | 接射 | 足は止まるが短い | 1発で強制ダウン | [ヤークトアルケー](https://w.atwiki.jp/exvs2infiniteboost/pages/200.html)、[アルケー](https://w.atwiki.jp/exvs2infiniteboost/pages/398.html)、[ウイングゼロ(EW)](https://w.atwiki.jp/exvs2infiniteboost/pages/333.html)、[ビルドストライク](https://w.atwiki.jp/exvs2infiniteboost/pages/35.html) | 射撃ボタンに置く |
| 特殊格闘 | 機体ごとの大技 | 長く、途中で止められない技が多い | その機体でいちばん威力が高い | [レッドフレーム改](https://w.atwiki.jp/exvs2infiniteboost/pages/192.html)、[DX](https://w.atwiki.jp/exvs2infiniteboost/pages/154.html)、[イフリート改](https://w.atwiki.jp/exvs2infiniteboost/pages/119.html)、[マスター](https://w.atwiki.jp/exvs2infiniteboost/pages/237.html) | 特殊格闘に置く。持つ機体は少ない |

### 格闘からの派生の威力

N格闘の1段目を当てて派生し、最後まで当てたときの合計。採用値は [docs/machines.md](docs/machines.md) に技ごとに載せる。

| 入力 | EXVS での例 | 採用 |
| --- | --- | --- |
| 前格闘 | [クアンタ](https://w.atwiki.jp/exvs2infiniteboost/pages/438.html)235、[ダリルバルデ](https://w.atwiki.jp/exvs2infiniteboost/pages/311.html)258、[ルプスレクス](https://w.atwiki.jp/exvs2infiniteboost/pages/416.html)288 | 220〜270 |
| 特殊格闘 | [レッドフレーム改](https://w.atwiki.jp/exvs2infiniteboost/pages/192.html)275〜284 | 約260 |
| 射撃 | [アルケー](https://w.atwiki.jp/exvs2infiniteboost/pages/398.html)約150、[DX](https://w.atwiki.jp/exvs2infiniteboost/pages/154.html)163 | 135〜170 |
| 横格闘 | 比べられる値が見つからない | 約130(推定) |
| 後格闘 | 比べられる値が見つからない | 100〜130(推定)。浮いた敵へ追撃できる |

### 格闘のほかからの派生の型

| 元の技 | 型 | 例 | 採用 |
| --- | --- | --- | --- |
| 当てたアンカー | 格闘ボタンで、引き寄せた敵を斬る | [グフ・カスタム](https://w.atwiki.jp/exvs2ob/pages/79.html)、[ダークハウンド](https://w.atwiki.jp/exvs2infiniteboost/pages/405.html)、[クロスボーンX1改](https://w.atwiki.jp/exvs2infiniteboost/pages/253.html) | CUTWATER の引き錨 |
| 射撃 | もう一度押すと続きを撃つ | [ストライクノワール](https://w.atwiki.jp/exvs2infiniteboost/pages/73.html)、[クアンタ フルセイバー](https://w.atwiki.jp/exvs2infiniteboost/pages/407.html)、[Fインパルス](https://w.atwiki.jp/exvs2infiniteboost/pages/195.html) | KEDGE の長砲 |
| 移動する特殊格闘 | 格闘ボタンで攻撃へ移る | [イニブで増えた](https://w.atwiki.jp/exvs2infiniteboost/pages/30.html) | FID の解き返り |
| アシスト | 同じ例は見つからない | | SEMAPHORE の突撃の合図。もう一度押すと、反対側からも来る |

## 覚醒と戦力

| 項目 | 元の値 | 版 | 出典 | 採用値 |
| --- | --- | --- | --- | --- |
| 半覚の長さ | F、S は7.0秒。E は6.5秒。M は修正で0.5秒減 | 2 | [覚醒](https://www.dragonicfighter.net/entry/2019/09/30/082740) | 襲、連は7.0秒。走、凌は6.5秒 |
| 全覚の長さ | F、S は17.5秒。E は16.5秒。M は1秒減 | 2 | 同上 | 17.5秒、16.5秒 |
| 被弾中の発動 | 全覚だけ。E は半分から。残り時間は3割減 | 2 / XB | 同上 | 同じ |
| 抜けた後 | 28F 動けず、無敵73F | MBON | [MBON データ保管庫](https://exvsmbon.fc2.net/blog-entry-18.html) | 同じ |
| 被弾でたまる量 | 耐久1%ごとに0.59%〜0.65% | 2 | [ゲージ編](https://www.dragonicfighter.net/entry/2019/09/23/130610) | 同じ |
| 与ダメージでたまる量 | 100ごとに2.3% | 2 | 同上 | 同じ |
| 撃墜された | 3000 は18%、2500 は20%、2000 は18%、1500 は10%。相方は半分 | 2 | 同上 | 同じ |
| 盾 | 2.5%。1回の構えで1度だけ | 2 | 同上 | 同じ |
| 覚醒中の被ダメージ | F は85%〜100%、E は70%〜85%。機体で違う | IB | [覚醒性能一覧](https://w.atwiki.jp/exvs2infiniteboost/pages/33.html) | 襲85%、連92%、走100%、凌80% |
| ダウン値の軽減 | 覚醒中は10%、F の格闘は30% | 2 | [覚醒](https://www.dragonicfighter.net/entry/2019/09/30/082740) | 同じ |
| ブースト回復 | F が最大、L と S が最小。割合は修正の差分だけ | 2 | 同上 | 襲40/70、走30/60、凌30/60、連20/50(推定) |
| 戦力ゲージ | 6000。残量÷コストの割合で耐久が減る。端数は切り上げ | OB / MBON | [公式 コストオーバー](https://gundam-vs.jp/extreme/ac2ob/howto/cost/) | 同じ |
| 標準の耐久 | 3000 は650、2500 は620、2000 は600、1500 は450 | 2 | [ゲージ編の表](https://www.dragonicfighter.net/entry/2019/09/23/130610) | 総当たりの結果で調整 |

## テクニックと、それを生む規則

| テクニック | 規則の組み合わせ |
| --- | --- |
| 慣性ジャンプ | ジャンプは直前の水平速度をすべて引き継ぐ。レバーを入れたまま跳ぶと低くなる |
| ステップからのジャンプ | ステップの速度も同じ規則で引き継ぐ |
| 弧を描いて回り込む | 跳んだ後のレバーは、勢いを保ったまま進む向きを曲げる |
| 射撃、ダッシュ、射撃 | ダッシュが射撃の残り時間を消す |
| 降りながら撃つ | 足の止まる武装から足の止まらない武装へつなぐと、落下に戻る |
| 着地ずらし | 空中の行動は落下を止める。着地の時刻が変わる |
| 盾での足掻き | 使い切っても盾は出る。受けるとブーストが戻る |
| 硬直の上書き | 地上のステップと滑りは、終わると全回復する |
