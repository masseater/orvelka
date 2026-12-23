# ORVELKA

ブラウザで動く2対2の3D対戦アクション。依頼の正本は PROMPT.md、手触りの基準は FEEL.md、決めたことは DECISIONS.md。

- 戦闘の計算は `src/sim`。描画、音、乱数の時刻、`Math.sin` などの環境で変わる関数を持ち込まない。三角関数は `src/sim/math.ts` を使う。
- 調整値と機体の特性は `src/tuning/` だけに置く。規則は `rules.ts`、技の書き方は `moves.ts`、機体は `machines/` に1機1ファイル、ステージは `stages.ts`。使うときは `src/tuning.ts` から読む。
- コードにコメントを書かない。
- `pnpm check` と `pnpm test` が通れば変更を入れてよい。
