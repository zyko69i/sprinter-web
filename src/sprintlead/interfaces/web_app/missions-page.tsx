import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Chantier } from "@/sprintlead/interfaces/web_app/chantier";
import { approvalKey } from "@/sprintlead/format";
import { useSprint, useWorkspace } from "@/sprintlead/sprint-context";
import type { ApprovalStatus, Mission, MissionRun } from "@/sprintlead/types";

const PATH = [
  {
    title: "Chercher des entreprises",
    text: "Un métier et une ville. Le registre renvoie les SIRET. Vous choisissez, puis le site et la vente sont préparés.",
  },
  {
    title: "Relire les messages",
    text: "Email, WhatsApp ou appel. Rien ne part tant que vous n'avez pas validé.",
  },
  {
    title: "Suivre ensuite",
    text: "Vous pouvez relire le registre plus tard. Ce n'est pas par là qu'on commence.",
  },
];

export function MissionsPage() {
  const [showLegacy, setShowLegacy] = useState(false);
  const { activate, loading, error } = useSprint();
  const { missions, runs, activeMissionId, approvals } = useWorkspace();
  const mission = missions.find((item) => item.id === activeMissionId) ?? missions[0];
  const run = mission ? runs[mission.id] : undefined;

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8 md:px-8 md:py-14">
      <details
        className="mb-12 rounded-2xl border border-line bg-surface"
        onToggle={(event) => setShowLegacy(event.currentTarget.open)}
      >
        <summary className="cursor-pointer px-4 py-4 text-sm font-medium text-ink">
          Atelier de prospection · mode avancé
        </summary>
        {showLegacy ? (
          <div className="border-t border-line p-4">
            <Chantier />
          </div>
        ) : null}
      </details>
      <div className="mt-12">
      {!loading && !mission ? <Start /> : null}
      {mission ? (
        <Continue mission={mission} run={run} approvals={approvals} />
      ) : null}

      {error ? <p className="mt-4 text-sm text-copper">{error}</p> : null}
      {loading ? <p className="mt-6 text-sm text-muted">Chargement…</p> : null}

      {missions.length > 0 ? (
        <section className="mt-14">
          <h2 className="font-display text-2xl text-ink">Vos missions</h2>
          <ul className="mt-3 divide-y divide-line border-y border-line">
            {missions.map((item) => {
              const active = item.id === (mission?.id ?? activeMissionId);
              return (
                <li key={item.id} className="flex items-center justify-between gap-4 py-4">
                  <div>
                    <p className="text-lg text-ink">{item.name}</p>
                    <p className="mt-1 text-sm text-muted">
                      {item.city} · {item.target}
                      {active ? " · en cours" : ""}
                    </p>
                  </div>
                  {!active ? (
                    <Link
                      to="/"
                      onClick={() => void activate(item.id)}
                      className="inline-flex min-h-11 shrink-0 items-center text-sm text-ink underline decoration-line underline-offset-4"
                    >
                      Reprendre
                    </Link>
                  ) : null}
                </li>
              );
            })}
          </ul>
          <Link
            to="/mission/new"
            className="mt-4 inline-flex min-h-11 items-center text-sm text-ink underline decoration-line underline-offset-4"
          >
            Créer une autre mission
          </Link>
        </section>
      ) : null}
      </div>
    </main>
  );
}

function Start() {
  return (
    <>
      <p className="text-sm text-muted">Ensuite</p>
      <h1 className="mt-2 font-display text-4xl leading-tight text-ink md:text-5xl">Cherchez des entreprises.</h1>
      <p className="mt-4 max-w-xl text-base leading-relaxed text-muted">
        Indiquez qui vous cherchez et ce que vous proposez. Sprintlead trouve les entreprises et prépare les messages. Vous décidez de la suite.
      </p>
      <div className="mt-6 flex flex-wrap items-center gap-4">
        <Link
          to="/mission/new"
          className="inline-flex min-h-11 items-center justify-center rounded-full bg-copper px-5 text-sm font-medium text-paper"
        >
          Créer une mission
        </Link>
        <Link to="/modeles" className="text-sm text-ink underline underline-offset-4">
          Configurer les modèles IA
        </Link>
      </div>
      <ol className="mt-12 divide-y divide-line border-y border-line">
        {PATH.map((step, index) => (
          <li key={step.title} className="grid grid-cols-[2rem_minmax(0,1fr)] gap-2 py-4">
            <span className="text-sm text-muted tabular-nums">{index + 1}</span>
            <div>
              <h2 className="text-lg text-ink">{step.title}</h2>
              <p className="mt-1 text-sm leading-relaxed text-muted">{step.text}</p>
            </div>
          </li>
        ))}
      </ol>
    </>
  );
}

function Continue({
  mission,
  run,
  approvals,
}: {
  mission: Mission;
  run: MissionRun | undefined;
  approvals: Record<string, ApprovalStatus>;
}) {
  const count = run?.opportunities.length ?? 0;
  const pending = pendingEmails(mission.id, run, approvals);
  const empty = count === 0;

  const title = empty ? "Relancer la recherche" : "Voir les entreprises trouvées";
  const text = empty
    ? "Aucune entreprise retenue pour cette mission. Relisez le registre, ou élargissez le métier et la ville."
    : `${count === 1 ? "Une entreprise correspond" : `${count} entreprises correspondent`} à ${mission.target} à ${mission.city}. Ouvrez une fiche pour voir pourquoi.`;

  return (
    <>
      <p className="text-sm text-muted">Mission en cours</p>
      <h1 className="mt-2 font-display text-4xl leading-tight text-ink md:text-5xl">{mission.name}</h1>
      <p className="mt-3 max-w-xl text-base leading-relaxed text-muted">{mission.offer}</p>

      <section className="mt-8 rounded-2xl border border-line bg-surface p-5 md:p-6">
        <p className="text-sm text-muted">Prochaine étape</p>
        <h2 className="mt-1 font-display text-3xl text-ink">{title}</h2>
        <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted">{text}</p>
        {empty ? (
          <Link
            to="/radar"
            className="mt-5 inline-flex min-h-11 items-center justify-center rounded-full bg-copper px-5 text-sm font-medium text-paper"
          >
            Aller au suivi
          </Link>
        ) : (
          <Link
            to="/companies"
            className="mt-5 inline-flex min-h-11 items-center justify-center rounded-full bg-copper px-5 text-sm font-medium text-paper"
          >
            Voir les entreprises
          </Link>
        )}
      </section>

      {pending > 0 ? (
        <p className="mt-4 text-sm text-copper">
          {pending === 1 ? "Un email attend votre validation." : `${pending} emails attendent votre validation.`}{" "}
          <Link to="/approaches" className="underline underline-offset-4">
            Les relire
          </Link>
        </p>
      ) : count > 0 ? (
        <p className="mt-4 text-sm text-muted">
          Les messages prioritaires sont validés.{" "}
          <Link to="/radar" className="text-ink underline underline-offset-4">
            Suivre plus tard
          </Link>
        </p>
      ) : null}
      <p className="mt-5 text-sm text-muted">
        <Link to="/modeles" className="text-ink underline underline-offset-4">Configurer les modèles IA</Link>
      </p>
    </>
  );
}

function pendingEmails(
  missionId: string,
  run: MissionRun | undefined,
  approvals: Record<string, ApprovalStatus>,
) {
  if (!run) return 0;
  const shortlist = run.opportunities.filter((item) => item.score >= 55).slice(0, 5);
  const list = shortlist.length > 0 ? shortlist : run.opportunities.slice(0, 3);
  return list.filter((item) => (approvals[approvalKey(missionId, item.company.id, "email")] ?? "pending") === "pending")
    .length;
}
