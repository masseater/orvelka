# ORVELKA

ブラウザで動く2対2の3D対戦アクション。依頼の正本は PROMPT.md、手触りの基準は FEEL.md、決めたことは DECISIONS.md。

- 戦闘の計算は `src/sim`。描画と音を持ち込まない。
- 調整値と機体の特性は `src/tuning/` だけに置く。規則は `rules.ts`、ゲームが読む技の形は `moves.ts`、ステージは `stages.ts`。使うときは `src/tuning.ts` から読む。
- 機体は `src/tuning/machines/` に1機1フォルダー。決めた語と値だけで書き、書き方は [docs/definitions.md](docs/definitions.md) を読む。語と項目は `src/tuning/language/` に足す。
- コードにコメントを書かない。
- `pnpm check` と `pnpm test` が通れば変更を入れてよい。
