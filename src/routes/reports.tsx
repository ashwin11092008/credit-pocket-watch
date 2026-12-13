import { useSuspenseQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { Search } from "lucide-react";
import { z } from "zod";

import { CategoryLabel, UrgencyBadge } from "@/components/badges";
import { PageHeader, RouteError, RouteNotFound } from "@/components/page-parts";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { CATEGORIES, STATUSES, URGENCIES, formatTime, pick, toStatus } from "@/lib/domain";
import { useI18n } from "@/lib/i18n";
import { reportsQuery } from "@/lib/queries";
import { useStatusUpdate } from "@/lib/use-status-update";

export const Route = createFileRoute("/reports")({
  validateSearch: z.object({
    q: z.string().optional(),
    category: z.string().optional(),
    urgency: z.string().optional(),
    status: z.string().optional(),
  }),
  head: () => ({
    meta: [
      { title: "Emergency Reports — LifeLink AI" },
      { name: "description", content: "Browse, filter and update every emergency report with its AI classification and urgency." },
      { property: "og:title", content: "Emergency Reports — LifeLink AI" },
      { property: "og:description", content: "Browse, filter and update every emergency report with its AI classification and urgency." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(reportsQuery),
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
  component: Reports,
});

const ALL = "all";

function Reports() {
  const { t, lang } = useI18n();
  const { data: reports } = useSuspenseQuery(reportsQuery);
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const statusUpdate = useStatusUpdate();
  const q = (search.q ?? "").trim().toLowerCase();

  const filtered = reports.filter(
    (r) =>
      (!search.category || r.category === search.category) &&
      (!search.urgency || r.urgency === search.urgency) &&
      (!search.status || r.status === search.status) &&
      (!q ||
        [r.analysis.title.en, r.analysis.title.hi, r.description, r.location].some((v) => v.toLowerCase().includes(q))),
  );

  const setFilter = (key: "category" | "urgency" | "status", value: string) =>
    navigate({ to: ".", search: (prev) => ({ ...prev, [key]: value === ALL ? undefined : value }) });

  return (
    <>
      <PageHeader title={t("repTitle")} subtitle={t("repSub")} />
      <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            aria-label={t("searchReports")}
            placeholder={t("searchReports")}
            className="bg-card pl-9"
            value={search.q ?? ""}
            onChange={(e) =>
              navigate({ to: ".", replace: true, search: (prev) => ({ ...prev, q: e.target.value || undefined }) })
            }
          />
        </div>
        <Select value={search.category ?? ALL} onValueChange={(v) => setFilter("category", v)}>
          <SelectTrigger aria-label={t("colType")} className="w-full bg-card">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>{t("allTypes")}</SelectItem>
            {CATEGORIES.map((c) => (
              <SelectItem key={c} value={c}>
                {t(`cat_${c}`)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={search.urgency ?? ALL} onValueChange={(v) => setFilter("urgency", v)}>
          <SelectTrigger aria-label={t("colUrgency")} className="w-full bg-card">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>{t("allUrgency")}</SelectItem>
            {URGENCIES.map((u) => (
              <SelectItem key={u} value={u}>
                {t(`urg_${u}`)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={search.status ?? ALL} onValueChange={(v) => setFilter("status", v)}>
          <SelectTrigger aria-label={t("colStatus")} className="w-full bg-card">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>{t("allStatus")}</SelectItem>
            {STATUSES.map((s) => (
              <SelectItem key={s} value={s}>
                {t(`st_${s}`)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="overflow-x-auto rounded-xl border bg-card shadow-card">
        <Table className="min-w-[760px]">
          <TableHeader>
            <TableRow>
              <TableHead>{t("colReport")}</TableHead>
              <TableHead>{t("colType")}</TableHead>
              <TableHead>{t("colUrgency")}</TableHead>
              <TableHead>{t("colStatus")}</TableHead>
              <TableHead>{t("colTime")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="py-10 text-center text-muted-foreground">
                  {t("noMatch")}
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((r) => (
                <TableRow key={r.id}>
                  <TableCell className="max-w-xs">
                    <Link to="/analysis" search={{ id: r.id }} className="block font-semibold text-foreground hover:text-teal-foreground hover:underline">
                      {pick(r.analysis.title, lang)}
                    </Link>
                    <span className="block truncate text-xs text-muted-foreground">
                      {r.location || t("noLocation")}
                      {r.isSample ? ` · ${t("sample")}` : ""}
                    </span>
                  </TableCell>
                  <TableCell>
                    <CategoryLabel category={r.category} className="whitespace-nowrap" />
                  </TableCell>
                  <TableCell>
                    <UrgencyBadge urgency={r.urgency} />
                  </TableCell>
                  <TableCell>
                    <Select
                      value={r.status}
                      disabled={statusUpdate.isPending}
                      onValueChange={(v) => statusUpdate.mutate({ data: { id: r.id, status: toStatus(v) } })}
                    >
                      <SelectTrigger aria-label={`${t("colStatus")}: ${pick(r.analysis.title, lang)}`} className="h-8 w-36">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {STATUSES.map((s) => (
                          <SelectItem key={s} value={s}>
                            {t(`st_${s}`)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-sm text-muted-foreground">{formatTime(r.createdAt)}</TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </>
  );
}
