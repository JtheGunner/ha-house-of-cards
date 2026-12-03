import { isMissing, parseNumber } from "./format";
import { colorValue, parseField, TONE_COLORS, type Tone } from "./fields";
import type { ResolvedEntities } from "./resolver";

export type StatusOperator = "=" | "!=" | ">" | ">=" | "<" | "<=" | "contains";

/** A comparison of one value of a device. */
export interface Condition {
  /** A sensor key or `sensor:attribute`. */
  field: string;
  operator?: StatusOperator;
  value?: string | number | boolean;
}

/** Whether every condition of a filter has to match, or at least one. */
export type FilterMatch = "all" | "any";

/** One condition of a card's status; the first rule that matches decides. */
export interface StatusRule extends Condition {
  /** `success`, `pending`, `failure`, `none`, a colour name or any CSS colour. */
  state: string;
}

/** The outcome. An empty status means neutral: no accent and a grey dot. */
export interface Status {
  tone?: Tone;
  color?: string;
}

export const STATUS_OPERATORS: StatusOperator[] = ["=", "!=", ">", ">=", "<", "<=", "contains"];
export const STATUS_STATES = ["success", "pending", "failure", "none"];

const TONES = new Set<string>(["success", "pending", "failure"]);

/** Turns a state word, colour name or CSS colour into a status. Anything else is neutral. */
export function parseStatusState(text: string): Status {
  const word = text.trim();
  if (word === "" || word.toLowerCase() === "none" || /[;{}"<>]/.test(word)) return {};
  const lower = word.toLowerCase();
  if (TONES.has(lower)) {
    const tone = lower as Tone;
    return { tone, color: TONE_COLORS[tone] };
  }
  return { color: colorValue(word) };
}

function fieldValue(entities: ResolvedEntities, field: string): unknown {
  const spec = parseField(field);
  const stateObj = entities[spec.key];
  if (!stateObj || isMissing(stateObj.state)) return undefined;
  return spec.attribute ? stateObj.attributes[spec.attribute] : stateObj.state;
}

function matches(actual: unknown, operator: StatusOperator, expected: unknown): boolean {
  if (actual === undefined || actual === null) return false;
  const left = String(actual).toLowerCase();
  const right = String(expected ?? "").toLowerCase();
  if (operator === "contains") return left.includes(right);
  const a = parseNumber(String(actual));
  const b = parseNumber(String(expected));
  if (a !== null && b !== null) {
    switch (operator) {
      case "=":
        return a === b;
      case "!=":
        return a !== b;
      case ">":
        return a > b;
      case ">=":
        return a >= b;
      case "<":
        return a < b;
      case "<=":
        return a <= b;
    }
  }
  if (operator === "=") return left === right;
  if (operator === "!=") return left !== right;
  return false;
}

function holds(condition: Condition, entities: ResolvedEntities): boolean {
  const actual = fieldValue(entities, condition.field);
  return matches(actual, condition.operator ?? "=", condition.value);
}

export function evaluateStatus(rules: StatusRule[], entities: ResolvedEntities): Status {
  const rule = rules.find((candidate) => holds(candidate, entities));
  return rule ? parseStatusState(rule.state) : {};
}

/** Whether a device passes a filter. Without conditions every device passes. */
export function matchesFilter(
  conditions: Condition[],
  match: FilterMatch | undefined,
  entities: ResolvedEntities,
): boolean {
  if (conditions.length === 0) return true;
  const test = (condition: Condition) => holds(condition, entities);
  return match === "any" ? conditions.some(test) : conditions.every(test);
}
