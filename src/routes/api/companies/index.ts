import { createFileRoute } from "@tanstack/react-router";
import { getSql } from "@/lib/db";

export const Route = createFileRoute("/api/companies")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const body = await request.json();
          const sql = await getSql();
          const rows = await sql<{ id: string }>(
            "insert into companies (siren, name, address, postal_code, city, phone, latitude, longitude, website_url, needs_web_service, notes) values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11) returning id",
            [body.siren || null, body.name || null, body.address || null, body.postal_code || null, body.city || null, body.phone || null, body.latitude || null, body.longitude || null, body.website_url || null, body.needs_web_service || false, body.notes || null],
          );
          return new Response(JSON.stringify({ company: { id: rows[0].id, siren: body.siren, name: body.name, address: body.address, postal_code: body.postal_code, city: body.city, phone: body.phone, latitude: body.latitude, longitude: body.longitude, has_website: !!body.website_url, website_url: body.website_url, needs_web_service: !!body.needs_web_service, notes: body.notes } }), { status: 201, headers: { "content-type": "application/json" } });
        } catch (err) {
          return new Response(JSON.stringify({ error: err instanceof Error ? err.message : String(err) }), { status: 500, headers: { "content-type": "application/json" } });
        }
      },
    },
  },
});