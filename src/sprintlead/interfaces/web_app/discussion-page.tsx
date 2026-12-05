import { useEffect, useState } from "react";
import { Button } from "@/components/ui";
import { listChat, sendChat } from "@/sprintlead/api";

type Line = { id: string; role: "user" | "assistant"; body: string };
type Brain = "agnes" | "nvidia";

export function DiscussionPage() {
  const [brain, setBrain] = useState<Brain>("agnes");
  const [lines, setLines] = useState<Line[]>([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    listChat({ data: brain })
      .then((next) => {
        if (alive) setLines(next);
      })
      .catch((reason: unknown) => {
        if (alive) setError(reason instanceof Error ? reason.message : "Lecture impossible.");
      });
    return () => {
      alive = false;
    };
  }, [brain]);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      setLines(await sendChat({ data: { brain, text } }));
      setText("");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Pas de réponse.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-[70vh] w-full max-w-3xl flex-col px-4 py-8">
      <p className="text-xs font-medium tracking-[0.18em] text-muted uppercase">Discussion</p>
      <h1 className="mt-2 font-display text-4xl text-ink">Parler au cerveau.</h1>
      <div className="mt-6 flex gap-2">
        {(["agnes", "nvidia"] as const).map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setBrain(item)}
            className={`min-h-11 rounded-full px-4 text-sm ${brain === item ? "bg-ink text-paper" : "border border-line bg-surface text-ink"}`}
          >
            {item === "agnes" ? "Agnès" : "NVIDIA"}
          </button>
        ))}
      </div>
      <div className="mt-6 flex flex-1 flex-col gap-3">
        {lines.length === 0 ? <p className="text-sm text-muted">Écrivez. Le cerveau répond, il n'invente pas le dossier.</p> : null}
        {lines.map((line) => (
          <p
            key={line.id}
            className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
              line.role === "user" ? "ml-auto bg-ink text-paper" : "bg-surface text-ink"
            }`}
          >
            {line.body}
          </p>
        ))}
      </div>
      <form onSubmit={(event) => void onSubmit(event)} className="mt-6 grid gap-3">
        <textarea
          value={text}
          onChange={(event) => setText(event.target.value)}
          rows={3}
          placeholder="Votre message"
          className="min-h-24 w-full resize-y rounded-2xl border border-line bg-paper px-3 py-3 text-base text-ink outline-none focus:border-ink"
        />
        {error ? <p className="text-sm text-copper">{error}</p> : null}
        <Button type="submit" disabled={busy || text.trim().length === 0}>
          {busy ? "Réponse…" : "Envoyer"}
        </Button>
      </form>
    </main>
  );
}
