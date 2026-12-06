import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { activateMission, createMission, listWorkspace, prepareSale, runRadarPass, saveDraftEdit, setDraftApproval } from "./api";
import type { MissionInput } from "./api";
import type { ApprovalStatus, DraftChannel, Workspace } from "./types";

type SprintContextValue = {
  workspace: Workspace | null;
  loading: boolean;
  busy: string | null;
  error: string | null;
  refresh: () => Promise<void>;
  create: (input: MissionInput) => Promise<void>;
  activate: (id: string) => Promise<void>;
  approve: (missionId: string, companyId: string, channel: DraftChannel, status: ApprovalStatus) => Promise<void>;
  edit: (missionId: string, companyId: string, channel: DraftChannel, body: string) => void;
  radar: (missionId: string) => Promise<void>;
  prepare: (missionId: string, companyIds: string[]) => Promise<void>;
};

const editTimers = new Map<string, ReturnType<typeof setTimeout>>();

const SprintContext = createContext<SprintContextValue | null>(null);

const EMPTY: Workspace = { missions: [], runs: {}, activeMissionId: null, approvals: {}, edits: {} };

export function SprintProvider({ children }: { children: React.ReactNode }) {
  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function refresh() {
    const next = await listWorkspace();
    setWorkspace(next);
  }

  useEffect(() => {
    let alive = true;
    listWorkspace()
      .then((next) => {
        if (alive) setWorkspace(next);
      })
      .catch((reason: unknown) => {
        if (alive) setError(reason instanceof Error ? reason.message : "Lecture impossible.");
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, []);

  const value = useMemo<SprintContextValue>(
    () => ({
      workspace,
      loading,
      busy,
      error,
      refresh,
      create: async (input) => {
        setBusy("extraction");
        setError(null);
        try {
          setWorkspace(await createMission({ data: input }));
        } catch (reason) {
          setError(reason instanceof Error ? reason.message : "L'extraction a échoué.");
          throw reason;
        } finally {
          setBusy(null);
        }
      },
      activate: async (id) => {
        setError(null);
        try {
          setWorkspace(await activateMission({ data: { id } }));
        } catch (reason) {
          setError(reason instanceof Error ? reason.message : "Impossible de changer de mission.");
        }
      },
      approve: async (missionId, companyId, channel, status) => {
        setError(null);
        try {
          setWorkspace(await setDraftApproval({ data: { missionId, companyId, channel, status } }));
        } catch (reason) {
          setError(reason instanceof Error ? reason.message : "Impossible d'enregistrer la validation.");
        }
      },
      edit: (missionId, companyId, channel, body) => {
        const key = `${missionId}:${companyId}:${channel}`;
        setWorkspace((current) => (current ? { ...current, edits: { ...current.edits, [key]: body } } : current));
        const pending = editTimers.get(key);
        if (pending) clearTimeout(pending);
        editTimers.set(
          key,
          setTimeout(() => {
            void saveDraftEdit({ data: { missionId, companyId, channel, body } }).catch((reason: unknown) => {
              setError(reason instanceof Error ? reason.message : "Le brouillon n'a pas été enregistré.");
            });
          }, 400),
        );
      },
      radar: async (missionId) => {
        setBusy("radar");
        setError(null);
        try {
          setWorkspace(await runRadarPass({ data: { missionId } }));
        } catch (reason) {
          setError(reason instanceof Error ? reason.message : "Le radar n'a pas pu relire les sources.");
          throw reason;
        } finally {
          setBusy(null);
        }
      },
      prepare: async (missionId, companyIds) => {
        setBusy("sale");
        setError(null);
        try {
          setWorkspace(await prepareSale({ data: { missionId, companyIds } }));
        } catch (reason) {
          setError(reason instanceof Error ? reason.message : "La vente n'a pas pu être préparée.");
          throw reason;
        } finally {
          setBusy(null);
        }
      },
    }),
    [workspace, loading, busy, error],
  );

  return <SprintContext.Provider value={value}>{children}</SprintContext.Provider>;
}

export function useSprint() {
  const value = useContext(SprintContext);
  if (!value) throw new Error("Sprintlead n'est pas monté.");
  return value;
}

export function useWorkspace(): Workspace {
  return useSprint().workspace ?? EMPTY;
}
