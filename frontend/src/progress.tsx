import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import { api } from "./api";

type Progress = {
  total_xp: number;
  level: number;
  completed_scenarios: string[];
  achievements: { key: string; name: string; unlocked_at: string }[];
};

type Ctx = {
  progress: Progress | null;
  refresh: () => Promise<void>;
  completeScenario: (slug: string, xp: number) => Promise<void>;
  reset: () => Promise<void>;
};

const ProgressContext = createContext<Ctx | null>(null);

export function ProgressProvider({ children }: { children: React.ReactNode }) {
  const [progress, setProgress] = useState<Progress | null>(null);

  const refresh = useCallback(async () => {
    try {
      const p = await api.progress();
      setProgress(p);
    } catch (e) {
      console.log("progress refresh failed", e);
    }
  }, []);

  const completeScenario = useCallback(async (slug: string, xp: number) => {
    const p = await api.completeScenario(slug, xp);
    setProgress(p);
  }, []);

  const reset = useCallback(async () => {
    const p = await api.resetProgress();
    setProgress(p);
  }, []);

  useEffect(() => {
    // eager seed & refresh
    api.seed().catch(() => {}).finally(() => refresh());
  }, [refresh]);

  return (
    <ProgressContext.Provider value={{ progress, refresh, completeScenario, reset }}>
      {children}
    </ProgressContext.Provider>
  );
}

export function useProgress() {
  const ctx = useContext(ProgressContext);
  if (!ctx) throw new Error("useProgress must be used within ProgressProvider");
  return ctx;
}
