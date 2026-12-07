import { createFileRoute } from "@tanstack/react-router";
import { getSql } from "@/lib/db";

export const Route = createFileRoute("/api/companies/search")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        try {
          const sql = await getSql();
          const url = new URL(request.url);
          const siren = url.searchParams.get("siren");
          const address = url.searchParams.get("address");
          const phone = url.searchParams.get("phone");
          const city = url.searchParams.get("city");
          let query = "select id, siren, name, address, postal_code, city, phone, latitude, longitude, has_website, website_url, needs_web_service, notes, created_at, updated_at from companies where 1=1";
          const params = [];
          if (siren) { params.push("%" + siren + "%"); query += " and siren ilike $" + params.length; }
          if (address) { params.push("%" + address + "%"); query += " and address ilike $" + params.length; }
          if (phone) { params.push("%" + phone + "%"); query += " and phone ilike $" + params.length; }
          if (city) { params.push("%" + city + "%"); query += " and city ilike $" + params.length; }
          query += " order by created_at desc limit 50";
          const rows = await sql(query, params);
          return new Response(JSON.stringify({ companies: rows }), { headers: { "content-type": "application/json" } });
        } catch (err) {
          return new Response(JSON.stringify({ error: err instanceof Error ? err.message : String(err) }), { status: 500, headers: { "content-type": "application/json" } });
        }
      },
    },
  },
});