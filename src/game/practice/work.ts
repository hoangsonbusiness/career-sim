import type { Work } from "../../types/profession";

export type Draft = { marked: boolean; text: string; picks: number[] };
export type Result = { value: string; choice: 0 | 1 | null };
export type Results = Partial<Record<Work["kind"], string>>;
export type Prop = "paper" | "pen" | "chalk" | "phone" | "off";

export function resolveWork({ kind, items }: Work, { marked, text, picks }: Draft): Result | null {
  if (picks.some(i => i !== 0 && i !== 1) || new Set(picks).size !== picks.length) return null;
  if (!marked && kind !== "compose" && kind !== "underline") return null;
  if (kind === "revise") {
    const value = text.trim();
    return !picks.length && value && value.length <= 80 && value !== items[0] ? { value, choice: null } : null;
  }
  if (kind === "compose") {
    return picks.length === 2 ? { value: picks.map(i => items[i]).join(" "), choice: null } : null;
  }
  if (picks.length !== 1) return null;
  const index = picks[0] === 0 ? 0 : 1;
  if (kind === "file") return index === 0 ? { value: items[1], choice: null } : null;
  return { value: items[index], choice: kind === "annotate" ? index : null };
}
