import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Button, PageIntro } from "@/components/ui";
import { listAgencyReports } from "@/sprintlead/api";
import { AGENCY_AGENTS, findAgencyAgent, reportsForAgent } from "@/sprintlead/agency-agents";
import { agencyKindLabel, type AgencyReport } from "@/sprintlead/agency-report";
import { formatWhen } from "@/sprintlead/format";

export function ApportsPage() {
  const [armed, setArmed] = useState<boolean | null>(null);
  const [reports, setReports] = useState<AgencyReport[]>([]);
  const [error, setError] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  async function refreshReports() {
    setRefreshing(true);
    setError("");
    try {
      const result = await listAgencyReports();
      setArmed(result.armed);
      setReports(result.reports);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Actualisation impossible.");
    } finally {
      setRefreshing(false);
    }
  }

  useEffect(() => {
    let alive = true;
    listAgencyReports()
      .then((result) => {
        if (!alive) return;
        setArmed(result.armed);
        setReports(result.reports);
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
        lede="Les rôles spécialisés sont présentés ici. OpenClaw peut être connecté séparément et les agents externes peuvent déposer leurs rapports ; SprintLead ne les crée ni ne les lance automatiquement. Un agent n'est considéré comme ayant contribué qu'après réception d'un rapport."
        action={<Button onClick={() => void refreshReports()} disabled={refreshing}>{refreshing ? "Actualisation…" : "Actualiser"}</Button>}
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

      {armed === false ? (
        <p className="mt-6 text-sm text-ink">
          <Link to="/" className="underline underline-offset-4">Retour à l'accueil</Link>
          . La réception des rapports externes n'est pas activée : configurez AGENCY_INTAKE_SECRET sur l'hébergement.
        </p>
      ) : null}
      {armed === true ? (
        <p className="mt-6 text-sm text-muted">
          Réception activée. Les agents déposent leurs rapports sur /api/agency/intake avec l'en-tête Authorization: Bearer.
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
                    {agent?.name ?? report.agentId} · {agencyKindLabel(report.kind)}
                    {report.status === "hypothesis" ? <span className="text-copper"> · hypothèse</span> : " · vérifié"}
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
                  {report.sources.length > 0 ? (
                    <ul className="mt-2 space-y-1">
                      {report.sources.map((item) => (
                        <li key={`${item.url}-${item.checkedAt}`} className="text-xs text-muted">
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
