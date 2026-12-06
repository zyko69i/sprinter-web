import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Button, PageIntro } from "@/components/ui";
import { exportCrmRecord, rewriteWithGrok } from "@/sprintlead/api";
import { NO_OPPORTUNITIES } from "@/sprintlead/empty";
import { approvalKey } from "@/sprintlead/format";
import { approvalGate } from "@/sprintlead/integrations/approval.gate";
import { useSprint, useWorkspace } from "@/sprintlead/sprint-context";
import type { ApprovalStatus, DraftChannel, ScoredOpportunity } from "@/sprintlead/types";

const EXTRA: { id: DraftChannel; label: string }[] = [
  { id: "whatsapp", label: "WhatsApp" },
  { id: "call", label: "Appel" },
];

export function ApproachesPage() {
  const { approve, edit, error } = useSprint();
  const workspace = useWorkspace();
  const mission = workspace.missions.find((item) => item.id === workspace.activeMissionId);
  const opportunities =
    (workspace.activeMissionId && workspace.runs[workspace.activeMissionId]?.opportunities) || NO_OPPORTUNITIES;
  const [notice, setNotice] = useState("");
  const [rewriting, setRewriting] = useState("");
  const [extras, setExtras] = useState<Record<string, boolean>>({});
  const prepared = opportunities.filter((item) => item.sale);
  const shortlist = opportunities.filter((item) => item.score >= 55).slice(0, 5);
  const list = prepared.length > 0 ? prepared : shortlist.length > 0 ? shortlist : opportunities.slice(0, 3);

  async function exportRecord(item: ScoredOpportunity) {
    if (!mission) return;
    setNotice("");
    try {
      const result = await exportCrmRecord({ data: { missionId: mission.id, companyId: item.company.id } });
      setNotice(result.reason);
      if (!result.ok) return;
      const blob = new Blob([JSON.stringify(result.record, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `sprintlead-${item.company.siren}.json`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (reason) {
      setNotice(reason instanceof Error ? reason.message : "Export impossible.");
    }
  }

  async function rewrite(item: ScoredOpportunity, channel: DraftChannel) {
    if (!mission) return;
    const key = approvalKey(mission.id, item.company.id, channel);
    setRewriting(key);
    setNotice("");
    try {
      const result = await rewriteWithGrok({
        data: { missionId: mission.id, companyId: item.company.id, channel },
      });
      if (!result.ok) {
        setNotice(result.error);
        return;
      }
      edit(mission.id, item.company.id, channel, result.body);
      setNotice("Message réécrit à partir de ce qui a été lu, puis enregistré.");
    } catch (reason) {
      setNotice(reason instanceof Error ? reason.message : "Réécriture impossible.");
    } finally {
      setRewriting("");
    }
  }

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8 md:px-8 md:py-12">
      <PageIntro
        kicker="Messages"
        title={mission ? "À valider avant envoi." : "Aucun message pour l'instant."}
        lede="La conception et le message viennent de ce qui a été lu pour les entreprises choisies. Rien ne part tout seul."
        action={
          mission ? undefined : (
            <Link
              to="/mission/new"
              className="inline-flex min-h-11 items-center justify-center rounded-full bg-copper px-4 text-sm font-medium text-paper"
            >
              Créer une mission
            </Link>
          )
        }
      />
      {notice || error ? <p className="mt-4 text-sm text-copper">{notice || error}</p> : null}
      <p className="mt-4 text-sm text-muted">
        <Link to="/modeles" className="text-ink underline underline-offset-4">
          Ajouter une clé de modèle
        </Link>
      </p>

      <div className="mt-8 grid gap-10">
        {list.length === 0 ? <p className="text-muted">Créez une mission pour préparer des messages.</p> : null}
        {list.map((item) => {
          if (!mission) return null;
          const emailKey = approvalKey(mission.id, item.company.id, "email");
          const emailStatus = workspace.approvals[emailKey] ?? "pending";
          return (
            <article key={item.company.id} className="border-t border-line pt-8">
              <h2 className="font-display text-3xl text-ink">{item.company.name}</h2>
              <p className="mt-1 text-sm text-muted">
                {item.company.city} · SIRET {item.company.siret}
              </p>
              {item.sale ? (
                <div className="mt-4">
                  <p className="text-sm text-ink">{item.sale.pages.join(" · ")}</p>
                  <p className="mt-2 text-sm leading-relaxed text-muted">{item.sale.pitch}</p>
                  <a href={item.sale.mapUrl} target="_blank" rel="noreferrer" className="mt-2 inline-block text-sm text-ink underline underline-offset-4">
                    Ouvrir la carte
                  </a>
                </div>
              ) : null}
              <DraftEditor
                label="Email"
                prominent
                channel="email"
                item={item}
                status={emailStatus}
                body={workspace.edits[emailKey] ?? item.drafts.email.body}
                rewriting={rewriting === emailKey}
                onEdit={(body) => edit(mission.id, item.company.id, "email", body)}
                onApprove={(status) => void approve(mission.id, item.company.id, "email", status)}
                onRewrite={() => void rewrite(item, "email")}
              />
              <button
                type="button"
                className="mt-4 text-sm text-ink underline decoration-line underline-offset-4"
                onClick={() => setExtras((current) => ({ ...current, [item.company.id]: !current[item.company.id] }))}
              >
                {extras[item.company.id] ? "Masquer WhatsApp et l'appel" : "WhatsApp et appel"}
              </button>
              {extras[item.company.id]
                ? EXTRA.map((channel) => {
                    const key = approvalKey(mission.id, item.company.id, channel.id);
                    return (
                      <DraftEditor
                        key={channel.id}
                        label={channel.label}
                        channel={channel.id}
                        item={item}
                        status={workspace.approvals[key] ?? "pending"}
                        body={workspace.edits[key] ?? item.drafts[channel.id].body}
                        rewriting={rewriting === key}
                        onEdit={(body) => edit(mission.id, item.company.id, channel.id, body)}
                        onApprove={(status) => void approve(mission.id, item.company.id, channel.id, status)}
                        onRewrite={() => void rewrite(item, channel.id)}
                      />
                    );
                  })
                : null}
              <div className="mt-5">
                <Button variant={emailStatus === "approved" ? "ink" : "line"} onClick={() => void exportRecord(item)}>
                  Exporter la fiche
                </Button>
                <p className="mt-2 text-sm text-muted">
                  {emailStatus === "approved"
                    ? "Le fichier est pour votre CRM. Il n'envoie rien."
                    : approvalGate(emailStatus).reason}
                </p>
              </div>
            </article>
          );
        })}
      </div>
    </main>
  );
}

function DraftEditor({
  label,
  prominent = false,
  channel,
  item,
  status,
  body,
  rewriting,
  onEdit,
  onApprove,
  onRewrite,
}: {
  label: string;
  prominent?: boolean;
  channel: DraftChannel;
  item: ScoredOpportunity;
  status: ApprovalStatus;
  body: string;
  rewriting: boolean;
  onEdit: (body: string) => void;
  onApprove: (status: ApprovalStatus) => void;
  onRewrite: () => void;
}) {
  const draft = item.drafts[channel];
  return (
    <section className={prominent ? "mt-5" : "mt-5 border-t border-line pt-5"}>
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="text-lg text-ink">{label}</h3>
        <StatusText status={status} />
      </div>
      {draft.subject ? <p className="mt-3 text-sm font-medium text-ink">{draft.subject}</p> : null}
      <textarea
        value={body}
        onChange={(event) => onEdit(event.target.value)}
        rows={prominent ? 8 : 6}
        aria-label={label}
        className="mt-2 w-full rounded-xl border border-line bg-surface px-3 py-2 text-sm leading-relaxed text-ink outline-none focus:border-ink"
      />
      {draft.basedOn.length ? (
        <p className="mt-2 text-sm text-muted">S'appuie sur {draft.basedOn.join(", ")}.</p>
      ) : null}
      <div className="mt-3 flex flex-wrap gap-2">
        <Button onClick={() => onApprove("approved")}>Valider</Button>
        <Button variant="line" onClick={() => onApprove("rejected")}>
          Refuser
        </Button>
        <Button variant="ghost" disabled={rewriting} onClick={onRewrite}>
          {rewriting ? "Réécriture…" : "Réécrire avec Grok"}
        </Button>
      </div>
    </section>
  );
}

function StatusText({ status }: { status: ApprovalStatus }) {
  if (status === "pending") return <span className="text-sm text-copper">À valider</span>;
  if (status === "rejected") return <span className="text-sm text-muted">Refusé</span>;
  return <span className="text-sm text-muted">Validé</span>;
}
