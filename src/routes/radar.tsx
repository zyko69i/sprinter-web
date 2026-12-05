import { createFileRoute } from "@tanstack/react-router";
import { RadarPage } from "@/sprintlead/interfaces/web_app/radar-page";

export const Route = createFileRoute("/radar")({
  component: RadarPage,
  head: () => ({ meta: [{ title: "Radar — Sprintlead" }] }),
});
