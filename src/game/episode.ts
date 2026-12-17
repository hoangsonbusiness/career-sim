import type { Page } from "../types/profession";

export type PageState = { page: number; choice: 0 | 1 | null };
export type PageAction = "next" | 0 | 1;

/** SPEC-014 R-14. null kết thúc cảnh, trả lại state nếu thao tác bị bỏ qua. */
export function advancePage(pages: Page[], state: PageState, action: PageAction): PageState | null {
  const current = pages[state.page];
  if (!current) return state;
  if (current.choices) {
    if (state.choice !== null || (action !== 0 && action !== 1)) return state;
  } else if (action !== "next") return state;
  if (state.page + 1 === pages.length) return null;
  return { page: state.page + 1, choice: action === "next" ? state.choice : action };
}
