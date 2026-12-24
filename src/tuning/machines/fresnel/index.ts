import { machine } from "../../language/build.ts";
import rules from "./rules.ts";
import strings from "./strings.ts";
import words from "./words.ts";

export const fresnel = machine("fresnel", rules, strings, words);
