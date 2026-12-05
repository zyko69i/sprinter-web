import { createFileRoute } from "@tanstack/react-router";
import { MissionForm } from "@/sprintlead/interfaces/web_app/mission-form";

export const Route = createFileRoute("/mission/new")({
  component: MissionForm,
  head: () => ({ meta: [{ title: "Nouvelle mission — Sprintlead" }] }),
});
