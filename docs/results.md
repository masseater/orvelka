# 合格条件ごとの結果

確かめた環境は、GPU のないクラウドのコンテナ(CPU で描く Chromium)。本番ビルドを使った。

| 条件 | 結果 | 証拠 |
| --- | --- | --- |
| 手触りの自動テスト | 合格 | 入力記録を流すテストを含む72件がすべて通る(`pnpm test`、[tests/feel.test.ts](../tests/feel.test.ts)) |
| FEEL.md と実装の差の表 | 作成済み | [feel-diff.md](feel-diff.md) |
| 装甲どうしのめり込み | 合格。基準は下の節 | [tests/joint.test.ts](../tests/joint.test.ts) |
| 同じ入力の再生で最後まで一致 | 合格 | テストに加え、画面で遊んだ試合のリプレイでも最後まで一致([tools/e2e.mjs](../tools/e2e.mjs) の solo) |
| 極端に強い機体や行動がない | 合格。組み合わせには偏りが残る | 下の表 |
| 全モードを自動操作で一巡 | 合格 | 1対1、2対2、フタリ、コース、トレーニング、設定、ケイソク。コンソールのエラーなし |
| 1440p で 60fps | **未計測** | 実機の GPU がない。タイトルの「ケイソク」を一度押すと、平均と下位1%が出る |
| 入力から画面が変わるまで | 1フレーム | 歩く、ジャンプ、射撃、格闘、狙う敵の変更、サブ射撃のすべてで、押した次に描く画面が変わる([tools/latency.mjs](../tools/latency.mjs))。ディスプレイとパッドの遅れは含まない |

## 画像と動画

- 機体の全方向(上)と可動(下): [HALYARD](images/halyard.jpg)、[FRESNEL](images/fresnel.jpg)、[FID](images/fid.jpg)、[CUTWATER](images/cutwater.jpg)、[SEXTANT](images/sextant.jpg)、[HARPOON](images/harpoon.jpg)、[BOLLARD](images/bollard.jpg)、[FENDER](images/fender.jpg)、[FOGHORN](images/foghorn.jpg)、[KEDGE](images/kedge.jpg)、[LIMPET](images/limpet.jpg)、[SEMAPHORE](images/semaphore.jpg)
- ステージ: [塩の原](images/stage-1-saltpan.jpg)、[船渠](images/stage-2-drydock.jpg)、[鯨の丘](images/stage-3-whalefall.jpg)
- [戦闘の動画](images/battle.mp4): CPU 同士の試合を、開始から決着まで本番ビルドで1コマずつ描き、ゲームの音を合わせたもの。実機の速さを示すものではない

## CPU 同士の総当たり

2対2の組み合わせを、3ステージに散らして6084試合戦わせた。CPU の強さは最高。

| 機体 | 勝率 | 機体 | 勝率 | 機体 | 勝率 |
| --- | --- | --- | --- | --- | --- |
| HALYARD | 49.7% | SEXTANT | 52.8% | FOGHORN | 48.3% |
| FRESNEL | 49.6% | HARPOON | 51.5% | KEDGE | 47.7% |
| FID | 49.7% | BOLLARD | 50.5% | LIMPET | 50.9% |
| CUTWATER | 49.2% | FENDER | 49.3% | SEMAPHORE | 50.7% |

| | 値 |
| --- | --- |
| 勝率が40〜60%に収まる組 | 78組のうち64組 |
| 最も勝つ組 | CUTWATER と FRESNEL 69.5% |
| 最も負ける組 | FENDER と FOGHORN 34.4% |
| ダメージに占める割合が最大の行動 | SEMAPHORE の主射 3.9% |
| 着地への命中の割合 | 17.8% |
| 1試合の長さ | 80.6秒 |
| 引き分け | 1試合 |

## 装甲のめり込み

戦闘中の姿勢を機体ごとに流し、装甲と武器の重なりの深さを距離場で測る。全高の約4%を超える重なりはなく、約2.6%を超えるのは全姿勢の2%まで。足が床に沈まないことも12機で確かめた。設計で差し込んである関節の受けは数えない。

## 描画の量

| | 値 |
| --- | --- |
| 機体1機の三角形 | 3.9万〜8.9万(12機) |
| ステージ全体の三角形 | 121万〜153万 |
| 描画の呼び出し | 83回 |

## 別の評価役による採点

画像の連続だけを渡し、作り手とは別の Claude に厳しく採点させた。市販品の水準を85とする。12機の版の点数。

| 回 | 造形 | 動き | 画面 |
| --- | --- | --- | --- |
| 1回目 | 66 | 60 | 64 |
| 2回目 | 70 | 66 | 71 |
| 3回目 | 74 | 70 | 75 |

3回目の機体ごとの造形は、HALYARD 81、BOLLARD 80、CUTWATER 79、KEDGE 78、FID 77、FENDER 77、FRESNEL 76、LIMPET 74、FOGHORN 73、SEXTANT 71、HARPOON 71、SEMAPHORE 66。

どの項目も85に届いていない。3回目の後に、SEMAPHORE、SEXTANT、HARPOON の胴、FRESNEL の前垂れ、KEDGE の構え、着地の沈み、装甲の擦り傷、鯨の丘の地面、被弾の光、照準の縁を直した。直した後の採点はしていない。

## まだ弱い点

悪い順に並べた。

1. 人が操作した手触りの確認がない。数値と自動テストは合っているが、EXVS2 をやり込んだ人の感覚で合っているかは分からない。
2. 1440p の速さが未計測。60fps に届く保証はない。
3. 造形、動き、画面のどれも、評価役の言う市販品の水準に届いていない。
4. 組み合わせの差が残る。78組のうち14組が40〜60%の外にある。
5. 格闘の構えで8コマほど姿勢が止まって見える機体がある(HALYARD、FRESNEL)。
6. 出典のない値がある。ダッシュの速さとよろけの長さは推定で決めた。[FEEL.md](../FEEL.md) に「推定」と書いた。
7. 画像では盾、砲身、旗が体に重なって見える姿勢がある。測った深さは基準の内側に収まる。
8. 自機の前に柱や船が入ると、網点で透かす。模様が目立つ。
9. 音は波形と音量で確かめただけで、耳で聞いていない。
