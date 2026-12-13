import { Car, CircleHelp, Droplets, HeartPulse, ShieldAlert, UserSearch, Waves, type LucideIcon } from "lucide-react";

import type { Category, Status, Urgency } from "@/lib/domain";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export const CATEGORY_ICONS: Record<Category, LucideIcon> = {
  road_accident: Car,
  natural_disaster: Waves,
  medical: HeartPulse,
  missing_person: UserSearch,
  food_water: Droplets,
  public_safety: ShieldAlert,
  other: CircleHelp,
};

const pill = "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-semibold";

const URGENCY_STYLE: Record<Urgency, string> = {
  critical: "border-critical/25 bg-critical/10 text-critical",
  high: "border-high/35 bg-high/15 text-high-foreground",
  medium: "border-medium/50 bg-medium/25 text-medium-foreground",
  low: "border-border bg-muted text-muted-foreground",
};
export const URGENCY_DOT: Record<Urgency, string> = {
  critical: "bg-critical",
  high: "bg-high",
  medium: "bg-medium",
  low: "bg-muted-foreground/50",
};

export function UrgencyBadge({ urgency, className }: { urgency: Urgency; className?: string }) {
  const { t } = useI18n();
  return (
    <span className={cn(pill, URGENCY_STYLE[urgency], className)}>
      <span className={cn("size-1.5 rounded-full", URGENCY_DOT[urgency])} />
      {t(`urg_${urgency}`)}
    </span>
  );
}

const STATUS_STYLE: Record<Status, string> = {
  open: "border-primary/20 bg-primary/8 text-primary",
  in_progress: "border-teal/30 bg-teal/12 text-teal-foreground",
  resolved: "border-success/30 bg-success/12 text-success-foreground",
};

export function StatusBadge({ status }: { status: Status }) {
  const { t } = useI18n();
  return <span className={cn(pill, STATUS_STYLE[status])}>{t(`st_${status}`)}</span>;
}

export function CategoryLabel({ category, className }: { category: Category; className?: string }) {
  const { t } = useI18n();
  const Icon = CATEGORY_ICONS[category];
  return (
    <span className={cn("inline-flex items-center gap-1.5 text-sm text-foreground", className)}>
      <Icon className="size-4 shrink-0 text-teal-foreground" />
      {t(`cat_${category}`)}
    </span>
  );
}
