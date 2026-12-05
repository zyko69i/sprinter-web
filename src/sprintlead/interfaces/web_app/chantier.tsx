import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui";
import { latestChantier, runChantier } from "@/sprintlead/api";
import { PLAYBOOKS } from "@/sprintlead/catalog";
import type { ChantierBoard, ChantierReturn } from "@/sprintlead/chantier.server";

const FIELD =
  "min-h-11 w-full rounded-xl border border-line bg-paper px-3 text-base text-ink outline-none focus:border-ink";

function Card({ item, wide }: { item: ChantierReturn; wide?: boolean }) {
  return (
    <article className={`rounded-2xl border border-line bg-surface p-5 ${wide ? "md:col-span-2" : ""}`}>
      <p className="text-xs font-medium tracking-[0.16em] text-muted uppercase">{item.title}</p>
      <p className="mt-3 text-sm leading-relaxed whitespace-pre-wrap text-ink">{item.body}</p>
      {item.source ? (
        <a href={item.source} className="mt-3 inline-block text-sm text-ink underline underline-offset-4">
          Source
        </a>
      ) : null}
    </article>
  );
}

export function Chantier() {
  const [board, setBoard] = useState<ChantierBoard | null>(null);
  const [trade, setTrade] = useState(PLAYBOOKS[0]?.name ?? "");
  const [city, setCity] = useState("");
  const [offer, setOffer] = useState("Un site web");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(true);

  useEffect(() => {
    let alive = true;
    latestChantier()
      .then((next) => {
        if (!alive) return;
        setBoard(next);
        if (next) setOpen(false);
      })
      .catch((reason: unknown) => {
        if (alive) setError(reason instanceof Error ? reason.message : "Lecture impossible.");
      });
    return () => {
      alive = false;
    };
  }, []);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      setBoard(await runChantier({ data: { trade, city, offer } }));
      setOpen(false);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Le chantier n'a pas abouti.");
    } finally {
      setBusy(false);
    }
  }

  const nexus = board?.returns.find((item) => item.author === "nexus");
  const cards = board?.returns.filter((item) => item.author !== "nexus") ?? [];

  return (
    <section className="mt-16 border-t border-line pt-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium tracking-[0.18em] text-muted uppercase">Tableau</p>
          <h2 className="mt-3 font-display text-4xl text-ink">Le chantier.</h2>
        </div>
        <Link to="/discussion" className="text-sm text-ink underline underline-offset-4">
          Parler à Agnès ou NVIDIA
        </Link>
      </div>

      {open ? (
        <form onSubmit={(event) => void onSubmit(event)} className="mt-8 grid max-w-xl gap-4">
          <label className="grid gap-2 text-sm">
            <span className="text-ink">Métier</span>
            <select value={trade} onChange={(event) => setTrade(event.target.value)} className={FIELD}>
              {PLAYBOOKS.map((item) => (
                <option key={item.id} value={item.name}>
                  {item.name}
                </option>
              ))}
            </select>
          </label>
          <label className="grid gap-2 text-sm">
            <span className="text-ink">Ville</span>
            <input value={city} onChange={(event) => setCity(event.target.value)} className={FIELD} />
          </label>
          <label className="grid gap-2 text-sm">
            <span className="text-ink">Ce que vous vendez</span>
            <input value={offer} onChange={(event) => setOffer(event.target.value)} className={FIELD} />
          </label>
          {error ? <p className="text-sm text-copper">{error}</p> : null}
          <Button type="submit" disabled={busy || city.trim().length < 2}>
            {busy ? "Croisement…" : "Commencer"}
          </Button>
        </form>
      ) : (
        <button type="button" className="mt-6 text-sm text-ink underline underline-offset-4" onClick={() => setOpen(true)}>
          Commencer
        </button>
      )}

      {board && nexus ? (
        <div className="mt-8 grid gap-4 md:grid-cols-2">
          <Card item={{ ...nexus, title: "Nexus — résumé" }} wide />
          {cards.map((item) => (
            <Card key={item.author} item={item} />
          ))}
        </div>
      ) : null}
    </section>
  );
}
