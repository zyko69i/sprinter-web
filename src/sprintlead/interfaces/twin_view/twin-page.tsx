import { useState } from "react";
import { PageIntro, Panel } from "@/components/ui";
import { twinVerdict } from "@/sprintlead/engines/twin.engine";
import { NO_OPPORTUNITIES } from "@/sprintlead/empty";
import { useSprintStore } from "@/sprintlead/store";

export function TwinPage() {
  const opportunities = useSprintStore(
    (state) => state.runs[state.activeMissionId]?.opportunities ?? NO_OPPORTUNITIES,
  );
  const suggested =
    [...opportunities].sort(
      (a, b) => b.twin.sectorOnly - b.twin.match - (a.twin.sectorOnly - a.twin.match),
    )[0]?.company.id ?? opportunities[0]?.company.id ?? "";
  const [selected, setSelected] = useState(suggested);
  const current = opportunities.find((item) => item.company.id === selected) ?? opportunities[0];

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-6 md:px-8 md:py-10">
      <PageIntro
        kicker="Twin"
        title="Le besoin n'est pas le secteur."
        lede="Le match secteur ne voit que le métier et la ville. Twin compare la fiche à un profil de client idéal : ancienneté, avis, et le trou que votre offre peut fermer."
      />

      {opportunities.length === 0 || !current ? (
        <p className="mt-8 text-muted">Aucune fiche à comparer.</p>
      ) : (
        <div className="mt-8 grid gap-6 lg:grid-cols-[240px_minmax(0,1fr)]">
          <div className="flex gap-2 overflow-x-auto lg:flex-col">
            {opportunities.map((item) => {
              const on = item.company.id === current.company.id;
              return (
                <button
                  key={item.company.id}
                  type="button"
                  onClick={() => setSelected(item.company.id)}
                  className={
                    on
                      ? "min-h-11 shrink-0 rounded-full bg-ink px-3 text-left text-sm text-paper lg:rounded-xl"
                      : "min-h-11 shrink-0 rounded-full border border-line bg-surface px-3 text-left text-sm text-ink lg:rounded-xl"
                  }
                >
                  {item.company.name}
                </button>
              );
            })}
          </div>
          <Panel className="p-5 md:p-6">
            <p className="text-xs tracking-widest text-muted uppercase">{current.twin.icpName}</p>
            <h2 className="mt-2 font-display text-4xl text-ink">{current.company.name}</h2>
            <p className="mt-2 text-copper">{twinVerdict(current.twin)}</p>
            <div className="mt-6 grid gap-4">
              <Meter label="Match secteur seul" value={current.twin.sectorOnly} />
              <Meter label="Correspondance Twin" value={current.twin.match} hot />
            </div>
            <ul className="mt-6 grid gap-3">
              {current.twin.reasons.map((reason) => (
                <li key={reason} className="border-l-2 border-copper pl-3 text-sm leading-relaxed text-ink">
                  {reason}
                </li>
              ))}
            </ul>
          </Panel>
        </div>
      )}
    </main>
  );
}

function Meter({ label, value, hot = false }: { label: string; value: number; hot?: boolean }) {
  const width =
    value >= 85 ? "w-full" : value >= 65 ? "w-3/4" : value >= 45 ? "w-1/2" : value >= 25 ? "w-1/3" : "w-1/5";
  return (
    <div>
      <div className="flex items-baseline justify-between">
        <span className="text-sm text-ink">{label}</span>
        <span className="font-display text-2xl tabular-nums text-ink">{value}</span>
      </div>
      <div className="mt-2 h-2 rounded-full bg-copper-soft">
        <div className={`h-2 rounded-full ${width} ${hot ? "bg-copper" : "bg-ink"}`} />
      </div>
    </div>
  );
}
