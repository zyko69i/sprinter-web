import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { PageIntro, ScoreValue } from "@/components/ui";
import { NO_OPPORTUNITIES } from "@/sprintlead/empty";
import { useSprintStore } from "@/sprintlead/store";

export function CompaniesPage() {
  const mission = useSprintStore((state) =>
    state.missions.find((item) => item.id === state.activeMissionId),
  );
  const opportunities = useSprintStore(
    (state) => state.runs[state.activeMissionId]?.opportunities ?? NO_OPPORTUNITIES,
  );
  const [query, setQuery] = useState("");
  const filtered = opportunities.filter((item) => {
    const haystack = `${item.company.name} ${item.company.city} ${item.company.trade}`.toLowerCase();
    return haystack.includes(query.trim().toLowerCase());
  });

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-6 md:px-8 md:py-10">
      <PageIntro
        kicker="Priorisation"
        title="Opportunités classées."
        lede={
          mission
            ? `${mission.name}. Le score mélange métier, ville et signaux du playbook. Twin est à côté, pas à la place.`
            : "Lancez une mission pour alimenter cette liste."
        }
      />
      <label className="mt-6 block">
        <span className="sr-only">Filtrer</span>
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Filtrer par nom ou ville"
          className="min-h-11 w-full rounded-xl border border-line bg-surface px-3 text-base text-ink outline-none focus:border-ink md:max-w-sm"
        />
      </label>

      {filtered.length === 0 ? (
        <p className="mt-8 text-muted">Aucune fiche dans ce périmètre.</p>
      ) : (
        <ol className="mt-4 divide-y divide-line rounded-2xl border border-line bg-surface">
          {filtered.map((item, index) => {
            const topSignal = item.signals[0];
            const confidence = item.signals.length
              ? Math.round(
                  (item.signals.reduce((sum, signal) => sum + signal.confidence, 0) / item.signals.length) * 100,
                )
              : 0;
            return (
              <li key={item.company.id}>
                <Link
                  to="/companies/$id"
                  params={{ id: item.company.id }}
                  className="grid gap-3 px-4 py-4 md:grid-cols-[auto_minmax(0,1fr)_auto] md:items-center"
                >
                  <span className="text-sm text-muted tabular-nums">{String(index + 1).padStart(2, "0")}</span>
                  <span>
                    <span className="block text-lg text-ink">{item.company.name}</span>
                    <span className="mt-1 block text-sm text-muted">
                      {item.company.city} · {item.company.trade}
                      {topSignal ? ` · ${topSignal.label}` : ""}
                      {item.signals.length ? ` · confiance ${confidence} %` : ""}
                    </span>
                  </span>
                  <span className="flex items-end gap-4">
                    <span className="text-right">
                      <span className="block text-xs tracking-widest text-muted uppercase">Twin</span>
                      <span className="font-display text-xl tabular-nums text-ink">{item.twin.match}</span>
                    </span>
                    <ScoreValue value={item.score} />
                  </span>
                </Link>
              </li>
            );
          })}
        </ol>
      )}
    </main>
  );
}
