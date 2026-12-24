import type { Rules, Strings, Words } from "./schema.ts";

export interface Sheet {
  readonly rules: Rules;
  readonly strings: Strings;
  readonly words: Words;
}
export interface Problem {
  readonly file: keyof Sheet;
  readonly path: readonly (string | number)[];
  readonly message: string;
}
interface Rule {
  readonly name: string;
  readonly describe: string;
  readonly check: (s: Sheet) => Problem[];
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
const ALONE = ["spShot", "spMelee", "chargeShot", "chargeMelee", "super", "counterBack", "counterShot"];
const FLOWN = ["main", "sub", "spShot", "spMelee"];
const STRINGS = ["n", "f", "s", "b", "d", "fly"];

const forksOf = ({ rules, strings }: Sheet): [Found["file"], string, Bag][] =>
  ([["strings", strings.branches], ["rules", rules.branches]] as const).flatMap(([file, list]) => Object.entries(list ?? {}).map(([name, b]): [Found["file"], string, Bag] => [file, name, b]));
function movesOf(sheet: Sheet): Found[] {
  const out: Found[] = [], r: Bag = sheet.rules, s: Bag = sheet.strings;
  const see = (name: string, file: Found["file"], path: Path, word: Bag | undefined): void => {
    if (!word) return;
    out.push({ name, file, path, word });
    for (const l of LEVERS) see(`${name}.${l}`, file, [...path, l], word[l]);
  };
  for (const slot of ["main", "sub"]) for (const form of Object.keys(r[slot])) see(form === "base" ? slot : `${slot}.${form}`, "rules", [slot, form], r[slot][form]);
  for (const k of ALONE) see(k, "rules", [k], r[k]);
  for (const k of FLOWN) see(`fly.${k}`, "rules", ["morph", k], r["morph"]?.[k]);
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
const everywhere = (s: Sheet): [Found["file"], string | number, any, Path][] => (["rules", "strings"] as const).flatMap((file) => [...deep(s[file], [])].map(([k, v, path]): [Found["file"], string | number, any, Path] => [file, k, v, path]));
const bad = (file: keyof Sheet, path: Path, message: string): Problem => ({ file, path, message });
const stagesOf = (w: Bag): number => (w["stages"] as { times?: number }[]).reduce((n, s) => n + (s.times ?? 1), 0);

function names(s: Sheet): Problem[] {
  const made = movesOf(s).map((m) => m.name), said = s.words.moves;
  return [
    ...made.filter((k) => !said[k]).map((k) => bad("words", ["moves"], `${k} の名前がない`)),
    ...Object.keys(said).filter((k) => !made.includes(k)).map((k) => bad("words", ["moves", k], `${k} という技はない`)),
    ...made.filter((k, i) => made.indexOf(k) !== i).map((k) => bad("rules", ["branches", k], `${k} という名前の技が2つある`)),
    ...(s.rules.morph && !s.words.morph ? [bad("words", ["morph"], "変形した形の名前がない")] : []),
  ];
}
function links(s: Sheet): Problem[] {
  const made = new Set(movesOf(s).flatMap(({ name }) => [name, name.split(".")[0]!])), keys = new Set([...made, "melee", "step", "jump", ...(s.rules.morph ? ["morph"] : [])]);
  const lost = (known: ReadonlySet<string>, file: keyof Sheet, path: Path, k: string): Problem[] => (known.has(k) ? [] : [bad(file, path, `${k} という技はない`)]);
  return [
    ...(s.rules.routes ?? []).flatMap(([from, , to], i) => [...lost(keys, "rules", ["routes", i, 0], from), ...to.flatMap((k, j) => lost(keys, "rules", ["routes", i, 2, j], k))]),
    ...everywhere(s).flatMap(([file, k, v, path]) => (k === "feed" ? lost(made, file, path, v) : (k === "relay" || k === "with" || (k === "from" && path[0] === "branches" && typeof v[0] === "string")) ? (v as string[]).flatMap((q, j) => lost(made, file, [...path, j], q)) : [])),
  ];
}
function forms(s: Sheet): Problem[] {
  const all = Object.keys(s.rules.modes), said = s.words.modes;
  const lost = (file: keyof Sheet, path: Path, k: string): Problem[] => (all.includes(k) ? [] : [bad(file, path, `${k} という形態はない`)]);
  return [
    ...(["main", "sub"] as const).flatMap((slot) => Object.keys(s.rules[slot]).flatMap((k, i) => (k === all[i] ? [] : [bad("rules", [slot, k], `形態の並び（${all.join("、")}）の先頭から順に書く`)]))),
    ...(s.rules.routes ?? []).flatMap(([, , , k], i) => (k === undefined ? [] : lost("rules", ["routes", i, 3], k))),
    ...everywhere(s).flatMap(([file, k, v, path]) => (k !== "mode" || path.includes("ammo") ? [] : typeof v === "string" ? lost(file, path, v) : ["set", "wind", "release"].flatMap((q) => (v[q] === undefined ? [] : lost(file, [...path, q], v[q]))))),
    ...all.filter((k) => !said[k]).map((k) => bad("words", ["modes"], `${k} の名前がない`)), ...Object.keys(said).flatMap((k) => lost("words", ["modes", k], k)),
  ];
}
function depth(s: Sheet): Problem[] {
  const made = new Map(movesOf(s).map(({ name, word }) => [name, word]));
  return forksOf(s).flatMap(([file, name, b]) => [b, ...(b["also"] ?? [])].flatMap((row: Bag, i) => ((row["stages"] ?? []) as number[]).flatMap((n, j) => ((row["from"] ?? ["n", "s"]) as string[]).flatMap((k) => {
    const w = made.get(k), at = ["branches", name, ...(i ? ["also", i - 1] : []), "stages", j];
    return !w || (w["stages"] && n > 0 && n <= stagesOf(w)) ? [] : [bad(file, at, w["stages"] ? `${k} は${stagesOf(w)}段までしかない` : `${k} に段はない`)];
  }))));
}
function order(s: Sheet): Problem[] {
  return everywhere(s).flatMap(([file, k, v, path]) => {
    if (typeof v !== "object" || v === null) return [];
    const late = (p: string, q: string): Problem[] => (typeof v[p] === "number" && typeof v[q] === "number" && v[p] > v[q] ? [bad(file, [...path, p], `${p} の${v[p]}が ${q} の${v[q]}より後`)] : []);
    return [
      ...late("start", "total"), ...late("from", "to"), ...late("least", "max"),
      ...(k === "use" && v.at[0] > v.at[1] ? [bad(file, [...path, "at"], "近い側の距離が、遠い側より大きい")] : []),
      ...(path.at(-2) === "stages" && v.total !== undefined && v.start + (v.active ?? 0) > v.total ? [bad(file, [...path, "total"], `当たり終わる前に${v.total}コマで終わる`)] : []),
      ...(path.at(-2) === "stages" && !v.way ? ["spot", "via", "exit", "by", "speed"].filter((q) => v[q] !== undefined).map((q) => bad(file, [...path, q], `${q} は way のある段だけに書く`)) : []),
      ...(path.at(-2) === "stages" ? ((v.via ?? []) as number[][]).flatMap(([at], i) => (at! > -v.start && at! < (v.by ?? v.leave ?? Infinity) && at !== 0 ? [] : [bad(file, [...path, "via", i, 0], `段の始まり（${1 - v.start}）から抜け終わりまでの、0 でないコマを書く`)])) : []),
    ];
  });
}
function uses(s: Sheet): Problem[] {
  const landed = new Set(forksOf(s).filter(([, , b]) => (b["when"] ?? "hit") === "hit").map(([, name]) => name));
  const told = ({ name, word }: Found): boolean => word["use"] || word["stages"] || word["_tag"] === "pounce" || STRINGS.includes(name) || landed.has(name) || ["super", "counterBack", "counterShot"].includes(name);
  return movesOf(s).filter((m) => !told(m)).map(({ file, path }) => bad(file, path, "CPU の使いどころ（use）がない"));
}
const ONLY: Readonly<Record<string, readonly string[]>> = {
  hops: ["skim"], grow: ["wave"], mirror: ["laser"], bend: ["laser"], crawl: ["mine"], every: ["laser", "drone"], hp: ["drone", "wall"],
  relay: ["drone"], delay: ["drone"], shots: ["drone"], seek: ["drone"], around: ["drone"], park: ["drone"], lure: ["drone"],
};
const fits = (s: Sheet): Problem[] => everywhere(s).flatMap(([file, , v, path]) => {
  const word: unknown = v?._tag ?? v?.shot;
  return typeof word === "string" && !v.stages ? Object.keys(ONLY).filter((q) => v[q] !== undefined && !ONLY[q]!.includes(word)).map((q) => bad(file, [...path, q], `${q} が効くのは ${ONLY[q]!.join("、")} だけ`)) : [];
});

const RULES: readonly Rule[] = [
  { name: "names", describe: "どの技にも名前があり、名前だけの技はない", check: names },
  { name: "links", describe: "routes、from、feed、relay、with は、この機体にある技だけを指す", check: links },
  { name: "forms", describe: "形態は modes に書いた名前だけで指し、main と sub は形態と同じ順に並べる", check: forms },
  { name: "depth", describe: "派生の stages は、元の格闘の段数を超えない", check: depth },
  { name: "order", describe: "始まりは終わりより前、近い側は遠い側より前", check: order },
  { name: "uses", describe: "格闘、覚醒技、反撃、当ててから出る派生のほかは、CPU の使いどころを書く", check: uses },
  { name: "fits", describe: "hops は skim、crawl は mine など、効く弾にだけ書く", check: fits },
];
export const problemsOf = (s: Sheet): Problem[] => RULES.flatMap((q) => q.check(s));
