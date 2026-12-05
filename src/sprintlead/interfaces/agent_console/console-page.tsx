import { Link } from "@tanstack/react-router";
import { PageIntro, Panel } from "@/components/ui";
import { formatWhen, sourceLabel } from "@/sprintlead/format";
import { useSprintStore } from "@/sprintlead/store";
import type { SourceId } from "@/sprintlead/types";

const SOURCES: SourceId[] = ["google_places", "sirene", "official_site"];

export function ConsolePage() {
  const mission = useSprintStore((state) =>
    state.missions.find((item) => item.id === state.activeMissionId),
  );
  const run = useSprintStore((state) => (mission ? state.runs[mission.id] : undefined));

  if (!mission || !run) {
    return (
      <main className="mx-auto w-full max-w-3xl px-4 py-10">
        <PageIntro kicker="Console agent" title="Aucune mission active." />
        <Link to="/mission/new" className="mt-6 inline-flex min-h-11 items-center text-copper">
          Créer une mission
        </Link>
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-6 md:px-8 md:py-10">
      <PageIntro
        kicker="Console agent"
        title={mission.name}
        lede={`${mission.target} à ${mission.city}. Chaîne exécutée le ${formatWhen(run.ranAt)}. L'agent prépare, il n'envoie pas.`}
      />

      <div className="mt-8 grid gap-3 sm:grid-cols-3">
        {SOURCES.map((source) => (
          <Panel key={source} className="p-4">
            <p className="text-xs tracking-widest text-muted uppercase">{sourceLabel(source)}</p>
            <p className="mt-2 font-display text-4xl tabular-nums text-ink">{run.sourceCounts[source]}</p>
            <p className="text-sm text-muted">fiches lues</p>
          </Panel>
        ))}
      </div>

      <ol className="mt-8 grid gap-3">
        {run.events.map((event) => (
          <li key={event.step} className="grid grid-cols-[auto_minmax(0,1fr)] gap-4 rounded-2xl border border-line bg-surface p-4">
            <span className="font-display text-2xl text-copper tabular-nums">0{event.step}</span>
            <div>
              <h2 className="text-xl text-ink">{event.title}</h2>
              <p className="mt-1 text-sm leading-relaxed text-muted">{event.detail}</p>
            </div>
          </li>
        ))}
      </ol>

      <div className="mt-6 flex flex-wrap gap-3">
        <Link
          to="/companies"
          className="inline-flex min-h-11 items-center rounded-full bg-copper px-4 text-sm font-medium text-paper"
        >
          Voir les {run.opportunities.length} opportunités
        </Link>
        <Link
          to="/twin"
          className="inline-flex min-h-11 items-center rounded-full border border-line bg-surface px-4 text-sm font-medium text-ink"
        >
          Ouvrir Twin
        </Link>
      </div>
    </main>
  );
}
