import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { CATEGORIES, URGENCIES, computeStats, dailyTrend, type Report, type Urgency } from "@/lib/domain";
import { useI18n } from "@/lib/i18n";

const URGENCY_COLOR: Record<Urgency, string> = {
  critical: "var(--critical)",
  high: "var(--high)",
  medium: "var(--medium)",
  low: "var(--border)",
};

const tooltipStyle = {
  borderRadius: 10,
  border: "1px solid var(--border)",
  background: "var(--card)",
  color: "var(--foreground)",
  fontSize: 12,
};
const tick = { fill: "var(--muted-foreground)", fontSize: 12 };

export function CategoryChart({ reports }: { reports: Report[] }) {
  const { t } = useI18n();
  const stats = computeStats(reports);
  const data = CATEGORIES.map((c) => ({ name: t(`cat_${c}`), count: stats.byCategory[c] }));
  return (
    <ResponsiveContainer width="100%" height={280}>
      <BarChart data={data} layout="vertical" margin={{ left: 8, right: 16, top: 4, bottom: 4 }}>
        <CartesianGrid horizontal={false} stroke="var(--border)" />
        <XAxis type="number" allowDecimals={false} tick={tick} axisLine={false} tickLine={false} />
        <YAxis type="category" dataKey="name" width={120} tick={tick} axisLine={false} tickLine={false} />
        <Tooltip cursor={{ fill: "var(--muted)" }} contentStyle={tooltipStyle} />
        <Bar dataKey="count" name={t("statTotal")} fill="var(--teal)" radius={[0, 6, 6, 0]} barSize={18} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function UrgencyChart({ reports }: { reports: Report[] }) {
  const { t } = useI18n();
  const stats = computeStats(reports);
  const data = URGENCIES.map((u) => ({ key: u, name: t(`urg_${u}`), value: stats.byUrgency[u] }));
  return (
    <div>
      <ResponsiveContainer width="100%" height={200}>
        <PieChart>
          <Pie data={data} dataKey="value" nameKey="name" innerRadius={55} outerRadius={85} paddingAngle={2} stroke="var(--card)">
            {data.map((d) => (
              <Cell key={d.key} fill={URGENCY_COLOR[d.key]} />
            ))}
          </Pie>
          <Tooltip contentStyle={tooltipStyle} />
        </PieChart>
      </ResponsiveContainer>
      <ul className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1.5 text-sm">
        {data.map((d) => (
          <li key={d.key} className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-2 text-muted-foreground">
              <span className="size-2.5 rounded-full" style={{ background: URGENCY_COLOR[d.key] }} />
              {d.name}
            </span>
            <span className="font-semibold text-foreground">{d.value}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function TrendChart({ reports }: { reports: Report[] }) {
  const { t } = useI18n();
  const data = dailyTrend(reports, new Date()).map((d) => ({ ...d, label: d.day.slice(5).split("-").reverse().join("/") }));
  return (
    <ResponsiveContainer width="100%" height={220}>
      <AreaChart data={data} margin={{ left: -16, right: 12, top: 8, bottom: 0 }}>
        <defs>
          <linearGradient id="trendFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--primary)" stopOpacity={0.25} />
            <stop offset="100%" stopColor="var(--primary)" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid vertical={false} stroke="var(--border)" />
        <XAxis dataKey="label" tick={tick} axisLine={false} tickLine={false} />
        <YAxis allowDecimals={false} tick={tick} axisLine={false} tickLine={false} />
        <Tooltip contentStyle={tooltipStyle} />
        <Area type="monotone" dataKey="count" name={t("statTotal")} stroke="var(--primary)" strokeWidth={2} fill="url(#trendFill)" />
      </AreaChart>
    </ResponsiveContainer>
  );
}
