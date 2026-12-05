import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { PageIntro, Panel, ScoreValue } from "@/components/ui";
import { formatWhen } from "@/sprintlead/format";
import { useSprintStore } from "@/sprintlead/store";

const STEPS = [
  { n: "01", title: "Mission", text: "Une cible, une offre. Ce contexte traverse toute la chaîne." },
  { n: "02", title: "Extraction", text: "Places, SIRENE et sites officiels fondus en une fiche." },
  { n: "03", title: "Signaux", text: "Besoin daté, sourcé, avec une confiance distincte du score." },
  { n: "04", title: "Twin", text: "Le profil idéal, pas le code NAF. Le secteur seul se trompe." },
  { n: "05", title: "Approche", text: "Email, WhatsApp, appel. Rien ne part sans validation." },
  { n: "06", title: "Radar", text: "La mission se relit. Le CRM ne reçoit que ce que vous validez." },
];

export function MissionsPage() {
  const missions = useSprintStore((state) => state.missions);
  const runs = useSprintStore((state) => state.runs);
  const setActive = useSprintStore((state) => state.setActive);
  const activeId = useSprintStore((state) => state.activeMissionId);

  const waiting = Object.values(runs).reduce((count, run) => {
    return (
      count +
      run.opportunities.filter((item) => item.score >= 60).length
    );
  }, 0);

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-6 md:px-8 md:py-10">
      <PageIntro
        kicker="Sprintlead"
        title="Le contexte unique, de la cible au CRM."
        lede="Vous définissez l'offre une fois. L'agent extrait, qualifie, compare au Twin et prépare l'approche. L'envoi reste humain."
        action={
          <Link
            to="/mission/new"
            className="inline-flex min-h-11 items-center justify-center rounded-full bg-copper px-4 text-sm font-medium text-paper"
          >
            Nouvelle mission
          </Link>
        }
      />

      <ol className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {STEPS.map((step) => (
          <li key={step.n} className="rounded-2xl border border-line bg-surface p-4">
            <p className="font-display text-2xl text-copper">{step.n}</p>
            <h2 className="mt-1 text-lg text-ink">{step.title}</h2>
            <p className="mt-1 text-sm leading-relaxed text-muted">{step.text}</p>
          </li>
        ))}
      </ol>

      <div className="mt-10 flex items-end justify-between gap-4">
        <h2 className="font-display text-3xl text-ink">Missions</h2>
        <p className="text-sm text-muted tabular-nums">{waiting} fiches à 60 ou plus</p>
      </div>

      <div className="mt-4 grid gap-3">
        {missions.map((mission) => {
          const run = runs[mission.id];
          const top = run?.opportunities[0];
          const active = mission.id === activeId;
          return (
            <Panel key={mission.id} className={active ? "border-l-4 border-l-copper" : undefined}>
              <div className="grid gap-4 p-4 md:grid-cols-[1fr_auto] md:items-center md:p-5">
                <div>
                  <p className="text-xs tracking-widest text-muted uppercase">
                    {mission.city} · {mission.target}
                  </p>
                  <h3 className="mt-1 text-2xl text-ink">{mission.name}</h3>
                  <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted">{mission.offer}</p>
                  <p className="mt-3 text-sm text-ink">
                    {run ? `${run.opportunities.length} fiches` : "Pas encore lancée"}
                    {mission.nextRunAt ? ` · radar ${formatWhen(mission.nextRunAt)}` : ""}
                  </p>
                </div>
                <div className="flex items-center justify-between gap-4 md:flex-col md:items-end">
                  {top ? <ScoreValue value={top.score} /> : <span className="text-muted">—</span>}
                  <Link
                    to="/console"
                    onClick={() => setActive(mission.id)}
                    className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-copper"
                  >
                    Ouvrir
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </Panel>
          );
        })}
      </div>
    </main>
  );
}
