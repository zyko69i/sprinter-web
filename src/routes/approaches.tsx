import { createFileRoute } from "@tanstack/react-router";
import { ApproachesPage } from "@/sprintlead/interfaces/web_app/approaches-page";

export const Route = createFileRoute("/approaches")({
  component: ApproachesPage,
  head: () => ({ meta: [{ title: "Approches — Sprintlead" }] }),
});
