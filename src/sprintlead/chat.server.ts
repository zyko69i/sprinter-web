import { getSql } from "@/lib/db";
import { askBrain } from "./models.server";

export type ChatLine = { id: string; role: "user" | "assistant"; body: string };

const NAMES = { agnes: "Agnès", nvidia: "NVIDIA" } as const;

export async function listChat(brain: "agnes" | "nvidia"): Promise<ChatLine[]> {
  const sql = await getSql();
  const rows = await sql<{ id: string; role: string; body: string }>`
    select id, role, body from sprint_chat where brain = ${brain} order by created_at desc limit 30`;
  return rows.reverse().map((row) => ({
    id: row.id,
    role: row.role === "assistant" ? "assistant" : "user",
    body: row.body,
  }));
}

export async function sendChat(brain: "agnes" | "nvidia", text: string): Promise<ChatLine[]> {
  const body = text.replace(/\s+/g, " ").trim();
  if (body.length < 1 || body.length > 2000) throw new Error("Écrivez un message.");
  const sql = await getSql();
  const userId = `ms_${crypto.randomUUID().slice(0, 8)}`;
  await sql`insert into sprint_chat (id, brain, role, body) values (${userId}, ${brain}, 'user', ${body})`;
  const history = await listChat(brain);
  const notes = await sql<{ title: string; body: string }>`
    select title, body from sprint_returns where order_id = (select id from sprint_orders order by created_at desc limit 1)`;
  const dossier = notes.map((row) => `${row.title}\n${row.body}`).join("\n\n").slice(0, 1000);
  const previous = history
    .slice(0, -1)
    .map((line) => `${line.role === "assistant" ? NAMES[brain] : "Utilisateur"} : ${line.body}`)
    .join("\n")
    .slice(-1600);
  const prompt = [
    dossier ? `Dossier du chantier :\n${dossier}` : "",
    previous ? `Historique récent :\n${previous}` : "",
    `Message actuel :\n${body.slice(0, 1200)}`,
  ].filter(Boolean).join("\n\n").slice(0, 4000);
  let reply: string | null = null;
  try {
    reply = await askBrain(
      brain,
      `Tu es ${NAMES[brain]}. Tu parles français, simplement. Tu pilotes les ouvriers, tu ne les remplaces pas. Tu n'inventes ni entreprise, ni site, ni chiffre. Tu tiens compte de l'historique et du dossier fournis. Tu ne dis pas qu'un message a été envoyé.`,
      prompt,
    );
  } catch (reason) {
    reply = reason instanceof Error ? reason.message : "Pas de réponse.";
  }
  const answer = reply ?? `${NAMES[brain]} n'est pas connectée. Collez sa clé sur l'accueil.`;
  const answerId = `ms_${crypto.randomUUID().slice(0, 8)}`;
  await sql`insert into sprint_chat (id, brain, role, body) values (${answerId}, ${brain}, 'assistant', ${answer})`;
  return listChat(brain);
}
