import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Button, PageIntro } from "@/components/ui";
import { PLAYBOOKS, suggestPlaybookId } from "@/sprintlead/catalog";
import { useSprint } from "@/sprintlead/sprint-context";
import type { RadarFrequency } from "@/sprintlead/types";

export function MissionForm() {
  const { create, busy } = useSprint();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [target, setTarget] = useState("plombier");
  const [city, setCity] = useState("Lyon");
  const [offer, setOffer] = useState(
    "Un site clair et une prise de rendez-vous pour les demandes qui arrivent hors horaires.",
  );
  const [playbookId, setPlaybookId] = useState("plomberie");
  const [frequency, setFrequency] = useState<RadarFrequency>("weekly");
  const [error, setError] = useState("");

  function onTarget(value: string) {
    setTarget(value);
    setPlaybookId(suggestPlaybookId(value));
  }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!name.trim() || !target.trim() || !city.trim() || !offer.trim()) {
      setError("Indiquez un nom, un métier, une ville et votre offre.");
      return;
    }
    setError("");
    try {
      await create({
        name: name.trim(),
        target: target.trim(),
        city: city.trim(),
        offer: offer.trim(),
        playbookId,
        frequency,
      });
      void navigate({ to: "/companies" });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "L'extraction a échoué.");
    }
  }

  const running = busy === "extraction";

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-6 md:px-8 md:py-10">
      <PageIntro
        kicker="Nouvelle mission"
        title="Qui cherchez-vous ?"
        lede="Un métier et une ville. Le registre public renvoie jusqu'à cent SIRET. Le site n'est lu qu'après votre choix. Rien n'est envoyé."
      />
      <form onSubmit={(event) => void onSubmit(event)} className="mt-8 grid gap-5 rounded-2xl border border-line bg-surface p-4 md:p-6">
        <Field label="Nom de la mission" value={name} onChange={setName} placeholder="Plombiers Lyon — prise de rendez-vous" />
        <div className="grid gap-5 md:grid-cols-2">
          <Field label="Cible" value={target} onChange={onTarget} placeholder="plombier, restaurant, comptable…" />
          <Field label="Ville" value={city} onChange={setCity} placeholder="Lyon" />
        </div>
        <label className="grid gap-2 text-sm">
          <span className="font-medium text-ink">Offre</span>
          <textarea
            value={offer}
            onChange={(event) => setOffer(event.target.value)}
            rows={4}
            className="min-h-28 rounded-xl border border-line bg-paper px-3 py-3 text-base text-ink outline-none focus:border-ink"
          />
        </label>
        <div className="grid gap-5 md:grid-cols-2">
          <label className="grid gap-2 text-sm">
            <span className="font-medium text-ink">Activité</span>
            <select
              value={playbookId}
              onChange={(event) => setPlaybookId(event.target.value)}
              className="min-h-11 rounded-xl border border-line bg-paper px-3 text-base text-ink"
            >
              {PLAYBOOKS.map((playbook) => (
                <option key={playbook.id} value={playbook.id}>
                  {playbook.name}
                </option>
              ))}
            </select>
          </label>
          <label className="grid gap-2 text-sm">
            <span className="font-medium text-ink">Relire</span>
            <select
              value={frequency}
              onChange={(event) => setFrequency(event.target.value as RadarFrequency)}
              className="min-h-11 rounded-xl border border-line bg-paper px-3 text-base text-ink"
            >
              <option value="weekly">Chaque semaine</option>
              <option value="daily">Chaque jour</option>
            </select>
          </label>
        </div>
        <p className="text-sm leading-relaxed text-muted">
          {PLAYBOOKS.find((playbook) => playbook.id === playbookId)?.thesis}
        </p>
        {error ? <p className="text-sm text-copper">{error}</p> : null}
        {running ? (
          <p className="text-sm text-ink">Lecture du registre, des cartes et des sites trouvés…</p>
        ) : null}
        <div className="flex flex-wrap gap-3">
          <Button type="submit" disabled={running}>
            {running ? "Recherche…" : "Chercher les entreprises"}
          </Button>
          <p className="self-center text-sm text-muted">Ensuite, vous verrez la liste.</p>
        </div>
      </form>
    </main>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
}) {
  return (
    <label className="grid gap-2 text-sm">
      <span className="font-medium text-ink">{label}</span>
      <input
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
        className="min-h-11 rounded-xl border border-line bg-paper px-3 text-base text-ink outline-none focus:border-ink"
      />
    </label>
  );
}
