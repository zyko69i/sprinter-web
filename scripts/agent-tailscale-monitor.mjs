/**
 * Agent 5 : Surveillance Tailscale
 * Vérifie l'état des appareils Tailscale via l'API locale et écrit les résultats.
 */
import { getSql } from "../src/lib/db.js";

const AGENT_NAME = "Agent Surveillance Tailscale";
const AGENT_TYPE = "tailscale_monitor";

async function run() {
  const sql = await getSql();

  const execRows = await sql<{ id: string }>(
    `insert into agent_executions (agent_name, agent_type, status, summary, details)
     values ($1, $2, $3, $4, $5) returning id`,
    [AGENT_NAME, AGENT_TYPE, "running", "Surveillance Tailscale en cours", JSON.stringify({ source: "local_api", triggered_by: "agent_tailscale_monitor" })]
  );
  const executionId = execRows[0].id;

  try {
    // Appeler l'API locale de statut Tailscale
    const res = await fetch("http://localhost:5173/api/tailscale/status");
    const data = await res.json();

    const devices = data.devices || [];
    let online = 0;
    let offline = 0;

    for (const d of devices) {
      if (d.connected) online++;
      else offline++;

      await sql(
        `insert into agent_results (execution_id, agent_name, result_type, result_data, confidence)
         values ($1, $2, $3, $4, $5)`,
        [executionId, AGENT_NAME, "device_status", JSON.stringify({ device: d.hostname || d.name, os: d.os, ip: d.ip, connected: d.connected, last_seen: d.last_seen }), "high"]
      );
    }

    await sql(
      `update agent_executions set status = $1, finished_at = now(), summary = $2, details = $3 where id = $4`,
      ["completed", `${online} en ligne, ${offline} hors ligne`, JSON.stringify({ total: devices.length, online, offline }), executionId]
    );

    console.log(`[${AGENT_NAME}] ✅ ${online} en ligne, ${offline} hors ligne`);
  } catch (err) {
    // Si l'API n'est pas accessible, on marque comme échoué mais on garde la trace
    await sql(
      `update agent_executions set status = $1, finished_at = now(), summary = $2 where id = $3`,
      ["failed", `API non accessible: ${err instanceof Error ? err.message : String(err)}`, executionId]
    );
    console.error(`[${AGENT_NAME}] ❌ ${err}`);
    throw err;
  }
}

run().catch(err => {
  console.error(`[${AGENT_NAME}] ❌ Échec critique`, err);
  process.exit(1);
});