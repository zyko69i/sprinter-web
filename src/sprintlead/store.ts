import { create } from "zustand";
import { persist } from "zustand/middleware";
import { runMission } from "./engines/agent.engine";
import { applyRadarPass, nextRunIso } from "./monitoring/radar.scheduler";
import type { ApprovalStatus, DraftChannel, Mission, MissionRun, RadarFrequency } from "./types";

export const DEMO_NOW = "2026-12-05T18:30:00.000Z";

const DEMO_MISSION: Mission = {
  id: "ms_demo_lyon",
  name: "Plombiers Lyon — prise de rendez-vous",
  target: "plombier",
  city: "Lyon",
  offer: "Un site clair et une prise de rendez-vous pour les appels que l'artisan ne peut pas prendre.",
  playbookId: "plomberie",
  frequency: "weekly",
  createdAt: "2026-12-01T09:00:00.000Z",
  lastRunAt: DEMO_NOW,
  nextRunAt: nextRunIso(DEMO_NOW, "weekly"),
};

const demo = runMission(DEMO_MISSION, DEMO_NOW);

export type MissionInput = {
  name: string;
  target: string;
  city: string;
  offer: string;
  playbookId: string;
  frequency: RadarFrequency;
};

type SprintState = {
  missions: Mission[];
  runs: Record<string, MissionRun>;
  activeMissionId: string;
  approvals: Record<string, ApprovalStatus>;
  edits: Record<string, string>;
  setActive: (id: string) => void;
  createMission: (input: MissionInput, now?: string) => string;
  setApproval: (companyId: string, channel: DraftChannel, status: ApprovalStatus) => void;
  setEdit: (key: string, body: string) => void;
  runRadar: (missionId: string, now?: string) => void;
};

export const useSprintStore = create<SprintState>()(
  persist(
    (set) => ({
      missions: [DEMO_MISSION],
      runs: { [DEMO_MISSION.id]: demo.run },
      activeMissionId: DEMO_MISSION.id,
      approvals: {},
      edits: {},
      setActive: (id) => set({ activeMissionId: id }),
      createMission: (input, now = new Date().toISOString()) => {
        const id = `ms_${Math.random().toString(36).slice(2, 10)}`;
        const draft: Mission = {
          ...input,
          id,
          createdAt: now,
          lastRunAt: now,
          nextRunAt: null,
        };
        const result = runMission(draft, now);
        const mission: Mission = { ...draft, nextRunAt: result.nextRunAt };
        set((state) => ({
          missions: [mission, ...state.missions],
          runs: { ...state.runs, [id]: result.run },
          activeMissionId: id,
        }));
        return id;
      },
      setApproval: (companyId, channel, status) =>
        set((state) => ({
          approvals: { ...state.approvals, [`${companyId}:${channel}`]: status },
        })),
      setEdit: (key, body) =>
        set((state) => ({
          edits: { ...state.edits, [key]: body },
        })),
      runRadar: (missionId, now = new Date().toISOString()) =>
        set((state) => {
          const mission = state.missions.find((item) => item.id === missionId);
          const run = state.runs[missionId];
          if (!mission || !run) return state;
          const next = applyRadarPass(run, mission, now);
          return {
            runs: { ...state.runs, [missionId]: next },
            missions: state.missions.map((item) =>
              item.id === missionId
                ? { ...item, lastRunAt: now, nextRunAt: nextRunIso(now, item.frequency) }
                : item,
            ),
          };
        }),
    }),
    {
      name: "sprintlead-v1",
      skipHydration: true,
      partialize: (state) => ({
        missions: state.missions,
        runs: state.runs,
        activeMissionId: state.activeMissionId,
        approvals: state.approvals,
        edits: state.edits,
      }),
    },
  ),
);

