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

export type DeskLine = { id: string; speaker: string; body: string };

export async function listDesk(): Promise<DeskLine[]> {
  const sql = await getSql();
  const rows = await sql<{ id: string; brain: string; role: string; body: string }>`
    select id, brain, role, body from sprint_chat order by created_at desc limit 40`;
  return rows.reverse().map((row) => ({
    id: row.id,
    speaker: row.role === "user" ? "Vous" : NAMES[row.brain as "agnes" | "nvidia"] ?? "Maison",
    body: row.body,
  }));
}

export async function sendDesk(text: string): Promise<DeskLine[]> {
  const body = text.replace(/\s+/g, " ").trim();
  if (body.length < 1 || body.length > 2000) throw new Error("Écrivez un message.");
  const sql = await getSql();
  const userId = `ms_${crypto.randomUUID().slice(0, 8)}`;
  await sql`insert into sprint_chat (id, brain, role, body) values (${userId}, 'desk', 'user', ${body})`;
  const notes = await sql<{ title: string; body: string }>`
    select title, body from sprint_returns where order_id = (select id from sprint_orders order by created_at desc limit 1)`;
  const dossier = notes.map((row) => `${row.title}\n${row.body}`).join("\n\n").slice(0, 2500);
  const prior = (await listDesk()).map((line) => `${line.speaker} : ${line.body}`).join("\n");
  const rule =
    "Tu parles français, en peu de mots. Tu lis ce que l'autre cerveau a dit et tu ne le répètes pas. Tu n'inventes ni entreprise, ni site, ni chiffre. Tu t'en tiens au dossier s'il existe.";
  const agnes = await askBrain("agnes", `Tu es Agnès. NVIDIA travaille avec toi. ${rule}`, `${dossier ? `Dossier :\n${dossier}\n\n` : ""}${prior}`);
  if (agnes) {
    await sql`insert into sprint_chat (id, brain, role, body) values (${`ms_${crypto.randomUUID().slice(0, 8)}`}, 'agnes', 'assistant', ${agnes})`;
  }
  const after = (await listDesk()).map((line) => `${line.speaker} : ${line.body}`).join("\n");
  const nvidia = await askBrain(
    "nvidia",
    `Tu es NVIDIA. Agnès travaille avec toi. ${rule}`,
    `${dossier ? `Dossier :\n${dossier}\n\n` : ""}${after}`,
  );
  if (nvidia) {
    await sql`insert into sprint_chat (id, brain, role, body) values (${`ms_${crypto.randomUUID().slice(0, 8)}`}, 'nvidia', 'assistant', ${nvidia})`;
  }
  if (!agnes && !nvidia) {
    await sql`insert into sprint_chat (id, brain, role, body) values (${`ms_${crypto.randomUUID().slice(0, 8)}`}, 'desk', 'assistant', ${"Les deux clés sont éteintes. Activez-en une, plus bas."})`;
  }
  return listDesk();
}

