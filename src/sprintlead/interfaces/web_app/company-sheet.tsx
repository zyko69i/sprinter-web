import { Link } from "@tanstack/react-router";
import { twinVerdict } from "@/sprintlead/engines/twin.engine";
import { displayPhone, displaySite, sourceLabel } from "@/sprintlead/format";
import { useWorkspace } from "@/sprintlead/sprint-context";

export function CompanySheet({ id }: { id: string }) {
  const { runs, activeMissionId } = useWorkspace();
  const activeRun = activeMissionId ? runs[activeMissionId] : undefined;
  const opportunity =
    activeRun?.opportunities.find((item) => item.company.id === id) ??
    Object.values(runs).flatMap((run) => run.opportunities).find((item) => item.company.id === id);

  if (!opportunity) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-10">
        <p className="text-sm text-muted">Fiche</p>
        <h1 className="mt-2 font-display text-4xl text-ink">Entreprise introuvable.</h1>
        <p className="mt-3 text-muted">Elle n'est pas dans les missions enregistrées.</p>
        <Link
          to="/companies"
          className="mt-6 inline-flex min-h-11 items-center justify-center rounded-full bg-copper px-4 text-sm font-medium text-paper"
        >
          Retour aux entreprises
        </Link>
      </main>
    );
  }

  const company = opportunity.company;
  const priority = opportunity.score >= 70;

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8 md:px-8 md:py-12">
      <p className="text-sm text-muted">
        {company.city}
        {priority ? <span className="text-copper"> · prioritaire</span> : null}
      </p>
      <div className="mt-2 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <h1 className="font-display text-4xl leading-tight text-ink md:text-5xl">{company.name}</h1>
        <Link
          to="/approaches"
          className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-full bg-copper px-4 text-sm font-medium text-paper"
        >
          Préparer le message
        </Link>
      </div>
      <p className="mt-4 max-w-xl text-base leading-relaxed text-ink">{twinVerdict(opportunity.twin)}</p>
      <p className="mt-2 text-sm text-muted">
        {company.trade}. {company.employees}. Créée en {company.createdYear || "date inconnue"}.
      </p>
      {!company.registryActive ? (
        <p className="mt-3 text-sm text-copper">Cette entreprise n'est plus active au registre. Ne la contactez pas.</p>
      ) : null}

      <dl className="mt-8 grid gap-5 border-y border-line py-5 sm:grid-cols-3">
        <Fact label="Adresse" value={company.address} />
        <Fact label="Téléphone" value={displayPhone(company.phone)} />
        <Fact
          label="Site"
          value={
            company.website
              ? displaySite(company.website)
              : company.osmMatched
                ? "Aucun site renseigné sur la fiche OpenStreetMap correspondante"
                : "Site non vérifié"
          }
        />
      </dl>
      {company.website ? (
        <p className="mt-3 text-sm">
          <a className="text-ink underline underline-offset-4" href={company.website} target="_blank" rel="noreferrer">
            Ouvrir le site
          </a>
        </p>
      ) : null}

      <section className="mt-10">
        <h2 className="font-display text-3xl text-ink">Ce qui a été lu</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Uniquement des faits trouvés. Rien n'est inventé.
        </p>
        <ul className="mt-4 divide-y divide-line border-y border-line">
          {opportunity.signals.length === 0 ? (
            <li className="py-4 text-sm text-muted">Aucun indice de besoin sur les faits lus.</li>
          ) : (
            opportunity.signals.map((signal) => (
              <li key={signal.id} className="py-4">
                <h3 className="text-lg text-ink">{signal.label}</h3>
                <p className="mt-1 text-sm leading-relaxed text-muted">{signal.detail}</p>
                <p className="mt-2 text-sm text-muted">
                  {sourceLabel(signal.source)}
                  {signal.confidence < 0.5 ? <span className="text-copper"> · peu sûr</span> : null}
                </p>
              </li>
            ))
          )}
        </ul>
      </section>

      <details className="mt-8">
        <summary className="cursor-pointer text-sm text-ink underline decoration-line underline-offset-4">
          Voir le détail du classement
        </summary>
        <ul className="mt-4 grid gap-2">
          {opportunity.breakdown.map((line) => (
            <li key={line.label} className="flex justify-between gap-3 text-sm">
              <span className="text-ink">{line.label}</span>
              <span className="tabular-nums text-muted">{line.points}</span>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-sm text-muted">Profil visé : {opportunity.twin.icpName}.</p>
        <Link to="/twin" className="mt-2 inline-flex min-h-11 items-center text-sm text-ink underline underline-offset-4">
          Comparer au profil idéal
        </Link>
      </details>

      {company.openingHours ? (
        <p className="mt-6 text-sm text-muted">Horaires indiqués : {company.openingHours}</p>
      ) : null}
    </main>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="mt-1 text-sm leading-relaxed text-ink">{value}</dd>
    </div>
  );
}
