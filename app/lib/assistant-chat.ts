import { create } from "zustand";

import { useAuth } from "~/lib/auth-store";
import type { Dish, StockItem } from "~/mock/types";

/**
 * The HQ chat, kept for the session rather than in the panel: closing the
 * panel (or ⌘J) must not drop an applied card, whose Undo is how a wrong
 * price is taken back (PRD T-074), nor a half-typed instruction. A reload
 * or signing out starts a new chat; the Assistant log in Audit log keeps
 * every instruction either way.
 */
export type PriceChange = {
  kind: "price";
  dish: Dish;
  from: string;
  to: string;
};

export type RecipeChange = {
  kind: "recipe";
  dish: Dish;
  /** add a line, remove one, or set an existing line's quantity */
  op: "add" | "remove" | "set";
  item: StockItem;
  /** Quantity in the item's unit before and after; "0" when absent. */
  from: string;
  to: string;
  /** Cost of one unit of the item, for the plate cost. */
  unitCost: string;
};

export type Card = {
  /** `${messageId}-p`: the proposal's id in the logged conversation. */
  id: string;
  change: PriceChange | RecipeChange;
  warn: string | null;
  state: "pending" | "applied" | "undone" | "cancelled";
};

/** A tap-to-choose answer to the assistant's question (PRD T-075). */
export type Choice = { label: string; command: string };

export type Entry =
  | { id: string; role: "user"; text: string }
  | {
      id: string;
      role: "assistant";
      text: string;
      /** Set when the reply is a question; its id is the logged row's. */
      question?: { messageId: string; choices: Choice[] };
    }
  | { id: string; role: "assistant"; card: Card };

type AssistantChatState = {
  entries: Entry[];
  draft: string;
  /** One logged conversation per chat; made on the first instruction. */
  conversationId: string | null;
  setDraft: (draft: string) => void;
  append: (conversationId: string, entries: Entry[]) => void;
  setCard: (cardId: string, state: Card["state"]) => void;
  reset: () => void;
};

export const useAssistantChat = create<AssistantChatState>()((set) => ({
  entries: [],
  draft: "",
  conversationId: null,
  setDraft: (draft) => set({ draft }),
  append: (conversationId, entries) =>
    set((s) => ({
      conversationId,
      entries: [...s.entries, ...entries],
      draft: "",
    })),
  setCard: (cardId, state) =>
    set((s) => ({
      entries: s.entries.map((e) =>
        "card" in e && e.card.id === cardId
          ? { ...e, card: { ...e.card, state } }
          : e,
      ),
    })),
  reset: () => set({ entries: [], draft: "", conversationId: null }),
}));

// The next person to sign in on this browser does not inherit the chat.
useAuth.subscribe((auth) => {
  if (!auth.signedIn) useAssistantChat.getState().reset();
});
