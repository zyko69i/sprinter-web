import { useEffect, useState } from "react";
import { Button } from "@/components/ui";
import { latestChantier, runChantier } from "@/sprintlead/api";
import type { ChantierBoard } from "@/sprintlead/chantier.server";

const FIELD =
  "min-h-11 w-full rounded-xl border border-line bg-paper px-3 text-base text-ink outline-none focus:border-ink";

export function Chantier() {
  const [board, setBoard] = useState<ChantierBoard | null>(null);
  const [trade, setTrade] = useState("");
  const [city, setCity] = useState("");
  const [offer, setOffer] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [fresh, setFresh] = useState(false);

  useEffect(() => {
    let alive = true;
    latestChantier()
      .then((next) => {
        if (alive) setBoard(next);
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
      setFresh(false);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Le chantier n'a pas abouti.");
    } finally {
      setBusy(false);
    }
  }

  const report = board?.returns.find((item) => item.author === "nexus");
  const brains = board?.returns.filter((item) => item.author === "agnes" || item.author === "nvidia") ?? [];
  const hands = board?.returns.filter((item) => item.author === "adresse" || item.author === "registre" || item.author === "annonces") ?? [];

  return (
    <section className="mt-16 border-t border-line pt-12">
      <p className="text-xs font-medium tracking-[0.18em] text-muted uppercase">Chantier</p>
      <h2 className="mt-3 font-display text-4xl text-ink">La demande, puis le rapport.</h2>
      <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted">
        Agnès et NVIDIA composent. Nexus conduit. Les ouvriers ne lisent que des sources officielles.
      </p>

      {fresh || !board ? (
        <form onSubmit={(event) => void onSubmit(event)} className="mt-8 grid max-w-xl gap-4">
          <label className="grid gap-2 text-sm">
            <span className="text-ink">Métier</span>
            <input value={trade} onChange={(event) => setTrade(event.target.value)} className={FIELD} />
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
          <Button type="submit" disabled={busy}>
            {busy ? "Les ouvriers cherchent…" : "Confier le chantier"}
          </Button>
        </form>
      ) : (
        <div className="mt-10">
          <p className="text-xs font-medium tracking-[0.18em] text-copper uppercase">Nexus</p>
          <h3 className="mt-2 font-display text-3xl text-ink">
            {board.trade} à {board.city}
          </h3>
          <p className="mt-4 max-w-2xl text-base leading-relaxed whitespace-pre-wrap text-ink">{report?.body}</p>
          <div className="mt-10 grid gap-8 md:grid-cols-2">
            {brains.map((item) => (
              <article key={item.author}>
                <p className="text-xs font-medium tracking-[0.18em] text-muted uppercase">{item.title}</p>
                <p className="mt-3 text-sm leading-relaxed whitespace-pre-wrap text-ink">{item.body}</p>
              </article>
            ))}
          </div>
          <div className="mt-12 divide-y divide-line border-y border-line">
            {hands.map((item) => (
              <article key={item.author} className="py-5">
                <p className="text-ink">{item.title}</p>
                <p className="mt-2 text-sm leading-relaxed whitespace-pre-wrap text-muted">{item.body}</p>
                {item.source ? (
                  <a href={item.source} className="mt-2 inline-block text-sm text-ink underline underline-offset-4">
                    Source officielle
                  </a>
                ) : null}
              </article>
            ))}
          </div>
          <button
            type="button"
            className="mt-6 text-sm text-ink underline underline-offset-4"
            onClick={() => setFresh(true)}
          >
            Nouvelle demande
          </button>
        </div>
      )}
    </section>
  );
}
