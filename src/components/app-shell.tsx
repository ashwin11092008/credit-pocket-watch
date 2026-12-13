import { useQuery } from "@tanstack/react-query";
import { Link, useRouterState } from "@tanstack/react-router";
import { Bell, BrainCircuit, FileText, Info, LayoutDashboard, LifeBuoy, Siren, type LucideIcon } from "lucide-react";

import { UrgencyBadge } from "@/components/badges";
import { LogoMark } from "@/components/logo";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar";
import { pick, priorityQueue } from "@/lib/domain";
import { useI18n, type TKey } from "@/lib/i18n";
import { reportsQuery } from "@/lib/queries";
import { cn } from "@/lib/utils";

const NAV = [
  { to: "/", key: "navDashboard", icon: LayoutDashboard },
  { to: "/submit", key: "navSubmit", icon: Siren },
  { to: "/analysis", key: "navAnalysis", icon: BrainCircuit },
  { to: "/resources", key: "navResources", icon: LifeBuoy },
  { to: "/reports", key: "navReports", icon: FileText },
  { to: "/about", key: "navAbout", icon: Info },
] as const satisfies readonly { to: string; key: TKey; icon: LucideIcon }[];

export function AppSidebar() {
  const { t } = useI18n();
  const { state, setOpenMobile } = useSidebar();
  const collapsed = state === "collapsed";
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <Link to="/" className="flex items-center gap-2.5 px-1 py-2" onClick={() => setOpenMobile(false)}>
          <LogoMark className="size-8 shrink-0" />
          {!collapsed && (
            <span className="min-w-0">
              <span className="block text-base font-bold leading-tight text-sidebar-accent-foreground">LifeLink AI</span>
              <span className="block truncate text-[11px] text-sidebar-foreground/70">Emergency intelligence</span>
            </span>
          )}
        </Link>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              {NAV.map((item) => (
                <SidebarMenuItem key={item.to}>
                  <SidebarMenuButton asChild isActive={pathname === item.to} tooltip={t(item.key)}>
                    <Link to={item.to} onClick={() => setOpenMobile(false)}>
                      <item.icon />
                      <span>{t(item.key)}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      {!collapsed && (
        <SidebarFooter>
          <a
            href="tel:112"
            className="rounded-lg border border-sidebar-border bg-sidebar-accent px-3 py-2.5 text-xs font-medium leading-snug text-sidebar-accent-foreground"
          >
            {t("call112")}
          </a>
        </SidebarFooter>
      )}
    </Sidebar>
  );
}

export function AppHeader() {
  const { t, lang, setLang } = useI18n();
  const { data } = useQuery(reportsQuery);
  const alerts = priorityQueue(data ?? []).filter((r) => r.urgency === "critical" || r.urgency === "high");

  return (
    <header className="sticky top-0 z-20 flex h-14 items-center gap-2 border-b bg-card/95 px-3 backdrop-blur-sm md:px-5">
      <SidebarTrigger />
      <p className="hidden min-w-0 flex-1 truncate text-sm text-muted-foreground lg:block">{t("tagline")}</p>
      <div className="ml-auto flex shrink-0 items-center gap-2">
        <div role="group" aria-label={t("language")} className="flex rounded-lg border bg-muted p-0.5 text-xs font-semibold">
          {(["en", "hi"] as const).map((code) => (
            <button
              key={code}
              type="button"
              aria-pressed={lang === code}
              onClick={() => setLang(code)}
              className={cn(
                "rounded-md px-2.5 py-1 transition-colors",
                lang === code ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {code === "en" ? "English" : "हिंदी"}
            </button>
          ))}
        </div>

        <Popover>
          <PopoverTrigger
            aria-label={t("notifications")}
            className="relative grid size-9 place-items-center rounded-lg border bg-card text-foreground hover:bg-muted"
          >
            <Bell className="size-4" />
            {alerts.length > 0 && (
              <span className="absolute -right-1 -top-1 grid min-w-4.5 place-items-center rounded-full bg-critical px-1 text-[10px] font-bold leading-4.5 text-destructive-foreground">
                {alerts.length}
              </span>
            )}
          </PopoverTrigger>
          <PopoverContent align="end" className="w-80 p-0">
            <p className="border-b px-4 py-3 text-sm font-semibold">{t("activeAlerts")}</p>
            {alerts.length === 0 ? (
              <p className="px-4 py-6 text-sm text-muted-foreground">{t("noAlerts")}</p>
            ) : (
              <ul className="max-h-80 divide-y overflow-y-auto">
                {alerts.slice(0, 6).map((r) => (
                  <li key={r.id}>
                    <Link to="/analysis" search={{ id: r.id }} className="block px-4 py-3 hover:bg-muted">
                      <UrgencyBadge urgency={r.urgency} />
                      <span className="mt-1.5 block text-sm font-medium text-foreground">{pick(r.analysis.title, lang)}</span>
                      <span className="block truncate text-xs text-muted-foreground">{r.location}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </PopoverContent>
        </Popover>

        <div className="flex items-center gap-2 rounded-lg border bg-card py-1 pl-1 pr-2.5" title={t("demoHint")}>
          <span className="grid size-7 place-items-center rounded-md bg-accent text-xs font-bold text-accent-foreground">DR</span>
          <span className="hidden text-left leading-tight sm:block">
            <span className="block text-xs font-semibold text-foreground">{t("demoUser")}</span>
            <span className="flex items-center gap-1 text-[11px] text-muted-foreground">
              <span className="size-1.5 rounded-full bg-success" />
              {t("demoMode")}
            </span>
          </span>
        </div>
      </div>
    </header>
  );
}
