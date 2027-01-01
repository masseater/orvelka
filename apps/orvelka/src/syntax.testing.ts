import { readFileSync, readdirSync } from "node:fs";

import { parse } from "vite-plus";

export type Syntax = Readonly<Record<string, unknown>> & { readonly type: string };

interface Rule {
  readonly breaks: (node: Syntax) => boolean;
  readonly message: string;
}

const SRC = import.meta.dirname;
const isSyntax = (value: unknown): value is Syntax =>
  typeof value === "object" && value !== null && "type" in value && typeof value.type === "string";

function* nodesIn(value: unknown): Generator<Syntax> {
  if (Array.isArray(value)) for (const item of value) yield* nodesIn(item);
  else if (isSyntax(value)) {
    yield value;
    for (const inner of Object.values(value)) yield* nodesIn(inner);
  }
}

export const nameOf = (value: unknown): string | undefined => {
  if (!isSyntax(value)) return undefined;
  const { name, value: text } = value;
  return typeof name === "string" ? name : typeof text === "string" ? text : undefined;
};

export const calledOn = (node: Syntax): Syntax | undefined =>
  node.type === "CallExpression" && isSyntax(node.callee) && node.callee.type === "MemberExpression"
    ? node.callee
    : undefined;

export async function breachesIn(
  file: string,
  code: string,
  rules: readonly Rule[],
): Promise<string[]> {
  const { errors, program } = await parse(file, code);
  if (errors.length) throw new Error(`${file} を読めない`);
  return [...nodesIn(program)].flatMap((node) =>
    rules
      .filter(({ breaks }) => breaks(node))
      .map(
        ({ message }) =>
          `${file}:${code.slice(0, Number(node.start)).split("\n").length} ${message}`,
      ),
  );
}

export const sourcesOf = (parts: readonly string[]): string[] =>
  parts.flatMap((part) =>
    part.endsWith(".ts")
      ? [part]
      : readdirSync(`${SRC}/${part}`, { encoding: "utf8", recursive: true })
          .map((name) => `${part}/${name.replaceAll("\\", "/")}`)
          .filter((name) => /(?<!\.test(ing)?)\.ts$/.test(name)),
  );

export const breachesOf = async (
  parts: readonly string[],
  rules: readonly Rule[],
): Promise<string[]> =>
  (
    await Promise.all(
      sourcesOf(parts).map((file) =>
        breachesIn(file, readFileSync(`${SRC}/${file}`, "utf8"), rules),
      ),
    )
  ).flat();
