import { create } from "zustand";
import { persist } from "zustand/middleware";

type AuthState = {
  /** The rebuild ships signed in so every screen opens straight away. */
  signedIn: boolean;
  signIn: () => void;
  signOut: () => void;
};

export const useAuth = create<AuthState>()(
  persist(
    (set) => ({
      signedIn: true,
      signIn: () => set({ signedIn: true }),
      signOut: () => set({ signedIn: false }),
    }),
    { name: "pos-admin-auth-session" },
  ),
);
