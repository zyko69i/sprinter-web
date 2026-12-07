import { createFileRoute } from "@tanstack/react-router";
import { getSql } from "@/lib/db";

export const Route = createFileRoute("/api/db/tables")({
  server: {
    handlers: {
      GET: async () => {
        try {
          const sql = await getSql();
          const tables = await sql<{ name: string; type: string }>(
            "select table_name as name, 'BASE TABLE' as type from information_schema.tables where table_schema = 'public' order by table_name",
          );
          return new Response(
            JSON.stringify({ tables }),
            { headers: { "content-type": "application/json" } },
          );
        } catch (err) {
          return new Response(
            JSON.stringify({ error: err instanceof Error ? err.message : String(err) }),
            { status: 500, headers: { "content-type": "application/json" } },
          );
        }
      },
    },
  },
});