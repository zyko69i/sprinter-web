import { createFileRoute } from "@tanstack/react-router";
import { MissionsPage } from "@/sprintlead/interfaces/web_app/missions-page";

export const Route = createFileRoute("/")({
  component: MissionsPage,
  head: () => ({ meta: [{ title: "Missions — Sprintlead" }] }),
});
