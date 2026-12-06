import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { PageIntro } from "@/components/ui";
import { listAgencyReports } from "@/sprintlead/api";
import { agencyKindLabel, type AgencyReport } from "@/sprintlead/agency-report";
import { formatWhen } from "@/sprintlead/format";

export function ApportsPage() {
  const [armed, setArmed] = useState<boolean | null>(null);
  const [reports, setReports] = useState<AgencyReport[]>([]);
  const [error, setError] = useState("");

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
    <main className="mx-auto w-full max-w-3xl px-4 py-8 md:px-8 md:py-12">
      <PageIntro
        kicker="Bots"
        title="Ce qu'ils ont envoyé."
        lede="Le travail commence sur l'accueil. L'IA pose les questions, puis les ouvriers déposent leurs retours."
      />
      {armed === false ? (
        <p className="mt-6 text-sm text-ink">
          <Link to="/" className="underline underline-offset-4">
            Retour à l'accueil
          </Link>
          . C'est là que les questions et les vignettes se trouvent.
        </p>
      ) : null}
      {armed === true ? (
        <p className="mt-6 text-sm text-muted">
          La réception est ouverte. Les bots envoient un JSON sur le chemin /api/agency/intake, avec l'en-tête Authorization.
        </p>
      ) : null}
      {error ? <p className="mt-4 text-sm text-copper">{error}</p> : null}

      {reports.length === 0 && !error ? (
        <p className="mt-8 text-sm text-muted">Aucun apport pour l'instant.</p>
      ) : (
        <ul className="mt-8 divide-y divide-line border-y border-line">
          {reports.map((report) => {
            const source = report.sources[0];
            let host = source?.url ?? "";
            try {
              host = source ? new URL(source.url).host : "";
            } catch {
              host = source?.url ?? "";
            }
            return (
              <li key={report.id} className="py-4">
                <p className="text-sm text-muted">
                  {agencyKindLabel(report.kind)}
                  {report.status === "hypothesis" ? <span className="text-copper"> · hypothèse</span> : ""}
                  {source ? ` · ${host} · ${formatWhen(source.checkedAt)}` : ""}
                </p>
                <h2 className="mt-1 text-xl text-ink">{report.title}</h2>
                <p className="mt-2 text-sm leading-relaxed text-muted">{report.summary}</p>
                {report.company ? (
                  <p className="mt-2 text-sm text-ink">
                    {report.company.name}
                    {report.company.city ? ` · ${report.company.city}` : ""}
                    {report.company.siren ? ` · ${report.company.siren}` : ""}
                  </p>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}
