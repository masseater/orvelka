import { SHAPED, shapesOf } from "#/tuning/moves.ts";
import type { Rules, Strings, Words } from "./schema.ts";

export interface Sheet {
  readonly rules: Rules;
  readonly strings: Strings;
  readonly words: Words;
}
interface Problem {
  readonly file: keyof Sheet;
  readonly path: readonly (string | number)[];
  readonly message: string;
}
type Path = Problem["path"];
type Bag = Readonly<Record<string, any>>;
interface Found {
  readonly name: string;
  readonly file: "rules" | "strings";
  readonly path: Path;
  readonly word: Bag;
}

const LEVERS = ["fore", "side", "back"];
const ALONE = ["chargeShot", "chargeMelee", "super", "counterBack", "counterShot"];
const STRINGS = ["n", "f", "s", "b", "d", "fly"];

const forksOf = ({
  rules,
  strings,
}: Pick<Sheet, "rules" | "strings">): [Found["file"], string, Bag][] =>
  (
    [
      ["strings", strings.branches],
      ["rules", rules.branches],
    ] as const
  ).flatMap(([file, list]) =>
    Object.entries(list ?? {}).map(([name, b]): [Found["file"], string, Bag] => [file, name, b]),
  );
export function movesOf(sheet: Pick<Sheet, "rules" | "strings">): Found[] {
  const out: Found[] = [],
    r: Bag = sheet.rules,
    s: Bag = sheet.strings;
  const see = (name: string, file: Found["file"], path: Path, word: Bag | undefined): void => {
    if (!word) return;
    out.push({ name, file, path, word });
    for (const l of LEVERS) see(`${name}.${l}`, file, [...path, l], word[l]);
  };
  for (const slot of SHAPED)
    for (const [form, word] of Object.entries(shapesOf<Bag>(r[slot])))
      see(
        form === "base" ? slot : `${slot}.${form}`,
        "rules",
        word === r[slot] ? [slot] : [slot, form],
        word,
      );
  for (const k of ALONE) see(k, "rules", [k], r[k]);
  for (const k of SHAPED) see(`fly.${k}`, "rules", ["morph", k], r["morph"]?.[k]);
  for (const k of STRINGS) see(k, "strings", [k], s[k]);
  for (const [file, name, b] of forksOf(sheet)) see(name, file, ["branches", name, "to"], b["to"]);
  return out;
}
function* deep(v: unknown, path: Path): Generator<[key: string | number, value: any, path: Path]> {
  if (typeof v !== "object" || v === null) return;
  for (const [k, q] of Array.isArray(v) ? v.entries() : Object.entries(v)) {
    yield [k, q, [...path, k]];
    yield* deep(q, [...path, k]);
  }
}
const everywhere = (s: Sheet): [Found["file"], string | number, any, Path][] =>
  (["rules", "strings"] as const).flatMap((file) =>
    [...deep(s[file], [])].map(([k, v, path]): [Found["file"], string | number, any, Path] => [
      file,
      k,
      v,
      path,
    ]),
  );
const bad = (file: keyof Sheet, path: Path, message: string): Problem => ({ file, path, message });
const stagesOf = (w: Bag): number =>
  (w["stages"] as { times?: number }[]).reduce((n, s) => n + (s.times ?? 1), 0);

function names(s: Sheet): Problem[] {
  const made = movesOf(s).map((m) => m.name),
    said = s.words.moves;
  return [
    ...made.filter((k) => !said[k]).map((k) => bad("words", ["moves"], `${k} の名前がない`)),
    ...Object.keys(said)
      .filter((k) => !made.includes(k))
      .map((k) => bad("words", ["moves", k], `${k} という技はない`)),
    ...made
      .filter((k, i) => made.indexOf(k) !== i)
      .map((k) => bad("rules", ["branches", k], `${k} という名前の技が2つある`)),
    ...(s.rules.morph && !s.words.morph ? [bad("words", ["morph"], "変形した形の名前がない")] : []),
    ...(s.rules.rally && !s.words.rally
      ? [bad("words", ["rally"], "持ち直すことの名前がない")]
      : []),
  ];
}
function links(s: Sheet): Problem[] {
  const made = new Set(movesOf(s).flatMap(({ name }) => [name, name.split(".")[0]!])),
    keys = new Set([
      ...made,
      ...SHAPED.map((k) => `${k}.n`),
      "melee",
      "step",
      "jump",
      ...(s.rules.morph ? ["morph"] : []),
    ]),
    gains = new Set([...made, "melee", "block"]);
  const lost = (known: ReadonlySet<string>, file: keyof Sheet, path: Path, k: string): Problem[] =>
    known.has(k) ? [] : [bad(file, path, `${k} という技はない`)];
  const calls = movesOf(s).flatMap(({ name, word }) => (word["assist"] ? [name] : []));
  return [
    ...(s.rules.routes ?? []).flatMap(([from, , to], i) => [
      ...lost(keys, "rules", ["routes", i, 0], from),
      ...to.flatMap((k, j) => lost(keys, "rules", ["routes", i, 2, j], k)),
    ]),
    ...(s.rules.rates ?? []).flatMap(([from, to], i) => [
      ...lost(keys, "rules", ["rates", i, 0], from),
      ...lost(keys, "rules", ["rates", i, 1], to),
    ]),
    ...everywhere(s).flatMap(([file, k, v, path]) =>
      k === "feed"
        ? lost(made, file, path, v)
        : k === "join"
          ? calls.includes(v)
            ? []
            : [bad(file, path, `${v} は支援機を呼ばない`)]
          : k === "regain"
            ? Object.keys(v).flatMap((q) => lost(gains, file, [...path, q], q))
            : k === "relay" ||
                k === "with" ||
                (k === "from" && path[0] === "branches" && typeof v[0] === "string")
              ? (v as string[]).flatMap((q, j) => lost(made, file, [...path, j], q))
              : [],
    ),
  ];
}
function forms(s: Sheet): Problem[] {
  const all = Object.keys(s.rules.modes),
    said = s.words.modes;
  const lost = (file: keyof Sheet, path: Path, k: string): Problem[] =>
    all.includes(k) ? [] : [bad(file, path, `${k} という形態はない`)];
  return [
    ...SHAPED.flatMap((slot) =>
      ("_tag" in s.rules[slot] ? [] : Object.keys(s.rules[slot])).flatMap((k, i) =>
        k === all[i]
          ? []
          : [bad("rules", [slot, k], `形態の並び（${all.join("、")}）の先頭から順に書く`)],
      ),
    ),
    ...(s.rules.routes ?? []).flatMap(([, , , k], i) =>
      k === undefined ? [] : lost("rules", ["routes", i, 3], k),
    ),
    ...everywhere(s).flatMap(([file, k, v, path]) =>
      k !== "mode" || path.includes("ammo")
        ? []
        : typeof v === "string"
          ? lost(file, path, v)
          : ["set", "wind", "release"].flatMap((q) =>
              v[q] === undefined ? [] : lost(file, [...path, q], v[q]),
            ),
    ),
    ...all.filter((k) => !said[k]).map((k) => bad("words", ["modes"], `${k} の名前がない`)),
    ...Object.keys(said).flatMap((k) => lost("words", ["modes", k], k)),
  ];
}
function depth(s: Sheet): Problem[] {
  const made = new Map(movesOf(s).map(({ name, word }) => [name, word]));
  return forksOf(s).flatMap(([file, name, b]) =>
    [b, ...(b["also"] ?? [])].flatMap((row: Bag, i) =>
      ((row["stages"] ?? []) as number[]).flatMap((n, j) =>
        ((row["from"] ?? ["n", "s"]) as string[]).flatMap((k) => {
          const w = made.get(k),
            at = ["branches", name, ...(i ? ["also", i - 1] : []), "stages", j];
          return !w || (w["stages"] && n > 0 && n <= stagesOf(w))
            ? []
            : [
                bad(
                  file,
                  at,
                  w["stages"] ? `${k} は${stagesOf(w)}段までしかない` : `${k} に段はない`,
                ),
              ];
        }),
      ),
    ),
  );
}
function order(s: Sheet): Problem[] {
  return everywhere(s).flatMap(([file, k, v, path]) => {
    if (typeof v !== "object" || v === null) return [];
    const late = (p: string, q: string): Problem[] =>
      typeof v[p] === "number" && typeof v[q] === "number" && v[p] > v[q]
        ? [bad(file, [...path, p], `${p} の${v[p]}が ${q} の${v[q]}より後`)]
        : [];
    return [
      ...late("start", "total"),
      ...late("start", "opens"),
      ...late("opens", "total"),
      ...late("sight", "start"),
      ...late("from", "to"),
      ...late("least", "max"),
      ...(k === "phases"
        ? (v as Bag[]).flatMap((p, i) =>
            i < v.length - 1 === (p["for"] !== undefined)
              ? []
              : [
                  bad(
                    file,
                    [...path, i, "for"],
                    i < v.length - 1
                      ? "続く段があるので、何コマ続くかを for に書く"
                      : "最後の段は消えるまで続くので、for は書かない",
                  ),
                ],
          )
        : []),
      ...(k === "use" && v.at[0] > v.at[1]
        ? [bad(file, [...path, "at"], "近い側の距離が、遠い側より大きい")]
        : []),
      ...(path.at(-2) === "stages" && v.total !== undefined && v.start + (v.active ?? 0) > v.total
        ? [bad(file, [...path, "total"], `当たり終わる前に${v.total}コマで終わる`)]
        : []),
      ...(path.at(-2) === "stages" && v.backfire >= v.start
        ? [bad(file, [...path, "backfire"], `段の始まりより前になる。${v.start - 1}以下で書く`)]
        : []),
      ...(path.at(-2) === "stages" && !v.way
        ? ["spot", "via", "exit", "by", "speed"]
            .filter((q) => v[q] !== undefined)
            .map((q) => bad(file, [...path, q], `${q} は way のある段だけに書く`))
        : []),
      ...(path.at(-2) === "stages"
        ? ((v.via ?? []) as number[][]).flatMap(([at], i) =>
            at! > -v.start && at! < (v.by ?? v.leave ?? Infinity) && at !== 0
              ? []
              : [
                  bad(
                    file,
                    [...path, "via", i, 0],
                    `段の始まり（${1 - v.start}）から抜け終わりまでの、0 でないコマを書く`,
                  ),
                ],
          )
        : []),
    ];
  });
}
function uses(s: Sheet): Problem[] {
  const landed = new Set(
    forksOf(s)
      .filter(([, , b]) => (b["when"] ?? "hit") === "hit")
      .map(([, name]) => name),
  );
  const told = ({ name, word }: Found): boolean =>
    word["use"] ||
    word["stages"] ||
    word["_tag"] === "pounce" ||
    STRINGS.includes(name) ||
    landed.has(name) ||
    ["super", "counterBack", "counterShot"].includes(name);
  return movesOf(s)
    .filter((m) => !told(m))
    .map(({ file, path }) => bad(file, path, "CPU の使いどころ（use）がない"));
}
const FLYING = [
  "beam",
  "bolt",
  "lance",
  "shell",
  "tracer",
  "needle",
  "spear",
  "missile",
  "torpedo",
  "flare",
  "hook",
  "fin",
  "surf",
  "buoy",
  "lamp",
] as const;
const ONLY: Readonly<Record<string, readonly string[]>> = {
  hops: ["skim"],
  hop: ["skim"],
  soar: ["skim"],
  renew: ["skim"],
  grow: ["wave", "pulse"],
  unblockable: ["wave", "pulse"],
  mirror: ["laser"],
  bend: ["laser"],
  tilt: ["laser"],
  crawl: ["mine"],
  every: ["laser", "drone"],
  hp: ["drone", "wall"],
  run: ["drone", "wall"],
  tall: ["wall"],
  cling: ["wall", "fog", "pool"],
  rope: ["mine"],
  wary: ["drone"],
  relay: ["drone"],
  delay: ["drone"],
  shots: ["drone"],
  seek: ["drone"],
  dial: ["drone"],
  around: ["drone"],
  park: ["drone"],
  lure: ["drone"],
  phases: FLYING,
  hunts: FLYING,
  leads: [...FLYING, "ray"],
};
const fits = (s: Sheet): Problem[] =>
  everywhere(s).flatMap(([file, k, v, path]) => {
    if (k === "down" && path[0] === "super")
      return [
        bad(file, path, "覚醒技に down は書かない。途中の当たりは増やさず、最後の一撃で必ず落ちる"),
      ];
    if (v?.grip && v.hit)
      return [bad(file, [...path, "hit"], "つかむ段は、当てると掴みになる。hit は書かない")];
    const word: unknown = v?._tag ?? v?.shot;
    return typeof word === "string" && !v.stages
      ? Object.keys(ONLY)
          .filter((q) => v[q] !== undefined && !ONLY[q]!.includes(word))
          .map((q) => bad(file, [...path, q], `${q} が効くのは ${ONLY[q]!.join("、")} だけ`))
      : [];
  });

const RULES = { names, links, forms, depth, order, uses, fits };
export const problemsOf = (s: Sheet): (Problem & { readonly rule: string })[] =>
  Object.entries(RULES).flatMap(([rule, check]) => check(s).map((p) => ({ rule, ...p })));
