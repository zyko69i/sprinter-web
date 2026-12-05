import { createFileRoute } from "@tanstack/react-router";
import { CompaniesPage } from "@/sprintlead/interfaces/web_app/companies-page";

export const Route = createFileRoute("/companies/")({
  component: CompaniesPage,
  head: () => ({ meta: [{ title: "Entreprises — Sprintlead" }] }),
});
