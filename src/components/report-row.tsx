import { Link } from "@tanstack/react-router";
import { MapPin } from "lucide-react";

import { CATEGORY_ICONS, StatusBadge, UrgencyBadge } from "@/components/badges";
import { formatTime, pick, type Report } from "@/lib/domain";
import { useI18n } from "@/lib/i18n";

export function ReportRow({ report }: { report: Report }) {
  const { lang, t } = useI18n();
  const Icon = CATEGORY_ICONS[report.category];
  return (
    <Link
      to="/analysis"
      search={{ id: report.id }}
      className="grid grid-cols-[auto_minmax(0,1fr)] gap-3 rounded-lg px-2 py-3 transition-colors hover:bg-muted"
    >
      <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-accent text-accent-foreground">
        <Icon className="size-4.5" />
      </span>
      <span className="min-w-0">
        <span className="block truncate text-sm font-semibold text-foreground">{pick(report.analysis.title, lang)}</span>
        <span className="mt-0.5 flex min-w-0 items-center gap-1 text-xs text-muted-foreground">
          <MapPin className="size-3 shrink-0" />
          <span className="truncate">{report.location || t("noLocation")}</span>
          <span className="shrink-0">· {formatTime(report.createdAt)}</span>
        </span>
        <span className="mt-2 flex flex-wrap gap-1.5">
          <UrgencyBadge urgency={report.urgency} />
          <StatusBadge status={report.status} />
        </span>
      </span>
    </Link>
  );
}
