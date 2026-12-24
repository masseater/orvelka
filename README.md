# ORVELKA

ブラウザで動く2対2の3D対戦アクション。[すぐに遊ぶ](https://masseater.github.io/orvelka/)

WebGPU が動くブラウザ([Chrome、Edge、Safari 26 以降、Windows と macOS の Firefox](https://github.com/gpuweb/gpuweb/wiki/Implementation-Status))で開く。動かないブラウザでは WebGL 2 で描く。形、動き、書体はすべてコードで作っている。曲と効果音は、楽器の演奏と実物の音の録音から作った([素材の一覧](docs/sources.md))。設定とリプレイはブラウザに保存される。

## 操作

レバーは、いつも狙っている敵を前とする。配置は「セッテイ」で変えられる。

| 動作 | キーボード 左 | キーボード 右 | パッド |
| --- | --- | --- | --- |
| レバー | WASD | 矢印 | 十字キー、左スティック |
| 射撃 A | J | テンキー1 | X |
| 格闘 B | K | テンキー2 | Y |
| ジャンプ C | スペース | テンキー0 | A |
| サーチ D | L | テンキー3 | B |
| サブ射撃 A+B | U | テンキー4 | RB |
| 特殊射撃 A+C | I | テンキー5 | RT |
| 特殊格闘 B+C | O | テンキー6 | LB |
| 覚醒 A+B+C | P | テンキー+ | LT |
| 相方への指示 | H | テンキー7 | BACK |
| ポーズ | Esc | テンキーEnter | START |

| 動き | 入力 |
| --- | --- |
| ブーストダッシュ | ジャンプを2回。レバーかジャンプを入れ続けると伸びる |
| ステップ | レバーを同じ方向へ2回。入れたままだと少しだけ長く続く。同じ方向へは続けて出せない |
| 盾 | レバーを下、上 |
| チャージ | 射撃か格闘を押し続けて離す。射撃、格闘、アシストの途中を打ち切って出せる |
| アシスト | 支援機を呼ぶ武装。割り当ては機体ごとに違う |
| 変形 | 変形する機体だけ。ジャンプを押したまま、レバーを同じ方向へ2回。レバーとジャンプを両方離すと戻る |
| 慣性ジャンプ | ダッシュ中にレバーを離してジャンプすると、勢いのまま遠くへ跳ぶ。跳んだ後は、進む向きへ入れると伸び、横で曲がり、逆で止まる。レバーを入れたまま跳ぶと低くなる |
| 格闘の種類 | レバーの前、横、後ろ。ダッシュ中は、敵の横を斬り抜けるか、体ごとぶつかる |
| 格闘からの派生 | 当たった格闘の途中で、前＋格闘は乱舞、後ろ＋格闘は打ち上げ、射撃はすぐ終わる強制ダウン。横＋格闘と特殊格闘は、機体によって出る([機体ごとの一覧](docs/machines.md)) |
| 受け身 | 吹き飛んでいる間にジャンプ。レバーを入れていると、その方向へ跳ぶ。地面が近いと、その方向へ滑る |
| 起き上がり | 倒れている間に、ジャンプかレバー。レバーの方向へ跳ね起きる |
| 相方へ | 指示とレバー上で前へ、下で下がる、横で自由、レバーなしで狙いを合わせる |

機体の一覧の「ランダム」を選ぶと、機体が1つ選ばれる。自分には、全機が一巡するまで同じ機体が出ない。

アーケードコントローラーは、パッドとして認識されれば使える。二人で遊ぶときは「フタリ」で操作する機器を選ぶ。

戦闘の曲はステージごとに2つあり、続けて戦うと入れ替わる。「セッテイ」で6曲のどれか1つに決めることもでき、選ぶとその場で聴ける。

パッドは、当てたとき、受けたとき、重い一発を撃ったとき、溜めが満ちたとき、覚醒したときなどに震える。強さは「セッテイ」で変えられる。[Firefox では震えない](https://developer.mozilla.org/en-US/docs/Web/API/GamepadHapticActuator/playEffect#browser_compatibility)。

## 通信対戦

メニューの「ツウシンタイセン」で「部屋をつくる」を選び、出てきた番号か招待リンクを相手に送る。2対2と1対1があり、空いた席には CPU が入る。1台に2人まで、1つの部屋に8人まで入れる。アカウントは要らない。

ブラウザどうしを直接つなぐ。つなぐと、同じ部屋の人と、相手を見つけるための公開のサーバー(Nostr の中継と STUN)に、IP アドレスが伝わる。両方の回線で IPv6 が使えれば、直接つながる。どちらかが IPv4 だけだと、ルーターによっては2人だけではつながらない。そのときは、どちらの回線が原因かと、つながることのある直し方が、部屋の画面に出る。

## 開発

```sh
pnpm install
pnpm dev
pnpm check
pnpm test
pnpm build
```

| 調べること | 手順 |
| --- | --- |
| 手触りの差の表 | `node tools/feel.mjs` |
| CPU 同士の総当たり | `node tools/balance.mjs --write`(結果を [docs/results.md](docs/results.md) に書く) |
| CPU の判断の重みを変えたときの勝率 | `node tools/spar.mjs "dodge.slip=0.3"`([書き方](docs/definitions.md#cpu-が技を選ぶ手がかり)) |
| 勝ち負けに効いている CPU の重み | `node tools/sway.mjs`(使い方は同上) |
| 起動から再戦までの自動操作 | `node tools/e2e.mjs out solo`(ほかに tag、pair、course、training、options、bench) |
| 入力から画面が変わるまで | `node tools/latency.mjs` |
| 1440p の速さ | 画面の「ケイソク」 |
| 音の負荷と途切れ | `node tools/soak.mjs 90` |
| 試合の中での音の聞こえやすさ | `python tools/audio/heard.py <出力先>` |
| リンクを貼ったときに出る画像の撮り直し | `node tools/card.mjs` |
| 機体とステージの画像の撮り直し | `tools/album.sh`(機体の名前か `stages` を並べると、それだけ) |
| 通信対戦の結果の一致(回線を計算で再現) | `pnpm test tests/net` |
| 通信対戦で、結果の食い違いや操作の消えが起きる切れ方を探す | `node tools/outages.mjs random 850`(切断や固まりを乱数で重ねて850秒探す)。`returns` は、切れていた人が戻る前後にまとめ役が抜ける4,704通りを試す。`trace <種>` は、見つかった1件の経過を出す |
| 通信対戦の通し(実ブラウザ) | `node tools/online.mjs`。`node tools/online.mjs storm 50,25,0.03` は、片道50ms、揺れ25ms、欠落3%の回線を1人ずつに割り当てる(Linux の root で動かす) |
| 別の場所の2台での対戦、ブラウザの種類ごとの計算の一致 | [Actions の online](https://github.com/masseater/orvelka/actions/workflows/online.yml) を手で動かす |
| 中継サーバーが使えるか | `node tools/relays.mjs` |

曲の譜面は [tools/audio/songs](tools/audio/songs)、効果音の作り方は [tools/audio](tools/audio) にある。書き出しには [素材](docs/sources.md) を手元に置く必要がある。

合格条件ごとの結果は [docs/results.md](docs/results.md)、決めたことは [DECISIONS.md](DECISIONS.md)、手触りの基準は [FEEL.md](FEEL.md)。
