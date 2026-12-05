import { Link, useRouterState } from "@tanstack/react-router";
import { Building2, Compass, GitCompare, Mail, Radio, Radar } from "lucide-react";
import { useEffect } from "react";
import { useSprintStore } from "@/sprintlead/store";
import { cn } from "./cn";

const NAV = [
  { to: "/", label: "Missions", icon: Compass },
  { to: "/console", label: "Console", icon: Radar },
  { to: "/companies", label: "Opportunités", icon: Building2 },
  { to: "/twin", label: "Twin", icon: GitCompare },
  { to: "/approaches", label: "Approches", icon: Mail },
  { to: "/radar", label: "Radar", icon: Radio },
] as const;

function isCurrent(path: string, to: string) {
  if (to === "/") return path === "/";
  return path === to || path.startsWith(`${to}/`);
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const path = useRouterState({ select: (state) => state.location.pathname });
  const missionName = useSprintStore(
    (state) => state.missions.find((mission) => mission.id === state.activeMissionId)?.name ?? "",
  );

  useEffect(() => {
    void useSprintStore.persist.rehydrate();
  }, []);

  return (
    <div className="min-h-screen bg-paper md:grid md:grid-cols-[232px_minmax(0,1fr)]">
      <aside className="border-b border-line bg-surface md:sticky md:top-0 md:h-screen md:border-r md:border-b-0">
        <div className="flex items-baseline justify-between px-4 py-4 md:px-5">
          <Link to="/" className="font-display text-3xl tracking-tight text-ink">
            Sprint<span className="text-copper">lead</span>
          </Link>
        </div>
        <nav
          aria-label="Sections"
          className="flex gap-1 overflow-x-auto px-3 pb-3 md:flex-col md:overflow-visible md:px-3 md:pb-4"
        >
          {NAV.map((item) => {
            const Icon = item.icon;
            const current = isCurrent(path, item.to);
            return (
              <Link
                key={item.to}
                to={item.to}
                aria-current={current ? "page" : undefined}
                className={cn(
                  "inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full px-3 text-sm md:w-full md:rounded-xl",
                  current ? "bg-ink text-paper" : "text-ink hover:bg-copper-soft",
                )}
              >
                <Icon className="size-4" aria-hidden="true" />
                {item.label}
              </Link>
            );
          })}
        </nav>
        {missionName ? (
          <div className="hidden border-t border-line px-5 py-5 md:block">
            <p className="text-xs tracking-widest text-muted uppercase">Mission active</p>
            <p className="mt-2 text-sm leading-snug text-ink">{missionName}</p>
          </div>
        ) : null}
      </aside>
      <div className="min-w-0">{children}</div>
    </div>
  );
}
