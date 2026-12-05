import { createFileRoute } from "@tanstack/react-router";
import { CompanySheet } from "@/sprintlead/interfaces/web_app/company-sheet";

export const Route = createFileRoute("/companies/$id")({
  component: CompanyRoute,
  head: () => ({ meta: [{ title: "Fiche — Sprintlead" }] }),
});

function CompanyRoute() {
  const { id } = Route.useParams();
  return <CompanySheet id={id} />;
}
