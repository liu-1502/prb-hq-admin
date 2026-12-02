import { create } from "zustand";

/**
 * This month's assistant spend against HQ's monthly cap (PRD T-088). One
 * store so the sidebar's meter and the Assistant page's usage dialog agree
 * when the cap changes. Mock figures until the server reports usage.
 */
type AssistantUsageState = {
  spend: number;
  callsToday: number;
  cap: number;
  setCap: (cap: number) => void;
  /**
   * DEMO ONLY, not for the build: puts this month's spend at a level so the
   * panel's states can be shown (`?usage=warn|cap|ok` on any page).
   */
  demo: (level: "ok" | "warn" | "cap") => void;
};

export const useAssistantUsage = create<AssistantUsageState>()((set) => ({
  spend: 312.4,
  callsToday: 184,
  cap: 800,
  setCap: (cap) => set({ cap }),
  demo: (level) =>
    set(({ cap }) => ({
      spend:
        level === "cap" ? cap : level === "warn" ? Math.round(cap * 84) / 100 : 312.4,
    })),
}));
