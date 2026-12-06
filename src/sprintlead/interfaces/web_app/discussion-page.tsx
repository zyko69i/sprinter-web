import { useEffect, useState } from "react";
import { Button } from "@/components/ui";
import { listDesk, sendDesk } from "@/sprintlead/api";

type Line = { id: string; speaker: string; body: string };

export function DiscussionPage() {
  const [lines, setLines] = useState<Line[]>([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    listDesk()
      .then((next) => {
        if (alive) setLines(next);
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
      setLines(await sendDesk({ data: { text } }));
      setText("");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Pas de réponse.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-16 md:px-10">
      <p className="text-[11px] tracking-[0.22em] text-muted uppercase">Agnès et NVIDIA</p>
      <h1 className="mt-4 font-display text-6xl leading-[0.9] text-ink md:text-7xl">La même table.</h1>
      <p className="mt-6 max-w-md text-sm leading-relaxed text-muted">
        L'une lit ce que l'autre vient de dire. Elles ne répètent pas.
      </p>
      <div className="mt-16 border-t border-line">
        {lines.map((line) => (
          <article key={line.id} className="border-b border-line py-8">
            <p className="text-[11px] tracking-[0.22em] text-muted uppercase">{line.speaker}</p>
            <p className="mt-3 max-w-xl font-display text-2xl leading-snug whitespace-pre-wrap text-ink">{line.body}</p>
          </article>
        ))}
      </div>
      <form onSubmit={(event) => void onSubmit(event)} className="mt-12 grid max-w-xl gap-8">
        <textarea
          value={text}
          onChange={(event) => setText(event.target.value)}
          rows={3}
          placeholder="Écrire"
          className="w-full resize-y border-0 border-b border-ink bg-transparent py-3 text-lg text-ink outline-none"
        />
        {error ? <p className="text-sm text-ink">{error}</p> : null}
        <Button type="submit" disabled={busy || text.trim().length === 0}>
          {busy ? "Elles lisent" : "Envoyer"}
        </Button>
      </form>
    </main>
  );
}
