import { createFileRoute } from "@tanstack/react-router";
import { MissionsPage } from "@/sprintlead/interfaces/web_app/missions-page";
import { CompanySearch } from "@/components/company-search";

export const Route = createFileRoute("/")({
  component: HomePage,
  head: () => ({ meta: [{ title: "Accueil — Sprintlead" }] }),
});

function HomePage() {
  return (
    <div className="space-y-8">
      <CompanySearch />
      <div className="border-t border-line pt-6">
        <MissionsPage />
      </div>
    </div>
  );
}
