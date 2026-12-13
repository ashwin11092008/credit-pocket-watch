import { createFileRoute } from "@tanstack/react-router";
import { BrainCircuit, ListChecks, MessageSquareText, TriangleAlert } from "lucide-react";

import { CategoryLabel } from "@/components/badges";
import { PageHeader, Panel } from "@/components/page-parts";
import { CATEGORIES } from "@/lib/domain";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About — LifeLink AI" },
      { name: "description", content: "How LifeLink AI turns unstructured emergency information into structured insights and actionable steps with Gemini." },
      { property: "og:title", content: "About — LifeLink AI" },
      { property: "og:description", content: "How LifeLink AI turns unstructured emergency information into structured insights and actionable steps with Gemini." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: About,
});

function About() {
  const { t } = useI18n();
  const steps = [
    { icon: MessageSquareText, title: t("step1Title"), body: t("step1Body") },
    { icon: BrainCircuit, title: t("step2Title"), body: t("step2Body") },
    { icon: ListChecks, title: t("step3Title"), body: t("step3Body") },
  ];
  return (
    <>
      <PageHeader title={t("aboutTitle")} subtitle={t("tagline")} />
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title={t("aboutProblemTitle")}>
          <p className="text-sm leading-relaxed text-muted-foreground">{t("aboutProblem")}</p>
        </Panel>
        <Panel title={t("aboutSolutionTitle")}>
          <p className="text-sm leading-relaxed text-muted-foreground">{t("aboutSolution")}</p>
        </Panel>
      </div>

      <Panel title={t("aboutHowTitle")} className="mt-4">
        <div className="grid gap-4 md:grid-cols-3">
          {steps.map((s) => (
            <div key={s.title} className="rounded-lg border bg-background p-4">
              <span className="grid size-10 place-items-center rounded-lg bg-primary text-primary-foreground">
                <s.icon className="size-5" />
              </span>
              <h3 className="mt-3 font-semibold text-foreground">{s.title}</h3>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{s.body}</p>
            </div>
          ))}
        </div>
      </Panel>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Panel title={t("aboutCoversTitle")}>
          <ul className="grid gap-2.5 sm:grid-cols-2">
            {CATEGORIES.filter((c) => c !== "other").map((c) => (
              <li key={c}>
                <CategoryLabel category={c} />
              </li>
            ))}
          </ul>
        </Panel>
        <Panel title={t("aboutTechTitle")}>
          <ul className="list-disc space-y-1.5 pl-5 text-sm text-muted-foreground">
            {(["tech1", "tech2", "tech3", "tech4"] as const).map((k) => (
              <li key={k}>{t(k)}</li>
            ))}
          </ul>
        </Panel>
      </div>

      <div className="mt-4 flex gap-3 rounded-xl border border-high/35 bg-high/10 p-4">
        <TriangleAlert className="mt-0.5 size-5 shrink-0 text-high-foreground" />
        <div>
          <p className="font-semibold text-foreground">{t("aboutNoteTitle")}</p>
          <p className="text-sm text-muted-foreground">{t("disclaimer")}</p>
        </div>
      </div>
    </>
  );
}
