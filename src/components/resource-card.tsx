import { BadgeCheck, Clock, Phone } from "lucide-react";

import type { Resource } from "@/lib/domain";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export function ResourceCard({ resource, compact }: { resource: Resource; compact?: boolean }) {
  const { t, lang } = useI18n();
  const name = (lang === "hi" && resource.nameHi) || resource.name;
  const description = (lang === "hi" && resource.descriptionHi) || resource.description;
  return (
    <div className={cn("grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-xl border bg-card", compact ? "p-3" : "p-4 shadow-card")}>
      <div className="min-w-0">
        <p className="font-semibold text-foreground">{name}</p>
        {!compact && <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>}
        <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
          {resource.verified && (
            <span className="inline-flex items-center gap-1 font-semibold text-success-foreground">
              <BadgeCheck className="size-3.5" />
              {t("verified")}
            </span>
          )}
          {resource.available24x7 && (
            <span className="inline-flex items-center gap-1">
              <Clock className="size-3.5" />
              {t("open247")}
            </span>
          )}
          <span>{resource.area}</span>
        </p>
      </div>
      <a
        href={`tel:${resource.phone}`}
        aria-label={`${t("call")} ${resource.phone}`}
        className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-primary px-3.5 py-2 text-base font-bold text-primary-foreground hover:bg-primary/90"
      >
        <Phone className="size-4" />
        {resource.phone}
      </a>
    </div>
  );
}
