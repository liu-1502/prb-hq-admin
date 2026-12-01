import { asset } from "~/lib/asset";
import { useAssistantUsage } from "~/lib/assistant-usage";
import { ArrowRightIcon } from "lucide-react";
import { useRef, useState } from "react";

import { StatusBadge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "~/components/ui/dialog";
import { Field } from "~/components/ui/field";
import { Input } from "~/components/ui/input";
import { Textarea } from "~/components/ui/textarea";
import { toast } from "~/components/ui/toast";
import { formatMoney, formatNumber, formatPercent } from "~/lib/format";
import { usePending } from "~/lib/pending";
import type { Dish, StockItem, Synonym } from "~/mock/types";

/**
 * The HQ side of the assistant (PRD NR-80, T-071): price and recipe commands
 * are HQ-only. Every instruction becomes a card with the exact change and
 * nothing is written until Confirm (T-073); an applied card can be undone
 * (T-074).
 */

export const SUGGESTIONS = [
  "teh tarik price 3.80",
  "add 20 g peanuts to nasi lemak",
  "remove cucumber from mee rebus",
  "nasi lemak ayam goreng price 12.90",
];

type PriceChange = {
  kind: "price";
  dish: Dish;
  from: string;
  to: string;
};

type RecipeChange = {
  kind: "recipe";
  dish: Dish;
  op: "add" | "remove";
  item: StockItem;
  qty: string;
};

type Card = {
  id: string;
  change: PriceChange | RecipeChange;
  warn: string | null;
  state: "pending" | "applied" | "undone" | "cancelled";
};

type Entry =
  | { id: string; role: "user"; text: string }
  | { id: string; role: "assistant"; text: string }
  | { id: string; role: "assistant"; card: Card };

let seq = 0;
const nextId = () => `m${++seq}`;

/**
 * Matches a dish either way round: the text may name it in full, or give a
 * fragment several dishes share. A fragment that fits more than one comes
 * back as a list so the caller can ask (PRD T-075).
 */
function matchDishes(dishes: Dish[], text: string): Dish[] {
  const hay = text.toLowerCase().trim();
  const live = dishes.filter((d) => !d.archived);

  const byCode = live.filter((d) => hay === d.code.toLowerCase());
  if (byCode.length > 0) return byCode;

  const full = live.filter((d) => hay.includes(d.name.toLowerCase()));
  if (full.length > 0)
    // Longest name wins: "nasi lemak ayam goreng" beats "nasi lemak".
    return [full.sort((a, b) => b.name.length - a.name.length)[0]!];

  const words = hay.split(/\s+/).filter((w) => w.length > 2);
  const partial = live.filter((d) => {
    const name = d.name.toLowerCase();
    return words.length > 0 && words.every((w) => name.includes(w));
  });
  return partial;
}

/**
 * Matches a stock item by full name, by a fragment of it, or through the
 * synonym dictionary the assistant keeps (PRD T-085).
 */
function matchItems(
  items: StockItem[],
  synonyms: Synonym[],
  text: string,
): StockItem[] {
  const hay = text.toLowerCase().trim();
  const live = items.filter((i) => !i.archived);

  const full = live.filter((i) => hay.includes(i.name.toLowerCase()));
  if (full.length > 0)
    return [full.sort((a, b) => b.name.length - a.name.length)[0]!];

  const synonym = synonyms.find(
    (sy) => sy.targetType === "stock_item" && hay.includes(sy.term.toLowerCase()),
  );
  if (synonym !== undefined) {
    const hit = synonym.targets.flatMap(
      (t) => live.filter((i) => i.id === t.id),
    );
    if (hit.length > 0) return hit;
  }

  const words = hay.split(/\s+/).filter((w) => w.length > 2);
  return live.filter((i) => {
    const name = i.name.toLowerCase();
    return words.length > 0 && words.some((w) => name.includes(w));
  });
}

/** Reads one instruction. Anything it cannot place comes back as a sentence. */
function read(
  text: string,
  dishes: Dish[],
  items: StockItem[],
  synonyms: Synonym[],
): Card | string {
  const raw = text.trim();
  const lower = raw.toLowerCase();

  if (/\b(refund|void|payment|pay|order)\b/.test(lower))
    return "Orders, payments, refunds and voids are done on the till, not here.";
  if (/\b(count|stock count|write ?off|restock|receive)\b/.test(lower))
    return "Stock commands belong to the outlet manager on the till. HQ handles prices and recipes.";

  const price = lower.match(/price\s*(?:to\s*)?(?:rm\s*)?(\d+(?:\.\d{1,2})?)/);
  if (price) {
    const found = matchDishes(dishes, raw.replace(price[0], " "));
    if (found.length === 0)
      return "Which dish? Name it as the menu does, or use its item code.";
    if (found.length > 1)
      return `That matches ${found.length} dishes: ${found.map((d) => d.name).join(", ")}. Which one?`;
    const dish = found[0]!;
    const from = dish.prices.dine_in ?? "0.00";
    const to = Number(price[1]).toFixed(2);
    if (from === to) return `${dish.name} is already ${formatMoney(to)}.`;
    const jump = Math.abs(Number(to) - Number(from)) / Math.max(Number(from), 0.01);
    return {
      id: nextId(),
      change: { kind: "price", dish, from, to },
      warn:
        jump >= 0.5
          ? `That is a big move from ${formatMoney(from)}. Check it before confirming.`
          : null,
      state: "pending",
    };
  }

  const add = lower.match(
    /add\s+(\d+(?:\.\d+)?)\s*(kg|g|pcs|portions?)?\s+(.+?)\s+to\s+(.+)$/,
  );
  const remove = lower.match(/remove\s+(.+?)\s+from\s+(.+)$/);
  if (add || remove) {
    const found = matchDishes(dishes, add ? add[4]! : remove![2]!);
    if (found.length === 0)
      return "Which dish? Name it as the menu does, or use its item code.";
    if (found.length > 1)
      return `That matches ${found.length} dishes: ${found.map((d) => d.name).join(", ")}. Which one?`;
    const dish = found[0]!;
    const matched = matchItems(items, synonyms, add ? add[3]! : remove![1]!);
    if (matched.length === 0)
      return "I do not know that stock item. The Stock items screen lists them.";
    if (matched.length > 1)
      return `That matches ${matched.length} stock items: ${matched.map((i) => i.name).join(", ")}. Which one?`;
    const item = matched[0]!;
    if (add) {
      // Grams are typed by hand; the catalogue keeps kilograms.
      const qty =
        add[2] === "g" && item.unit === "kg"
          ? (Number(add[1]) / 1000).toString()
          : add[1]!;
      return {
        id: nextId(),
        change: { kind: "recipe", dish, op: "add", item, qty },
        warn: null,
        state: "pending",
      };
    }
    const line = dish.recipe.find((l) => l.stockItemId === item.id);
    if (line === undefined)
      return `${dish.name} does not use ${item.name}.`;
    return {
      id: nextId(),
      change: { kind: "recipe", dish, op: "remove", item, qty: line.qty },
      warn: null,
      state: "pending",
    };
  }

  return "I can change a price or a recipe. Try “teh tarik price 3.80” or “add 20 g peanuts to nasi lemak”.";
}

function CardBody({ card }: { card: Card }) {
  const c = card.change;
  if (c.kind === "price")
    return (
      <p>
        <span className="text-ink-strong">{c.dish.name}</span>{" "}
        <span className="font-mono text-xs">
          {formatMoney(c.from)} → {formatMoney(c.to)}{" "}
          <span
            className={
              Number(c.to) < Number(c.from)
                ? "text-error-text"
                : "text-success-text"
            }
          >
            ({Number(c.to) > Number(c.from) ? "+" : ""}
            {formatMoney((Number(c.to) - Number(c.from)).toFixed(2))})
          </span>
        </span>
      </p>
    );
  return (
    <p>
      <span className="text-ink-strong">{c.item.name}</span>{" "}
      <span className="font-mono text-xs">
        {c.op === "add"
          ? `add ${formatNumber(c.qty, { maximumFractionDigits: 3 })} ${c.item.unit}`
          : `remove (was ${formatNumber(c.qty, { maximumFractionDigits: 3 })} ${c.item.unit})`}
      </span>{" "}
      <span className="text-ink-secondary">in {c.dish.name}</span>
    </p>
  );
}

const STATE: Record<
  Card["state"],
  { label: string; tone: "warning" | "success" | "error" | "neutral" }
> = {
  pending: { label: "Waiting for Confirm", tone: "warning" },
  applied: { label: "Applied", tone: "success" },
  undone: { label: "Undone", tone: "error" },
  cancelled: { label: "Cancelled", tone: "neutral" },
};

/*
 * The chat is drawn as the till draws its assistant (prototypes/till-v2.html,
 * `.botrow`, `.bot`, `.me`, `.cardrow .card`, `.sugg`, `.comp-row`):
 *   assistant  an avatar, then a bubble in the brand at 10% on white, with
 *              the corner by the avatar squared (4 / 16 / 16 / 16)
 *   you        a dark bubble on the right (16 / 16 / 4 / 16)
 *   a proposal the same tinted bubble, full width, holding the change
 *   composer   a row of ready-made lines, a rule, then a pill input and a
 *              round dark send button
 * Type sits on HQ's scale (14px for the till's 15px) and outlines are 1px.
 */
const BOT_FILL = "bg-[color-mix(in_srgb,var(--accent-500)_10%,var(--surface))]";

function BotAvatar() {
  return (
    <span aria-hidden="true" className="relative -mt-0.5 size-[38px] flex-none">
      <img src={asset("img/assistant.png")} alt="" className="size-full" />
      <img
        src={asset("img/assistant-star.png")}
        alt=""
        className="absolute inset-0 size-full"
      />
    </span>
  );
}

function BotRow({
  wide = false,
  children,
}: {
  wide?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div
      className={`flex items-start gap-2 self-start ${wide ? "w-full" : "max-w-[92%]"}`}
    >
      <BotAvatar />
      {children}
    </div>
  );
}

function ProposalCard({
  card,
  onDecide,
}: {
  card: Card;
  onDecide: (next: Card["state"]) => void;
}) {
  const [pending, run] = usePending();
  const title =
    card.change.kind === "price" ? "Price change · 1 dish" : "Recipe change";
  return (
    <div
      className={`flex min-w-0 flex-1 flex-col gap-2.5 rounded-[4px_16px_16px_16px] p-3.5 text-sm ${BOT_FILL}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <span className="text-base font-semibold text-ink-heading">{title}</span>
        <StatusBadge tone={STATE[card.state].tone}>
          {STATE[card.state].label}
        </StatusBadge>
      </div>
      <CardBody card={card} />
      {card.warn !== null && (
        <p className="text-sm font-semibold text-error-text">{card.warn}</p>
      )}
      {card.state === "pending" && (
        <div className="flex gap-2">
          <Button
            className="flex-1"
            disabled={pending}
            onClick={() => run(() => onDecide("applied"))}
          >
            {pending ? "Applying…" : "Confirm 1 change"}
          </Button>
          <Button variant="plain" onClick={() => onDecide("cancelled")}>
            Cancel
          </Button>
        </div>
      )}
      {card.state === "applied" && (
        <div className="flex justify-end">
          <Button
            variant="plain"
            disabled={pending}
            onClick={() => run(() => onDecide("undone"))}
          >
            {pending ? "Undoing…" : "Undo"}
          </Button>
        </div>
      )}
    </div>
  );
}

export function HqAssistantChat({
  dishes,
  items,
  synonyms,
  userName,
}: {
  dishes: Dish[];
  items: StockItem[];
  synonyms: Synonym[];
  /** First name, for the greeting. */
  userName: string;
}) {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [text, setText] = useState("");
  const threadRef = useRef<HTMLDivElement>(null);

  function send(value: string) {
    const instruction = value.trim();
    if (instruction === "") return;
    const result = read(instruction, dishes, items, synonyms);
    setEntries((prev) => [
      ...prev,
      { id: nextId(), role: "user", text: instruction },
      typeof result === "string"
        ? { id: nextId(), role: "assistant", text: result }
        : { id: nextId(), role: "assistant", card: result },
    ]);
    setText("");
    window.setTimeout(() => {
      const el = threadRef.current;
      if (el) el.scrollTop = el.scrollHeight;
    }, 0);
  }

  function decide(cardId: string, next: Card["state"]) {
    setEntries((prev) =>
      prev.map((e) =>
        "card" in e && e.card.id === cardId
          ? { ...e, card: { ...e.card, state: next } }
          : e,
      ),
    );
    const entry = entries.find((e) => "card" in e && e.card.id === cardId);
    if (entry === undefined || !("card" in entry)) return;
    const name =
      entry.card.change.kind === "price"
        ? entry.card.change.dish.name
        : entry.card.change.item.name;
    if (next === "applied") toast.success(`${name} changed`);
    if (next === "undone") toast.success(`${name} put back`);
  }

  return (
    <section
      aria-label="Change a price or a recipe"
      className="flex h-full flex-col overflow-hidden rounded-2xl border border-line-hair bg-surface"
    >
      <div
        ref={threadRef}
        role="log"
        aria-live="polite"
        aria-label="Assistant chat"
        className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-5 py-4 text-sm"
      >
        {/* The till's opening line, for HQ's two kinds of command. */}
        <BotRow>
          <p className={`rounded-[4px_16px_16px_16px] px-3.5 py-2.5 text-ink ${BOT_FILL}`}>
            Hi {userName}. Tell me what to change, for example “teh tarik price
            3.80” or “add 20 g peanuts to nasi lemak”. I show every change
            first; nothing is applied until you confirm.
          </p>
        </BotRow>
        {entries.map((entry) =>
          "card" in entry ? (
            <BotRow key={entry.id} wide>
              <ProposalCard
                card={entry.card}
                onDecide={(next) => decide(entry.card.id, next)}
              />
            </BotRow>
          ) : entry.role === "user" ? (
            <p
              key={entry.id}
              className="max-w-[82%] self-end rounded-[16px_16px_4px_16px] bg-ink px-3.5 py-2.5 break-words whitespace-pre-wrap text-on-accent"
            >
              {entry.text}
            </p>
          ) : (
            <BotRow key={entry.id}>
              <p className={`rounded-[4px_16px_16px_16px] px-3.5 py-2.5 text-ink ${BOT_FILL}`}>
                {entry.text}
              </p>
            </BotRow>
          ),
        )}
      </div>

      <div className="flex flex-col gap-2.5 border-t border-line-hair px-5 pt-3 pb-4">
        {/* Ready-made lines send at once; the rule sets them apart from typing. */}
        <div className="-mx-5 flex gap-2 overflow-x-auto border-b border-line-hair px-5 pb-3 no-scrollbar">
          {SUGGESTIONS.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => send(s)}
              className="h-9 flex-none cursor-pointer rounded-full bg-[color-mix(in_srgb,var(--ink)_6%,transparent)] px-3 text-sm font-semibold text-ink transition-control outline-none hover:bg-[color-mix(in_srgb,var(--ink)_11%,transparent)] focus-visible:focus-ring"
            >
              {s}
            </button>
          ))}
        </div>
        <form
          className="flex items-end gap-2.5"
          onSubmit={(event) => {
            event.preventDefault();
            send(text);
          }}
        >
          <Textarea
            rows={1}
            value={text}
            aria-label="Price or recipe change"
            placeholder="e.g. teh tarik price 3.80"
            // One line, as tall as the send button: a pill, like the till's.
            className="h-12 min-h-12 flex-1 resize-none rounded-full px-[18px] py-3"
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                send(text);
              }
            }}
          />
          <button
            type="submit"
            aria-label="Send instruction"
            className="inline-flex h-12 w-[52px] flex-none cursor-pointer items-center justify-center rounded-full bg-ink text-on-accent transition-control outline-none hover:bg-black focus-visible:focus-ring"
          >
            <ArrowRightIcon size={20} strokeWidth={1.8} aria-hidden="true" />
          </button>
        </form>
      </div>
    </section>
  );
}

/**
 * PRD T-088: usage and cost are tracked and HQ sets a monthly cap. A glance
 * in the page header — spend against the cap — and the rest on demand: the
 * cap is set perhaps once a month, so its form does not sit on the page.
 */
export function AssistantUsage({ canEdit }: { canEdit: boolean }) {
  const spend = useAssistantUsage((u) => u.spend);
  const callsToday = useAssistantUsage((u) => u.callsToday);
  const cap = String(useAssistantUsage((u) => u.cap));
  const saveCap = useAssistantUsage((u) => u.setCap);
  const [draft, setDraft] = useState(cap);
  const [open, setOpen] = useState(false);
  const [pending, run] = usePending();
  const used = Number(cap) > 0 ? Math.min(1, spend / Number(cap)) : 0;
  const percent = formatPercent(used, { maximumFractionDigits: 0 });
  const error =
    /^\d+(\.\d{1,2})?$/.test(draft.trim()) && Number(draft) > 0
      ? null
      : "Enter an amount above 0.";

  return (
    <>
      <Button
        variant="plain"
        className="gap-2.5"
        aria-label={`Assistant usage this month: ${formatMoney(spend.toFixed(2))} of ${formatMoney(Number(cap).toFixed(2))}, ${percent}. Open usage`}
        onClick={() => {
          setDraft(cap);
          setOpen(true);
        }}
      >
        <span
          aria-hidden="true"
          className="h-1.5 w-12 overflow-hidden rounded-full bg-fill-active"
        >
          <span
            className="block h-full rounded-full bg-accent-500"
            style={{ width: `${(used * 100).toFixed(1)}%` }}
          />
        </span>
        <span className="tabular-nums">
          {formatMoney(spend.toFixed(2))}
          <span className="font-normal text-ink-muted">
            {" "}
            of {formatMoney(Number(cap).toFixed(0))}
          </span>
        </span>
      </Button>

      {open && (
        <Dialog open onOpenChange={(next) => !next && setOpen(false)}>
          <DialogContent className="w-[420px]">
            <form
              noValidate
              onSubmit={(event) => {
                event.preventDefault();
                if (error !== null) return;
                run(() => {
                  saveCap(Number(draft.trim()));
                  setOpen(false);
                  toast.success(
                    `Monthly cap set to ${formatMoney(Number(draft).toFixed(2))}`,
                  );
                });
              }}
            >
              <DialogHeader>
                <DialogTitle>Usage this month</DialogTitle>
                <DialogDescription>
                  At the cap the assistant stops with a clear message. The
                  tills keep working.
                </DialogDescription>
              </DialogHeader>
              <DialogBody className="gap-4">
                <div>
                  <p className="font-mono text-2xl font-semibold text-ink-heading">
                    {formatMoney(spend.toFixed(2))}{" "}
                    <span className="font-sans text-sm font-normal text-ink-muted">
                      of {formatMoney(Number(cap).toFixed(2))} cap · {percent}
                    </span>
                  </p>
                  <div
                    aria-hidden="true"
                    className="mt-2 h-2 overflow-hidden rounded-full bg-fill-active"
                  >
                    <div
                      className="h-full rounded-full bg-accent-500"
                      style={{ width: `${(used * 100).toFixed(1)}%` }}
                    />
                  </div>
                  <p className="mt-2 text-sm text-ink-secondary">
                    {formatNumber(callsToday)} model calls today.
                  </p>
                </div>
                <Field
                  label="Monthly cap (RM)"
                  error={canEdit ? error : null}
                >
                  {({ id, describedBy, invalid }) => (
                    <Input
                      placeholder="e.g. 800"
                      id={id}
                      inputMode="decimal"
                      className="w-40"
                      value={draft}
                      disabled={!canEdit}
                      aria-invalid={invalid || undefined}
                      aria-describedby={describedBy}
                      onChange={(e) => setDraft(e.target.value)}
                    />
                  )}
                </Field>
              </DialogBody>
              <DialogFooter>
                <Button
                  type="button"
                  variant="plain"
                  onClick={() => setOpen(false)}
                >
                  {canEdit ? "Cancel" : "Close"}
                </Button>
                {canEdit && (
                  <Button
                    type="submit"
                    disabled={pending || draft.trim() === cap}
                  >
                    {pending ? "Saving…" : "Save cap"}
                  </Button>
                )}
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      )}
    </>
  );
}
