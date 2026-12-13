import { describe, expect, it } from "vitest";

import { computeStats, dailyTrend, parseAnalysis, priorityQueue, toUrgency, type Report } from "@/lib/domain";

function report(over: Partial<Report>): Report {
  return {
    id: "x",
    createdAt: "2026-12-10T06:00:00.000Z",
    description: "",
    location: "",
    inputType: "text",
    language: "en",
    hasImage: false,
    category: "medical",
    urgency: "medium",
    status: "open",
    analysis: parseAnalysis({}),
    isSample: false,
    ...over,
  };
}

describe("report rules", () => {
  it("counts a critical report as critical-and-active only until it is resolved", () => {
    const stats = computeStats([
      report({ urgency: "critical", status: "open" }),
      report({ urgency: "critical", status: "resolved" }),
      report({ urgency: "high", status: "in_progress" }),
    ]);
    expect(stats).toMatchObject({ total: 3, active: 2, resolved: 1, criticalActive: 1 });
    expect(stats.byUrgency.critical).toBe(2);
  });

  it("puts the most urgent active report first and leaves resolved ones out", () => {
    const queue = priorityQueue([
      report({ id: "med", urgency: "medium" }),
      report({ id: "done", urgency: "critical", status: "resolved" }),
      report({ id: "crit", urgency: "critical" }),
      report({ id: "high", urgency: "high" }),
    ]);
    expect(queue.map((r) => r.id)).toEqual(["crit", "high", "med"]);
  });

  it("treats an unknown urgency from the AI as medium", () => {
    expect(toUrgency("catastrophic")).toBe("medium");
    expect(toUrgency("critical")).toBe("critical");
  });

  it("groups reports by India-time day over the last 7 days", () => {
    const trend = dailyTrend(
      [report({ createdAt: "2026-12-12T20:00:00.000Z" }), report({ createdAt: "2026-12-01T00:00:00.000Z" })],
      new Date("2026-12-13T04:00:00.000Z"),
    );
    expect(trend).toHaveLength(7);
    // 20:00 UTC on the 12th is 01:30 on the 13th in India.
    expect(trend.at(-1)).toEqual({ day: "2026-12-13", count: 1 });
    expect(trend.reduce((n, d) => n + d.count, 0)).toBe(1);
  });
});
