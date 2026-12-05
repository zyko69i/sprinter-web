import { createFileRoute } from "@tanstack/react-router";
import { DiscussionPage } from "@/sprintlead/interfaces/web_app/discussion-page";

export const Route = createFileRoute("/discussion")({
  component: DiscussionPage,
  head: () => ({ meta: [{ title: "Discussion — Sprintlead" }] }),
});
