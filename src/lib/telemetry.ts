import type {
  FacultyAgg,
  PilotStats,
  TelemetryLog,
  ULISFaculty,
} from '@/types';
import { SITE_CONFIG } from '@/lib/siteConfig';

/** Aggregate anonymized practice session telemetry figures. */
export function computeStats(logs: TelemetryLog[]): PilotStats {
  const total = logs.length;
  if (total === 0) {
    return {
      totalMatches: 0,
      avgDurationSeconds: 0,
      completionRate: 0,
      avgConfidence: null,
      mostCommonTrap: null,
      totalSurveyResponses: 0,
    };
  }

  const completed = logs.filter((l) => l.completed).length;
  const rated = logs.filter((l) => l.confidenceRating !== null);
  const avgDuration =
    logs.reduce((s, l) => s + l.durationSeconds, 0) / total;

  const trapCounts = new Map<string, number>();
  for (const l of logs) {
    if (l.failedTrap) {
      trapCounts.set(l.failedTrap, (trapCounts.get(l.failedTrap) ?? 0) + 1);
    }
  }
  let mostCommonTrap: string | null = null;
  let maxCount = 0;
  for (const [trap, count] of trapCounts) {
    if (count > maxCount) {
      maxCount = count;
      mostCommonTrap = trap;
    }
  }

  return {
    totalMatches: total,
    avgDurationSeconds: Math.round(avgDuration),
    completionRate: Math.round((completed / total) * 100),
    avgConfidence:
      rated.length > 0
        ? Math.round(
            (rated.reduce((s, l) => s + (l.confidenceRating ?? 0), 0) /
              rated.length) *
              10,
          ) / 10
        : null,
    mostCommonTrap,
    totalSurveyResponses: rated.length,
  };
}

/** Per-faculty aggregates, ranked by average score (desc). */
export function computeFacultyBoard(logs: TelemetryLog[]): FacultyAgg[] {
  const byFaculty = new Map<ULISFaculty, TelemetryLog[]>();
  for (const l of logs) {
    const arr = byFaculty.get(l.faculty) ?? [];
    arr.push(l);
    byFaculty.set(l.faculty, arr);
  }

  const aggs: FacultyAgg[] = [];
  for (const [faculty, arr] of byFaculty) {
    const rated = arr.filter((l) => l.confidenceRating !== null);
    aggs.push({
      faculty,
      plays: arr.length,
      avgScore: Math.round(arr.reduce((s, l) => s + l.finalScore, 0) / arr.length),
      completionRate: Math.round(
        (arr.filter((l) => l.completed).length / arr.length) * 100,
      ),
      avgConfidence:
        rated.length > 0
          ? Math.round(
              (rated.reduce((s, l) => s + (l.confidenceRating ?? 0), 0) /
                rated.length) *
                10,
            ) / 10
          : null,
    });
  }
  return aggs.sort((a, b) => b.avgScore - a.avgScore);
}

/** Faculties ranked by average confidence (lobby ticker). */
export function facultyByConfidence(logs: TelemetryLog[]): FacultyAgg[] {
  return computeFacultyBoard(logs)
    .filter((a) => a.avgConfidence !== null)
    .sort((a, b) => (b.avgConfidence ?? 0) - (a.avgConfidence ?? 0));
}

function mdEscape(s: string): string {
  return s.replace(/\|/g, '\\|');
}

/** One-click Markdown export for anonymized practice session stats. */
export function buildMarkdownReport(logs: TelemetryLog[]): string {
  const stats = computeStats(logs);
  const board = computeFacultyBoard(logs);
  const now = new Date().toLocaleString('vi-VN');

  const lines: string[] = [
    `# ${SITE_CONFIG.name} — Festival × UET (${SITE_CONFIG.url})`,
    '',
    `- Hạng mục: **${SITE_CONFIG.trackLabel}**`,
    `- Thời điểm xuất: ${now}`,
    `- Tổng số phiên kiểm thử (đã ẩn danh): **${stats.totalMatches}**`,
    `- Tỷ lệ hoàn thành quest: **${stats.completionRate}%**`,
    `- Thời lượng trung bình: **${stats.avgDurationSeconds}s**`,
    `- Điểm tự tin trung bình (khảo sát 1–5): **${stats.avgConfidence ?? '—'}** (${stats.totalSurveyResponses} lượt trả lời)`,
    `- Bẫy văn hóa cần lưu ý nhất: **${stats.mostCommonTrap ?? '—'}**`,
    '',
    '## Bảng vàng liên khoa (theo điểm trung bình)',
    '',
    '| # | Khoa | Lượt chơi | Điểm TB | Hoàn thành | Tự tin |',
    '|---|------|-----------|---------|------------|--------|',
    ...board.map(
      (a, i) =>
        `| ${i + 1} | ${mdEscape(a.faculty)} | ${a.plays} | ${a.avgScore.toLocaleString('vi-VN')} | ${a.completionRate}% | ${a.avgConfidence ?? '—'} |`,
    ),
    '',
    '---',
    `_${SITE_CONFIG.name} · ${SITE_CONFIG.url} · ${SITE_CONFIG.trackLabel}_`,
  ];
  return lines.join('\n');
}
