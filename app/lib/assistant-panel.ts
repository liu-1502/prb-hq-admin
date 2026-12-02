import { create } from "zustand";

/**
 * The Assistant opens as a chat card over whatever page is showing
 * (shell/layout.tsx), from "Ask assistant" under the logo or ⌘J / Ctrl+J.
 * `/assistant` opens it too. The chat itself lives in lib/assistant-chat.ts,
 * so closing the card does not drop it.
 */
type AssistantPanelState = {
  open: boolean;
  show: () => void;
  close: () => void;
  toggle: () => void;
};

export const useAssistantPanel = create<AssistantPanelState>()((set) => ({
  open: false,
  show: () => set({ open: true }),
  close: () => set({ open: false }),
  toggle: () => set((s) => ({ open: !s.open })),
}));
