"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { ResumeFile, Settings, TranscriptLine } from "./types";

const DEFAULT_SETTINGS: Settings = {
  role: "Product Designer",
  company: "",
  seniority: "Mid-level (3–5 yrs)",
  type: "mixed",
  length: 30,
  style: "realistic",
};

interface InterviewState {
  resume: ResumeFile | null;
  settings: Settings;
  transcript: TranscriptLine[];
  elapsed: number;
}

interface InterviewContext extends InterviewState {
  setResume: (r: ResumeFile | null) => void;
  updateSettings: (patch: Partial<Settings>) => void;
  saveResult: (transcript: TranscriptLine[], elapsed: number) => void;
  reset: () => void;
}

const Ctx = createContext<InterviewContext | null>(null);
const KEY = "hotseat:v1";

export function InterviewProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<InterviewState>({
    resume: null,
    settings: DEFAULT_SETTINGS,
    transcript: [],
    elapsed: 0,
  });
  const [hydrated, setHydrated] = useState(false);

  // Survive page refreshes within the tab.
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(KEY);
      if (raw) setState((s) => ({ ...s, ...(JSON.parse(raw) as Partial<InterviewState>) }));
    } catch {
      /* storage unavailable: keep defaults */
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      sessionStorage.setItem(KEY, JSON.stringify(state));
    } catch {
      /* ignore */
    }
  }, [state, hydrated]);

  const setResume = useCallback((resume: ResumeFile | null) => setState((s) => ({ ...s, resume })), []);
  const updateSettings = useCallback(
    (patch: Partial<Settings>) => setState((s) => ({ ...s, settings: { ...s.settings, ...patch } })),
    [],
  );
  const saveResult = useCallback(
    (transcript: TranscriptLine[], elapsed: number) => setState((s) => ({ ...s, transcript, elapsed })),
    [],
  );
  const reset = useCallback(
    () => setState({ resume: null, settings: DEFAULT_SETTINGS, transcript: [], elapsed: 0 }),
    [],
  );

  const value = useMemo(
    () => ({ ...state, setResume, updateSettings, saveResult, reset }),
    [state, setResume, updateSettings, saveResult, reset],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useInterview(): InterviewContext {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useInterview must be used inside <InterviewProvider>");
  return ctx;
}

export function resumeName(resume: ResumeFile | null): string {
  return resume?.name ?? "Your_Resume.pdf";
}
