import { createFileRoute } from "@tanstack/react-router";
import { ConsolePage } from "@/sprintlead/interfaces/agent_console/console-page";

export const Route = createFileRoute("/console")({
  component: ConsolePage,
  head: () => ({ meta: [{ title: "Ce qui a été lu — Sprintlead" }] }),
});
