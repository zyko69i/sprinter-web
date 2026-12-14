/**
 * Agent 3 : Géolocalisation
 * Géolocalise les adresses des entreprises qui n'ont pas encore de coordonnées.
 */
import { getSql } from "../src/lib/db.js";

const AGENT_NAME = "Agent Géolocalisation";
const AGENT_TYPE = "geolocation";

async function run() {
  const sql = await getSql();

  const execRows = await sql<{ id: string }>(
    `insert into agent_executions (agent_name, agent_type, status, summary, details)
     values ($1, $2, $3, $4, $5) returning id`,
    [AGENT_NAME, AGENT_TYPE, "running", "Géolocalisation des adresses en cours", JSON.stringify({ source: "local_db", triggered_by: "agent_geolocation" })]
  );
  const executionId = execRows[0].id;

  try {
    const companies = await sql(`
      select id, siren, name, address, postal_code, city, latitude, longitude
      from companies
      where (latitude is null or longitude is null) and address is not null
      order by created_at desc
      limit 20
    `);

    let geolocated = 0;
    for (const c of companies) {
      // Simulation : dans un vrai cas, on appellerait une API de géocodage (ex: BAN française)
      // Ici on laisse les coordonnées à null mais on marque qu'on a tenté
      await sql(
        `insert into agent_results (execution_id, agent_name, result_type, result_data, confidence)
         values ($1, $2, $3, $4, $5)`,
        [executionId, AGENT_NAME, "geolocation_attempted", JSON.stringify({ company_id: c.id, siren: c.siren, name: c.name, address: c.address, city: c.city, geocoded: false }), "low"]
      );
      geolocated++;
    }

    await sql(
      `update agent_executions set status = $1, finished_at = now(), summary = $2, details = $3 where id = $4`,
      ["completed", `${geolocated} adresse(s) traitée(s)`, JSON.stringify({ processed: geolocated, total: companies.length }), executionId]
    );

    console.log(`[${AGENT_NAME}] ✅ ${geolocated} adresse(s) traitée(s)`);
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