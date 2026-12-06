import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { PageIntro } from "@/components/ui";
import { dispatchAgencyMission, listAgencyReports, listWorkspace } from "@/sprintlead/api";
import { AGENCY_AGENTS, findAgencyAgent, reportsForAgent } from "@/sprintlead/agency-agents";
import { agencyKindLabel, type AgencyReport } from "@/sprintlead/agency-report";
import { formatWhen } from "@/sprintlead/format";
import type { Mission } from "@/sprintlead/types";

export function ApportsPage() {
  const [armed, setArmed] = useState<boolean | null>(null);
  const [reports, setReports] = useState<AgencyReport[]>([]);
  const [missions, setMissions] = useState<Mission[]>([]);
  const [missionId, setMissionId] = useState("");
  const [dispatching, setDispatching] = useState(false);
  const [dispatchMessage, setDispatchMessage] = useState("");
  const [error, setError] = useState("");

  async function launchSpecialists() {
    if (!missionId || dispatching) return;
    setDispatching(true);
    setDispatchMessage("");
    setError("");
    try {
      const result = await dispatchAgencyMission({ data: { missionId } });
      setDispatchMessage(`${result.agentIds.length}/6 spécialistes ont remis leur rapport. ${result.saved} nouveau(x) rapport(s) enregistré(s).`);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "La délégation OpenClaw a échoué.");
    } finally {
      try {
        const latest = await listAgencyReports();
        setArmed(latest.armed);
        setReports(latest.reports);
      } catch {
        // Keep the dispatch result visible even if the report refresh fails.
      }
      setDispatching(false);
    }
  }

  useEffect(() => {
    let alive = true;
    Promise.all([listAgencyReports(), listWorkspace()])
      .then(([result, workspace]) => {
        if (!alive) return;
        setArmed(result.armed);
        setReports(result.reports);
        setMissions(workspace.missions);
        setMissionId(workspace.activeMissionId ?? workspace.missions[0]?.id ?? "");
      })
      .catch((reason: unknown) => {
        if (alive) setError(reason instanceof Error ? reason.message : "Lecture impossible.");
      });
    return () => {
      alive = false;
    };
  }, []);

  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-8 md:px-8 md:py-12">
      <PageIntro
        kicker="Équipe IA · OpenClaw"
        title="Les spécialistes et leurs rapports."
        lede="Lancez l'équipe depuis une mission. OpenClaw doit déléguer les six tâches et rapporter leurs résultats sourcés. Un spécialiste n'est considéré comme ayant contribué qu'après réception d'un rapport."
      />

      <section className="mt-8">
        <h2 className="font-display text-2xl text-ink">Équipe spécialisée</h2>
        <p className="mt-1 text-sm text-muted">
          Un agent est considéré comme ayant contribué uniquement lorsqu'un rapport correspondant est reçu.
        </p>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2">
          {AGENCY_AGENTS.map((agent) => {
            const ownReports = reportsForAgent(reports, agent.id);
            const latest = ownReports[0];
            return (
              <li key={agent.id} className="rounded-2xl border border-line bg-surface p-4">
                <div className="flex items-start justify-between gap-3">
                  <h3 className="text-lg font-medium text-ink">{agent.name}</h3>
                  <span className="shrink-0 rounded-full border border-line px-2 py-1 text-xs text-muted">
                    {ownReports.length > 0 ? `${ownReports.length} rapport(s)` : "Aucun rapport"}
                  </span>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-muted">{agent.specialty}</p>
                <p className="mt-3 text-xs leading-relaxed text-ink">
                  Livrables : {agent.deliverables.join(" · ")}
                </p>
                {latest ? (
                  <p className="mt-2 text-xs text-muted">Dernier retour : {formatWhen(latest.receivedAt)}</p>
                ) : (
                  <p className="mt-2 text-xs text-muted">Connexion et exécution non confirmées par un rapport.</p>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      <section className="mt-10 rounded-2xl border border-line bg-surface p-5 md:p-6">
        <p className="text-sm text-muted">Exécution réelle · OpenClaw</p>
        <h2 className="mt-1 font-display text-2xl text-ink">Lancer les six spécialistes</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          OpenClaw reçoit la mission et les entreprises déjà trouvées. Il doit déléguer les six tâches, attendre leurs résultats et remettre six rapports sourcés. Aucun message commercial n'est envoyé.
        </p>
        {missions.length > 0 ? (
          <div className="mt-4 grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
            <select
              value={missionId}
              onChange={(event) => setMissionId(event.target.value)}
              disabled={dispatching}
              className="min-h-11 rounded-xl border border-line bg-paper px-3 text-base text-ink"
            >
              {missions.map((mission) => (
                <option key={mission.id} value={mission.id}>
                  {mission.name} · {mission.city}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => void launchSpecialists()}
              disabled={dispatching || !missionId}
              className="min-h-11 rounded-full bg-copper px-5 text-sm font-medium text-paper disabled:cursor-not-allowed disabled:opacity-50"
            >
              {dispatching ? "OpenClaw travaille…" : "Lancer les 6 spécialistes"}
            </button>
          </div>
        ) : (
          <p className="mt-4 text-sm text-muted">
            Crée d'abord une mission et lance une recherche d'entreprises.
            <Link to="/mission/new" className="ml-1 text-ink underline underline-offset-4">Créer une mission</Link>
          </p>
        )}
        {dispatchMessage ? <p className="mt-3 text-sm text-ink">{dispatchMessage}</p> : null}
        {dispatching ? (
          <p className="mt-3 text-sm text-muted">Délégation en cours. Les rapports n'apparaîtront qu'après leur réception.</p>
        ) : null}
      </section>

      {armed === false ? (
        <p className="mt-6 text-sm text-ink">
          <Link to="/" className="underline underline-offset-4">Retour à l'accueil</Link>
          . La réception des rapports externes n'est pas activée. Le lancement OpenClaw ci-dessus enregistre ses rapports directement ; AGENCY_INTAKE_SECRET ne sert qu'aux agents externes.
        </p>
      ) : null}
      {armed === true ? (
        <p className="mt-6 text-sm text-muted">
          Réception externe activée via /api/agency/intake. Le lancement interne OpenClaw enregistre ses rapports par le canal sécurisé de SprintLead.
        </p>
      ) : null}
      {error ? <p className="mt-4 text-sm text-copper">{error}</p> : null}

      <section className="mt-10">
        <h2 className="font-display text-2xl text-ink">Rapports reçus</h2>
        {reports.length === 0 && !error ? (
          <p className="mt-4 text-sm text-muted">Aucun rapport reçu pour l'instant.</p>
        ) : (
          <ul className="mt-4 divide-y divide-line border-y border-line">
            {reports.map((report) => {
              const source = report.sources[0];
              let host = source?.url ?? "";
              try {
                host = source ? new URL(source.url).host : "";
              } catch {
                host = source?.url ?? "";
              }
              const agent = findAgencyAgent(report.agentId);
              return (
                <li key={report.id} className="py-4">
                  <p className="text-sm text-muted">
                    {agent?.name ?? report.agentId}{report.sourceAgentId ? ` · Bot OpenClaw : ${report.sourceAgentId}` : ""} · {agencyKindLabel(report.kind)}
                    {report.status === "hypothesis" ? <span className="text-copper"> · hypothèse</span> : ""}
                    {source ? ` · ${host} · ${formatWhen(source.checkedAt)}` : ""}
                  </p>
                  <h3 className="mt-1 text-xl text-ink">{report.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted">{report.summary}</p>
                  {report.company ? (
                    <p className="mt-2 text-sm text-ink">
                      {report.company.name}
                      {report.company.city ? ` · ${report.company.city}` : ""}
                      {report.company.siren ? ` · ${report.company.siren}` : ""}
                    </p>
                  ) : null}
                  {report.sources.length > 1 ? (
                    <ul className="mt-2 space-y-1">
                      {report.sources.map((item) => (
                        <li key={item.url} className="text-xs text-muted">
                          <a href={item.url} target="_blank" rel="noreferrer" className="underline underline-offset-4">
                            {item.url}
                          </a>
                          {item.note ? ` · ${item.note}` : ""}
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </main>
  );
}
