import { createFileRoute } from "@tanstack/react-router";
import { KeyBox } from "@/sprintlead/interfaces/web_app/key-box";

export const Route = createFileRoute("/modeles")({
  component: function Modeles() {
    return (
      <main className="mx-auto w-full max-w-3xl px-4 py-8 md:px-8 md:py-12">
        <KeyBox />
      </main>
    );
  },
  head: () => ({ meta: [{ title: "Clé — Sprintlead" }] }),
});
