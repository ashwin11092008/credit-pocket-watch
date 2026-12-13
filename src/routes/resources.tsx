import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Search } from "lucide-react";
import { z } from "zod";

import { PageHeader, RouteError, RouteNotFound } from "@/components/page-parts";
import { ResourceCard } from "@/components/resource-card";
import { Input } from "@/components/ui/input";
import { CATEGORIES, toCategory } from "@/lib/domain";
import { useI18n } from "@/lib/i18n";
import { resourcesQuery } from "@/lib/queries";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/resources")({
  validateSearch: z.object({ category: z.string().optional(), q: z.string().optional() }),
  head: () => ({
    meta: [
      { title: "Resource Finder — LifeLink AI" },
      { name: "description", content: "Find verified Indian emergency helplines for accidents, disasters, medical emergencies, missing persons and public safety." },
      { property: "og:title", content: "Resource Finder — LifeLink AI" },
      { property: "og:description", content: "Find verified Indian emergency helplines for accidents, disasters, medical emergencies, missing persons and public safety." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(resourcesQuery),
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
  component: Resources,
});

function Resources() {
  const { t } = useI18n();
  const { data: resources } = useSuspenseQuery(resourcesQuery);
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const active = search.category ? toCategory(search.category) : undefined;
  const q = (search.q ?? "").trim().toLowerCase();

  const filtered = resources.filter(
    (r) =>
      (!active || r.categories.includes(active)) &&
      (!q || [r.name, r.nameHi, r.phone, r.description, r.descriptionHi].some((v) => v.toLowerCase().includes(q))),
  );

  const chip = (selected: boolean) =>
    cn(
      "rounded-full border px-3 py-1.5 text-sm font-medium transition-colors",
      selected ? "border-primary bg-primary text-primary-foreground" : "bg-card text-foreground hover:bg-muted",
    );

  return (
    <>
      <PageHeader title={t("resTitle")} subtitle={t("resSub")} />
      <div className="relative mb-3 max-w-md">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          aria-label={t("searchResources")}
          placeholder={t("searchResources")}
          className="bg-card pl-9"
          value={search.q ?? ""}
          onChange={(e) =>
            navigate({ to: ".", replace: true, search: (prev) => ({ ...prev, q: e.target.value || undefined }) })
          }
        />
      </div>
      <div className="mb-5 flex flex-wrap gap-2">
        <button type="button" className={chip(!active)} onClick={() => navigate({ to: ".", search: (prev) => ({ ...prev, category: undefined }) })}>
          {t("allTypes")}
        </button>
        {CATEGORIES.filter((c) => c !== "other").map((c) => (
          <button key={c} type="button" className={chip(active === c)} onClick={() => navigate({ to: ".", search: (prev) => ({ ...prev, category: c }) })}>
            {t(`cat_${c}`)}
          </button>
        ))}
      </div>
      {filtered.length === 0 ? (
        <p className="rounded-xl border bg-card p-8 text-center text-sm text-muted-foreground">{t("noResources")}</p>
      ) : (
        <div className="grid gap-3 lg:grid-cols-2">
          {filtered.map((r) => (
            <ResourceCard key={r.id} resource={r} />
          ))}
        </div>
      )}
    </>
  );
}
