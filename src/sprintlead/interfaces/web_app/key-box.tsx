import { useEffect, useState } from "react";
import { Button } from "@/components/ui";
import { chooseModel, findMachines, listModels, refreshModels, removeModel, saveModel } from "@/sprintlead/api";

const NAMES = [
  { id: "agnes", label: "Agnès" },
  { id: "nvidia", label: "NVIDIA" },
  { id: "xai", label: "Grok (xAI)" },
  { id: "openai", label: "OpenAI" },
  { id: "openclaw", label: "OpenClaw" },
  { id: "tailscale", label: "Tailscale" },
] as const;

type Machine = { name: string; address: string };

type Row = {
  id: string;
  label: string;
  provider: string;
  model: string;
  hint: string;
  isDefault: boolean;
  status: "active" | "inactive";
  greeting: string | null;
};

function Light({ on }: { on: boolean }) {
  return (
    <span
      className="inline-block size-3 shrink-0 rounded-full"
      style={{ backgroundColor: on ? "#1f8a4c" : "#d23b2e" }}
      aria-label={on ? "Activée" : "Pas activée"}
    />
  );
}

export function KeyBox() {
  const [rows, setRows] = useState<Row[]>([]);
  const [provider, setProvider] = useState<(typeof NAMES)[number]["id"]>("agnes");
  const [address, setAddress] = useState("");
  const [machines, setMachines] = useState<Machine[]>([]);
  const [secret, setSecret] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [checking, setChecking] = useState(true);
  const selected = rows.filter((row) => row.provider === provider && row.status === "active");
  const tailscaleUp = selected.some(
    (row) => (row.greeting ?? "").includes("en ligne") && !(row.greeting ?? "").startsWith("Aucun"),
  );
  const lightOn = !checking && (provider === "tailscale" ? tailscaleUp : selected.length > 0);
  const lightText = checking
    ? "Vérification…"
    : provider === "tailscale"
      ? selected[0]?.greeting && selected[0].greeting.startsWith("Aucun")
        ? selected[0].greeting
        : lightOn
          ? (selected[0]?.greeting ?? "En ligne.")
          : "Pas en ligne."
      : lightOn
        ? "Activée."
        : "Pas activée.";

  useEffect(() => {
    let alive = true;
    refreshModels()
      .then((next) => {
        if (alive) setRows(next);
      })
      .catch(() =>
        listModels()
          .then((next) => {
            if (alive) setRows(next);
          })
          .catch((reason: unknown) => {
            if (alive) setError(reason instanceof Error ? reason.message : "Lecture impossible.");
          }),
      )
      .finally(() => {
        if (alive) setChecking(false);
      });
    findMachines()
      .then((found) => {
        if (!alive) return;
        setMachines(found);
        setAddress((current) => current || found[0]?.address || "");
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, []);

  async function setAsDefault(id: string) {
    setError("");
    try {
      setRows(await chooseModel({ data: { id } }));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Impossible de changer le modèle par défaut.");
    }
  }

  async function onSave(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const saved = await saveModel({ data: { secret, provider, address } });
      setRows(saved.models);
      setSecret("");
      if (saved.machines.length > 0) {
        setMachines(saved.machines);
        setAddress(saved.machines[0].address);
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "La clé n'a pas répondu.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section>
      <p className="text-sm text-muted">Pour commencer</p>
      <h2 className="mt-2 font-display text-3xl text-ink">Collez une clé.</h2>
      <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted">
        Choisissez le fournisseur, puis collez la clé. Agnès, NVIDIA, Grok et OpenAI peuvent préparer les textes. La discussion directe est disponible pour Agnès et NVIDIA. OpenClaw reste sur votre ordinateur : il faut son adresse Tailscale.
      </p>
      <p className="mt-4 flex items-center gap-2 text-sm text-ink">
        <Light on={lightOn} />
        {lightText}
      </p>
      <form onSubmit={(event) => void onSave(event)} className="mt-4 grid gap-3">
        <select
          value={provider}
          onChange={(event) => setProvider(event.target.value as (typeof NAMES)[number]["id"])}
          className="min-h-11 w-full rounded-xl border border-line bg-paper px-3 text-base text-ink"
        >
          {NAMES.map((item) => (
            <option key={item.id} value={item.id}>
              {item.label}
            </option>
          ))}
        </select>
        {provider === "tailscale" ? (
          <ol className="list-decimal space-y-1 pl-5 text-sm leading-relaxed text-muted">
            <li>
              Ouvrez la{" "}
              <a className="text-ink underline underline-offset-4" href="https://login.tailscale.com/admin/settings/keys">
                page Clés
              </a>{" "}
              de Tailscale.
            </li>
            <li>Créez un jeton d'accès API (« Generate access token »). Pas « Generate auth key ».</li>
            <li>Copiez celui qui commence par tskey-api-. Une clé tskey-auth- ajoute un appareil, elle ne connecte pas l'API.</li>
            <li>Collez-le ici. Le voyant ne passe au vert que si un appareil est vraiment en ligne.</li>
          </ol>
        ) : null}
        {provider === "openclaw" ? (
          <>
            <ol className="list-decimal space-y-1 pl-5 text-sm leading-relaxed text-muted">
              <li>Sur l'ordinateur, Tailscale est déjà ouvert.</li>
              <li>Dans le terminal : openclaw config set gateway.bind loopback</li>
              <li>Puis : openclaw config set gateway.tailscale.mode serve</li>
              <li>Puis : openclaw gateway restart</li>
              <li>Collez le jeton de la passerelle. Tailscale ne le connaît pas.</li>
            </ol>
            {machines.length > 1 ? (
              <select
                value={address}
                onChange={(event) => setAddress(event.target.value)}
                className="min-h-11 w-full rounded-xl border border-line bg-paper px-3 text-base text-ink"
              >
                {machines.map((item) => (
                  <option key={item.address} value={item.address}>
                    {item.name}
                  </option>
                ))}
              </select>
            ) : (
              <p className="text-sm text-muted">
                {address ? `Adresse trouvée : ${address}` : "Activez d'abord Tailscale. C'est lui qui donne l'adresse."}
              </p>
            )}
          </>
        ) : null}
        <textarea
          value={secret}
          onChange={(event) => setSecret(event.target.value)}
          onFocus={(event) => {
            const field = event.currentTarget;
            window.setTimeout(() => field.scrollIntoView({ block: "center" }), 400);
          }}
          rows={3}
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="done"
          placeholder="Collez la clé ici"
          className="min-h-24 w-full resize-y rounded-xl border border-line bg-paper px-3 py-3 text-base text-ink outline-none focus:border-ink"
        />
        {error ? <p className="text-sm text-copper">{error}</p> : null}
        <Button type="submit" disabled={busy || secret.trim().length === 0 || (provider === "openclaw" && address.trim().length === 0)}>
          {busy ? "Vérification…" : "Activer"}
        </Button>
      </form>
      {rows.length > 0 ? (
        <ul className="mt-6 divide-y divide-line border-y border-line">
          {rows.map((row) => (
            <li key={row.id} className="flex items-center gap-3 py-3">
              <Light on={row.status === "active"} />
              <div className="min-w-0 flex-1">
                <p className="text-base text-ink">{row.label}</p>
                <p className="text-sm text-muted">{row.status === "active" ? "Activée" : "Pas activée"} · {row.hint}</p>
                <p className="text-xs text-muted">{row.model}</p>
                {row.isDefault ? <p className="text-xs font-medium text-ink">Modèle par défaut</p> : null}
                {row.status === "active" && row.greeting ? (
                  <p className="mt-1 text-base text-ink">« {row.greeting} »</p>
                ) : null}
              </div>
              <div className="flex shrink-0 flex-col items-end gap-2">
                {row.status === "active" && row.provider !== "tailscale" && !row.isDefault ? (
                  <button type="button" className="text-sm text-ink underline underline-offset-4" onClick={() => void setAsDefault(row.id)}>
                    Utiliser
                  </button>
                ) : null}
                <button
                  type="button"
                  className="text-sm text-ink underline underline-offset-4"
                  onClick={() =>
                    void removeModel({ data: { id: row.id } })
                      .then(setRows)
                      .catch((reason: unknown) => setError(reason instanceof Error ? reason.message : "Suppression impossible."))
                  }
                >
                  Retirer
                </button>
              </div>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
