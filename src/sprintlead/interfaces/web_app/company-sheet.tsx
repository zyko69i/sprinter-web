import { Link } from "@tanstack/react-router";
import { PageIntro, Panel, ScoreValue } from "@/components/ui";
import { sourceLabel } from "@/sprintlead/format";
import { twinVerdict } from "@/sprintlead/engines/twin.engine";
import { useSprintStore } from "@/sprintlead/store";

export function CompanySheet({ id }: { id: string }) {
  const opportunity = useSprintStore((state) => {
    for (const run of Object.values(state.runs)) {
      const found = run.opportunities.find((item) => item.company.id === id);
      if (found) return found;
    }
    return undefined;
  });

  if (!opportunity) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-10">
        <PageIntro kicker="Fiche" title="Entreprise introuvable." />
        <Link to="/companies" className="mt-4 inline-flex min-h-11 items-center text-copper">
          Retour aux opportunités
        </Link>
      </main>
    );
  }

  const company = opportunity.company;

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-6 md:px-8 md:py-10">
      <PageIntro
        kicker={`${company.city} · SIREN ${company.siren}`}
        title={company.name}
        lede={`${company.legalForm}, ${company.naf} ${company.nafLabel}. ${company.employees} salariés. Créée en ${company.createdYear}.`}
        action={<ScoreValue value={opportunity.score} size="lg" />}
      />

      <div className="mt-6 grid gap-3 md:grid-cols-3">
        <Fact label="Adresse" value={company.address} />
        <Fact label="Téléphone" value={company.phone} />
        <Fact label="Avis" value={`${company.rating.toFixed(1)} · ${company.reviewCount} avis · +${company.reviewDelta30d} / 30 j`} />
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)]">
        <section>
          <h2 className="font-display text-3xl text-ink">Signaux</h2>
          <p className="mt-1 text-sm text-muted">Chaque signal a sa source et sa confiance. Ce n'est pas le score global.</p>
          <ul className="mt-4 grid gap-3">
            {opportunity.signals.length === 0 ? (
              <li className="text-sm text-muted">Aucun signal de besoin. Le métier correspond, le trou digital non.</li>
            ) : (
              opportunity.signals.map((signal) => (
                <li key={signal.id} className="rounded-2xl border border-line bg-surface p-4">
                  <div className="flex items-baseline justify-between gap-3">
                    <h3 className="text-lg text-ink">{signal.label}</h3>
                    <span className="text-sm text-copper tabular-nums">{Math.round(signal.confidence * 100)} %</span>
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-muted">{signal.detail}</p>
                  <p className="mt-2 text-xs tracking-widest text-muted uppercase">{sourceLabel(signal.source)}</p>
                </li>
              ))
            )}
          </ul>
        </section>
        <aside className="grid gap-3 self-start">
          <Panel className="p-4">
            <p className="text-xs tracking-widest text-muted uppercase">Lecture Twin</p>
            <p className="mt-2 font-display text-2xl text-ink">{twinVerdict(opportunity.twin)}</p>
            <p className="mt-2 text-sm text-muted">
              Twin {opportunity.twin.match} · secteur seul {opportunity.twin.sectorOnly}. Profil : {opportunity.twin.icpName}.
            </p>
          </Panel>
          <Panel className="p-4">
            <p className="text-xs tracking-widest text-muted uppercase">Décomposition du score</p>
            <ul className="mt-3 grid gap-2">
              {opportunity.breakdown.map((line) => (
                <li key={line.label} className="flex justify-between gap-3 text-sm">
                  <span className="text-ink">{line.label}</span>
                  <span className="tabular-nums text-muted">+{line.points}</span>
                </li>
              ))}
            </ul>
          </Panel>
          <Link
            to="/approaches"
            className="inline-flex min-h-11 items-center justify-center rounded-full bg-ink px-4 text-sm font-medium text-paper"
          >
            Préparer l'approche
          </Link>
        </aside>
      </div>
    </main>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <Panel className="p-4">
      <p className="text-xs tracking-widest text-muted uppercase">{label}</p>
      <p className="mt-2 text-sm leading-relaxed text-ink">{value}</p>
    </Panel>
  );
}
