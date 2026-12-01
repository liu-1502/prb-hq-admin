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
};

export const useAssistantUsage = create<AssistantUsageState>()((set) => ({
  spend: 312.4,
  callsToday: 184,
  cap: 800,
  setCap: (cap) => set({ cap }),
}));
