import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import { api, type UserProgress } from "./api";

type Ctx = {
  progress: UserProgress | null;
  refresh: () => Promise<void>;
  completeScenario: (slug: string, xp: number) => Promise<void>;
  reset: () => Promise<void>;
};

const ProgressContext = createContext<Ctx | null>(null);

export function ProgressProvider({ children }: { children: React.ReactNode }) {
  const [progress, setProgress] = useState<UserProgress | null>(null);

  const refresh = useCallback(async () => {
    setProgress(await api.progress());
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
    refresh().catch((error: unknown) => console.error("Local progress could not be loaded.", error));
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
