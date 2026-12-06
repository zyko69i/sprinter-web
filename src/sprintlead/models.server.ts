import { getSql } from "@/lib/db";

const PRESETS = {
  agnes: {
    label: "Agnès",
    baseUrl: "https://apihub.agnes-ai.com/v1",
    models: ["agnes-3.0-flash"],
  },
  nvidia: {
    label: "NVIDIA",
    baseUrl: "https://integrate.api.nvidia.com/v1",
    models: ["nvidia/nemotron-3.5-lightning-30b-a3b", "nvidia/nemotron-3-nano-30b-a3b"],
  },
  xai: { label: "xAI", baseUrl: "https://api.x.ai/v1", models: ["grok-4.5"] },
  openai: { label: "OpenAI", baseUrl: "https://api.openai.com/v1", models: ["gpt-4.1-mini"] },
} as const;

const NAMES = {
  agnes: "Agnès",
  nvidia: "NVIDIA",
  xai: "Grok (xAI)",
  openai: "OpenAI",
  openclaw: "OpenClaw",
  tailscale: "Tailscale",
} as const;

export type ServiceName = keyof typeof NAMES;

export type ModelProvider = keyof typeof PRESETS | "other";

export type StoredModel = {
  id: string;
  label: string;
  provider: string;
  model: string;
  hint: string;
  isDefault: boolean;
  status: "active" | "inactive";
  greeting: string | null;
};

const SYSTEM = "Tu écris en français un court texte de vente pour un site web. Tu n'utilises que les faits fournis. Tu n'inventes ni avis, ni chiffre d'affaires, ni prix, ni promesse d'envoi. Tu ne dis pas que le message a été envoyé. Réponds uniquement par le texte.";

function hintOf(secret: string): string {
  const tail = secret.slice(-4);
  return `••••${tail}`;
}

function guessOrder(secret: string, label: string, only?: "agnes" | "nvidia" | "xai" | "openai"): Array<keyof typeof PRESETS> {
  if (only) return [only];
  const name = label
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "");
  if (name.includes("agnes")) return ["agnes"];
  if (secret.startsWith("nvapi-") || name.includes("nvidia") || name.includes("nemotron")) return ["nvidia"];
  if (secret.startsWith("xai-") || name.includes("grok") || name.includes("xai")) return ["xai"];
  if (secret.startsWith("sk-") || name.includes("openai")) return ["openai"];
  return ["agnes", "nvidia"];
}

const READY = "Je suis prêt bordy";

function saidReady(text: string): boolean {
  const flat = text
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
  return flat.includes("je suis pret bordy");
}

function openClawOrigin(address: string): string {
  let url: URL;
  try {
    url = new URL(address.trim());
  } catch {
    throw new Error("Indiquez l'adresse Tailscale d'OpenClaw.");
  }
  const host = url.hostname.toLowerCase();
  if (url.protocol !== "https:" || url.username || url.password || !host.endsWith(".ts.net") || host === "ts.net") {
    throw new Error("OpenClaw doit être une adresse https qui se termine par .ts.net.");
  }
  return url.origin;
}

export type TailscaleMachine = { name: string; address: string };

function machinesFrom(body: unknown): { online: TailscaleMachine[]; offline: number } {
  const devices = (body as { devices?: Record<string, unknown>[] }).devices ?? [];
  const ranked = devices.flatMap((device) => {
    const raw = String(device.dnsName || device.name || "")
      .replace(/\.$/, "")
      .toLowerCase();
    if (!raw.endsWith(".ts.net")) return [];
    const os = String(device.os || "").toLowerCase();
    const phone = os === "ios" || os === "android";
    return [
      {
        name: String(device.hostname || raw.split(".")[0]),
        address: `https://${raw}`,
        phone,
        online: device.online === true,
      },
    ];
  });
  ranked.sort((a, b) => Number(a.phone) - Number(b.phone));
  return {
    online: ranked.filter((item) => item.online).map(({ name, address }) => ({ name, address })),
    offline: ranked.filter((item) => !item.online).length,
  };
}

async function verifyTailscale(secret: string): Promise<{ greeting: string; machines: TailscaleMachine[] }> {
  if (secret.startsWith("tskey-auth-")) {
    throw new Error("Cette clé ajoute un appareil. Sur la page Clés, créez un jeton d'accès API : il commence par tskey-api-.");
  }
  if (!secret.startsWith("tskey-api-")) {
    throw new Error("Il faut le jeton d'accès API, celui qui commence par tskey-api-. La page Clés de Tailscale le crée.");
  }
  let response: Response;
  try {
    response = await fetch("https://api.tailscale.com/api/v2/tailnet/-/devices", {
      headers: { Authorization: `Bearer ${secret}` },
      signal: AbortSignal.timeout(12000),
      redirect: "manual",
    });
  } catch {
    throw new Error("Tailscale n'a pas répondu.");
  }
  if (response.status === 401 || response.status === 403) {
    throw new Error("Tailscale a refusé la clé. Créez un nouveau jeton d'accès API, pas une clé d'appareil.");
  }
  if (!response.ok) throw new Error("Tailscale n'a pas répondu.");
  const listed = machinesFrom(await response.json());
  if (listed.online.length === 0) {
    const detail = listed.offline > 0 ? " Les appareils connus sont éteints." : "";
    return { greeting: `Aucun appareil en ligne.${detail}`, machines: [] };
  }
  const count = listed.online.length;
  return {
    greeting: count === 1 ? "1 appareil en ligne." : `${count} appareils en ligne.`,
    machines: listed.online,
  };
}

export async function tailscaleMachines(): Promise<TailscaleMachine[]> {
  const sql = await getSql();
  const rows = await sql<{ secret: string }>`
    select secret from sprint_models where provider = 'tailscale' and status = 'active' order by created_at desc limit 1`;
  if (!rows[0]) return [];
  try {
    return (await verifyTailscale(rows[0].secret)).machines;
  } catch {
    return [];
  }
}

async function verifyOpenClaw(origin: string, secret: string): Promise<{ model: string; greeting: string }> {
  let listed: Response;
  try {
    listed = await fetch(`${origin}/v1/models`, {
      headers: { Authorization: `Bearer ${secret}` },
      signal: AbortSignal.timeout(12000),
      redirect: "manual",
    });
  } catch {
    throw new Error("OpenClaw ne répond pas depuis ici. Le guide le laisse sur votre ordinateur, visible dans Tailscale.");
  }
  if (listed.status >= 300 && listed.status < 400) throw new Error("Adresse OpenClaw refusée.");
  if (listed.status === 401 || listed.status === 403) throw new Error("OpenClaw a refusé la clé.");
  if (listed.status === 404) throw new Error("Le chat OpenClaw n'est pas activé sur la passerelle.");
  if (!listed.ok) throw new Error("OpenClaw n'a pas répondu.");
  const body = (await listed.json()) as { data?: { id?: string }[] };
  const model = body.data?.map((item) => item.id).find((id): id is string => Boolean(id)) ?? "openclaw/default";
  let response: Response;
  try {
    response = await fetch(`${origin}/v1/chat/completions`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${secret}` },
      body: JSON.stringify({
        model,
        max_tokens: 40,
        temperature: 0,
        messages: [
          {
            role: "system",
            content: `Tu es l'agent de cette clé. Tu réponds uniquement en français, par exactement cette phrase et rien d'autre : ${READY}`,
          },
          { role: "user", content: "Dis ta phrase." },
        ],
      }),
      signal: AbortSignal.timeout(20000),
      redirect: "manual",
    });
  } catch {
    throw new Error("OpenClaw ne répond pas depuis ici. Le guide le laisse sur votre ordinateur, visible dans Tailscale.");
  }
  if (response.status === 401 || response.status === 403) throw new Error("OpenClaw a refusé la clé.");
  if (!response.ok) throw new Error("L'agent OpenClaw n'a pas répondu en français.");
  const reply = (await response.json()) as { choices?: { message?: { content?: string } }[] };
  const text = reply.choices?.[0]?.message?.content?.replace(/\s+/g, " ").trim() ?? "";
  if (!saidReady(text)) throw new Error("L'agent OpenClaw n'a pas répondu en français.");
  return { model, greeting: READY };
}

async function ping(provider: keyof typeof PRESETS, model: string, secret: string): Promise<Probe> {
  const nvidia = provider === "nvidia";
  try {
    const response = await fetch(`${PRESETS[provider].baseUrl}/chat/completions`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${secret}` },
      body: JSON.stringify({
        model,
        max_tokens: nvidia ? 256 : 64,
        temperature: 0,
        messages: [{ role: "user", content: "Réponds en français, en une phrase : prêt." }],
      }),
      signal: AbortSignal.timeout(15000),
    });
    if (response.status === 401 || response.status === 403) return { state: "denied" };
    if (response.status === 404) return { state: "gone", model };
    if (!response.ok) {
      const detail = (await response.text()).replace(/\s+/g, " ").trim().slice(0, 180);
      return { state: "bad", detail: `${PRESETS[provider].label} HTTP ${response.status}${detail ? ` : ${detail}` : "."}` };
    }
    const body = (await response.json()) as {
      choices?: { message?: { content?: string | null; reasoning_content?: string | null } }[];
    };
    const text = visibleReply(body.choices?.[0]?.message);
    if (!text) return { state: "bad", detail: `${model} a répondu vide.` };
    return { state: "ok", greeting: greetingFrom(text) };
  } catch {
    return { state: "bad", detail: `${PRESETS[provider].label} n'a pas répondu.` };
  }
}

function visibleReply(message: { content?: string | null; reasoning_content?: string | null } | undefined): string {
  const content = (message?.content ?? "").replace(/\s+/g, " ").trim();
  if (content) return content;
  return (message?.reasoning_content ?? "").replace(/\s+/g, " ").trim();
}

function greetingFrom(text: string): string {
  if (saidReady(text)) return READY;
  const sentence = text.split(/(?<=[.!?])\s/)[0] ?? text;
  return sentence.slice(0, 180);
}

function uniqueIds(ids: string[]): string[] {
  return ids.filter((id, index, all) => id.length > 0 && all.indexOf(id) === index);
}

function candidatesFor(provider: keyof typeof PRESETS, ids: string[]): string[] {
  const preset = [...PRESETS[provider].models];
  if (provider === "agnes") {
    const live = ids.filter((id) => /^agnes/i.test(id) && !/image|video|embed/i.test(id));
    return uniqueIds(["agnes-3.0-flash", ...live, ...preset]).slice(0, 2);
  }
  if (provider === "nvidia") {
    const live = ids.filter((id) => /^nvidia\/nemotron/i.test(id) && !/embed|reward|safety|parse/i.test(id));
    return uniqueIds([...preset, ...live]).slice(0, 2);
  }
  return uniqueIds([...preset, ...ids]).slice(0, 3);
}

type Probe =
  | { state: "ok"; greeting: string }
  | { state: "denied" }
  | { state: "gone"; model: string }
  | { state: "bad"; detail: string };

async function discover(
  secret: string,
  label: string,
  only?: "agnes" | "nvidia" | "xai" | "openai",
): Promise<{ provider: keyof typeof PRESETS; baseUrl: string; model: string; label: string; greeting: string }> {
  let last = "Cette clé n'a pas répondu.";
  for (const provider of guessOrder(secret, label, only)) {
    const preset = PRESETS[provider];
    let ids: string[] = [];
    try {
      const response = await fetch(`${preset.baseUrl}/models`, {
        headers: { Authorization: `Bearer ${secret}` },
        signal: AbortSignal.timeout(12000),
      });
      if (response.status === 401 || response.status === 403) {
        last = provider === "nvidia" ? "NVIDIA a refusé la clé." : "Clé refusée.";
        continue;
      }
      if (response.ok) {
        const body = (await response.json()) as { data?: { id?: string }[] };
        ids = (body.data ?? []).map((item) => item.id).filter((id): id is string => Boolean(id));
      }
    } catch {
      last = "Pas de réponse.";
    }
    for (const model of candidatesFor(provider, ids)) {
      const probe = await ping(provider, model, secret);
      if (probe.state === "denied") {
        last = provider === "nvidia" ? "NVIDIA a refusé la clé." : "Clé refusée.";
        break;
      }
      if (probe.state === "ok") {
        const given = label.trim();
        return { provider, baseUrl: preset.baseUrl, model, label: given || preset.label, greeting: probe.greeting };
      }
      last = probe.state === "gone" ? `${model} n'est plus disponible.` : probe.detail;
    }
  }
  throw new Error(last);
}

export async function listModels(): Promise<StoredModel[]> {
  const sql = await getSql();
  const rows = await sql<{
    id: string;
    label: string;
    provider: string;
    model: string;
    hint: string;
    is_default: boolean;
    status: string;
    greeting: string | null;
  }>`select id, label, provider, model, hint, is_default, status, greeting from sprint_models order by created_at`;
  return rows.map((row) => ({
    id: row.id,
    label: row.label,
    provider: row.provider,
    model: row.model,
    hint: row.hint,
    isDefault: row.is_default && row.status === "active" && row.provider !== "tailscale",
    status: row.status === "active" ? "active" : "inactive",
    greeting: row.greeting,
  }));
}

export async function saveModel(input: { secret: string; provider: ServiceName; address: string }): Promise<TailscaleMachine[]> {
  const secret = input.secret.replace(/\s+/g, "");
  if (secret.length < 8 || secret.length > 500) throw new Error("Collez la clé en entier.");
  let found: { label: string; provider: string; baseUrl: string; model: string; greeting: string };
  let machines: TailscaleMachine[] = [];
  if (input.provider === "tailscale") {
    const checked = await verifyTailscale(secret);
    machines = checked.machines;
    found = {
      label: NAMES.tailscale,
      provider: "tailscale",
      baseUrl: "https://api.tailscale.com/api/v2",
      model: "tailnet",
      greeting: checked.greeting,
    };
  } else if (input.provider === "openclaw") {
    const origin = openClawOrigin(input.address);
    const checked = await verifyOpenClaw(origin, secret);
    found = { label: NAMES.openclaw, provider: "openclaw", baseUrl: origin, model: checked.model, greeting: checked.greeting };
  } else {
    found = await discover(secret, NAMES[input.provider], input.provider);
  }
  const sql = await getSql();
  const existing = await sql<{ id: string }>`select id from sprint_models`;
  if (existing.length >= 8) throw new Error("Huit clés au plus.");
  const defaults = await sql<{ id: string }>`
    select id from sprint_models where is_default = true and status = 'active' and provider <> 'tailscale'`;
  const makeDefault = found.provider !== "tailscale" && defaults.length === 0;
  if (makeDefault) await sql`update sprint_models set is_default = false`;
  const id = `md_${crypto.randomUUID().slice(0, 8)}`;
  await sql`insert into sprint_models (id, label, provider, base_url, model, secret, hint, is_default, status, greeting)
    values (${id}, ${found.label}, ${found.provider}, ${found.baseUrl}, ${found.model}, ${secret}, ${hintOf(secret)}, ${makeDefault}, 'active', ${found.greeting})`;
  return machines;
}

export async function renameModel(id: string, label: string): Promise<void> {
  if (!/^md_[a-z0-9]+$/i.test(id)) throw new Error("Clé inconnue.");
  const name = label.replace(/\s+/g, " ").trim().slice(0, 40);
  if (!name) throw new Error("Le nom est nécessaire.");
  const sql = await getSql();
  const rows = await sql<{ secret: string }>`select secret from sprint_models where id = ${id}`;
  const secret = rows[0]?.secret;
  if (!secret) throw new Error("Clé inconnue.");
  try {
    const found = await discover(secret, name);
    await sql`update sprint_models
      set label = ${name}, provider = ${found.provider}, base_url = ${found.baseUrl}, model = ${found.model}, status = 'active', greeting = ${found.greeting}
      where id = ${id}`;
  } catch {
    await sql`update sprint_models set label = ${name}, status = 'inactive', greeting = null where id = ${id}`;
  }
}

export async function refreshModels(): Promise<StoredModel[]> {
  const sql = await getSql();
  const rows = await sql<{ id: string; label: string; secret: string; provider: string; base_url: string; model: string }>`
    select id, label, secret, provider, base_url, model from sprint_models`;
  await Promise.all(
    rows.map(async (row) => {
      if (row.provider === "tailscale") {
        try {
          const checked = await verifyTailscale(row.secret);
          await sql`update sprint_models set status = 'active', greeting = ${checked.greeting} where id = ${row.id}`;
        } catch {
          await sql`update sprint_models set status = 'inactive', greeting = null where id = ${row.id}`;
        }
        return;
      }
      if (row.provider === "openclaw") {
        try {
          const checked = await verifyOpenClaw(row.base_url, row.secret);
          await sql`update sprint_models set model = ${checked.model}, status = 'active', greeting = ${checked.greeting} where id = ${row.id}`;
        } catch {
          await sql`update sprint_models set status = 'inactive', greeting = null where id = ${row.id}`;
        }
        return;
      }
      const provider = row.provider as keyof typeof PRESETS;
      const probe = provider in PRESETS ? await ping(provider, row.model, row.secret) : ({ state: "bad", detail: "" } as const);
      if (probe.state === "ok") {
        await sql`update sprint_models set status = 'active', greeting = ${probe.greeting} where id = ${row.id}`;
        return;
      }
      if (probe.state === "denied") {
        await sql`update sprint_models set status = 'inactive', greeting = null where id = ${row.id}`;
      }
    }),
  );
  return listModels();
}

export async function setDefaultModel(id: string): Promise<void> {
  if (!/^md_[a-z0-9]+$/i.test(id)) throw new Error("Modèle inconnu.");
  const sql = await getSql();
  const found = await sql<{ id: string }>`select id from sprint_models where id = ${id} and status = 'active' and provider <> 'tailscale'`;
  if (found.length === 0) throw new Error("Modèle inconnu.");
  await sql`update sprint_models set is_default = false`;
  await sql`update sprint_models set is_default = true where id = ${id}`;
}

export async function deleteModel(id: string): Promise<void> {
  if (!/^md_[a-z0-9]+$/i.test(id)) throw new Error("Modèle inconnu.");
  const sql = await getSql();
  await sql`delete from sprint_models where id = ${id}`;
  const left = await sql<{ id: string }>`
    select id from sprint_models where is_default = true and status = 'active' and provider <> 'tailscale'`;
  if (left.length === 0) {
    await sql`update sprint_models set is_default = false`;
    const first = await sql<{ id: string }>`
      select id from sprint_models where status = 'active' and provider <> 'tailscale' order by created_at limit 1`;
    if (first[0]) await sql`update sprint_models set is_default = true where id = ${first[0].id}`;
  }
}

export async function askBrain(provider: "agnes" | "nvidia", system: string, user: string): Promise<string | null> {
  const sql = await getSql();
  const rows = await sql<{ base_url: string; model: string; secret: string }>`
    select base_url, model, secret from sprint_models
    where provider = ${provider} and status = 'active'
    order by created_at desc limit 1`;
  const chosen = rows[0];
  if (!chosen) return null;
  try {
    const response = await fetch(`${chosen.base_url}/chat/completions`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${chosen.secret}` },
      body: JSON.stringify(chatBody(chosen.base_url, chosen.model, 0.2, 700, [
        { role: "system", content: system },
        { role: "user", content: user.slice(0, 4000) },
      ])),
      signal: AbortSignal.timeout(35000),
    });
    if (!response.ok) {
      const detail = (await response.text()).replace(/\s+/g, " ").trim().slice(0, 180);
      throw new Error(`${provider === "nvidia" ? "NVIDIA" : "Agnès"} HTTP ${response.status}${detail ? ` : ${detail}` : "."}`);
    }
    const body = (await response.json()) as {
      choices?: { message?: { content?: string | null; reasoning_content?: string | null } }[];
    };
    const text = visibleReply(body.choices?.[0]?.message);
    if (!text) throw new Error(`${provider === "nvidia" ? "NVIDIA" : "Agnès"} a répondu vide.`);
    return text.slice(0, 1600);
  } catch (reason) {
    if (reason instanceof Error && reason.message.startsWith(provider === "nvidia" ? "NVIDIA" : "Agnès")) throw reason;
    throw new Error(`${provider === "nvidia" ? "NVIDIA" : "Agnès"} n'a pas répondu.`);
  }
}

export async function proposeText(
  facts: string,
  provider?: keyof typeof PRESETS,
): Promise<{ ok: true; text: string } | { ok: false; error: string }> {
  const sql = await getSql();
  let rows: { base_url: string; model: string; secret: string }[];
  if (provider) {
    rows = await sql<{ base_url: string; model: string; secret: string }>`
      select base_url, model, secret from sprint_models
      where provider = ${provider} and status = 'active'
      order by created_at desc limit 1`;
  } else {
    rows = await sql<{ base_url: string; model: string; secret: string }>`
      select base_url, model, secret from sprint_models
      where is_default = true and status = 'active' and provider <> 'tailscale' limit 1`;
  }
  let chosen = rows[0];
  if (!chosen && !provider) {
    const fallback = await sql<{ base_url: string; model: string; secret: string }>`
      select base_url, model, secret from sprint_models
      where status = 'active' and provider <> 'tailscale' order by created_at desc limit 1`;
    chosen = fallback[0];
  }
  if (!chosen) {
    return {
      ok: false,
      error: provider === "xai"
        ? "Ajoutez et activez une clé Grok (xAI) pour cette réécriture."
        : "Ajoutez ou activez un modèle pour proposer le texte.",
    };
  }
  let response: Response;
  try {
    response = await fetch(`${chosen.base_url}/chat/completions`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${chosen.secret}` },
      body: JSON.stringify(chatBody(chosen.base_url, chosen.model, 0.3, 700, [
        { role: "system", content: SYSTEM },
        { role: "user", content: facts.slice(0, 4000) },
      ])),
      signal: AbortSignal.timeout(35000),
    });
  } catch {
    return { ok: false, error: "Le modèle n'a pas répondu. Le texte d'origine est conservé." };
  }
  if (!response.ok) return { ok: false, error: `Le modèle a répondu ${response.status}. Le texte d'origine est conservé.` };
  const body = (await response.json()) as {
    choices?: { message?: { content?: string | null; reasoning_content?: string | null } }[];
  };
  const text = visibleReply(body.choices?.[0]?.message);
  if (!text) return { ok: false, error: "Le modèle a renvoyé un texte vide." };
  return { ok: true, text: text.slice(0, 2000) };
}

function chatBody(
  baseUrl: string,
  model: string,
  temperature: number,
  maxTokens: number,
  messages: { role: string; content: string }[],
) {
  const nvidia = baseUrl.includes("integrate.api.nvidia.com") || model.startsWith("nvidia/");
  return {
    model,
    temperature,
    max_tokens: nvidia ? Math.max(maxTokens, 256) : maxTokens,
    messages,
  };
}
