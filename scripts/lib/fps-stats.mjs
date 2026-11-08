// SPEC-035 — thống kê khung hình của harness đo FPS (B0 của ADR-009).
// Hàm thuần: KHÔNG đọc giờ hệ thống, không I/O, không ngẫu nhiên (R-8) → test tất định.

/** Phân vị nội suy tuyến tính trên mảng đã sắp xếp tăng dần. p ∈ [0,100]. Không có số hợp lệ → 0. */
export function percentile(values, p) {
  const s = values.filter((v) => typeof v === "number" && Number.isFinite(v)).sort((a, b) => a - b);
  if (s.length === 0) return 0;
  const idx = (s.length - 1) * p / 100;
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  return lo === hi ? s[lo] : s[lo] + (s[hi] - s[lo]) * (idx - lo);
}

/**
 * Thống kê từ mảng delta ms (R-8, ST-09): lọc delta <= 0 và NaN trước, tính tổng rồi mới chia,
 * không làm tròn trung gian. Không có delta hợp lệ → mọi trường số bằng 0, không ném.
 */
export function summarize(deltasMs) {
  const d = deltasMs.filter((v) => typeof v === "number" && Number.isFinite(v) && v > 0);
  if (d.length === 0) {
    return { count: 0, duration_s: 0, fps_avg: 0, fps_p5: 0, fps_min: 0, long_frames: 0 };
  }
  const duration_s = d.reduce((a, b) => a + b, 0) / 1000;
  const fps = d.map((x) => 1000 / x);
  const median = percentile(d, 50);
  return {
    count: d.length,
    duration_s,
    fps_avg: d.length / duration_s,
    fps_p5: percentile(fps, 5),
    fps_min: Math.min(...fps),
    long_frames: d.filter((x) => x > 2 * median).length,
  };
}
