import { createFileRoute } from "@tanstack/react-router";
import { getSql } from "@/lib/db";

export const Route = createFileRoute("/api/db/execute")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const { sql: query } = await request.json();
          if (!query || typeof query !== "string") {
            return new Response(
              JSON.stringify({ error: "Missing 'sql' in request body" }),
              { status: 400, headers: { "content-type": "application/json" } },
            );
          }
          const sql = await getSql();
          const rows = await sql(query);
          return new Response(
            JSON.stringify({ ok: true, rows, count: rows.length }),
            { headers: { "content-type": "application/json" } },
          );
        } catch (err) {
          return new Response(
            JSON.stringify({ ok: false, error: err instanceof Error ? err.message : String(err) }),
            { status: 400, headers: { "content-type": "application/json" } },
          );
        }
      },
    },
  },
});