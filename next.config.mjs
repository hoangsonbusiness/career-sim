// SPEC-003 R-12: xuất tĩnh ra out/, mỗi trang là một index.html.
/** @type {import("next").NextConfig} */
const nextConfig = {
  output: "export",
  trailingSlash: true,
  // BUG-006: Next.js 16 tự chèn block hướng dẫn vào AGENTS.md mỗi lần `next dev`,
  // làm bẩn cây làm việc và có thể ghi đè luật của repo. Tắt hẳn.
  agentRules: false,
};

export default nextConfig;
