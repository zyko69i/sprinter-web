/**
 * Agent 2 : Vérification Web
 * Vérifie si chaque entreprise a un site web en consultant les données connues.
 * Met à jour has_website et website_url dans la table companies.
 */
import { getSql } from "../src/lib/db.js";

const AGENT_NAME = "Agent Vérification Web";
const AGENT_TYPE = "web_check";

async function run() {
  const sql = await getSql();

  const execRows = await sql<{ id: string }>(
    `insert into agent_executions (agent_name, agent_type, status, summary, details)
     values ($1, $2, $3, $4, $5) returning id`,
    [AGENT_NAME, AGENT_TYPE, "running", "Vérification des sites web en cours", JSON.stringify({ source: "local_db", triggered_by: "agent_web_check" })]
  );
  const executionId = execRows[0].id;

  try {
    const companies = await sql(`
      select id, siren, name, website_url, has_website
      from companies
      where has_website = false or website_url is null
      order by created_at desc
      limit 20
    `);

    let updated = 0;
    for (const c of companies) {
      // Simulation : on marque comme vérifié (dans un vrai cas, on ferait une requête HTTP)
      const hasWebsite = !!c.website_url;
      await sql(
        `update companies set has_website = $1 where id = $2`,
        [hasWebsite, c.id]
      );

      await sql(
        `insert into agent_results (execution_id, agent_name, result_type, result_data, confidence)
         values ($1, $2, $3, $4, $5)`,
        [executionId, AGENT_NAME, "website_checked", JSON.stringify({ company_id: c.id, siren: c.siren, name: c.name, has_website: hasWebsite }), "medium"]
      );
      updated++;
    }

    await sql(
      `update agent_executions set status = $1, finished_at = now(), summary = $2, details = $3 where id = $4`,
      ["completed", `${updated} site(s) web vérifié(s)`, JSON.stringify({ checked: updated, total: companies.length }), executionId]
    );

    console.log(`[${AGENT_NAME}] ✅ ${updated} site(s) web vérifié(s)`);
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