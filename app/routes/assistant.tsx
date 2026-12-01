import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router";
import type { Route } from "./+types/assistant";

import { FilterBar, FilterGroup } from "~/components/filter-bar";
import { AssistantUsage, HqAssistantChat } from "~/components/hq-assistant";
import { PermissionGate } from "~/components/permission-gate";
import {
  EmptyState,
  ErrorState,
  LoadingRows,
  PageHeader,
} from "~/components/states";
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
import { Input } from "~/components/ui/input";
import { Select } from "~/components/ui/select";
import { Tabs, TabsList, TabsPanel, TabsTab } from "~/components/ui/tabs";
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
import {
  useAssistantActivity,
  useAssistantConversation,
  useAllStockItems,
  useDishes,
  useMe,
  useOutlets,
  useSynonyms,
} from "~/mock/queries";
import type {
  AssistantMessage,
  AssistantOutcome,
  ClarifyState,
  ProposalState,
} from "~/mock/types";

export const meta: Route.MetaFunction = () => [
  { title: "Assistant activity · PRB HQ Admin" },
];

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
  applied: { label: "Applied", tone: "success", hint: "Confirmed on the till and applied." },
  clarified_applied: { label: "Applied after a question", tone: "success", hint: "The assistant asked a question, then the change was confirmed." },
  sent_to_hq: { label: "Sent to HQ", tone: "info", hint: "Confirmed; waits for HQ approval." },
  undone: { label: "Undone", tone: "error", hint: "Applied, then undone." },
  cancelled: { label: "Cancelled", tone: "neutral", hint: "Cancelled, or replaced by a newer instruction." },
  pending: { label: "Waiting for confirm", tone: "warning", hint: "The card is still waiting for Confirm." },
  answered: { label: "Answered", tone: "info", hint: "An answer that changed nothing." },
  declined: { label: "Declined", tone: "neutral", hint: "The assistant does not do this." },
  unanswered: { label: "Unanswered", tone: "warning", hint: "A question nobody answered, or no reply from the model." },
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

function StockCorrection({ message }: { message: AssistantMessage }) {
  return (
    <ul className="flex flex-col gap-1">
      {(message.changes ?? []).map((change, index) => (
        <li
          key={index}
          className="flex flex-wrap items-baseline justify-between gap-x-3"
        >
          <span className="text-ink-strong">{change.name}</span>
          <span className="font-mono text-xs">
            {quantity(change.before, change.unit)} →{" "}
            {quantity(change.after, change.unit)}{" "}
            <span
              className={
                Number(change.delta) < 0 ? "text-error-text" : "text-success-text"
              }
            >
              ({quantity(change.delta, change.unit, true)})
            </span>
          </span>
        </li>
      ))}
      {message.reason != null && (
        <li className="text-xs text-ink-secondary">Reason: {message.reason}</li>
      )}
    </ul>
  );
}

function PriceChange({ message }: { message: AssistantMessage }) {
  return (
    <p>
      <span className="text-ink-strong">{message.name ?? "Dish"}</span>{" "}
      <span className="font-mono text-xs">
        {message.priceFrom == null
          ? "unknown"
          : formatMoney(message.priceFrom)}{" "}
        → {message.priceTo == null ? "unknown" : formatMoney(message.priceTo)}
      </span>
    </p>
  );
}

function RecipeChange({ message }: { message: AssistantMessage }) {
  const line = message.recipeLine;
  const op = message.recipeOp;
  return (
    <div className="flex flex-col gap-1">
      <p>
        <span className="text-ink-strong">{line?.name ?? "Ingredient"}</span>{" "}
        <span className="font-mono text-xs">
          {line === undefined
            ? "—"
            : op === "add"
              ? `add ${quantity(line.after, line.unit)}`
              : op === "remove"
                ? `remove (was ${quantity(line.before, line.unit)})`
                : `${quantity(line.before, line.unit)} → ${quantity(line.after, line.unit)}`}
        </span>
      </p>
      {message.plateCostBefore != null && (
        <p className="text-xs text-ink-secondary">
          Plate cost {formatMoney(message.plateCostBefore, { precise: true })} →{" "}
          {formatMoney(message.plateCostAfter ?? null, { precise: true })}
          {message.costIncomplete === true &&
            " (some ingredients have no cost)"}
        </p>
      )}
    </div>
  );
}

function Proposal({ message }: { message: AssistantMessage }) {
  const state =
    message.state == null
      ? null
      : (PROPOSAL_STATE[message.state as ProposalState] ?? {
          label: message.state,
          tone: "neutral" as BadgeVariant,
        });
  return (
    <div className="flex flex-col gap-2 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-semibold text-ink-heading">
          {message.content || "Proposal"}
        </span>
        {state !== null && (
          <StatusBadge tone={state.tone}>{state.label}</StatusBadge>
        )}
      </div>
      {message.action === "price_change" ? (
        <PriceChange message={message} />
      ) : message.action === "recipe_change" ? (
        <RecipeChange message={message} />
      ) : message.action === "stock_correction" ? (
        <StockCorrection message={message} />
      ) : null}
      {message.warn != null && (
        <p className="text-xs font-medium text-warning-text">{message.warn}</p>
      )}
    </div>
  );
}

function Clarify({ message }: { message: AssistantMessage }) {
  const state =
    message.state == null
      ? null
      : (CLARIFY_STATE[message.state as ClarifyState] ?? {
          label: message.state,
          tone: "neutral" as BadgeVariant,
        });
  const choices = message.choices ?? [];
  return (
    <div className="flex flex-col gap-2 text-sm">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <span>{message.content}</span>
        {state !== null && (
          <StatusBadge tone={state.tone}>{state.label}</StatusBadge>
        )}
      </div>
      {choices.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {choices.map((choice) => (
            <span
              key={choice}
              className="rounded-full border border-line-control px-2.5 py-0.5 text-xs text-ink-secondary"
            >
              {choice}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

function Bubble({
  message,
  focused,
}: {
  message: AssistantMessage;
  focused: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (focused) ref.current?.scrollIntoView({ block: "center" });
  }, [focused]);

  if (message.type === "action")
    return (
      <div className="flex justify-center">
        <span className="rounded-full bg-fill-hover px-3 py-1 text-xs text-ink-secondary">
          {message.actionLabel} · {formatDateTime(message.at)}
        </span>
      </div>
    );

  const mine = message.role === "user";
  const wide = message.type === "proposal" || message.type === "clarify";
  const decline =
    message.declineKind == null
      ? null
      : (DECLINE[message.declineKind] ??
        message.declineKind.replaceAll("_", " "));

  return (
    <div
      ref={ref}
      className={cn("flex flex-col gap-1", mine ? "items-end" : "items-start")}
    >
      <div
        className={cn(
          "max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm",
          mine
            ? "bg-accent-tint-95 text-ink-strong"
            : "border border-line-hair bg-surface text-ink",
          wide && "w-[85%]",
          focused && "ring-2 ring-accent-500 ring-offset-2 ring-offset-surface",
        )}
        aria-current={focused || undefined}
      >
        {message.type === "proposal" ? (
          <Proposal message={message} />
        ) : message.type === "clarify" ? (
          <Clarify message={message} />
        ) : (
          <p className="whitespace-pre-wrap">{message.content || "—"}</p>
        )}
      </div>
      <span className="flex flex-wrap items-center gap-1.5 px-1 text-xs text-ink-muted">
        {formatDateTime(message.at)}
        {!mine && message.intent != null && (
          <span>· {intentLabel(message.intent)}</span>
        )}
        {!mine && message.confidence != null && (
          <span>
            · {formatPercent(message.confidence, { maximumFractionDigits: 0 })}{" "}
            sure
          </span>
        )}
        {decline !== null && (
          <StatusBadge tone="neutral">Declined: {decline}</StatusBadge>
        )}
      </span>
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
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="w-[680px]">
        <DialogHeader>
          <DialogTitle>
            {query.data
              ? `${query.data.userName} · ${formatDate(query.data.businessDate)}`
              : "Assistant conversation"}
          </DialogTitle>
          <DialogDescription>
            The manager&rsquo;s chat with the assistant on the{" "}
            {query.data?.surface === "hq" ? "HQ console" : "till"} that day,
            oldest first. Phone numbers, e-mail and identity numbers show as
            [removed].
          </DialogDescription>
        </DialogHeader>
        <DialogBody className="max-h-[65vh] gap-4 overflow-y-auto">
          {query.isPending ? (
            <LoadingRows label="Loading the conversation…" />
          ) : query.isError || query.data === null ? (
            <ErrorState title="This conversation no longer exists." />
          ) : (
            query.data.messages.map((message) => (
              <Bubble
                key={message.id}
                message={message}
                focused={message.id === focusMessageId}
              />
            ))
          )}
        </DialogBody>
      </DialogContent>
    </Dialog>
  );
}

function AssistantScreen() {
  const [params, setParams] = useSearchParams();
  const outletsQuery = useOutlets();
  const me = useMe();
  const dishesQuery = useDishes();
  const itemsQuery = useAllStockItems();
  const synonymsQuery = useSynonyms({ search: "", targetType: "", page: 1 });
  // Price and recipe commands are HQ-only (PRD NR-80).
  const canCommand = me.data?.permissions.includes("edit_menu") ?? false;
  const outlets = (outletsQuery.data ?? []).filter((o) => !o.archived);
  // With no outlet in the URL, open one whose hub is enrolled — the outlet
  // that is trading — as Floor plan does; the list starts on a test outlet.
  const outlet =
    outlets.find((o) => o.id === params.get("outlet")) ??
    outlets.find((o) => o.hubEnrolledAt !== null) ??
    outlets[0] ??
    null;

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
    outletId: outlet?.id ?? "",
    from: rangeError === null ? from : "",
    to: rangeError === null ? to : "",
    userId,
    outcome: OUTCOMES.includes(outcome as AssistantOutcome) ? outcome : "",
  });

  const [open, setOpen] = useState<{
    conversationId: string;
    messageId: string;
  } | null>(null);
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

  const tab = params.get("tab") === "activity" ? "activity" : "chat";

  const activity = outletsQuery.isPending ? (
        <LoadingRows label="Loading outlets…" />
      ) : outletsQuery.isError ? (
        <ErrorState
          title="Could not load outlets."
          onRetry={() => void outletsQuery.refetch()}
        />
      ) : outlet === null ? (
        <EmptyState
          title="No outlets yet"
          description="Assistant activity is kept per outlet."
        />
      ) : (
        <>
          <FilterBar>
            <Select
              label="Outlet"
              className="w-56"
              value={outlet.id}
              onChange={(next) => patch({ outlet: next, person: "" })}
              options={outlets.map((o) => ({ value: o.id, label: o.name }))}
            />
            <FilterGroup>
              <label className="flex items-center gap-2 text-sm text-ink-secondary">
                <Input
                  type="date"
                  aria-label="From"
                  className="w-40"
                  value={from}
                  max={to}
                  onChange={(e) => patch({ from: e.target.value })}
                />
              </label>
              <label className="flex items-center gap-2 text-sm text-ink-secondary">
                To
                <Input
                  type="date"
                  aria-label="To"
                  className="w-40"
                  value={to}
                  min={from}
                  max={todayDay}
                  onChange={(e) => patch({ to: e.target.value })}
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
                onClick={() =>
                  patch({ from: "", to: "", person: "", outcome: "" })
                }
              >
                Clear filters
              </Button>
            )}
          </FilterBar>
          {counts !== undefined && rangeError === null && (
            <ul className="mb-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-ink-secondary">
              {(
                [
                  [counts.total, counts.total === 1 ? "instruction" : "instructions"],
                  [counts.applied, counts.applied === 1 ? "change made" : "changes made"],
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
                      : `Nobody at ${outlet.name} used the assistant in these dates.`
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
                        <TableHead align="right">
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
                            <TableCell emphasis="quiet">{intentLabel(row.intent)}</TableCell>
                            <TableCell align="right">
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
    <section>
      <PageHeader
        title="AI assistant"
        actions={
          canCommand && (
<AssistantUsage canEdit={canCommand} />
          )
        }
      />
      {canCommand ? (
        // Two jobs, two tabs, as the till's assistant has them: the chat gets
        // the whole height, and so does the log.
        <Tabs
          value={tab}
          variant="underline"
          onValueChange={(next) =>
            patch({ tab: next === "activity" ? "activity" : "" })
          }
        >
          <TabsList>
            <TabsTab value="chat">Assistant</TabsTab>
            <TabsTab value="activity">Activity log</TabsTab>
          </TabsList>
          <TabsPanel value="chat">
            {/* What is left of the screen under the top bar and the tabs. */}
            <div className="mx-auto h-[calc(100svh-var(--topbar-h,79px)-108px)] min-h-[26rem] w-full max-w-[860px]">
              <HqAssistantChat
                dishes={dishesQuery.data ?? []}
                items={itemsQuery.data ?? []}
                synonyms={synonymsQuery.data?.rows ?? []}
                userName={(me.data?.fullName ?? "there").split(" ")[0]}
              />
            </div>
          </TabsPanel>
          <TabsPanel value="activity">{activity}</TabsPanel>
        </Tabs>
      ) : (
        activity
      )}
      {open !== null && (
        <ConversationDialog
          conversationId={open.conversationId}
          focusMessageId={open.messageId}
          onClose={() => setOpen(null)}
        />
      )}
    </section>
  );
}

export default function Assistant() {
  return (
    <PermissionGate permission="view_dashboard">
      <AssistantScreen />
    </PermissionGate>
  );
}
