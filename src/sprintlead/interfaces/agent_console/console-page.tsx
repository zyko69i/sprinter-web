import { Link } from "@tanstack/react-router";
import { PageIntro } from "@/components/ui";
import { formatWhen } from "@/sprintlead/format";
import { useWorkspace } from "@/sprintlead/sprint-context";
import type { SourceId } from "@/sprintlead/types";

const SOURCES: { id: SourceId; label: string; unit: string }[] = [
  { id: "sirene", label: "Registre des entreprises", unit: "fiches" },
  { id: "adresse", label: "Adresses", unit: "fiches" },
  { id: "openstreetmap", label: "Lieux sur la carte", unit: "fiches" },
  { id: "official_site", label: "Sites internet", unit: "pages" },
];

export function ConsolePage() {
  const { missions, runs, activeMissionId } = useWorkspace();
  const mission = missions.find((item) => item.id === activeMissionId);
  const run = mission ? runs[mission.id] : undefined;

  if (!mission || !run) {
    return (
      <main className="mx-auto w-full max-w-3xl px-4 py-10">
        <PageIntro
          kicker="Détail"
          title="Rien n'a encore été lu."
          lede="Créez une mission. Cette page montre ensuite d'où viennent les entreprises."
        />
        <Link
          to="/mission/new"
          className="mt-6 inline-flex min-h-11 items-center justify-center rounded-full bg-copper px-4 text-sm font-medium text-paper"
        >
          Créer une mission
        </Link>
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8 md:px-8 md:py-12">
      <PageIntro
        kicker="Détail"
        title="Ce qui a été lu"
        lede={`${mission.name}. Recherche du ${formatWhen(run.ranAt)}. Ces chiffres expliquent la liste, ils ne remplacent pas la prochaine étape.`}
        action={
          <Link
            to="/companies"
            className="inline-flex min-h-11 items-center justify-center rounded-full bg-copper px-4 text-sm font-medium text-paper"
          >
            Voir les entreprises
          </Link>
        }
      />

      <dl className="mt-8 divide-y divide-line border-y border-line">
        {SOURCES.map((source) => (
          <div key={source.id} className="flex items-baseline justify-between gap-4 py-3">
            <dt className="text-ink">{source.label}</dt>
            <dd className="text-sm text-muted tabular-nums">
              {run.sourceCounts[source.id] ?? 0} {source.unit}
            </dd>
          </div>
        ))}
      </dl>

      <h2 className="mt-12 font-display text-3xl text-ink">Comment la liste a été faite</h2>
      <ol className="mt-4 divide-y divide-line border-y border-line">
        {run.events.map((event) => (
          <li key={event.step} className="py-4">
            <h3 className="text-lg text-ink">{event.title}</h3>
            <p className="mt-1 text-sm leading-relaxed text-muted">{event.detail}</p>
          </li>
        ))}
      </ol>
    </main>
  );
}
