import * as data from "./data";
import type {
  AssistantActivity,
  AssistantMessage,
  AssistantOutcome,
} from "./types";

/**
 * The HQ console's own instructions join the log the outlets' do (PRD 6.10:
 * every action is logged for HQ), so a confirmed price or recipe change can
 * be found and undone after the chat is gone (T-074). The mock keeps them in
 * memory beside the seeded rows; a caller refreshes the `assistant-activity`
 * and `assistant-conversation` queries after writing.
 */
export function logHqInstruction(entry: {
  conversationId: string;
  messageId: string;
  userId: string;
  userName: string;
  instruction: string;
  intent: string | null;
  outcome: AssistantOutcome;
  declineKind: string | null;
  resultRef: string | null;
  /** What the assistant answered: a proposal card or a sentence. */
  reply: Omit<AssistantMessage, "id" | "role" | "at">;
}) {
  const at = new Date().toISOString();
  const row: AssistantActivity = {
    messageId: entry.messageId,
    conversationId: entry.conversationId,
    at,
    outletId: null,
    userId: entry.userId,
    userName: entry.userName,
    instruction: entry.instruction,
    intent: entry.intent,
    outcome: entry.outcome,
    declineKind: entry.declineKind,
    resultRef: entry.resultRef,
  };
  data.assistantActivity.unshift(row);

  let conversation = data.assistantConversations.find(
    (c) => c.id === entry.conversationId,
  );
  if (conversation === undefined) {
    conversation = {
      id: entry.conversationId,
      userName: entry.userName,
      businessDate: at.slice(0, 10),
      surface: "hq",
      messages: [],
    };
    data.assistantConversations.push(conversation);
  }
  conversation.messages.push(
    {
      id: entry.messageId,
      role: "user",
      type: "text",
      content: entry.instruction,
      at,
    },
    {
      ...entry.reply,
      id: `${entry.messageId}-p`,
      role: "assistant",
      at,
    },
  );
}

const DONE: Record<"applied" | "cancelled" | "undone", string> = {
  applied: "Confirmed",
  cancelled: "Cancelled",
  undone: "Undone",
};

/** Confirm, Cancel or Undo on an HQ card: the row, its card and a log line. */
export function setHqOutcome(
  messageId: string,
  outcome: "applied" | "cancelled" | "undone",
) {
  const row = data.assistantActivity.find((a) => a.messageId === messageId);
  if (row === undefined) return;
  row.outcome = outcome;
  const conversation = data.assistantConversations.find(
    (c) => c.id === row.conversationId,
  );
  if (conversation === undefined) return;
  const card = conversation.messages.find((m) => m.id === `${messageId}-p`);
  if (card !== undefined) card.state = outcome;
  conversation.messages.push({
    id: `${messageId}-${outcome}`,
    role: "assistant",
    type: "action",
    content: "",
    at: new Date().toISOString(),
    actionLabel:
      row.resultRef === null
        ? DONE[outcome]
        : `${DONE[outcome]} · ${row.resultRef}`,
  });
}

/** A question the assistant asked was answered with one of its choices. */
export function answerHqQuestion(messageId: string) {
  const row = data.assistantActivity.find((a) => a.messageId === messageId);
  if (row === undefined || row.outcome !== "unanswered") return;
  row.outcome = "answered";
  const conversation = data.assistantConversations.find(
    (c) => c.id === row.conversationId,
  );
  const question = conversation?.messages.find(
    (m) => m.id === `${messageId}-p`,
  );
  if (question !== undefined) question.state = "answered";
}
