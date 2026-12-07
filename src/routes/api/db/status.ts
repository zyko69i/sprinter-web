import { createFileRoute } from "@tanstack/react-router";
import { getSql } from "@/lib/db";

export const Route = createFileRoute("/api/db/status")({
  server: {
    handlers: {
      GET: async () => {
        try {
          const sql = await getSql();
          const rows = await sql<{ version: string }>`select version() as version`;
          const tables = await sql<{ name: string }>(
            "select table_name as name from information_schema.tables where table_schema = 'public' order by table_name",
          );
          return new Response(
            JSON.stringify({
              status: "connected",
              backend: "pglite",
              location: "/home/moha/.openclaw/workspace/sprinter-web/.pglite-data",
              version: rows[0]?.version ?? "unknown",
              tables: tables.map((t) => t.name),
            }),
            { headers: { "content-type": "application/json" } },
          );
        } catch (err) {
          return new Response(
            JSON.stringify({ status: "error", error: err instanceof Error ? err.message : String(err) }),
            { status: 500, headers: { "content-type": "application/json" } },
          );
        }
      },
    },
  },
});