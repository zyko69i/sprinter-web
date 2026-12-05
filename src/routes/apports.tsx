import { createFileRoute } from "@tanstack/react-router";
import { ApportsPage } from "@/sprintlead/interfaces/web_app/apports-page";

export const Route = createFileRoute("/apports")({
  component: ApportsPage,
  head: () => ({ meta: [{ title: "Apports — Sprintlead" }] }),
});
