/**
 * Agent 4 : Détection Besoin Web
 * Détecte les entreprises qui ont besoin d'un service web (pas de site, ou site inactif).
 * Met à jour needs_web_service dans la table companies.
 */
import { getSql } from "../src/lib/db.js";

const AGENT_NAME = "Agent Détection Besoin Web";
const AGENT_TYPE = "web_need_detection";

async function run() {
  const sql = await getSql();

  const execRows = await sql<{ id: string }>(
    `insert into agent_executions (agent_name, agent_type, status, summary, details)
     values ($1, $2, $3, $4, $5) returning id`,
    [AGENT_NAME, AGENT_TYPE, "running", "Détection des besoins web en cours", JSON.stringify({ source: "local_db", triggered_by: "agent_web_need_detection" })]
  );
  const executionId = execRows[0].id;

  try {
    const companies = await sql(`
      select id, siren, name, has_website, website_url, needs_web_service
      from companies
      where needs_web_service = false
      order by created_at desc
      limit 20
    `);

    let detected = 0;
    for (const c of companies) {
      // Détection : besoin web si pas de site web
      const needsWeb = !c.has_website || !c.website_url;
      if (needsWeb) {
        await sql(
          `update companies set needs_web_service = true where id = $1`,
          [c.id]
        );
        await sql(
          `insert into agent_results (execution_id, agent_name, result_type, result_data, confidence)
           values ($1, $2, $3, $4, $5)`,
          [executionId, AGENT_NAME, "web_need_detected", JSON.stringify({ company_id: c.id, siren: c.siren, name: c.name, reason: "no_website" }), "high"]
        );
        detected++;
      }
    }

    await sql(
      `update agent_executions set status = $1, finished_at = now(), summary = $2, details = $3 where id = $4`,
      ["completed", `${detected} besoin(s) web détecté(s)`, JSON.stringify({ detected: detected, total: companies.length }), executionId]
    );

    console.log(`[${AGENT_NAME}] ✅ ${detected} besoin(s) web détecté(s)`);
  } catch (err) {
    await sql(
      `update agent_executions set status = $1, finished_at = now(), summary = $2 where id = $3`,
      ["failed", `Erreur: ${err instanceof Error ? err.message : String(err)}`, executionId]
    );
    console.error(`[${AGENT_NAME}] ❌ ${err}`);
    throw err;
  }
}

run().catch(err => {
  console.error(`[${AGENT_NAME}] ❌ Échec critique`, err);
  process.exit(1);
});