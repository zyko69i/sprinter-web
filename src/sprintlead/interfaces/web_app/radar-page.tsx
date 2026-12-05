import { Button, PageIntro, Panel } from "@/components/ui";
import { formatWhen } from "@/sprintlead/format";
import { useSprintStore } from "@/sprintlead/store";

export function RadarPage() {
  const missions = useSprintStore((state) => state.missions);
  const runs = useSprintStore((state) => state.runs);
  const activeId = useSprintStore((state) => state.activeMissionId);
  const runRadar = useSprintStore((state) => state.runRadar);
  const setActive = useSprintStore((state) => state.setActive);
  const activeRun = runs[activeId];
  const hits = activeRun?.radarHits ?? [];

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-6 md:px-8 md:py-10">
      <PageIntro
        kicker="Radar"
        title="La mission se relit toute seule."
        lede="Le radar reprend les entreprises déjà suivies et cherche un signal nouveau. Il ne contacte personne. Vous décidez ensuite, dans Approches."
        action={
          <Button
            onClick={() => runRadar(activeId)}
            disabled={!activeRun}
          >
            Lancer un passage
          </Button>
        }
      />

      <div className="mt-8 grid gap-3">
        {missions.map((mission) => {
          const run = runs[mission.id];
          const active = mission.id === activeId;
          return (
            <Panel key={mission.id} className={active ? "border-l-4 border-l-copper p-4" : "p-4"}>
              <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                <div>
                  <h2 className="text-2xl text-ink">{mission.name}</h2>
                  <p className="mt-1 text-sm text-muted">
                    {mission.frequency === "daily" ? "Chaque jour" : "Chaque semaine"}
                    {mission.nextRunAt ? ` · prochain passage ${formatWhen(mission.nextRunAt)}` : ""}
                    {run ? ` · ${run.opportunities.length} fiches suivies` : ""}
                  </p>
                </div>
                {!active ? (
                  <Button variant="line" onClick={() => setActive(mission.id)}>
                    Suivre celle-ci
                  </Button>
                ) : (
                  <p className="text-sm text-copper">Mission suivie</p>
                )}
              </div>
            </Panel>
          );
        })}
      </div>

      <h2 className="mt-10 font-display text-3xl text-ink">Journal</h2>
      {hits.length === 0 ? (
        <p className="mt-3 text-sm text-muted">
          Pas encore de passage sur la mission active. Le premier run a posé la base. Le bouton ci-dessus cherche un pic d'avis.
        </p>
      ) : (
        <ul className="mt-4 grid gap-3">
          {hits.map((hit) => (
            <li key={hit.id} className="rounded-2xl border border-line bg-surface p-4">
              <p className="text-xs tracking-widest text-muted uppercase">{formatWhen(hit.at)}</p>
              <p className="mt-2 text-ink">{hit.companyName}</p>
              <p className="mt-1 text-sm leading-relaxed text-muted">{hit.message}</p>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
