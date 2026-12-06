import { createServerFn } from "@tanstack/react-start";
import { getPlaybook, PLAYBOOKS } from "./catalog";
import { approvalKey } from "./format";
import type { ApprovalStatus, DraftChannel, RadarFrequency, Workspace } from "./types";

export type MissionInput = {
  name: string;
  target: string;
  city: string;
  offer: string;
  playbookId: string;
  frequency: RadarFrequency;
};

function clean(value: string, max: number, label: string): string {
  const text = value.replace(/\s+/g, " ").trim();
  if (!text) throw new Error(`${label} est nécessaire.`);
  if (text.length > max) throw new Error(`${label} est trop long.`);
  return text;
}

function asMission(input: MissionInput): MissionInput {
  const frequency = input.frequency === "daily" ? "daily" : input.frequency === "weekly" ? "weekly" : null;
  if (!frequency) throw new Error("Fréquence radar invalide.");
  const playbookId = PLAYBOOKS.some((item) => item.id === input.playbookId) ? input.playbookId : getPlaybook(input.playbookId).id;
  return {
    name: clean(input.name ?? "", 120, "Le nom"),
    target: clean(input.target ?? "", 80, "La cible"),
    city: clean(input.city ?? "", 80, "La ville"),
    offer: clean(input.offer ?? "", 800, "L'offre"),
    playbookId,
    frequency,
  };
}

export const listWorkspace = createServerFn({ method: "GET" }).handler(async (): Promise<Workspace> => {
  const { readWorkspace } = await import("./persist.server");
  return readWorkspace();
});

export const createMission = createServerFn({ method: "POST" })
  .validator((input: MissionInput) => asMission(input))
  .handler(async ({ data }): Promise<Workspace> => {
    const { executeMission } = await import("./pipeline.server");
    const { saveMission, readWorkspace } = await import("./persist.server");
    const now = new Date().toISOString();
    const id = `ms_${crypto.randomUUID().slice(0, 8)}`;
    const draft = {
      ...data,
      id,
      createdAt: now,
      lastRunAt: now,
      nextRunAt: null as string | null,
    };
    const result = await executeMission(draft, now);
    await saveMission({ ...draft, nextRunAt: result.nextRunAt }, result.run);
    return readWorkspace();
  });

export const activateMission = createServerFn({ method: "POST" })
  .validator((input: { id: string }) => {
    if (!input?.id || !/^ms_[a-z0-9-]+$/i.test(input.id)) throw new Error("Mission inconnue.");
    return input;
  })
  .handler(async ({ data }): Promise<Workspace> => {
    const { setActiveMission, readWorkspace } = await import("./persist.server");
    await setActiveMission(data.id);
    return readWorkspace();
  });

export const setDraftApproval = createServerFn({ method: "POST" })
  .validator((input: { missionId: string; companyId: string; channel: DraftChannel; status: ApprovalStatus }) => {
    if (!input.missionId || !input.companyId) throw new Error("Fiche manquante.");
    if (!["email", "whatsapp", "call"].includes(input.channel)) throw new Error("Canal inconnu.");
    if (!["pending", "approved", "rejected"].includes(input.status)) throw new Error("Statut inconnu.");
    return input;
  })
  .handler(async ({ data }): Promise<Workspace> => {
    const { setApproval, readWorkspace } = await import("./persist.server");
    await setApproval(approvalKey(data.missionId, data.companyId, data.channel), data.missionId, data.status);
    return readWorkspace();
  });

export const saveDraftEdit = createServerFn({ method: "POST" })
  .validator((input: { missionId: string; companyId: string; channel: DraftChannel; body: string }) => {
    if (!input.missionId || !input.companyId) throw new Error("Fiche manquante.");
    if (!["email", "whatsapp", "call"].includes(input.channel)) throw new Error("Canal inconnu.");
    return { ...input, body: (input.body ?? "").slice(0, 4000) };
  })
  .handler(async ({ data }) => {
    const { setEdit } = await import("./persist.server");
    await setEdit(approvalKey(data.missionId, data.companyId, data.channel), data.missionId, data.body);
    return { ok: true as const };
  });

export const runRadarPass = createServerFn({ method: "POST" })
  .validator((input: { missionId: string }) => {
    if (!input?.missionId) throw new Error("Mission manquante.");
    return input;
  })
  .handler(async ({ data }): Promise<Workspace> => {
    const { readWorkspace, replaceRun } = await import("./persist.server");
    const { rereadMission } = await import("./pipeline.server");
    const { nextRunIso } = await import("./monitoring/radar.scheduler");
    const current = await readWorkspace();
    const mission = current.missions.find((item) => item.id === data.missionId);
    const run = mission ? current.runs[mission.id] : undefined;
    if (!mission || !run) throw new Error("Cette mission n'a pas encore de lecture.");
    const now = new Date().toISOString();
    const next = await rereadMission(mission, run, now);
    await replaceRun(mission.id, next, now, nextRunIso(now, mission.frequency));
    return readWorkspace();
  });

export const exportCrmRecord = createServerFn({ method: "POST" })
  .validator((input: { missionId: string; companyId: string }) => {
    if (!input.missionId || !input.companyId) throw new Error("Fiche manquante.");
    return input;
  })
  .handler(async ({ data }) => {
    const { readWorkspace, saveExport } = await import("./persist.server");
    const { exportToCrm } = await import("./integrations/crm_export");
    const { approvalKey: keyOf } = await import("./format");
    const workspace = await readWorkspace();
    const mission = workspace.missions.find((item) => item.id === data.missionId);
    const opportunity = workspace.runs[data.missionId]?.opportunities.find((item) => item.company.id === data.companyId);
    if (!mission || !opportunity) throw new Error("Opportunité introuvable.");
    const status = workspace.approvals[keyOf(mission.id, opportunity.company.id, "email")] ?? "pending";
    const editKey = keyOf(mission.id, opportunity.company.id, "email");
    const result = exportToCrm(opportunity, mission, status, {
      subject: opportunity.drafts.email.subject ?? null,
      body: workspace.edits[editKey] ?? opportunity.drafts.email.body,
    });
    if (!result.ok) return result;
    const id = `ex_${crypto.randomUUID().slice(0, 8)}`;
    await saveExport(id, mission.id, opportunity.company.id, result.record);
    return result;
  });

export const rewriteWithGrok = createServerFn({ method: "POST" })
  .validator((input: { missionId: string; companyId: string; channel: DraftChannel }) => {
    if (!input.missionId || !input.companyId) throw new Error("Fiche manquante.");
    if (!["email", "whatsapp", "call"].includes(input.channel)) throw new Error("Canal inconnu.");
    return input;
  })
  .handler(async ({ data }) => {
    const { readWorkspace, setEdit } = await import("./persist.server");
    const { approvalKey: keyOf } = await import("./format");
    const workspace = await readWorkspace();
    const mission = workspace.missions.find((item) => item.id === data.missionId);
    const opportunity = workspace.runs[data.missionId]?.opportunities.find((item) => item.company.id === data.companyId);
    if (!mission || !opportunity) return { ok: false as const, error: "Opportunité introuvable." };
    const draft = opportunity.drafts[data.channel];
    const facts = [
      `Canal : ${data.channel}.`,
      `Brouillon actuel :`,
      draft.body,
      `Faits : ${JSON.stringify({
        entreprise: opportunity.company.name,
        ville: opportunity.company.city,
        siret: opportunity.company.siret,
        offre: mission.offer,
        site: opportunity.company.website,
        formulaire: opportunity.company.hasContactForm,
      })}`,
    ].join("\n");
    const { proposeText } = await import("./models.server");
    const proposed = await proposeText(facts, "xai");
    if (!proposed.ok) return proposed;
    await setEdit(keyOf(mission.id, opportunity.company.id, data.channel), mission.id, proposed.text);
    return { ok: true as const, body: proposed.text };
  });

export const prepareSale = createServerFn({ method: "POST" })
  .validator((input: { missionId: string; companyIds: string[] }) => {
    if (!input?.missionId || !/^ms_[a-z0-9-]+$/i.test(input.missionId)) throw new Error("Mission inconnue.");
    const ids = [...new Set(input.companyIds ?? [])].filter((id) => /^co_\d{9}$/.test(id));
    if (ids.length === 0) throw new Error("Choisissez au moins une entreprise.");
    if (ids.length > 8) throw new Error("Huit entreprises au plus. Au-delà, la lecture des sites devient trop longue.");
    return { missionId: input.missionId, companyIds: ids };
  })
  .handler(async ({ data }): Promise<Workspace> => {
    const { readWorkspace } = await import("./persist.server");
    const { prepareChosen } = await import("./pipeline.server");
    const { replaceRun } = await import("./persist.server");
    const workspace = await readWorkspace();
    const mission = workspace.missions.find((item) => item.id === data.missionId);
    const run = workspace.runs[data.missionId];
    if (!mission || !run) throw new Error("Mission introuvable.");
    const now = new Date().toISOString();
    const next = await prepareChosen(mission, run, data.companyIds, now);
    await replaceRun(mission.id, next, now, mission.nextRunAt ?? now);
    return readWorkspace();
  });

export const listChat = createServerFn({ method: "GET" })
  .validator((brain: string) => (brain === "nvidia" ? "nvidia" : "agnes"))
  .handler(async ({ data }) => {
    const { listChat: read } = await import("./chat.server");
    return read(data);
  });

export const sendChat = createServerFn({ method: "POST" })
  .validator((input: { brain: string; text: string }) => {
    if (!input?.text?.trim()) throw new Error("Écrivez un message.");
    return { brain: input.brain === "nvidia" ? "nvidia" as const : "agnes" as const, text: input.text };
  })
  .handler(async ({ data }) => {
    const { sendChat: write } = await import("./chat.server");
    return write(data.brain, data.text);
  });

export const phraseQuestion = createServerFn({ method: "POST" })
  .validator((input: { step: string; known: string }) => {
    const step = input?.step === "trade" || input?.step === "city" ? input.step : "offer";
    return { step, known: input?.known ?? "" };
  })
  .handler(async ({ data }) => {
    const { phraseQuestion: ask } = await import("./chantier.server");
    return ask(data.step as "offer" | "trade" | "city", data.known);
  });

export const latestChantier = createServerFn({ method: "GET" }).handler(async () => {
  const { latestChantier: read } = await import("./chantier.server");
  return read();
});

export const runChantier = createServerFn({ method: "POST" })
  .validator((input: { trade: string; city: string; offer: string }) => {
    if (!input?.trade || !input.city || !input.offer) throw new Error("Remplissez le métier, la ville et l'offre.");
    return { trade: input.trade, city: input.city, offer: input.offer };
  })
  .handler(async ({ data }) => {
    const { runChantier: write } = await import("./chantier.server");
    return write(data);
  });

export const listModels = createServerFn({ method: "GET" }).handler(async () => {
  const { listModels: read } = await import("./models.server");
  return read();
});

export const saveModel = createServerFn({ method: "POST" })
  .validator((input: { secret: string; provider: string; address?: string }) => {
    if (!input?.secret?.trim()) throw new Error("Collez la clé.");
    if (!input.provider || !["agnes", "nvidia", "xai", "openai", "openclaw", "tailscale"].includes(input.provider)) {
      throw new Error("Choisissez un nom.");
    }
    return {
      secret: input.secret,
      provider: input.provider as "agnes" | "nvidia" | "xai" | "openai" | "openclaw" | "tailscale",
      address: input.address ?? "",
    };
  })
  .handler(async ({ data }) => {
    const { saveModel: write, listModels: read } = await import("./models.server");
    const machines = await write(data);
    return { models: await read(), machines };
  });

export const findMachines = createServerFn({ method: "GET" }).handler(async () => {
  const { tailscaleMachines } = await import("./models.server");
  return tailscaleMachines();
});

export const renameModel = createServerFn({ method: "POST" })
  .validator((input: { id: string; label: string }) => {
    if (!input?.id) throw new Error("Clé inconnue.");
    return { id: input.id, label: input.label ?? "" };
  })
  .handler(async ({ data }) => {
    const { renameModel: write, listModels: read } = await import("./models.server");
    await write(data.id, data.label);
    return read();
  });

export const refreshModels = createServerFn({ method: "POST" }).handler(async () => {
  const { refreshModels: check } = await import("./models.server");
  return check();
});

export const chooseModel = createServerFn({ method: "POST" })
  .validator((input: { id: string }) => {
    if (!input?.id) throw new Error("Modèle inconnu.");
    return input;
  })
  .handler(async ({ data }) => {
    const { setDefaultModel, listModels: read } = await import("./models.server");
    await setDefaultModel(data.id);
    return read();
  });

export const removeModel = createServerFn({ method: "POST" })
  .validator((input: { id: string }) => {
    if (!input?.id) throw new Error("Modèle inconnu.");
    return input;
  })
  .handler(async ({ data }) => {
    const { deleteModel, listModels: read } = await import("./models.server");
    await deleteModel(data.id);
    return read();
  });

export const listAgencyReports = createServerFn({ method: "GET" }).handler(async () => {
  const { intakeArmed, listReports } = await import("./agency.server");
  return { armed: intakeArmed(), reports: await listReports() };
});



export const dispatchAgencyMission = createServerFn({ method: "POST" })
  .validator((input: { missionId: string }) => {
    if (!input?.missionId || !/^ms_[a-z0-9-]+$/i.test(input.missionId)) throw new Error("Mission inconnue.");
    return input;
  })
  .handler(async ({ data }) => {
    const { readWorkspace } = await import("./persist.server");
    const workspace = await readWorkspace();
    const mission = workspace.missions.find((item) => item.id === data.missionId);
    const run = workspace.runs[data.missionId];
    if (!mission || !run) throw new Error("Cette mission n'a pas encore de résultats à transmettre aux spécialistes.");
    const { dispatchMissionToOpenClaw } = await import("./agency-dispatch.server");
    return dispatchMissionToOpenClaw(mission, run);
  });
