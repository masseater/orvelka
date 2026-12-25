import { machine } from "#/tuning/language/index.ts";
import rules from "./rules.ts";
import strings from "./strings.ts";
import words from "./words.ts";

export const cutwater = machine("cutwater", rules, strings, words);
