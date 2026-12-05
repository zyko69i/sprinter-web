import { useState } from "react";
import { Button, PageIntro, Panel } from "@/components/ui";
import { approvalKey } from "@/sprintlead/format";
import { NO_OPPORTUNITIES } from "@/sprintlead/empty";
import { approvalGate } from "@/sprintlead/integrations/approval.gate";
import { exportToCrm } from "@/sprintlead/integrations/crm_export";
import { useSprintStore } from "@/sprintlead/store";
import type { ApprovalStatus, DraftChannel, ScoredOpportunity } from "@/sprintlead/types";

const CHANNELS: { id: DraftChannel; label: string }[] = [
  { id: "email", label: "Email" },
  { id: "whatsapp", label: "WhatsApp" },
  { id: "call", label: "Appel" },
];

export function ApproachesPage() {
  const mission = useSprintStore((state) =>
    state.missions.find((item) => item.id === state.activeMissionId),
  );
  const opportunities = useSprintStore(
    (state) => state.runs[state.activeMissionId]?.opportunities ?? NO_OPPORTUNITIES,
  );
  const approvals = useSprintStore((state) => state.approvals);
  const edits = useSprintStore((state) => state.edits);
  const setApproval = useSprintStore((state) => state.setApproval);
  const setEdit = useSprintStore((state) => state.setEdit);
  const [notice, setNotice] = useState("");
  const shortlist = opportunities.filter((item) => item.score >= 55).slice(0, 5);
  const list = shortlist.length > 0 ? shortlist : opportunities.slice(0, 3);

  function exportRecord(item: ScoredOpportunity) {
    if (!mission) return;
    const status = (approvals[approvalKey(item.company.id, "email")] ?? "pending") as ApprovalStatus;
    const result = exportToCrm(item, mission, status);
    setNotice(result.reason);
    if (!result.ok) return;
    const blob = new Blob([JSON.stringify(result.record, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `sprintlead-${item.company.id}.json`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-6 md:px-8 md:py-10">
      <PageIntro
        kicker="Génération"
        title="Brouillons. Pas d'envoi."
        lede="L'agent écrit l'email, le WhatsApp et la trame d'appel à partir des signaux. Le gate reste fermé tant que vous n'avez pas validé."
      />
      <Panel className="mt-6 p-4">
        <p className="text-sm leading-relaxed text-ink">
          {notice || approvalGate("pending").reason}
        </p>
      </Panel>

      <div className="mt-6 grid gap-6">
        {list.length === 0 ? <p className="text-muted">Aucune opportunité à approcher.</p> : null}
        {list.map((item) => (
          <article key={item.company.id} className="rounded-2xl border border-line bg-surface p-4 md:p-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="font-display text-3xl text-ink">{item.company.name}</h2>
              <p className="text-sm text-muted tabular-nums">Score {item.score}</p>
            </div>
            <div className="mt-4 grid gap-4 lg:grid-cols-3">
              {CHANNELS.map((channel) => {
                const draft = item.drafts[channel.id];
                const key = approvalKey(item.company.id, channel.id);
                const status = approvals[key] ?? "pending";
                const gate = approvalGate(status);
                const body = edits[key] ?? draft.body;
                return (
                  <section key={channel.id} className="rounded-xl border border-line bg-paper p-3">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-lg text-ink">{channel.label}</h3>
                      <span className="text-xs tracking-widest text-muted uppercase">
                        {status === "approved" ? "Validé" : status === "rejected" ? "Refusé" : "En attente"}
                      </span>
                    </div>
                    {draft.subject ? <p className="mt-2 text-sm font-medium text-ink">{draft.subject}</p> : null}
                    <textarea
                      value={body}
                      onChange={(event) => setEdit(key, event.target.value)}
                      rows={10}
                      className="mt-2 w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm leading-relaxed text-ink outline-none focus:border-ink"
                    />
                    <p className="mt-2 text-xs text-muted">
                      {draft.basedOn.length ? `Appuyé sur ${draft.basedOn.join(", ")}` : "Sans signal fort"}
                    </p>
                    <p className="mt-2 text-xs leading-relaxed text-muted">{gate.reason}</p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <Button onClick={() => setApproval(item.company.id, channel.id, "approved")}>Valider</Button>
                      <Button variant="line" onClick={() => setApproval(item.company.id, channel.id, "rejected")}>
                        Refuser
                      </Button>
                    </div>
                  </section>
                );
              })}
            </div>
            <div className="mt-4">
              <Button variant="ink" onClick={() => exportRecord(item)}>
                Exporter vers le CRM
              </Button>
              <p className="mt-2 text-xs text-muted">
                L'export suit la validation de l'email. Le fichier marque sent: false — Sprintlead n'envoie rien.
              </p>
            </div>
          </article>
        ))}
      </div>
    </main>
  );
}
