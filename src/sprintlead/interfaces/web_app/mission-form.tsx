import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Button, PageIntro } from "@/components/ui";
import { PLAYBOOKS, suggestPlaybookId } from "@/sprintlead/catalog";
import { useSprintStore } from "@/sprintlead/store";
import type { RadarFrequency } from "@/sprintlead/types";

export function MissionForm() {
  const createMission = useSprintStore((state) => state.createMission);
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

  function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!name.trim() || !target.trim() || !city.trim() || !offer.trim()) {
      setError("Nom, cible, ville et offre sont nécessaires. Ce contexte sert à toute la chaîne.");
      return;
    }
    createMission({
      name: name.trim(),
      target: target.trim(),
      city: city.trim(),
      offer: offer.trim(),
      playbookId,
      frequency,
    });
    void navigate({ to: "/console" });
  }

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-6 md:px-8 md:py-10">
      <PageIntro
        kicker="Étape 1"
        title="Définir la mission."
        lede="La cible et l'offre ne restent pas dans ce formulaire. Elles conditionnent l'extraction, le playbook, le Twin et les brouillons."
      />
      <form onSubmit={onSubmit} className="mt-8 grid gap-5 rounded-2xl border border-line bg-surface p-4 md:p-6">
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
            <span className="font-medium text-ink">Playbook sectoriel</span>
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
            <span className="font-medium text-ink">Fréquence radar</span>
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
        <div className="flex flex-wrap gap-3">
          <Button type="submit">Lancer l'agent</Button>
          <p className="self-center text-sm text-muted">Aucun envoi. La console montre la chaîne.</p>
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
