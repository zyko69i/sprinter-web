import { Link } from "@tanstack/react-router";
import { Button, PageIntro } from "@/components/ui";
import { formatWhen } from "@/sprintlead/format";
import { useSprint, useWorkspace } from "@/sprintlead/sprint-context";

export function RadarPage() {
  const { activate, radar, busy, error } = useSprint();
  const { missions, runs, activeMissionId } = useWorkspace();
  const activeRun = activeMissionId ? runs[activeMissionId] : undefined;
  const hits = activeRun?.radarHits ?? [];
  const running = busy === "radar";

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8 md:px-8 md:py-12">
      <PageIntro
        kicker="Suivi"
        title="Relire plus tard."
        lede="La fréquence est une échéance indicative. Le bouton lance la relecture à la demande : aucun passage automatique n'est exécuté pour l'instant. Personne n'est contacté."
        action={
          activeRun ? (
            <Button onClick={() => activeMissionId && void radar(activeMissionId).catch(() => undefined)} disabled={running}>
              {running ? "Relecture…" : "Relancer la recherche"}
            </Button>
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
      {error ? <p className="mt-4 text-sm text-copper">{error}</p> : null}
      {running ? <p className="mt-3 text-sm text-muted">Relecture en cours. Cela peut prendre un moment.</p> : null}
      {!activeRun && missions.length > 0 ? (
        <p className="mt-4 text-sm text-muted">Choisissez une mission ci-dessous pour pouvoir relancer la recherche.</p>
      ) : null}

      <ul className="mt-8 divide-y divide-line border-y border-line">
        {missions.length === 0 ? <li className="py-4 text-sm text-muted">Aucune mission à suivre.</li> : null}
        {missions.map((mission) => {
          const active = mission.id === activeMissionId;
          return (
            <li key={mission.id} className="flex flex-col gap-3 py-4 md:flex-row md:items-center md:justify-between">
              <div>
                <h2 className="text-xl text-ink">{mission.name}</h2>
                <p className="mt-1 text-sm text-muted">
                  {active ? "En cours · " : ""}
                  {mission.frequency === "daily" ? "fréquence souhaitée : chaque jour" : "fréquence souhaitée : chaque semaine"}
                  {mission.nextRunAt ? ` · échéance indicative : ${formatWhen(mission.nextRunAt)}` : ""}
                  {active ? " · relance manuelle" : ""}
                </p>
              </div>
              {!active ? (
                <Button variant="line" onClick={() => void activate(mission.id)}>
                  Suivre celle-ci
                </Button>
              ) : null}
            </li>
          );
        })}
      </ul>

      <h2 className="mt-12 font-display text-3xl text-ink">Ce qui a changé</h2>
      {hits.length === 0 ? (
        <p className="mt-3 text-sm text-muted">
          Pas encore de relecture sur la mission en cours. La première recherche a posé la liste.
        </p>
      ) : (
        <ul className="mt-4 divide-y divide-line border-y border-line">
          {hits.map((hit) => (
            <li key={hit.id} className="py-4">
              <p className="text-sm text-muted">{formatWhen(hit.at)}</p>
              <p className="mt-1 text-ink">{hit.companyName}</p>
              <p className="mt-1 text-sm leading-relaxed text-muted">{hit.message}</p>
            </li>
          ))}
        </ul>
      )}

      <p className="mt-8 text-sm text-muted">
        Le détail des sources lues est à part.{" "}
        <Link to="/console" className="text-ink underline underline-offset-4">
          Voir ce qui a été lu
        </Link>
        {" · "}
        <Link to="/apports" className="text-ink underline underline-offset-4">
          Voir les apports des bots
        </Link>
      </p>
    </main>
  );
}
