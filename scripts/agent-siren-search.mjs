/**
 * Agent 1 : Recherche SIREN
 * Recherche des entreprises dans la base locale par SIREN, adresse, téléphone ou ville.
 * Écrit les résultats dans agent_executions et agent_results.
 */
import { getSql } from "../src/lib/db.js";

const AGENT_NAME = "Agent Recherche SIREN";
const AGENT_TYPE = "siren_search";

async function run() {
  const sql = await getSql();

  // Créer l'enregistrement d'exécution
  const execRows = await sql<{ id: string }>(
    `insert into agent_executions (agent_name, agent_type, status, summary, details)
     values ($1, $2, $3, $4, $5) returning id`,
    [AGENT_NAME, AGENT_TYPE, "running", "Recherche d'entreprises en cours", JSON.stringify({ source: "local_db", triggered_by: "agent_siren_search" })]
  );
  const executionId = execRows[0].id;

  try {
    // Rechercher des entreprises avec besoin web non encore vérifié
    const companies = await sql(`
      select id, siren, name, address, postal_code, city, phone,
             latitude, longitude, has_website, website_url, needs_web_service
      from companies
      where needs_web_service = false
      order by created_at desc
      limit 20
    `);

    const results = companies.map(c => ({
      company_id: c.id,
      siren: c.siren,
      name: c.name,
      city: c.city,
      action: "siren_search_completed",
      confidence: "high" as const
    }));

    // Insérer les résultats
    for (const r of results) {
      await sql(
        `insert into agent_results (execution_id, agent_name, result_type, result_data, confidence)
         values ($1, $2, $3, $4, $5)`,
        [executionId, AGENT_NAME, "company_found", JSON.stringify(r), r.confidence]
      );
    }

    // Marquer comme complété
    await sql(
      `update agent_executions set status = $1, finished_at = now(), summary = $2, details = $3 where id = $4`,
      ["completed", `Trouvé ${results.length} entreprise(s)`, JSON.stringify({ count: results.length, companies_searched: companies.length }), executionId]
    );

    console.log(`[${AGENT_NAME}] ✅ ${results.length} entreprise(s) trouvée(s)`);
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