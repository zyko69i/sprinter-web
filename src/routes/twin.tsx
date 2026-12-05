import { createFileRoute } from "@tanstack/react-router";
import { TwinPage } from "@/sprintlead/interfaces/twin_view/twin-page";

export const Route = createFileRoute("/twin")({
  component: TwinPage,
  head: () => ({ meta: [{ title: "Comparaison — Sprintlead" }] }),
});
