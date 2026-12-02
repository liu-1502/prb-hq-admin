import { useQueryClient } from "@tanstack/react-query";
import { ChevronDownIcon, ChevronUpIcon } from "lucide-react";
import { DatePicker } from "~/components/ui/date-picker";
import { AiStar } from "~/components/ai-sparkle";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router";

import { ConfirmDialog } from "~/components/confirm-dialog";

import { FilterBar, FilterGroup } from "~/components/filter-bar";
import { EmptyState, ErrorState, LoadingRows } from "~/components/states";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "~/components/table";
import { StatusBadge, type BadgeVariant } from "~/components/ui/badge";
import { RowAction } from "~/components/row-action";
import { Button } from "~/components/ui/button";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "~/components/ui/dialog";
import { Select } from "~/components/ui/select";
import { toast } from "~/components/ui/toast";
import { asset } from "~/lib/asset";
import { useAssistantChat } from "~/lib/assistant-chat";
import { cn } from "~/lib/cn";
import {
  formatCount,
  formatDate,
  formatDateTime,
  formatMoney,
  formatNumber,
  formatPercent,
  TIMEZONE,
} from "~/lib/format";
import { setHqOutcome } from "~/mock/assistant-log";
import {
  useAssistantActivity,
  useAssistantConversation,
  useMe,
  useOutlets,
} from "~/mock/queries";
import type {
  AssistantActivity,
  AssistantMessage,
  AssistantOutcome,
  ClarifyState,
  ProposalState,
} from "~/mock/types";

const OUTCOMES: AssistantOutcome[] = [
  "applied",
  "clarified_applied",
  "sent_to_hq",
  "undone",
  "cancelled",
  "pending",
  "answered",
  "declined",
  "unanswered",
];

const OUTCOME: Record<
  AssistantOutcome,
  { label: string; tone: BadgeVariant; hint: string }
> = {
  applied: {
    label: "Applied",
    tone: "success",
    hint: "Confirmed on the till and applied.",
  },
  clarified_applied: {
    label: "Applied after a question",
    tone: "success",
    hint: "The assistant asked a question, then the change was confirmed.",
  },
  sent_to_hq: {
    label: "Sent to HQ",
    tone: "info",
    hint: "Confirmed; waits for HQ approval.",
  },
  undone: { label: "Undone", tone: "error", hint: "Applied, then undone." },
  cancelled: {
    label: "Cancelled",
    tone: "neutral",
    hint: "Cancelled, or replaced by a newer instruction.",
  },
  pending: {
    label: "Waiting for confirm",
    tone: "warning",
    hint: "The card is still waiting for Confirm.",
  },
  answered: {
    label: "Answered",
    tone: "info",
    hint: "An answer that changed nothing.",
  },
  declined: {
    label: "Declined",
    tone: "neutral",
    hint: "The assistant does not do this.",
  },
  unanswered: {
    label: "Unanswered",
    tone: "warning",
    hint: "A question nobody answered, or no reply from the model.",
  },
};

const INTENT: Record<string, string> = {
  stock_count: "Stock count",
  restock: "Restock",
  writeoff: "Write-off",
  price_change: "Price change",
  recipe_change: "Recipe change",
  sales_today: "Sales today",
  per_order_request: "Order request",
  payment_action: "Payment action",
  supplier_order: "Supplier order",
  history_question: "History question",
  menu_admin: "Menu admin",
  other: "Other",
};

const DECLINE: Record<string, string> = {
  per_order_request: "Order requests stay on the till",
  payment_action: "Payments stay on the till",
  supplier_order: "Supplier orders are not handled",
  history_question: "Only today's sales",
  menu_admin: "Done in the HQ Console",
  stock_command: "Stock commands stay on the till",
  other: "Not something it does",
};

function intentLabel(intent: string | null) {
  if (intent === null) return "—";
  return (
    INTENT[intent] ??
    `${intent[0]?.toUpperCase() ?? ""}${intent.slice(1).replaceAll("_", " ")}`
  );
}

const ALL = "all";
const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;

function today(timezone: string) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone || TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

function shiftDay(day: string, days: number) {
  const [y, m, d] = day.split("-").map(Number);
  return new Date(Date.UTC(y ?? 1970, (m ?? 1) - 1, (d ?? 1) + days))
    .toISOString()
    .slice(0, 10);
}

function dayCount(from: string, to: string) {
  return (
    Math.round(
      (Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 864e5,
    ) + 1
  );
}

const PROPOSAL_STATE: Record<
  ProposalState,
  { label: string; tone: BadgeVariant }
> = {
  pending: { label: "Not applied yet", tone: "warning" },
  applied: { label: "Applied", tone: "success" },
  pending_hq: { label: "Waiting for HQ", tone: "info" },
  cancelled: { label: "Cancelled", tone: "neutral" },
  expired: { label: "Expired", tone: "neutral" },
  undone: { label: "Undone", tone: "error" },
};

const CLARIFY_STATE: Record<
  ClarifyState,
  { label: string; tone: BadgeVariant }
> = {
  pending: { label: "Waiting for an answer", tone: "warning" },
  answered: { label: "Answered", tone: "success" },
  expired: { label: "Expired", tone: "neutral" },
};

function quantity(value: string, unit: string, signed = false) {
  const text = formatNumber(value, { maximumFractionDigits: 3, signed });
  return unit === "" || unit === "pcs" ? text : `${text} ${unit}`;
}

/**
 * Quantities as the chat shows them: a kilogram line whose values are all
 * under 1 kg reads in grams (0.04 kg → 40 g); otherwise in its own unit.
 */
function quantities(values: string[], unit: string) {
  const grams =
    unit === "kg" && values.every((v) => Math.abs(Number(v)) < 1);
  return (value: string, signed = false) =>
    grams
      ? `${formatNumber(Math.round(Number(value) * 10000) / 10, { maximumFractionDigits: 1, signed })} g`
      : quantity(value, unit, signed);
}

function signedMoney(n: number) {
  const text = formatMoney(Math.abs(n).toFixed(2));
  return n > 0 ? `+${text}` : n < 0 ? `−${text}` : text;
}

const timeOnly = new Intl.DateTimeFormat("en-MY", {
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
  timeZone: TIMEZONE,
});
/** The dialog's title has the day, so each line shows the time alone. */
function time(at: string) {
  return timeOnly.format(new Date(at)).toLowerCase();
}

/** One line of a card: what it is, then before → after (difference). */
function Change({
  label,
  from,
  to,
  diff,
  diffClass,
}: {
  label: string;
  from: string;
  to: string;
  diff?: string;
  diffClass?: string;
}) {
  return (
    <>
      <dt className="text-ink-secondary">{label}</dt>
      <dd className="tabular-nums">
        <span className="text-ink-secondary">{from}</span> →{" "}
        <span className="font-semibold text-ink-strong">{to}</span>
        {diff !== undefined && (
          <span className={cn("text-ink-secondary", diffClass)}> ({diff})</span>
        )}
      </dd>
    </>
  );
}

/**
 * A proposal drawn as the chat draws it (T-073): what changes, then current
 * → new and the difference. Its Confirmed / Undone lines sit at its foot.
 */
function ProposalCard({
  message,
  events,
  surface,
}: {
  message: AssistantMessage;
  events: AssistantMessage[];
  surface: "hq" | "till";
}) {
  const state =
    message.state == null
      ? null
      : (PROPOSAL_STATE[message.state as ProposalState] ?? {
          label: message.state,
          tone: "neutral" as BadgeVariant,
        });
  const line = message.recipeLine;
  const op = message.recipeOp;
  const qty =
    line === undefined ? null : quantities([line.before, line.after], line.unit);
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-2.5 rounded-[4px_16px_16px_16px] border border-line-hair bg-surface p-3.5 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-semibold text-ink-heading">
          {message.content || "Proposal"}
        </span>
        {state !== null && (
          <StatusBadge tone={state.tone}>{state.label}</StatusBadge>
        )}
      </div>
      {message.name != null && (
        <p className="font-semibold text-ink-strong">{message.name}</p>
      )}
      <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
        {message.action === "price_change" && (
          <Change
            label="Dine-in price"
            from={formatMoney(message.priceFrom ?? null)}
            to={formatMoney(message.priceTo ?? null)}
            diff={
              message.priceFrom != null && message.priceTo != null
                ? signedMoney(Number(message.priceTo) - Number(message.priceFrom))
                : undefined
            }
          />
        )}
        {message.action === "recipe_change" && line !== undefined && qty && (
          <Change
            label={line.name}
            from={op === "add" ? "none" : qty(line.before)}
            to={op === "remove" ? "removed" : qty(line.after)}
            diff={
              op === "change"
                ? qty(String(Number(line.after) - Number(line.before)), true)
                : undefined
            }
          />
        )}
        {message.action === "recipe_change" &&
          message.plateCostBefore != null && (
            <Change
              label="Plate cost"
              from={formatMoney(Number(message.plateCostBefore).toFixed(2))}
              to={formatMoney(Number(message.plateCostAfter ?? 0).toFixed(2))}
              diff={signedMoney(
                Number(message.plateCostAfter ?? 0) -
                  Number(message.plateCostBefore),
              )}
            />
          )}
        {message.action === "stock_correction" &&
          (message.changes ?? []).map((change, index) => {
            const q = quantities([change.before, change.after], change.unit);
            return (
              <Change
                key={index}
                label={change.name}
                from={q(change.before)}
                to={q(change.after)}
                diff={q(change.delta, true)}
                diffClass={
                  Number(change.delta) < 0
                    ? "text-error-text"
                    : "text-success-text"
                }
              />
            );
          })}
        {message.reason != null && (
          <>
            <dt className="text-ink-secondary">Reason</dt>
            <dd>{message.reason}</dd>
          </>
        )}
      </dl>
      {message.costIncomplete === true && (
        <p className="text-xs text-ink-muted">
          Some ingredients have no cost yet.
        </p>
      )}
      {message.warn != null && (
        <p className="font-semibold text-error-text">{message.warn}</p>
      )}
      {events.length > 0 && (
        // What happened to the card afterwards, in order. On the HQ console
        // the rest of the line repeats the card, so only the step and time
        // show; on the till it is a reference (SC-0112) worth keeping.
        <ul className="flex flex-col gap-1 border-t border-line-hair pt-2.5 text-xs text-ink-secondary">
          {events.map((event) => {
            const [step, ...rest] = (event.actionLabel ?? "").split(" · ");
            return (
              <li key={event.id} className="flex flex-wrap gap-x-1.5">
                <span className="font-semibold text-ink-strong">{step}</span>
                <span className="tabular-nums">{time(event.at)}</span>
                {surface === "till" && rest.length > 0 && (
                  <span>· {rest.join(" · ")}</span>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

/** A question with its choices; the one picked (the next line) is marked. */
function ClarifyBubble({
  message,
  picked,
}: {
  message: AssistantMessage;
  picked: string | null;
}) {
  const state =
    message.state == null
      ? null
      : (CLARIFY_STATE[message.state as ClarifyState] ?? {
          label: message.state,
          tone: "neutral" as BadgeVariant,
        });
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <div className="flex flex-col gap-2 rounded-[4px_16px_16px_16px] border border-line-hair bg-surface px-3.5 py-2.5 text-sm">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <span>{message.content}</span>
          {state !== null && (
            <StatusBadge tone={state.tone}>{state.label}</StatusBadge>
          )}
        </div>
      </div>
      {(message.choices ?? []).length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {(message.choices ?? []).map((choice) => (
            <span
              key={choice}
              className={cn(
                "inline-flex h-8 items-center rounded-full border px-3 text-sm",
                choice === picked
                  ? "border-accent-500 bg-accent-tint-95 font-medium text-accent-700"
                  : "border-line-control bg-surface text-ink-secondary",
              )}
            >
              {choice}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

function BotAvatar() {
  return (
    <span aria-hidden="true" className="relative size-8 flex-none">
      <img src={asset("img/assistant.png")} alt="" className="size-full" />
      <AiStar />
    </span>
  );
}

/** A line under a message: its time, and on the till how sure the model was. */
function Meta({
  message,
  align = "start",
}: {
  message: AssistantMessage;
  align?: "start" | "end";
}) {
  return (
    <span
      className={cn(
        "flex flex-wrap items-center gap-1.5 px-1 text-xs text-ink-muted tabular-nums",
        align === "end" && "justify-end",
      )}
    >
      {time(message.at)}
      {message.confidence != null && (
        <span>
          · {formatPercent(message.confidence, { maximumFractionDigits: 0 })}{" "}
          sure
        </span>
      )}
    </span>
  );
}

type Turn = { id: string; messages: AssistantMessage[] };

/** A turn starts at each line the person typed. */
function turnsOf(messages: AssistantMessage[]): Turn[] {
  const turns: Turn[] = [];
  for (const message of messages) {
    const last = turns[turns.length - 1];
    if (message.role === "user" || last === undefined)
      turns.push({ id: message.id, messages: [message] });
    else last.messages.push(message);
  }
  return turns;
}

function TurnView({
  turn,
  next,
  surface,
  focused,
  flash = false,
}: {
  turn: Turn;
  next: Turn | undefined;
  surface: "hq" | "till";
  focused: boolean;
  /** Light it up for a moment: set once other turns show around it. */
  flash?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (focused) ref.current?.scrollIntoView({ block: "center" });
  }, [focused]);

  const items: React.ReactNode[] = [];
  const list = turn.messages;
  for (let i = 0; i < list.length; i++) {
    const message = list[i]!;
    if (message.role === "user") {
      items.push(
        <div key={message.id} className="flex flex-col items-end gap-1">
          <p className="max-w-[80%] rounded-[16px_16px_4px_16px] bg-ink px-3.5 py-2.5 text-sm break-words whitespace-pre-wrap text-on-accent">
            {message.content || "—"}
          </p>
          <Meta message={message} align="end" />
        </div>,
      );
      continue;
    }
    if (message.type === "action") {
      // An event with no card before it: a quiet line of its own.
      items.push(
        <p
          key={message.id}
          className="text-center text-xs text-ink-secondary tabular-nums"
        >
          {message.actionLabel} · {time(message.at)}
        </p>,
      );
      continue;
    }
    // The card's own events follow it until the next reply.
    const events: AssistantMessage[] = [];
    if (message.type === "proposal")
      while (list[i + 1]?.type === "action") events.push(list[++i]!);
    const decline =
      message.declineKind == null
        ? null
        : (DECLINE[message.declineKind] ??
          message.declineKind.replaceAll("_", " "));
    const picked =
      message.type === "clarify"
        ? (next?.messages[0]?.content ?? null)
        : null;
    items.push(
      <div key={message.id} className="flex items-start gap-2">
        <BotAvatar />
        <div
          className={cn(
            "flex min-w-0 flex-col gap-1",
            message.type === "proposal" ? "flex-1" : "max-w-[85%]",
          )}
        >
          {message.type === "proposal" ? (
            <ProposalCard message={message} events={events} surface={surface} />
          ) : message.type === "clarify" ? (
            <ClarifyBubble message={message} picked={picked} />
          ) : (
            <p className="rounded-[4px_16px_16px_16px] border border-line-hair bg-surface px-3.5 py-2.5 text-sm whitespace-pre-wrap text-ink">
              {message.content || "—"}
            </p>
          )}
          <span className="flex flex-wrap items-center gap-1.5">
            <Meta message={message} />
            {decline !== null && (
              <StatusBadge tone="neutral">Declined: {decline}</StatusBadge>
            )}
          </span>
        </div>
      </div>,
    );
  }

  return (
    <div
      ref={ref}
      aria-current={focused || undefined}
      className={cn(
        "flex flex-col gap-3",
        // The instruction the row was opened from. Alone at first; once the
        // rest of the chat is unfolded around it, it lights up for a moment
        // and fades (`.turn-flash`), as a chat app's "jump to message" does.
        // A tint that stayed read as a second chat.
        focused && "-mx-3 rounded-2xl px-3 py-3",
        flash && "turn-flash",
      )}
    >
      {items}
    </div>
  );
}

/** The turns folded away above or below the opened one, as one line. */
function Fold({
  count,
  direction,
  onShow,
}: {
  count: number;
  direction: "earlier" | "later";
  onShow: () => void;
}) {
  const Icon = direction === "earlier" ? ChevronUpIcon : ChevronDownIcon;
  return (
    <div className="flex items-center gap-3">
      <span aria-hidden="true" className="h-px flex-1 bg-line-hair" />
      <Button
        variant="plain"
        size="compact"
        onClick={onShow}
        className="gap-1.5 px-2.5 hover:bg-accent-tint-97 active:bg-accent-tint-95"
      >
        <Icon size={16} aria-hidden="true" />
        {count} {direction} {count === 1 ? "instruction" : "instructions"}
      </Button>
      <span aria-hidden="true" className="h-px flex-1 bg-line-hair" />
    </div>
  );
}

function ConversationDialog({
  conversationId,
  focusMessageId,
  onClose,
}: {
  conversationId: string;
  focusMessageId: string | null;
  onClose: () => void;
}) {
  const query = useAssistantConversation(conversationId);
  const data = query.data ?? null;
  const turns = data === null ? [] : turnsOf(data.messages);
  // The dialog opens on the instruction its row is about, alone: that is
  // what it is opened for. What came before and after in the same chat
  // folds into a line above and below, a click away.
  const focusIndex = turns.findIndex((t) =>
    t.messages.some((m) => m.id === focusMessageId),
  );
  const [showEarlier, setShowEarlier] = useState(false);
  const [showLater, setShowLater] = useState(false);
  const start = focusIndex < 0 || showEarlier ? 0 : focusIndex;
  const end = focusIndex < 0 || showLater ? turns.length : focusIndex + 1;
  const listRef = useRef<HTMLDivElement>(null);
  const anchor = useRef<number | null>(null);
  useLayoutEffect(() => {
    const el = listRef.current?.querySelector("[aria-current]");
    const scroller = listRef.current?.parentElement;
    if (anchor.current === null || !el || !scroller) return;
    scroller.scrollTop += el.getBoundingClientRect().top - anchor.current;
    anchor.current = null;
  }, [showEarlier]);
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="w-[600px]">
        <DialogHeader>
          {/* Named as the button that opened it; who, where and when go
              underneath. A name alone read as someone's profile. */}
          <DialogTitle>Conversation</DialogTitle>
          {data !== null && (
            <DialogDescription>
              {data.userName} ·{" "}
              {data.surface === "hq" ? "HQ console" : "Till"} ·{" "}
              {formatDate(data.businessDate)}
              {data.surface === "till" && (
                // Only the till's chat may carry a customer's details.
                <>
                  <br />
                  Phone numbers, e-mail and ID numbers show as [removed].
                </>
              )}
            </DialogDescription>
          )}
        </DialogHeader>
        <DialogBody className="max-h-[65vh] overflow-y-auto">
          {query.isPending ? (
            <LoadingRows label="Loading the conversation…" />
          ) : query.isError || data === null ? (
            <ErrorState title="This conversation no longer exists." />
          ) : (
            <div ref={listRef} className="flex flex-col gap-5">
              {start > 0 && (
                <Fold
                  count={start}
                  direction="earlier"
                  onShow={() => {
                    // Keep the opened instruction where it is; what came
                    // before it opens above, to scroll up to.
                    const el = listRef.current?.querySelector("[aria-current]");
                    anchor.current = el?.getBoundingClientRect().top ?? null;
                    setShowEarlier(true);
                  }}
                />
              )}
              {turns.slice(start, end).map((turn, i) => (
                <TurnView
                  key={turn.id}
                  turn={turn}
                  next={turns[start + i + 1]}
                  surface={data.surface}
                  focused={start + i === focusIndex}
                  flash={start + i === focusIndex && (showEarlier || showLater)}
                />
              ))}
              {end < turns.length && (
                <Fold
                  count={turns.length - end}
                  direction="later"
                  onShow={() => setShowLater(true)}
                />
              )}
            </div>
          )}
        </DialogBody>
      </DialogContent>
    </Dialog>
  );
}

/** The Where filter's value for the HQ console's own instructions. */
const HQ = "hq";

/**
 * Assistant activity: every instruction typed to the assistant (PRD 6.10,
 * "every action is logged for HQ"), from an outlet's till or from the HQ
 * console. It is a log to filter and read, so it has a page's width; the
 * panel beside the page is the chat alone. An HQ change can be undone here
 * after its chat is gone (T-074); an outlet's stock change cannot, as stock
 * is written at the hub (NR-02) and HQ has no say over it in phase 1.
 */
export function AssistantActivityLog() {
  const [params, setParams] = useSearchParams();
  const outletsQuery = useOutlets();
  const me = useMe();
  const queryClient = useQueryClient();
  // Price and recipe commands are HQ-only (PRD NR-80); so is undoing one.
  const canCommand = me.data?.permissions.includes("edit_menu") ?? false;
  const outlets = (outletsQuery.data ?? []).filter((o) => !o.archived);
  const isHq = params.get("outlet") === HQ;
  // With no outlet in the URL, open one whose hub is enrolled — the outlet
  // that is trading — as Floor plan does; the list starts on a test outlet.
  const outlet = isHq
    ? null
    : (outlets.find((o) => o.id === params.get("outlet")) ??
      outlets.find((o) => o.hubEnrolledAt !== null) ??
      outlets[0] ??
      null);
  const sourceName = isHq ? "the HQ console" : (outlet?.name ?? "");

  const todayDay = today(outlet?.timezone ?? "");
  const read = (key: string, fallback: string) =>
    ISO_DAY.test(params.get(key) ?? "") ? params.get(key)! : fallback;
  const to = read("to", todayDay);
  const from = read("from", shiftDay(to, -6));
  const outcome = params.get("outcome") ?? "";
  const userId = params.get("person") ?? "";

  const span = dayCount(from, to);
  const rangeError =
    span < 1
      ? "The start date is after the end date."
      : span > 31
        ? "Pick at most 31 days."
        : null;

  const query = useAssistantActivity({
    outletId: isHq ? HQ : (outlet?.id ?? ""),
    from: rangeError === null ? from : "",
    to: rangeError === null ? to : "",
    userId,
    outcome: OUTCOMES.includes(outcome as AssistantOutcome) ? outcome : "",
  });

  const [open, setOpen] = useState<{
    conversationId: string;
    messageId: string;
  } | null>(null);
  const [undo, setUndo] = useState<AssistantActivity | null>(null);

  function undoChange(row: AssistantActivity) {
    setHqOutcome(row.messageId, "undone");
    // The same card, if the chat that made it is still open.
    useAssistantChat.getState().setCard(`${row.messageId}-p`, "undone");
    void queryClient.invalidateQueries({ queryKey: ["assistant-activity"] });
    void queryClient.invalidateQueries({
      queryKey: ["assistant-conversation"],
    });
    toast.success("Change undone");
  }
  const rows = query.data?.rows ?? [];
  const counts = query.data?.counts;

  const people = new Map(rows.map((r) => [r.userId, r.userName]));
  if (userId !== "" && !people.has(userId))
    people.set(userId, "Selected person");

  const filtered =
    userId !== "" || outcome !== "" || params.has("from") || params.has("to");

  function patch(next: Record<string, string>) {
    const search = new URLSearchParams(params);
    for (const [key, value] of Object.entries(next)) {
      if (value === "" || value === ALL) search.delete(key);
      else search.set(key, value);
    }
    setParams(search, { replace: true });
  }

  const activity = outletsQuery.isPending ? (
    <LoadingRows label="Loading outlets…" />
  ) : outletsQuery.isError ? (
    <ErrorState
      title="Could not load outlets."
      onRetry={() => void outletsQuery.refetch()}
    />
  ) : !isHq && outlet === null ? (
    <EmptyState
      title="No outlets yet"
      description="Assistant activity is kept per outlet."
    />
  ) : (
    <>
      <FilterBar>
        <Select
          label="Where"
          className="w-56"
          value={isHq ? HQ : (outlet?.id ?? "")}
          onChange={(next) => patch({ outlet: next, person: "" })}
          options={[
            { value: HQ, label: "HQ console" },
            ...outlets.map((o) => ({ value: o.id, label: o.name })),
          ]}
        />
        <FilterGroup>
          <label className="flex items-center gap-2 text-sm text-ink-secondary">
            <DatePicker
              clearable={false}
              placeholder="From"
              aria-label="From"
              className="w-40"
              value={from}
              rangeStart={from}
              rangeEnd={to}
              max={to}
              onChange={(next) => patch({ from: next })}
            />
          </label>
          <label className="flex items-center gap-2 text-sm text-ink-secondary">
            To
            <DatePicker
              clearable={false}
              placeholder="Any date"
              aria-label="To"
              className="w-40"
              value={to}
              rangeStart={from}
              rangeEnd={to}
              min={from}
              max={todayDay}
              onChange={(next) => patch({ to: next })}
            />
          </label>
        </FilterGroup>
        <Select
          label="Person"
          className="w-52"
          value={userId === "" ? ALL : userId}
          onChange={(next) => patch({ person: next })}
          options={[
            { value: ALL, label: "Everyone" },
            ...[...people].map(([id, name]) => ({ value: id, label: name })),
          ]}
        />
        <Select
          label="Outcome"
          className="w-56"
          value={outcome === "" ? ALL : outcome}
          onChange={(next) => patch({ outcome: next })}
          options={[
            { value: ALL, label: "Every outcome" },
            ...OUTCOMES.map((o) => ({ value: o, label: OUTCOME[o].label })),
          ]}
        />
        {filtered && (
          <Button
            variant="ghost"
            size="compact"
            onClick={() => patch({ from: "", to: "", person: "", outcome: "" })}
          >
            Clear filters
          </Button>
        )}
      </FilterBar>
      {counts !== undefined && rangeError === null && (
        <ul className="mb-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-ink-secondary">
          {(
            [
              [
                counts.total,
                counts.total === 1 ? "instruction" : "instructions",
              ],
              [
                counts.applied,
                counts.applied === 1 ? "change made" : "changes made",
              ],
              [counts.undone, "undone"],
              [counts.declined, "declined"],
            ] as const
          ).map(([n, label]) => (
            <li key={label} className="whitespace-nowrap">
              <b className="font-semibold text-ink-strong tabular-nums">
                {formatNumber(n)}
              </b>{" "}
              {label}
            </li>
          ))}
        </ul>
      )}
      {rangeError === null ? (
        <>
          {query.isPending ? (
            <LoadingRows label="Loading assistant activity…" />
          ) : query.isError ? (
            <ErrorState
              title="Could not load assistant activity."
              onRetry={() => void query.refetch()}
            />
          ) : rows.length === 0 ? (
            <EmptyState
              title="No instructions"
              description={
                outcome !== "" || userId !== ""
                  ? "Try another person or outcome."
                  : `Nobody at ${sourceName} used the assistant in these dates.`
              }
            />
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>When</TableHead>
                    <TableHead>Instruction</TableHead>
                    <TableHead>Outcome</TableHead>
                    <TableHead>Intent</TableHead>
                    <TableHead>
                      <span className="sr-only">Actions</span>
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((row) => {
                    const meta = OUTCOME[row.outcome];
                    const decline =
                      row.declineKind === null
                        ? null
                        : (DECLINE[row.declineKind] ??
                          row.declineKind.replaceAll("_", " "));
                    return (
                      <TableRow key={row.messageId}>
                        <TableCell time>
                          <div className="flex flex-col whitespace-nowrap text-sm">
                            <span>{formatDateTime(row.at)}</span>
                            <span className="text-ink-muted">
                              {row.userName}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex max-w-md min-w-60 flex-col gap-1">
                            <span className="font-mono text-sm break-words text-ink-strong">
                              &ldquo;{row.instruction}&rdquo;
                            </span>
                            {row.resultRef !== null && (
                              <span className="text-sm text-ink-secondary">
                                → {row.resultRef}
                              </span>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div
                            className="flex flex-col items-start gap-1"
                            title={meta.hint || undefined}
                          >
                            <StatusBadge tone={meta.tone}>
                              {meta.label}
                            </StatusBadge>
                            {decline !== null && (
                              <span className="text-xs text-ink-secondary">
                                {decline}
                              </span>
                            )}
                          </div>
                        </TableCell>
                        <TableCell emphasis="quiet">
                          {intentLabel(row.intent)}
                        </TableCell>
                        {/* One button on some rows, two on others: left-aligned,
                            Conversation first, so it lines up on every row and
                            Undo trails where there is one. */}
                        <TableCell>
                          <div data-align="start" className="flex gap-2">
                            <RowAction
                              kind="conversation"
                              aria-label={`Open the conversation of “${row.instruction}”`}
                              onClick={() =>
                                setOpen({
                                  conversationId: row.conversationId,
                                  messageId: row.messageId,
                                })
                              }
                            />
                            {canCommand &&
                              row.outletId === null &&
                              row.outcome === "applied" && (
                                <RowAction
                                  kind="undo"
                                  aria-label={`Undo “${row.instruction}”`}
                                  onClick={() => setUndo(row)}
                                />
                              )}
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
              <div className="mt-3 flex items-center justify-between gap-3 text-sm text-ink-secondary">
                <span>
                  {formatCount(rows.length, ["instruction", "instructions"])}
                </span>
              </div>
            </>
          )}
        </>
      ) : (
        <EmptyState title="Change the dates" description={rangeError} />
      )}
    </>
  );

  return (
    <>
      {activity}
      {open !== null && (
        <ConversationDialog
          conversationId={open.conversationId}
          focusMessageId={open.messageId}
          onClose={() => setOpen(null)}
        />
      )}
      {undo !== null && (
        <ConfirmDialog
          title="Undo this change?"
          description={
            <>
              {undo.resultRef ?? undo.instruction} goes back to what it was
              before. The undo is logged.
            </>
          }
          confirmLabel="Undo change"
          onConfirm={() => {
            undoChange(undo);
            setUndo(null);
          }}
          onClose={() => setUndo(null)}
        />
      )}
    </>
  );
}
