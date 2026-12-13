import { z } from "zod";

export const CATEGORIES = [
  "road_accident",
  "natural_disaster",
  "medical",
  "missing_person",
  "food_water",
  "public_safety",
  "other",
] as const;
export type Category = (typeof CATEGORIES)[number];

export const URGENCIES = ["critical", "high", "medium", "low"] as const;
export type Urgency = (typeof URGENCIES)[number];

export const STATUSES = ["open", "in_progress", "resolved"] as const;
export type Status = (typeof STATUSES)[number];

export const INPUT_TYPES = ["text", "image", "voice"] as const;
export type InputType = (typeof INPUT_TYPES)[number];

export type Lang = "en" | "hi";
export type Bi = { en: string; hi: string };

const biSchema = z
  .object({ en: z.string().catch(""), hi: z.string().catch("") })
  .catch({ en: "", hi: "" });

export const analysisSchema = z.object({
  title: biSchema,
  summary: biSchema,
  key_facts: z.array(biSchema).catch([]),
  actions: z.array(biSchema).catch([]),
  warnings: z.array(biSchema).catch([]),
  confidence: z.number().catch(0),
});
export type Analysis = z.infer<typeof analysisSchema>;

export function parseAnalysis(value: unknown): Analysis {
  const parsed = analysisSchema.parse(typeof value === "object" && value !== null ? value : {});
  return { ...parsed, confidence: Math.max(0, Math.min(100, Math.round(parsed.confidence))) };
}

export function toCategory(value: string): Category {
  return CATEGORIES.find((c) => c === value) ?? "other";
}
// An unrecognised urgency is treated as medium so a report is never silently hidden as low.
export function toUrgency(value: string): Urgency {
  return URGENCIES.find((u) => u === value) ?? "medium";
}
export function toStatus(value: string): Status {
  return STATUSES.find((s) => s === value) ?? "open";
}
export function toInputType(value: string): InputType {
  return INPUT_TYPES.find((s) => s === value) ?? "text";
}

export type Report = {
  id: string;
  createdAt: string;
  description: string;
  location: string;
  inputType: InputType;
  language: string;
  hasImage: boolean;
  category: Category;
  urgency: Urgency;
  status: Status;
  analysis: Analysis;
  isSample: boolean;
};

export type Resource = {
  id: string;
  name: string;
  nameHi: string;
  serviceType: string;
  phone: string;
  area: string;
  description: string;
  descriptionHi: string;
  categories: string[];
  available24x7: boolean;
  verified: boolean;
};

export function pick(bi: Bi, lang: Lang): string {
  return bi[lang] || bi.en || bi.hi;
}

const URGENCY_RANK: Record<Urgency, number> = { critical: 0, high: 1, medium: 2, low: 3 };

/** Active (not resolved) reports, most urgent first, newest first within the same urgency. */
export function priorityQueue(reports: Report[]): Report[] {
  return reports
    .filter((r) => r.status !== "resolved")
    .sort(
      (a, b) =>
        URGENCY_RANK[a.urgency] - URGENCY_RANK[b.urgency] || b.createdAt.localeCompare(a.createdAt),
    );
}

export function computeStats(reports: Report[]) {
  const byCategory = Object.fromEntries(CATEGORIES.map((c) => [c, 0])) as Record<Category, number>;
  const byUrgency = Object.fromEntries(URGENCIES.map((u) => [u, 0])) as Record<Urgency, number>;
  let active = 0;
  let resolved = 0;
  let criticalActive = 0;
  for (const r of reports) {
    byCategory[r.category] += 1;
    byUrgency[r.urgency] += 1;
    if (r.status === "resolved") resolved += 1;
    else {
      active += 1;
      if (r.urgency === "critical") criticalActive += 1;
    }
  }
  return { total: reports.length, active, resolved, criticalActive, byCategory, byUrgency };
}

const dayFormat = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" });
export function dayKey(date: Date): string {
  return dayFormat.format(date);
}

/** Report counts per day (India time) for the last `days` days, oldest first. */
export function dailyTrend(reports: Report[], now: Date, days = 7) {
  const counts = new Map<string, number>();
  for (const r of reports) {
    const key = dayKey(new Date(r.createdAt));
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return Array.from({ length: days }, (_, i) => {
    const key = dayKey(new Date(now.getTime() - (days - 1 - i) * 86_400_000));
    return { day: key, count: counts.get(key) ?? 0 };
  });
}

const timeFormat = new Intl.DateTimeFormat("en-IN", {
  timeZone: "Asia/Kolkata",
  day: "2-digit",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  hour12: true,
});
/** Fixed locale and time zone so server and browser render the same text. */
export function formatTime(iso: string): string {
  return timeFormat.format(new Date(iso));
}
