import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/agency/intake")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { receiveAgencyReport } = await import("@/sprintlead/agency.server");
        return receiveAgencyReport(request);
      },
    },
  },
});
