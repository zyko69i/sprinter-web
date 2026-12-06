import { useEffect, useState } from "react";
import { Button } from "@/components/ui";
import { latestChantier, phraseQuestion, runChantier } from "@/sprintlead/api";
import { PLAYBOOKS } from "@/sprintlead/catalog";
import type { ChantierBoard, ChantierReturn } from "@/sprintlead/chantier.server";

const FIELD =
  "min-h-11 w-full rounded-xl border border-line bg-paper px-3 text-base text-ink outline-none focus:border-ink";

type Step = "offer" | "trade" | "city" | "done";
type Line = { role: "ai" | "user"; body: string };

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
            body: "C'est noté. Les ouvriers croisent les entreprises avec OpenStreetMap et séparent les fiches sans site renseigné des sites qui restent non vérifiés.",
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
  const cards =
    board?.returns.filter((item) => {
      if (item.author === "nexus") return false;
      const body = item.body.trim();
      return body !== "Pas connectée." && body !== "Pas connecté." && !body.includes("n'était pas connect");
    }) ?? [];
  const nexusBody = nexus?.body
    .split("\n\n")
    .filter((part) => !part.includes("n'était pas connect") && !part.includes("Pas connect"))
    .join("\n\n");

  return (
    <section>
      <p className="text-xs font-medium tracking-[0.18em] text-muted uppercase">Pour commencer</p>
      <h2 className="mt-3 font-display text-4xl text-ink">L'IA pose les questions.</h2>
      <div className="mt-6 flex flex-col gap-3">
        {step !== "offer" ? (
          <button type="button" onClick={back} className="self-start text-sm text-ink underline underline-offset-4">
            Retour
          </button>
        ) : null}
        {lines.map((line, index) => (
          <p
            key={`${line.role}-${index}`}
            className={`max-w-[90%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
              line.role === "user" ? "ml-auto bg-ink text-paper" : "bg-surface text-ink"
            }`}
          >
            {line.body}
          </p>
        ))}
      </div>
      {step !== "done" ? (
        <form onSubmit={(event) => void onSubmit(event)} className="mt-4 grid max-w-xl gap-3">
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
          {error ? <p className="text-sm text-copper">{error}</p> : null}
          <Button type="submit" disabled={busy}>
            {busy ? "Un instant…" : step === "city" ? "Lancer les ouvriers" : "Répondre"}
          </Button>
        </form>
      ) : (
        <button
          type="button"
          className="mt-4 text-sm text-ink underline underline-offset-4"
          onClick={() => {
            setStep("offer");
            setBoard(null);
            setLines([{ role: "ai", body: "Qu'est-ce que vous vendez ?" }]);
          }}
        >
          Recommencer
        </button>
      )}
      {nexus ? (
        <div className="mt-8 grid gap-4 md:grid-cols-2">
          <Card item={{ ...nexus, title: "Nexus — résumé", body: nexusBody || nexus.body }} wide />
          {cards.map((item) => (
            <Card key={item.author} item={item} />
          ))}
        </div>
      ) : null}
    </section>
  );
}
