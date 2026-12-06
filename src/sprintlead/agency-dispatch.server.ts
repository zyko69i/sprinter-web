import { getSql } from "@/lib/db";
import { AGENCY_AGENTS } from "./agency-agents";
import { saveAgencyReports } from "./agency.server";
import type { Mission, MissionRun } from "./types";

type OpenClawConfig = { base_url: string; model: string; secret: string };

const REPORT_TOOL = {
  type: "function",
  function: {
    name: "submit_agency_reports",
    description: "Enregistre les six rapports terminés des six spécialistes SprintLead. À appeler uniquement après avoir reçu les résultats réels des six sous-agents.",
    parameters: {
      type: "object",
      additionalProperties: false,
      properties: {
        reports: {
          type: "array",
          minItems: 6,
          maxItems: 6,
          items: {
            type: "object",
            additionalProperties: false,
            properties: {
              agentId: { type: "string", enum: AGENCY_AGENTS.map((agent) => agent.id) },
              sourceAgentId: { type: "string", minLength: 1, maxLength: 80 },
              kind: { type: "string", enum: ["market", "prospect", "audit", "product", "offer", "alert", "technical"] },
              title: { type: "string" },
              summary: { type: "string" },
              status: { type: "string", enum: ["verified", "hypothesis"] },
              sources: {
                type: "array",
                minItems: 1,
                maxItems: 8,
                items: {
                  type: "object",
                  additionalProperties: false,
                  properties: {
                    url: { type: "string" },
                    checkedAt: { type: "string" },
                    note: { type: "string" },
                  },
                  required: ["url", "checkedAt"],
                },
              },
              company: {
                anyOf: [
                  {
                    type: "object",
                    additionalProperties: false,
                    properties: {
                      name: { type: "string" },
                      city: { type: "string" },
                      siren: { type: "string" },
                      website: { type: "string" },
                    },
                    required: ["name"],
                  },
                  { type: "null" },
                ],
              },
            },
            required: ["agentId", "sourceAgentId", "kind", "title", "summary", "status", "sources"],
          },
        },
      },
      required: ["reports"],
    },
  },
} as const;

function missionBrief(mission: Mission, run: MissionRun): string {
  const prospects = run.opportunities.slice(0, 20).map((item) => ({
    name: item.company.name,
    city: item.company.city,
    address: item.company.address,
    siret: item.company.siret,
    siren: item.company.siren,
    activity: item.company.nafLabel,
    website: item.company.website,
    phone: item.company.phone,
    score: item.score,
    signals: item.signals.map((signal) => signal.label + ": " + signal.detail),
  }));
  return JSON.stringify({
    mission: {
      id: mission.id,
      name: mission.name,
      target: mission.target,
      city: mission.city,
      offer: mission.offer,
      playbookId: mission.playbookId,
    },
    existingProspects: prospects,
    existingProspectCount: run.opportunities.length,
    instructions: [
      "Travaille en français.",
      "Ne crée aucune entreprise, adresse, coordonnée, statistique ou preuve fictive.",
      "Chaque affirmation factuelle doit être appuyée par une URL publique réellement consultée et une date ISO de consultation.",
      "Sépare strictement les faits vérifiés des hypothèses.",
      "N'envoie aucun email, SMS, message WhatsApp, appel ou formulaire. Le spécialiste commercial ne fait que préparer des brouillons.",
      "Ne prétends pas avoir consulté une source si tu ne l'as pas réellement consultée.",
    ],
  });
}

async function discoverConfiguredAgents(config: OpenClawConfig): Promise<string[]> {
  const response = await fetch(`${config.base_url.replace(/\/$/, "")}/v1/models`, {
    headers: { Authorization: `Bearer ${config.secret}` },
    signal: AbortSignal.timeout(12_000),
    redirect: "manual",
  });
  if (response.status === 401 || response.status === 403) {
    throw new Error("OpenClaw a refusé la clé pendant la découverte des bots.");
  }
  if (!response.ok) {
    throw new Error(`Impossible de découvrir les bots OpenClaw (HTTP ${response.status}).`);
  }
  const body = await response.json() as { data?: { id?: string }[] };
  const ids = (body.data ?? [])
    .map((item) => item.id ?? "")
    .filter((id) => id.startsWith("openclaw/") && id !== "openclaw/default")
    .map((id) => id.slice("openclaw/".length));
  return [...new Set(ids)].filter(Boolean);
}

function systemPrompt(availableAgentIds: string[]): string {
  return [
    `Identifiants des agents actuellement exposés par la passerelle OpenClaw : ${availableAgentIds.join(", ")}.`,
    "Tu es OpenClaw, coordinateur de SprintLead. Utilise exclusivement les agents déjà configurés ; ne crée, installe ou configure jamais de nouvel agent.",
    "Commence par appeler agents_list pour découvrir les agentId existants et autorisés. N'invente aucun identifiant.",
    "Associe les six spécialités à six agents existants distincts en t'appuyant sur leurs identifiants et descriptions disponibles. Si une correspondance fiable manque, arrête-toi et explique le blocage : aucun nouvel agent et aucun rapport fictif.",
    "Lance chaque agent existant avec sessions_spawn en passant son agentId exact, un label distinct et le brief complet. Attends réellement les six résultats via sessions_yield ou agents_wait.",
    "N'invente jamais des résultats pour combler un sous-agent manquant. Si agents_list, sessions_spawn, l'accès web ou l'attente des sous-agents n'est pas disponible, explique précisément le blocage et ne fabrique pas de rapports.",
    "Une fois les six résultats reçus, appelle submit_agency_reports une seule fois avec exactement six rapports. agentId contient la spécialité SprintLead ; sourceAgentId contient l'identifiant réel du bot OpenClaw ayant exécuté le rôle. Sources obligatoires : URL réellement consultée + checkedAt ISO. Le contrôle qualité signale les limites et doublons ; le radar signale quand aucune évolution récente n'a pu être vérifiée.",
    "Rôles : prospecting = trouver des entreprises pertinentes et leurs sources ; qualification = noter l'adéquation et justifier ; enrichment = compléter uniquement avec des faits vérifiables ; commercial = préparer des idées de messages sans envoi ; radar = changements/opportunités récentes ; quality-control = contrôler les preuves, doublons et contradictions.",
    "Si une spécialité ne peut pas produire un fait, elle peut rendre un rapport d'hypothèse, mais doit quand même citer une page publique réellement consultée et expliquer la limite.",
  ].join("\n");
}

async function callOpenClaw(
  config: OpenClawConfig,
  missionId: string,
  messages: Array<Record<string, unknown>>,
  toolChoice: "auto" | "none",
): Promise<{ message: Record<string, unknown>; finishReason: string }> {
  const response = await fetch(`${config.base_url.replace(/\/$/, "")}/v1/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${config.secret}`,
      "x-openclaw-session-key": `sprintlead:mission:${missionId}`,
    },
    body: JSON.stringify({
      model: config.model,
      user: `sprintlead:${missionId}`,
      temperature: 0.1,
      max_tokens: 7000,
      stream: false,
      tools: [REPORT_TOOL],
      tool_choice: toolChoice,
      messages,
    }),
    signal: AbortSignal.timeout(55_000),
    redirect: "manual",
  });
  if (response.status === 401 || response.status === 403) {
    throw new Error("OpenClaw a refusé la clé enregistrée. Vérifie le jeton dans la configuration existante.");
  }
  if (response.status === 404) {
    throw new Error("L'API Chat Completions OpenClaw n'est pas activée sur la passerelle.");
  }
  if (response.status === 429) throw new Error("OpenClaw est momentanément limité (429). Réessaie dans un instant.");
  if (!response.ok) {
    const detail = (await response.text()).slice(0, 500);
    throw new Error(`OpenClaw a renvoyé HTTP ${response.status}: ${detail || "erreur sans détail"}`);
  }
  const body = await response.json() as {
    choices?: { message?: Record<string, unknown>; finish_reason?: string }[];
  };
  const choice = body.choices?.[0];
  if (!choice?.message) throw new Error("OpenClaw n'a renvoyé aucun message exploitable.");
  return { message: choice.message, finishReason: choice.finish_reason ?? "unknown" };
}

export async function dispatchMissionToOpenClaw(
  mission: Mission,
  run: MissionRun,
): Promise<{ saved: number; agentIds: string[]; missing: string[]; summary: string }> {
  const sql = await getSql();
  const configs = await sql<OpenClawConfig>`
    select base_url, model, secret
    from sprint_models
    where provider = 'openclaw' and status = 'active'
    order by created_at desc
    limit 1
  `;
  const config = configs[0];
  if (!config) {
    throw new Error("Aucune configuration OpenClaw active n'a été trouvée dans SprintLead. Ouvre la rubrique Clés et vérifie l'état de la connexion existante.");
  }

  const availableAgentIds = await discoverConfiguredAgents(config);
  if (availableAgentIds.length < 6) {
    throw new Error(`OpenClaw expose seulement ${availableAgentIds.length} agent(s) configuré(s) hors agent par défaut. Six bots existants distincts sont nécessaires ; aucun agent n'a été créé.`);
  }

  const brief = missionBrief(mission, run);
  const messages: Array<Record<string, unknown>> = [
    { role: "system", content: systemPrompt(availableAgentIds) },
    {
      role: "user",
      content: [
        "MISSION À EXÉCUTER. Voici le brief structuré :",
        brief,
        "",
        "Exécute maintenant les six missions spécialisées en parallèle. Le résultat attendu est six rapports sourcés via submit_agency_reports.",
      ].join("\n"),
    },
  ];

  const first = await callOpenClaw(config, mission.id, messages, "auto");
  const toolCalls = Array.isArray(first.message.tool_calls)
    ? first.message.tool_calls as { id: string; type: string; function?: { name?: string; arguments?: string } }[]
    : [];
  const submitCalls = toolCalls.filter((call) => call.type === "function" && call.function?.name === "submit_agency_reports");
  if (submitCalls.length !== 1) {
    const text = typeof first.message.content === "string" ? first.message.content.trim() : "";
    if (submitCalls.length > 1) throw new Error("OpenClaw a tenté de remettre plusieurs lots. Un seul lot complet de six rapports est accepté.");

    throw new Error(
      text
        ? `OpenClaw n'a pas remis les six rapports. Réponse : ${text.slice(0, 700)}`
        : "OpenClaw n'a pas appelé l'outil de remise des six rapports. Aucun bot n'est déclaré terminé.",
    );
  }

  let saved = 0;
  const agentIds = new Set<string>();
  const toolResults: Array<Record<string, unknown>> = [];
  for (const call of submitCalls) {
    let args: { reports?: unknown[] };
    try {
      args = JSON.parse(call.function?.arguments ?? "{}") as { reports?: unknown[] };
    } catch {
      throw new Error("OpenClaw a renvoyé un lot de rapports illisible.");
    }
    const reports = args.reports;
    if (!Array.isArray(reports) || reports.length !== 6) {
      throw new Error("Le lot OpenClaw doit contenir exactement six rapports de spécialistes.");
    }
    const expectedIds = AGENCY_AGENTS.map((agent) => agent.id);
    const returnedIds = reports.map((report) =>
      report && typeof report === "object" ? String((report as { agentId?: unknown }).agentId ?? "") : "",
    );
    if (new Set(returnedIds).size !== 6 || expectedIds.some((id) => !returnedIds.includes(id))) {
      throw new Error("OpenClaw n'a pas remis un rapport distinct pour chacun des six spécialistes.");
    }
    const sourceAgentIds = reports.map((report) =>
      report && typeof report === "object" ? String((report as { sourceAgentId?: unknown }).sourceAgentId ?? "") : "",
    );
    if (
      sourceAgentIds.some((id) => !id || !availableAgentIds.includes(id)) ||
      new Set(sourceAgentIds).size !== 6
    ) {
      throw new Error("Les six rapports doivent provenir de six bots OpenClaw découverts sur la passerelle et distincts. Aucun rapport n'a été enregistré.");
    }
    const result = await saveAgencyReports(reports);
    saved += result.saved;
    result.agentIds.forEach((id) => agentIds.add(id));
    toolResults.push({
      role: "tool",
      tool_call_id: call.id,
      content: JSON.stringify({ ok: true, saved: result.saved, agentIds: result.agentIds }),
    });
  }

  const expected = AGENCY_AGENTS.map((agent) => agent.id);
  const missing = expected.filter((id) => !agentIds.has(id));
  const assistantMessage = {
    role: "assistant",
    content: first.message.content ?? null,
    tool_calls: submitCalls,
  };
  let summary = "";
  try {
    const final = await callOpenClaw(
      config,
      mission.id,
      [...messages, assistantMessage, ...toolResults],
      "none",
    );
    summary = typeof final.message.content === "string" ? final.message.content.trim().slice(0, 1600) : "";
  } catch {
    summary = "Les rapports ont été enregistrés. La synthèse finale OpenClaw n'a pas pu être récupérée.";
  }

  if (missing.length > 0) {
    throw new Error(`${agentIds.size}/6 spécialistes ont remis un rapport. Rapports reçus : ${[...agentIds].join(", ")}. Manquants : ${missing.join(", ")}.`);
  }
  return { saved, agentIds: [...agentIds], missing, summary };
}
