import { useEffect, useState } from "react";
import { Button } from "@/components/ui";
import { latestChantier, phraseQuestion, runChantier } from "@/sprintlead/api";
import { PLAYBOOKS } from "@/sprintlead/catalog";
import type { ChantierBoard } from "@/sprintlead/chantier.server";

const FIELD =
  "w-full border-0 border-b border-ink bg-transparent py-3 text-lg text-ink outline-none placeholder:text-muted";

type Step = "offer" | "trade" | "city" | "done";
type Line = { role: "ai" | "user"; body: string };

function Lines({ body }: { body: string }) {
  const rows = body.split("\n").map((line) => line.trim()).filter(Boolean);
  return (
    <ul className="mt-6 border-t border-line">
      {rows.map((line) => (
        <li key={line} className="border-b border-line py-5 text-sm leading-relaxed tracking-wide text-ink">
          {line}
        </li>
      ))}
    </ul>
  );
}

export function Chantier() {
  const [board, setBoard] = useState<ChantierBoard | null>(null);
  const [step, setStep] = useState<Step>("offer");
  const [lines, setLines] = useState<Line[]>([]);
  const [offer, setOffer] = useState("");
  const [trade, setTrade] = useState(PLAYBOOKS[0]?.name ?? "");
  const [city, setCity] = useState("");
  const [draft, setDraft] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    phraseQuestion({ data: { step: "offer", known: "" } })
      .then((question) => {
        if (alive) setLines([{ role: "ai", body: question }]);
      })
      .catch(() => {
        if (alive) setLines([{ role: "ai", body: "Qu'est-ce que vous vendez ?" }]);
      });
    latestChantier()
      .then((next) => {
        if (alive) setBoard(next);
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, []);

  async function ask(next: "trade" | "city", known: string) {
    const question = await phraseQuestion({ data: { step: next, known } }).catch(() =>
      next === "trade" ? "Pour quel métier ? Un seul, dans la liste." : "Dans quelle ville ?",
    );
    setLines((prev) => [...prev, { role: "ai", body: question }]);
    setStep(next);
  }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    if (step === "offer") {
      const value = draft.trim();
      if (value.length < 2) return;
      setOffer(value);
      setDraft("");
      setLines((prev) => [...prev, { role: "user", body: value }]);
      setBusy(true);
      try {
        await ask("trade", value);
      } finally {
        setBusy(false);
      }
      return;
    }
    if (step === "trade") {
      setLines((prev) => [...prev, { role: "user", body: trade }]);
      setBusy(true);
      try {
        await ask("city", `${offer}. Métier : ${trade}.`);
      } finally {
        setBusy(false);
      }
      return;
    }
    if (step === "city") {
      const value = city.trim();
      if (value.length < 2) return;
      setLines((prev) => [...prev, { role: "user", body: value }]);
      setBusy(true);
      try {
        setLines((prev) => [
          ...prev,
          {
            role: "ai",
            body: "C'est noté. Les ouvriers partent sur les sources officielles. Ils ne gardent que les entreprises sans site public.",
          },
        ]);
        setBoard(await runChantier({ data: { trade, city: value, offer } }));
        setStep("done");
      } catch (reason) {
        setError(reason instanceof Error ? reason.message : "Le chantier n'a pas abouti.");
      } finally {
        setBusy(false);
      }
    }
  }

  function back() {
    if (step === "trade") {
      setStep("offer");
      setDraft(offer);
      setLines((prev) => prev.slice(0, 1));
    } else if (step === "city") {
      setStep("trade");
      setLines((prev) => prev.slice(0, -2));
    } else if (step === "done") {
      setStep("city");
      setBoard(null);
      setLines((prev) => prev.slice(0, -2));
    }
  }

  const nexus = board?.returns.find((item) => item.author === "nexus");
  const cards = board?.returns.filter((item) => item.author !== "nexus") ?? [];

  const last = [...lines].reverse().find((line) => line.role === "ai")?.body ?? "";
  const question = step === "done" ? "Le rapport." : last;
  const known = [offer, step === "city" || step === "done" ? trade : ""].filter(Boolean).join("  ·  ");

  return (
    <section>
      {step !== "offer" ? (
        <button type="button" onClick={back} className="text-[11px] tracking-[0.22em] text-ink uppercase">
          Retour
        </button>
      ) : (
        <p className="text-[11px] tracking-[0.22em] text-muted uppercase">01</p>
      )}
      {known ? <p className="mt-8 text-[11px] tracking-[0.18em] text-muted uppercase">{known}</p> : null}
      <h2 className="mt-4 max-w-3xl font-display text-5xl leading-[0.95] text-ink md:text-7xl">{question}</h2>
      {step !== "done" ? (
        <form onSubmit={(event) => void onSubmit(event)} className="mt-12 grid max-w-xl gap-8">
          {step === "trade" ? (
            <select value={trade} onChange={(event) => setTrade(event.target.value)} className={FIELD}>
              {PLAYBOOKS.map((item) => (
                <option key={item.id} value={item.name}>
                  {item.name}
                </option>
              ))}
            </select>
          ) : (
            <input
              value={step === "city" ? city : draft}
              onChange={(event) => (step === "city" ? setCity(event.target.value) : setDraft(event.target.value))}
              className={FIELD}
            />
          )}
          {error ? <p className="text-sm text-ink">{error}</p> : null}
          <Button type="submit" disabled={busy}>
            {busy ? "Un instant" : step === "city" ? "Lancer" : "Continuer"}
          </Button>
        </form>
      ) : null}
      {nexus ? (
        <div className="mt-24">
          <p className="text-[11px] tracking-[0.22em] text-muted uppercase">Nexus</p>
          <p className="mt-6 max-w-2xl font-display text-3xl leading-snug whitespace-pre-wrap text-ink md:text-4xl">
            {nexus.body}
          </p>
          {cards.map((item) => (
            <section key={item.author} className="mt-16">
              <div className="flex items-baseline justify-between gap-4">
                <h3 className="font-display text-3xl text-ink">{item.title}</h3>
                {item.source ? (
                  <a href={item.source} className="text-[11px] tracking-[0.18em] text-muted uppercase">
                    Source
                  </a>
                ) : null}
              </div>
              <Lines body={item.body} />
            </section>
          ))}
        </div>
      ) : null}
    </section>
  );
}
