import { create } from "zustand";
import { persist } from "zustand/middleware";

type ShellNavState = {
  collapsed: boolean;
  toggle: () => void;
  drawerOpen: boolean;
  setDrawerOpen: (open: boolean) => void;
};

export const useShellNav = create<ShellNavState>()(
  persist(
    (set) => ({
      collapsed: false,
      toggle: () => set((s) => ({ collapsed: !s.collapsed })),
      drawerOpen: false,
      setDrawerOpen: (drawerOpen) => set({ drawerOpen }),
    }),
    {
      name: "pos-admin-shell-nav",
      partialize: ({ collapsed }) => ({ collapsed }) as ShellNavState,
    },
  ),
);
