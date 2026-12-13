import { useSuspenseQuery } from "@tanstack/react-query";
import { ClientOnly, Link, createFileRoute } from "@tanstack/react-router";
import { Activity, CheckCircle2, FileText, Siren, TriangleAlert, type LucideIcon } from "lucide-react";

import { CategoryChart, TrendChart, UrgencyChart } from "@/components/dashboard-charts";
import { PageHeader, Panel, RouteError, RouteNotFound } from "@/components/page-parts";
import { ReportRow } from "@/components/report-row";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { computeStats, priorityQueue } from "@/lib/domain";
import { useI18n } from "@/lib/i18n";
import { reportsQuery } from "@/lib/queries";
import { cn } from "@/lib/utils";

// No og:image here, so hosting can supply the project's social preview.
export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Dashboard — LifeLink AI" },
      { name: "description", content: "Live overview of emergency reports: totals, urgency, emergency types and the priority queue." },
      { property: "og:title", content: "Dashboard — LifeLink AI" },
      { property: "og:description", content: "Live overview of emergency reports: totals, urgency, emergency types and the priority queue." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(reportsQuery),
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
  component: Dashboard,
});

function Stat({ label, value, icon: Icon, tone }: { label: string; value: number; icon: LucideIcon; tone: string }) {
  return (
    <div className="flex items-center gap-3 rounded-xl border bg-card p-4 shadow-card sm:gap-4 sm:p-5">
      <span className={cn("grid size-11 shrink-0 place-items-center rounded-xl", tone)}>
        <Icon className="size-5" />
      </span>
      <div className="min-w-0">
        <p className="text-sm leading-tight text-muted-foreground">{label}</p>
        <p className="text-3xl font-bold leading-tight tracking-tight text-foreground">{value}</p>
      </div>
    </div>
  );
}

function Dashboard() {
  const { t } = useI18n();
  const { data: reports } = useSuspenseQuery(reportsQuery);
  const stats = computeStats(reports);
  const queue = priorityQueue(reports).slice(0, 5);
  const recent = reports.slice(0, 5);
  const chartFallback = <Skeleton className="h-52 w-full" />;

  return (
    <>
      <PageHeader
        title={t("dashTitle")}
        subtitle={t("dashSub")}
        action={
          <Button asChild size="lg">
            <Link to="/submit">
              <Siren />
              {t("newReport")}
            </Link>
          </Button>
        }
      />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <Stat label={t("statTotal")} value={stats.total} icon={FileText} tone="bg-primary/10 text-primary" />
        <Stat label={t("statCritical")} value={stats.criticalActive} icon={TriangleAlert} tone="bg-critical/10 text-critical" />
        <Stat label={t("statActive")} value={stats.active} icon={Activity} tone="bg-high/15 text-high-foreground" />
        <Stat label={t("statResolved")} value={stats.resolved} icon={CheckCircle2} tone="bg-success/12 text-success-foreground" />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Panel title={t("chartByType")} className="lg:col-span-2">
          <ClientOnly fallback={chartFallback}>
            <CategoryChart reports={reports} />
          </ClientOnly>
        </Panel>
        <Panel title={t("chartUrgency")}>
          <ClientOnly fallback={chartFallback}>
            <UrgencyChart reports={reports} />
          </ClientOnly>
        </Panel>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Panel title={t("priorityQueue")} className="lg:col-span-1">
          <p className="-mt-3 mb-2 text-xs text-muted-foreground">{t("priorityQueueSub")}</p>
          {queue.length === 0 ? (
            <p className="py-6 text-sm text-muted-foreground">{t("noActive")}</p>
          ) : (
            <div className="divide-y">
              {queue.map((r) => (
                <ReportRow key={r.id} report={r} />
              ))}
            </div>
          )}
        </Panel>
        <div className="grid gap-4 lg:col-span-2">
          <Panel title={t("chartTrend")}>
            <ClientOnly fallback={chartFallback}>
              <TrendChart reports={reports} />
            </ClientOnly>
          </Panel>
          <Panel
            title={t("recentReports")}
            action={
              <Link to="/reports" className="text-sm font-semibold text-teal-foreground hover:underline">
                {t("viewAll")}
              </Link>
            }
          >
            {recent.length === 0 ? (
              <p className="py-6 text-sm text-muted-foreground">{t("noReports")}</p>
            ) : (
              <div className="grid gap-x-4 md:grid-cols-2">
                {recent.map((r) => (
                  <ReportRow key={r.id} report={r} />
                ))}
              </div>
            )}
          </Panel>
        </div>
      </div>
    </>
  );
}
