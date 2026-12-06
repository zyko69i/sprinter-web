import { Link, useRouterState } from "@tanstack/react-router";
import { cn } from "./cn";
import { useWorkspace } from "@/sprintlead/sprint-context";

const NAV = [
  { to: "/", label: "Accueil" },
  { to: "/discussion", label: "Discussion" },
  { to: "/companies", label: "Entreprises" },
  { to: "/approaches", label: "Messages" },
  { to: "/radar", label: "Suivi" },
] as const;

function isCurrent(path: string, to: string) {
  if (to === "/") return path === "/";
  return path === to || path.startsWith(`${to}/`);
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const path = useRouterState({ select: (state) => state.location.pathname });
  const workspace = useWorkspace();
  const missionName =
    workspace.missions.find((mission) => mission.id === workspace.activeMissionId)?.name ?? "";

  return (
    <div className="min-h-screen bg-paper md:grid md:grid-cols-[232px_minmax(0,1fr)]">
      <aside className="border-b border-line bg-surface md:sticky md:top-0 md:h-screen md:border-r md:border-b-0">
        <div className="flex items-baseline justify-between px-6 py-6 md:px-8">
          <Link to="/" className="font-display text-4xl tracking-tight text-ink">
            Sprintlead
          </Link>
        </div>
        <nav aria-label="Sections" className="flex flex-wrap gap-x-5 gap-y-2 px-6 pb-6 md:flex-col md:px-8">
          {NAV.map((item) => {
            const current = isCurrent(path, item.to);
            return (
              <Link
                key={item.to}
                to={item.to}
                aria-current={current ? "page" : undefined}
                className={cn(
                  "text-[11px] tracking-[0.22em] uppercase",
                  current ? "text-ink underline underline-offset-8" : "text-muted",
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
        {missionName ? (
          <div className="hidden border-t border-line px-5 py-5 md:block">
            <p className="text-xs tracking-widest text-muted uppercase">Mission en cours</p>
            <p className="mt-2 text-sm leading-snug text-ink">{missionName}</p>
          </div>
        ) : null}
      </aside>
      <div className="min-w-0">{children}</div>
    </div>
  );
}
