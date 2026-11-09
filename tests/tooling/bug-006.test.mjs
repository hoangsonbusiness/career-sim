// BUG-006 — `next dev` tự chèn block "nextjs-agent-rules" vào AGENTS.md.
// Chặn bằng cấu hình: agentRules: false trong next.config.mjs.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "../..");
const read = (p) => readFileSync(join(root, p), "utf8");

test("BUG-006 next.config tắt agentRules và AGENTS.md không bị chèn block lạ", () => {
  assert.match(read("next.config.mjs"), /agentRules:\s*false/, "next.config.mjs phải có agentRules: false");
  assert.equal(read("AGENTS.md").includes("nextjs-agent-rules"), false, "AGENTS.md đang bị next dev chèn block");
});
