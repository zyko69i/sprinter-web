import { Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Button, PageIntro } from "@/components/ui";
import { NO_OPPORTUNITIES } from "@/sprintlead/empty";
import { useSprint, useWorkspace } from "@/sprintlead/sprint-context";

export function CompaniesPage() {
  const { prepare, busy, error } = useSprint();
  const navigate = useNavigate();
  const { missions, runs, activeMissionId } = useWorkspace();
  const mission = missions.find((item) => item.id === activeMissionId);
  const opportunities = (activeMissionId && runs[activeMissionId]?.opportunities) || NO_OPPORTUNITIES;
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState<string[]>([]);
  const [localError, setLocalError] = useState("");

  useEffect(() => {
    setPicked([]);
    setQuery("");
    setLocalError("");
  }, [activeMissionId]);

  const filtered = opportunities.filter((item) => {
    const haystack = `${item.company.name} ${item.company.siret} ${item.company.city}`.toLowerCase();
    return haystack.includes(query.trim().toLowerCase());
  });
  const hasList = opportunities.length > 0;
  const running = busy === "sale";

  function toggle(id: string) {
    setPicked((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));
  }

  async function onPrepare() {
    if (!mission) return;
    if (picked.length === 0) {
      setLocalError("Cochez les entreprises à traiter.");
      return;
    }
    if (picked.length > 8) {
      setLocalError("Huit entreprises au plus. La lecture des sites est faite une par une.");
      return;
    }
    setLocalError("");
    try {
      await prepare(mission.id, picked);
      void navigate({ to: "/approaches" });
    } catch {
      // The shared error state displays the reason; stay on the selection page.
    }
  }

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8 md:px-8 md:py-12">
      <PageIntro
        kicker="Entreprises"
        title={mission ? `${opportunities.length} au registre` : "Aucune recherche en cours."}
        lede={
          mission
            ? "Chaque ligne a un SIRET. Cochez celles que vous voulez, puis préparez la vente. Le site public et la carte ne sont lus qu'à ce moment-là."
            : "Lancez une recherche pour croiser le registre."
        }
        action={
          hasList ? (
            <Button onClick={() => void onPrepare()} disabled={running || picked.length === 0}>
              {running ? "Lecture des sites…" : "Préparer la vente"}
            </Button>
          ) : (
            <Link
              to="/mission/new"
              className="inline-flex min-h-11 items-center justify-center rounded-full bg-copper px-4 text-sm font-medium text-paper"
            >
              Chercher
            </Link>
          )
        }
      />
      {localError || error ? <p className="mt-4 text-sm text-copper">{localError || error}</p> : null}
      {running ? <p className="mt-3 text-sm text-ink">Lecture du lieu et du site pour votre sélection. Comptez quelques secondes par entreprise.</p> : null}

      {hasList ? (
        <label className="mt-8 block">
          <span className="sr-only">Filtrer</span>
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Filtrer par nom ou SIRET"
            className="min-h-11 w-full rounded-xl border border-line bg-surface px-3 text-base text-ink outline-none focus:border-ink"
          />
        </label>
      ) : null}

      {filtered.length === 0 ? (
        <p className="mt-8 text-muted">Aucune entreprise dans ce périmètre.</p>
      ) : (
        <ul className="mt-4 divide-y divide-line border-y border-line">
          {filtered.map((item) => {
            const checked = picked.includes(item.company.id);
            const query = encodeURIComponent(`${item.company.name} ${item.company.address} ${item.company.city}`);
            return (
              <li key={item.company.id} className="flex items-start gap-3 py-4">
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => toggle(item.company.id)}
                  aria-label={`Choisir ${item.company.name}`}
                  className="mt-1 size-5 accent-ink"
                />
                <div className="min-w-0 flex-1">
                  <Link to="/companies/$id" params={{ id: item.company.id }} className="text-lg text-ink">
                    {item.company.name}
                  </Link>
                  <p className="mt-1 text-sm text-muted">
                    SIRET {item.company.siret} · {item.company.city}
                    {item.sale?.websiteFound
                      ? " · site trouvé"
                      : item.sale
                        ? item.company.osmMatched
                          ? " · aucun site renseigné sur la fiche OSM"
                          : " · site non vérifié"
                        : ""}
                  </p>
                </div>
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${query}`}
                  target="_blank"
                  rel="noreferrer"
                  className="shrink-0 pt-1 text-sm text-ink underline underline-offset-4"
                >
                  Carte
                </a>
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}
