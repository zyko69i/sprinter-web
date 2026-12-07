import { createFileRoute } from "@tanstack/react-router";
import { getSql } from "@/lib/db";

export const Route = createFileRoute("/api/companies/$id/needs-web")({
  server: {
    handlers: {
      PATCH: async ({ params }) => {
        try {
          const { id } = params;
          const sql = await getSql();
          const rows = await sql<{ id: string; needs_web_service: boolean }>(
            "update companies set needs_web_service = true, updated_at = now() where id = $1 returning id, needs_web_service",
            [id],
          );
          if (rows.length === 0) {
            return new Response(JSON.stringify({ error: "Entreprise non trouvée" }), { status: 404, headers: { "content-type": "application/json" } });
          }
          return new Response(JSON.stringify({ company: rows[0] }), { headers: { "content-type": "application/json" } });
        } catch (err) {
          return new Response(JSON.stringify({ error: err instanceof Error ? err.message : String(err) })), { status: 500, headers: { "content-type": "application/json" } });
        }
      },
    },
  },
});