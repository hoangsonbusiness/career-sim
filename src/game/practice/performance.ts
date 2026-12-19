import type { Page } from "../../types/profession";

export function gradeState(ms: number) {
  const elapsed = Number.isFinite(ms) ? Math.max(0, Math.min(10000, ms)) : 0;
  return { fraction: elapsed / 10000, remaining: Math.ceil((10000 - elapsed) / 1000), done: elapsed === 10000 };
}

export function spokenLine(page: Page, question: string | undefined, choice: 0 | 1 | null) {
  if (page.beat?.kind === "ask" && question) return question;
  return page.text + (page.variants && choice !== null ? " " + page.variants[choice] : "");
}
