# ORVELKA

ブラウザで動く2対2の3D対戦アクション。

- 文書を書かない。意図は、名前、構造、試験の名前から読めるようにする。
- コードにコメントを書かない。
- 戦闘の計算は `src/sim`。描画と音を持ち込まない。
- 調整値と機体の特性は `src/tuning/` だけに置く。規則は `rules.ts`、ゲームが読む技の形は `moves.ts`、ステージは `stages.ts`。使うときは `src/tuning.ts` から読む。
- 機体は `src/tuning/machines/` に1機1フォルダー。`src/tuning/language/` で決めた語と値だけで書き、足りない語はそこに足す。
- `pnpm check` と `pnpm test` が通れば変更を入れてよい。
- 機体、技の名前、つなぎの規則を変えたら、開発サーバーを立てて `URL=http://127.0.0.1:5173/ node tools/menus.mjs layout1280x595` も流す。紹介ページの字があふれると、公開前の確認が落ちる。
