import { useSuspenseQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { Ban, Camera, CircleCheck, Clock, Info, ListChecks, MapPin, Mic, Siren, Type } from "lucide-react";
import { z } from "zod";

import { CategoryLabel, StatusBadge, UrgencyBadge } from "@/components/badges";
import { PageHeader, Panel, RouteError, RouteNotFound } from "@/components/page-parts";
import { ResourceCard } from "@/components/resource-card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { STATUSES, formatTime, pick, type InputType, type Urgency } from "@/lib/domain";
import { useI18n } from "@/lib/i18n";
import { reportsQuery, resourcesQuery } from "@/lib/queries";
import { useStatusUpdate } from "@/lib/use-status-update";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/analysis")({
  validateSearch: z.object({ id: z.string().optional() }),
  head: () => ({
    meta: [
      { title: "AI Analysis — LifeLink AI" },
      { name: "description", content: "Gemini's structured analysis of an emergency report: type, urgency, key facts, immediate actions and recommended support." },
      { property: "og:title", content: "AI Analysis — LifeLink AI" },
      { property: "og:description", content: "Gemini's structured analysis of an emergency report: type, urgency, key facts, immediate actions and recommended support." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) =>
    Promise.all([context.queryClient.ensureQueryData(reportsQuery), context.queryClient.ensureQueryData(resourcesQuery)]),
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
  component: AnalysisPage,
});

const BANNER: Record<Urgency, string> = {
  critical: "border-critical/30 bg-critical/8",
  high: "border-high/40 bg-high/10",
  medium: "border-medium/50 bg-medium/15",
  low: "border-border bg-card",
};
const INPUT_ICON: Record<InputType, typeof Type> = { text: Type, image: Camera, voice: Mic };

function AnalysisPage() {
  const { t, lang } = useI18n();
  const { data: reports } = useSuspenseQuery(reportsQuery);
  const { data: resources } = useSuspenseQuery(resourcesQuery);
  const { id } = Route.useSearch();
  const navigate = Route.useNavigate();
  const statusUpdate = useStatusUpdate();
  const report = reports.find((r) => r.id === id) ?? reports[0];

  if (!report) {
    return (
      <>
        <PageHeader title={t("analysisTitle")} subtitle={t("analysisSub")} />
        <div className="rounded-xl border bg-card p-10 text-center shadow-card">
          <p className="text-muted-foreground">{t("noReports")}</p>
          <Button asChild className="mt-4">
            <Link to="/submit">
              <Siren />
              {t("newReport")}
            </Link>
          </Button>
        </div>
      </>
    );
  }

  const a = report.analysis;
  const InputIcon = INPUT_ICON[report.inputType];
  const support = resources.filter((r) => r.categories.includes(report.category)).slice(0, 4);

  return (
    <>
      <PageHeader
        title={t("analysisTitle")}
        subtitle={t("analysisSub")}
        action={
          <Select value={report.id} onValueChange={(v) => navigate({ to: ".", search: { id: v } })}>
            <SelectTrigger aria-label={t("selectReport")} className="w-full bg-card sm:w-80">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {reports.map((r) => (
                <SelectItem key={r.id} value={r.id}>
                  {pick(r.analysis.title, lang)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        }
      />

      <div className={cn("rounded-xl border p-5 shadow-card", BANNER[report.urgency])}>
        <div className="flex flex-wrap items-center gap-2">
          <UrgencyBadge urgency={report.urgency} className="px-3 py-1 text-sm" />
          <StatusBadge status={report.status} />
          <CategoryLabel category={report.category} className="font-medium" />
          {report.isSample && <span className="rounded-full border bg-card px-2 py-0.5 text-xs text-muted-foreground">{t("sample")}</span>}
        </div>
        <h2 className="mt-3 text-xl font-bold leading-snug text-foreground md:text-2xl">{pick(a.title, lang)}</h2>
        <p className="mt-2 max-w-3xl leading-relaxed text-foreground/85">{pick(a.summary, lang)}</p>
        <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <MapPin className="size-4" />
            {report.location || t("noLocation")}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Clock className="size-4" />
            {formatTime(report.createdAt)}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <InputIcon className="size-4" />
            {t(`input_${report.inputType}`)}
            {report.hasImage && report.inputType !== "image" ? ` + ${t("photoAttached")}` : ""}
          </span>
        </p>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <div className="grid content-start gap-4 lg:col-span-2">
          <Panel title={t("actions")}>
            <ol className="space-y-3">
              {a.actions.map((item, i) => (
                <li key={i} className="grid grid-cols-[auto_minmax(0,1fr)] gap-3">
                  <span className="grid size-7 place-items-center rounded-full bg-primary text-sm font-bold text-primary-foreground">{i + 1}</span>
                  <span className="pt-0.5 leading-relaxed text-foreground">{pick(item, lang)}</span>
                </li>
              ))}
            </ol>
          </Panel>

          <div className="grid gap-4 md:grid-cols-2">
            <Panel title={t("keyFacts")}>
              <ul className="space-y-2.5">
                {a.key_facts.map((item, i) => (
                  <li key={i} className="grid grid-cols-[auto_minmax(0,1fr)] gap-2 text-sm text-foreground">
                    <ListChecks className="mt-0.5 size-4 text-teal-foreground" />
                    {pick(item, lang)}
                  </li>
                ))}
              </ul>
            </Panel>
            <Panel title={t("warnings")}>
              <ul className="space-y-2.5">
                {a.warnings.map((item, i) => (
                  <li key={i} className="grid grid-cols-[auto_minmax(0,1fr)] gap-2 text-sm text-foreground">
                    <Ban className="mt-0.5 size-4 text-critical" />
                    {pick(item, lang)}
                  </li>
                ))}
              </ul>
            </Panel>
          </div>

          <Panel title={t("original")}>
            <p className="whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">{report.description || t("photoAttached")}</p>
          </Panel>
        </div>

        <div className="grid content-start gap-4">
          <Panel
            title={t("recommended")}
            action={
              <Link to="/resources" search={{ category: report.category }} className="text-sm font-semibold text-teal-foreground hover:underline">
                {t("findMore")}
              </Link>
            }
          >
            <div className="grid gap-2.5">
              {support.map((r) => (
                <ResourceCard key={r.id} resource={r} compact />
              ))}
            </div>
          </Panel>

          <Panel title={t("updateStatus")}>
            <div className="grid gap-2">
              {STATUSES.map((s) => (
                <Button
                  key={s}
                  variant={report.status === s ? "default" : "outline"}
                  disabled={statusUpdate.isPending}
                  aria-pressed={report.status === s}
                  onClick={() => report.status !== s && statusUpdate.mutate({ data: { id: report.id, status: s } })}
                  className="justify-start"
                >
                  {report.status === s ? <CircleCheck /> : <span className="size-4" />}
                  {t(`st_${s}`)}
                </Button>
              ))}
            </div>
          </Panel>

          <Panel title={t("confidence")}>
            <div className="flex items-center gap-3">
              <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-muted" role="img" aria-label={`${t("confidence")} ${a.confidence}%`}>
                <div className="h-full rounded-full bg-teal" style={{ width: `${a.confidence}%` }} />
              </div>
              <span className="text-lg font-bold text-foreground">{a.confidence}%</span>
            </div>
            <p className="mt-3 flex gap-2 text-xs leading-relaxed text-muted-foreground">
              <Info className="mt-0.5 size-3.5 shrink-0" />
              {t("disclaimer")}
            </p>
          </Panel>
        </div>
      </div>
    </>
  );
}
