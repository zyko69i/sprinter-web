import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { PageIntro } from "@/components/ui";
import { NO_OPPORTUNITIES } from "@/sprintlead/empty";
import { twinVerdict } from "@/sprintlead/engines/twin.engine";
import { useWorkspace } from "@/sprintlead/sprint-context";

export function TwinPage() {
  const { runs, activeMissionId } = useWorkspace();
  const opportunities = (activeMissionId && runs[activeMissionId]?.opportunities) || NO_OPPORTUNITIES;
  const suggested =
    [...opportunities].sort((a, b) => b.twin.sectorOnly - b.twin.match - (a.twin.sectorOnly - a.twin.match))[0]
      ?.company.id ??
    opportunities[0]?.company.id ??
    "";
  const [selected, setSelected] = useState(suggested);
  useEffect(() => setSelected(suggested), [activeMissionId, suggested]);
  const current = opportunities.find((item) => item.company.id === selected) ?? opportunities[0];

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8 md:px-8 md:py-12">
      <PageIntro
        kicker="Comparaison"
        title="Est-ce la bonne entreprise ?"
        lede="Le métier et la ville ne suffisent pas. Ici, la fiche est comparée au profil que vous visez : ancienneté et manques lus sur le site."
        action={
          current ? (
            <Link
              to="/companies/$id"
              params={{ id: current.company.id }}
              className="inline-flex min-h-11 items-center justify-center rounded-full bg-copper px-4 text-sm font-medium text-paper"
            >
              Retour à la fiche
            </Link>
          ) : (
            <Link
              to="/mission/new"
              className="inline-flex min-h-11 items-center justify-center rounded-full bg-copper px-4 text-sm font-medium text-paper"
            >
              Créer une mission
            </Link>
          )
        }
      />

      {opportunities.length === 0 || !current ? (
        <p className="mt-8 text-muted">Aucune entreprise à comparer. Commencez par une mission.</p>
      ) : (
        <div className="mt-8">
          <div className="flex gap-2 overflow-x-auto">
            {opportunities.map((item) => {
              const on = item.company.id === current.company.id;
              return (
                <button
                  key={item.company.id}
                  type="button"
                  onClick={() => setSelected(item.company.id)}
                  className={
                    on
                      ? "min-h-11 shrink-0 rounded-full bg-ink px-3 text-sm text-paper"
                      : "min-h-11 shrink-0 rounded-full border border-line bg-surface px-3 text-sm text-ink"
                  }
                >
                  {item.company.name}
                </button>
              );
            })}
          </div>
          <div className="mt-6 border-t border-line pt-6">
            <p className="text-sm text-muted">{current.twin.icpName}</p>
            <h2 className="mt-1 font-display text-4xl text-ink">{current.company.name}</h2>
            <p className="mt-3 text-ink">{twinVerdict(current.twin)}</p>
            <div className="mt-6 grid gap-4">
              <Meter label="Si l'on ne regarde que le métier" value={current.twin.sectorOnly} />
              <Meter label="Par rapport au profil visé" value={current.twin.match} hot />
            </div>
            <ul className="mt-6 grid gap-3">
              {current.twin.reasons.map((reason) => (
                <li key={reason} className="text-sm leading-relaxed text-ink">
                  {reason}
                </li>
              ))}
            </ul>
          </div>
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
      <div className="flex items-baseline justify-between gap-4">
        <span className="text-sm text-ink">{label}</span>
        <span className="text-sm tabular-nums text-muted">{value}</span>
      </div>
      <div className="mt-2 h-1.5 rounded-full bg-line">
        <div className={`h-1.5 rounded-full ${width} ${hot ? "bg-copper" : "bg-ink"}`} />
      </div>
    </div>
  );
}
