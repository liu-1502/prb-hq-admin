import { asset } from "~/lib/asset";
import { AiStar } from "~/components/ai-sparkle";
import { cn } from "~/lib/cn";
import { useAssistantUsage } from "~/lib/assistant-usage";
import { ArrowRightIcon, SparklesIcon } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";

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
import { TIMEZONE, formatMoney, formatNumber, formatPercent } from "~/lib/format";
import {
  useAssistantChat,
  type Card,
  type Choice,
  type Entry,
  type RecipeChange,
} from "~/lib/assistant-chat";
import { usePending } from "~/lib/pending";
import {
  answerHqQuestion,
  logHqInstruction,
  setHqOutcome,
} from "~/mock/assistant-log";
import { foodCostBand } from "~/mock/queries";
import type {
  AssistantMessage,
  AssistantOutcome,
  Dish,
  StockItem,
  Synonym,
} from "~/mock/types";

/**
 * The HQ side of the assistant (PRD NR-80, T-071): price and recipe commands
 * are HQ-only. Every instruction becomes a card with the exact change —
 * current, new, difference — and nothing is written until Confirm (T-073);
 * an applied card can be undone (T-074); an unclear one gets a question with
 * tap-to-choose answers (T-075).
 *
 * In phase 1 HQ's most common job here is likely tuning a recipe's
 * quantities: stock is deducted by recipe, so the pilot's counts show which
 * lines are off. Recipe lines come first, and "set … in … to …" changes a
 * quantity already in a recipe.
 */

export const SUGGESTIONS = [
  "set sambal in nasi lemak biasa to 50 g",
  "add 20 g peanuts to nasi lemak",
  "remove cucumber from mee rebus",
  "teh tarik price 3.80",
];

/** A sentence back instead of a card, and how the log files it. */
type Reply = {
  text: string;
  outcome: AssistantOutcome;
  intent: string | null;
  declineKind: string | null;
  /** Tap-to-choose answers: the reply is a question (T-075). */
  choices?: Choice[];
};

const say = (
  text: string,
  outcome: AssistantOutcome,
  intent: string | null = null,
  declineKind: string | null = null,
): Reply => ({ text, outcome, intent, declineKind });

const ask = (text: string, intent: string, choices: Choice[]): Reply => ({
  text,
  outcome: "unanswered",
  intent,
  declineKind: null,
  choices,
});

/**
 * A quantity as people say it: grams under a kilogram, else the item's unit.
 * Commands typed back from a choice use the same words.
 */
function showQty(qty: string | number, unit: string) {
  const n = Number(qty);
  if (unit === "kg" && n > 0 && n < 1)
    return `${formatNumber(Math.round(n * 10000) / 10, { maximumFractionDigits: 1 })} g`;
  return `${formatNumber(n, { maximumFractionDigits: 3 })} ${unit}`;
}

/** The typed amount in the item's own unit, or null if the units don't fit. */
function inItemUnit(amount: string, unit: string | undefined, item: StockItem) {
  const n = Number(amount);
  if (unit === undefined) return n;
  if (unit === "g") return item.unit === "kg" ? n / 1000 : null;
  if (unit === "kg") return item.unit === "kg" ? n : null;
  if (unit === "pcs") return item.unit === "pcs" ? n : null;
  return item.unit === "portions" ? n : null;
}

/** Rounds away float noise: 0.01 + 0.02 is 0.03, not 0.030000000000000002. */
const tidy = (n: number) => String(Math.round(n * 1e6) / 1e6);

let seq = 0;
const nextId = () => `hq-${Date.now().toString(36)}-${++seq}`;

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
    (sy) =>
      sy.targetType === "stock_item" && hay.includes(sy.term.toLowerCase()),
  );
  if (synonym !== undefined) {
    const hit = synonym.targets.flatMap((t) =>
      live.filter((i) => i.id === t.id),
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
  cardId: string,
): Card | Reply {
  const raw = text.trim();
  const lower = raw.toLowerCase();

  if (/\b(refund|void|payment|pay)\b/.test(lower))
    return say(
      "Orders, payments, refunds and voids are done on the till, not here.",
      "declined",
      "payment_action",
      "payment_action",
    );
  if (/\border\b/.test(lower))
    return say(
      "Orders, payments, refunds and voids are done on the till, not here.",
      "declined",
      "per_order_request",
      "per_order_request",
    );
  if (/\b(count|stock count|write ?off|restock|receive)\b/.test(lower))
    return say(
      "Stock commands belong to the outlet manager on the till. HQ handles prices and recipes.",
      "declined",
      "stock_count",
      "stock_command",
    );

  const price = lower.match(/price\s*(?:to\s*)?(?:rm\s*)?(\d+(?:\.\d{1,2})?)/);
  if (price) {
    const found = matchDishes(dishes, raw.replace(price[0], " "));
    if (found.length === 0)
      return say(
        "Which dish? Name it as the menu does, or use its item code.",
        "unanswered",
        "price_change",
      );
    if (found.length > 1)
      return ask(
        `That matches ${found.length} dishes. Which one?`,
        "price_change",
        found.map((d) => ({
          label: d.name,
          command: `${d.name} price ${price[1]}`,
        })),
      );
    const dish = found[0]!;
    const from = dish.prices.dine_in ?? "0.00";
    const to = Number(price[1]).toFixed(2);
    if (from === to)
      return say(
        `${dish.name} is already ${formatMoney(to)}.`,
        "answered",
        "price_change",
      );
    const jump =
      Math.abs(Number(to) - Number(from)) / Math.max(Number(from), 0.01);
    return {
      id: cardId,
      change: { kind: "price", dish, from, to },
      warn:
        jump >= 0.5
          ? `That is a big move from ${formatMoney(from)}. Check it before confirming.`
          : null,
      state: "pending",
    };
  }

  // Three recipe commands, each giving the stock item, the dish, and for add
  // and set an amount with an optional unit:
  //   add 20 g peanuts to nasi lemak
  //   remove cucumber from mee rebus
  //   set sambal in nasi lemak biasa to 50 g   ("set", "change", "make")
  const UNIT = "(kg|g|pcs|portions?)";
  const add = lower.match(
    new RegExp(`^add\\s+(\\d+(?:\\.\\d+)?)\\s*${UNIT}?\\s+(.+?)\\s+to\\s+(.+)$`),
  );
  const remove = lower.match(/^remove\s+(.+?)\s+from\s+(.+)$/);
  const set = lower.match(
    new RegExp(
      `^(?:set|change|make)\\s+(.+?)\\s+in\\s+(.+?)\\s+to\\s+(\\d+(?:\\.\\d+)?)\\s*${UNIT}?$`,
    ),
  );
  if (add || remove || set) {
    const op = add ? "add" : remove ? "remove" : "set";
    const itemText = add ? add[3]! : remove ? remove[1]! : set![1]!;
    const dishText = add ? add[4]! : remove ? remove[2]! : set![2]!;
    const amount = add ? add[1]! : set ? set[3]! : "";
    const unit = (add ? add[2] : set ? set[4] : undefined) ?? undefined;
    const amountText = unit === undefined ? amount : `${amount} ${unit}`;
    const command = (itemName: string, dishName: string) =>
      op === "add"
        ? `add ${amountText} ${itemName} to ${dishName}`
        : op === "remove"
          ? `remove ${itemName} from ${dishName}`
          : `set ${itemName} in ${dishName} to ${amountText}`;

    const found = matchDishes(dishes, dishText);
    if (found.length === 0)
      return say(
        "Which dish? Name it as the menu does, or use its item code.",
        "unanswered",
        "recipe_change",
      );
    if (found.length > 1)
      return ask(
        `That matches ${found.length} dishes. Which one?`,
        "recipe_change",
        found.map((d) => ({ label: d.name, command: command(itemText, d.name) })),
      );
    const dish = found[0]!;
    const named = matchItems(items, synonyms, itemText);
    // Set and remove act on a line the recipe already has: if only one of
    // the matches is in it, that is the one meant.
    const inRecipe = named.filter((i) =>
      dish.recipe.some((l) => l.stockItemId === i.id),
    );
    const matched = op !== "add" && inRecipe.length === 1 ? inRecipe : named;
    if (matched.length === 0)
      return say(
        "I do not know that stock item. The Stock items screen lists them.",
        "unanswered",
        "recipe_change",
      );
    if (matched.length > 1)
      return ask(
        `That matches ${matched.length} stock items. Which one?`,
        "recipe_change",
        matched.map((i) => ({ label: i.name, command: command(i.name, dish.name) })),
      );
    const item = matched[0]!;
    const line = dish.recipe.find((l) => l.stockItemId === item.id);
    const unitCost = line?.unitCost ?? item.unitCost;
    const recipe = (
      change: Omit<RecipeChange, "kind" | "dish" | "item" | "unitCost">,
      warn: string | null = null,
    ): Card => ({
      id: cardId,
      change: { kind: "recipe", dish, item, unitCost, ...change },
      warn,
      state: "pending",
    });

    if (op === "remove") {
      if (line === undefined)
        return say(
          `${dish.name} does not use ${item.name}.`,
          "answered",
          "recipe_change",
        );
      return recipe({ op: "remove", from: line.qty, to: "0" });
    }

    const qty = inItemUnit(amount, unit, item);
    if (qty === null || qty <= 0)
      return say(
        qty === null
          ? `${item.name} is kept in ${item.unit}. Give the amount in ${item.unit === "kg" ? "g or kg" : item.unit}.`
          : "Give an amount above 0.",
        "unanswered",
        "recipe_change",
      );

    if (op === "add") {
      // Already in the recipe: "add" could mean on top or instead, so ask.
      if (line !== undefined) {
        const total = Number(line.qty) + qty;
        return ask(
          `${dish.name} already uses ${showQty(line.qty, item.unit)} of ${item.name}. What should it be?`,
          "recipe_change",
          [
            {
              label: `${showQty(total, item.unit)} in all`,
              command: `set ${item.name} in ${dish.name} to ${showQty(total, item.unit)}`,
            },
            {
              label: `${showQty(qty, item.unit)} instead`,
              command: `set ${item.name} in ${dish.name} to ${showQty(qty, item.unit)}`,
            },
          ],
        );
      }
      return recipe({ op: "add", from: "0", to: tidy(qty) });
    }

    // set
    if (line === undefined)
      return ask(
        `${dish.name} does not use ${item.name} yet. Add it?`,
        "recipe_change",
        [
          {
            label: `Add ${showQty(qty, item.unit)}`,
            command: `add ${showQty(qty, item.unit)} ${item.name} to ${dish.name}`,
          },
        ],
      );
    if (Number(line.qty) === qty)
      return say(
        `${dish.name} already uses ${showQty(qty, item.unit)} of ${item.name}.`,
        "answered",
        "recipe_change",
      );
    const jump = Math.abs(qty - Number(line.qty)) / Number(line.qty);
    return recipe(
      { op: "set", from: line.qty, to: tidy(qty) },
      jump >= 0.5
        ? `That is a big change from ${showQty(line.qty, item.unit)}. Check it before confirming.`
        : null,
    );
  }

  return say(
    "I can change a price or a recipe. Try “set sambal in nasi lemak biasa to 50 g” or “teh tarik price 3.80”.",
    "declined",
    "other",
    "other",
  );
}

/**
 * What a change does to the dish's cost (PRD 7.7): plate cost is the sum of
 * quantity × unit cost; food cost % is plate cost over the dine-in price.
 */
function costsOf(card: Card) {
  const c = card.change;
  const plateFrom = Number(c.dish.plateCost);
  const plateTo =
    c.kind === "recipe"
      ? plateFrom + (Number(c.to) - Number(c.from)) * Number(c.unitCost)
      : plateFrom;
  const priceFrom =
    c.kind === "price" ? Number(c.from) : Number(c.dish.prices.dine_in ?? NaN);
  const priceTo = c.kind === "price" ? Number(c.to) : priceFrom;
  const pct = (plate: number, price: number) =>
    Number.isFinite(price) && price > 0 ? plate / price : null;
  return {
    plateFrom,
    plateTo,
    pctFrom: pct(plateFrom, priceFrom),
    pctTo: pct(plateTo, priceTo),
  };
}

/**
 * A ready line under the chat. `send` lines are whole commands and go on a
 * tap; the rest need a number, so a tap puts them in the message box to
 * finish (they end in "…").
 */
type FollowUp = { label: string; command: string; send: boolean };

/** Words of a dish name, to find its siblings ("Teh Tarik" → "Teh Tarik Ais"). */
const nameWords = (name: string) =>
  name.toLowerCase().split(/\s+/).filter((w) => w.length > 2);

/**
 * What to offer once the chat has started: the next step people take at
 * that moment, built from the chat and the menu, never a fixed list.
 * - A question or a card waiting on Confirm: nothing — answer that first.
 * - A recipe change applied: the same change for the other dishes that use
 *   the item (one tap each); first, if the dish's food cost is now over
 *   30%, its price, to finish.
 * - A price applied: the prices of the other dishes in its category, those
 *   sharing a word of its name first, to finish.
 * - A card cancelled or undone: the instruction back in the box, to fix.
 * - Anything else (not understood, declined, answered): the starters.
 */
function followUps(entries: Entry[], dishes: Dish[]): FollowUp[] {
  const starters = SUGGESTIONS.map((s) => ({ label: s, command: s, send: true }));
  const last = entries[entries.length - 1];
  if (last === undefined) return [];
  if (last.role === "assistant" && "question" in last && last.question) return [];
  if (entries.some((e) => "card" in e && e.card.state === "pending")) return [];
  if (!("card" in last)) return starters;

  const { card } = last;
  const c = card.change;
  // Dishes this chat has already changed the same way are done.
  const done = new Set(
    entries.flatMap((e) =>
      "card" in e &&
      e.card.state === "applied" &&
      e.card.change.kind === c.kind &&
      (c.kind === "price" ||
        (e.card.change.kind === "recipe" && e.card.change.item.id === c.item.id))
        ? [e.card.change.dish.id]
        : [],
    ),
  );
  const live = dishes.filter((d) => !d.archived && !done.has(d.id) && d.id !== c.dish.id);
  const out: FollowUp[] = [];

  if (card.state === "cancelled" || card.state === "undone") {
    const index = entries.indexOf(last);
    const typed = entries
      .slice(0, index)
      .reverse()
      .find((e) => e.role === "user");
    if (typed && "text" in typed)
      out.push({ label: `${typed.text} …`, command: typed.text, send: false });
    return out.length > 0 ? out : starters;
  }

  if (c.kind === "recipe") {
    const pct = costsOf(card).pctTo;
    if (pct !== null && foodCostBand(pct) !== "ok")
      out.push({
        label: `${c.dish.name} price …`,
        command: `${c.dish.name} price `,
        send: false,
      });
    for (const d of live) {
      if (out.length >= 3) break;
      const line = d.recipe.find((l) => l.stockItemId === c.item.id);
      if (c.op === "remove") {
        if (line)
          out.push({
            label: `remove ${c.item.name} from ${d.name}`,
            command: `remove ${c.item.name} from ${d.name}`,
            send: true,
          });
      } else if (line && Number(line.qty) !== Number(c.to)) {
        const cmd = `set ${c.item.name} in ${d.name} to ${showQty(c.to, c.item.unit)}`;
        out.push({ label: cmd, command: cmd, send: true });
      }
    }
  } else {
    // Prices are reviewed a category at a time: its namesakes first
    // ("Teh Tarik Ais"), then the rest of the category in menu order.
    const words = nameWords(c.dish.name);
    const shares = (d: Dish) => nameWords(d.name).some((w) => words.includes(w));
    const siblings = live
      .filter((d) => d.categoryId === c.dish.categoryId)
      .sort((a, b) => Number(shares(b)) - Number(shares(a)) || a.sort - b.sort)
      .slice(0, 3);
    for (const d of siblings)
      out.push({
        label: `${d.name} price …`,
        command: `${d.name} price `,
        send: false,
      });
  }
  return out.length > 0 ? out : starters;
}

/** A card as the log keeps it: one line, and the payload its bubble draws. */
function logged(card: Card): {
  resultRef: string;
  intent: string;
  reply: Omit<AssistantMessage, "id" | "role" | "at">;
} {
  const c = card.change;
  if (c.kind === "price")
    return {
      resultRef: `${c.dish.name} ${formatMoney(c.from)} → ${formatMoney(c.to)}`,
      intent: "price_change",
      reply: {
        type: "proposal",
        content: "Price change · 1 dish",
        state: "pending",
        intent: "price_change",
        action: "price_change",
        name: c.dish.name,
        priceFrom: c.from,
        priceTo: c.to,
        warn: card.warn,
      },
    };
  const costs = costsOf(card);
  return {
    resultRef:
      c.op === "add"
        ? `${c.dish.name}: add ${showQty(c.to, c.item.unit)} ${c.item.name}`
        : c.op === "remove"
          ? `${c.dish.name}: remove ${c.item.name}`
          : `${c.dish.name}: ${c.item.name} ${showQty(c.from, c.item.unit)} → ${showQty(c.to, c.item.unit)}`,
    intent: "recipe_change",
    reply: {
      type: "proposal",
      content: "Recipe change",
      state: "pending",
      intent: "recipe_change",
      action: "recipe_change",
      name: c.dish.name,
      recipeOp: c.op === "set" ? "change" : c.op,
      recipeLine: {
        name: c.item.name,
        unit: c.item.unit,
        before: c.from,
        after: c.to,
      },
      plateCostBefore: costs.plateFrom.toFixed(2),
      plateCostAfter: costs.plateTo.toFixed(2),
      warn: card.warn,
    },
  };
}

const BAND_TEXT = {
  ok: "text-success-text",
  warn: "text-warning-text",
  high: "text-error-text",
} as const;

function signedMoney(n: number) {
  const text = formatMoney(Math.abs(n).toFixed(2));
  return n > 0 ? `+${text}` : n < 0 ? `−${text}` : text;
}

/** One line of the card: what it is, then before → after (difference). */
function ChangeRow({
  label,
  from,
  to,
  diff,
  toClass,
}: {
  label: string;
  from: string;
  to: string;
  diff?: string;
  toClass?: string;
}) {
  return (
    <>
      <dt className="text-ink-secondary">{label}</dt>
      <dd className="tabular-nums">
        <span className="text-ink-secondary">{from}</span> →{" "}
        <span className={cn("font-semibold text-ink-strong", toClass)}>
          {to}
        </span>
        {diff !== undefined && (
          <span className="text-ink-secondary"> ({diff})</span>
        )}
      </dd>
    </>
  );
}

/**
 * The exact change (T-073): current, new and the difference, then what it
 * does to the plate cost and the food cost %, the figures HQ changes a price
 * or a recipe to move. Food cost after the change takes the Menu's band
 * colour.
 */
function CardBody({ card }: { card: Card }) {
  const c = card.change;
  const costs = costsOf(card);
  const pct = (n: number | null) =>
    n === null ? "—" : formatPercent(n, { maximumFractionDigits: 1 });
  const foodCost =
    costs.pctFrom !== null && costs.pctTo !== null ? (
      <ChangeRow
        label="Food cost"
        from={pct(costs.pctFrom)}
        to={pct(costs.pctTo)}
        toClass={BAND_TEXT[foodCostBand(costs.pctTo)]}
      />
    ) : null;
  return (
    <div className="flex flex-col gap-2">
      <p className="font-semibold text-ink-strong">{c.dish.name}</p>
      <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
        {c.kind === "price" ? (
          <ChangeRow
            label="Dine-in price"
            from={formatMoney(c.from)}
            to={formatMoney(c.to)}
            diff={signedMoney(Number(c.to) - Number(c.from))}
          />
        ) : (
          <ChangeRow
            label={c.item.name}
            from={c.op === "add" ? "none" : showQty(c.from, c.item.unit)}
            to={c.op === "remove" ? "removed" : showQty(c.to, c.item.unit)}
            diff={
              c.op === "set"
                ? `${Number(c.to) > Number(c.from) ? "+" : "−"}${showQty(Math.abs(Number(c.to) - Number(c.from)), c.item.unit)}`
                : undefined
            }
          />
        )}
        {c.kind === "recipe" && (
          <ChangeRow
            label="Plate cost"
            from={formatMoney(costs.plateFrom.toFixed(2))}
            to={formatMoney(costs.plateTo.toFixed(2))}
            diff={signedMoney(costs.plateTo - costs.plateFrom)}
          />
        )}
        {foodCost}
      </dl>
      {c.kind === "recipe" && (
        // One recipe for every outlet (NR-02, NR-18): a new version from the
        // next order; orders already sold keep the version they used.
        <p className="text-xs text-ink-muted">
          Every outlet, from the next order.
        </p>
      )}
    </div>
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
 *   assistant  an avatar, then a white bubble with a hairline border, with
 *              the corner by the avatar squared (4 / 16 / 16 / 16)
 *   you        a dark bubble on the right (16 / 16 / 4 / 16)
 *   a proposal the same white bubble, full width, holding the change
 *   composer   the DS field and a square primary send button; a new chat
 *              shows the ready-made lines stacked under a greeting instead
 * Type sits on HQ's scale (14px for the till's 15px) and outlines are 1px.
 */
// The till tints these with the brand at 10%; over this panel's green-to-white
// fade that mix reads as a dirty grey, so HQ draws them white with a rule, as
// the logged conversation (Assistant activity) already draws them.
const BOT_FILL = "border border-line-hair bg-surface";

function BotAvatar() {
  return (
    <span aria-hidden="true" className="relative -mt-0.5 size-[38px] flex-none">
      <img src={asset("img/assistant.png")} alt="" className="size-full" />
      <AiStar />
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
        <span className="text-base font-semibold text-ink-heading">
          {title}
        </span>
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
  user,
  framed = true,
  aboveInput = null,
  capReached = false,
}: {
  dishes: Dish[];
  items: StockItem[];
  synonyms: Synonym[];
  /** Who is typing: greeted by first name, logged by full name. */
  user: { id: string; fullName: string };
  /** False inside the Assistant panel, which is already the frame. */
  framed?: boolean;
  /** A band between the thread and the message box (the panel's usage). */
  aboveInput?: React.ReactNode;
  /**
   * The month's spend has reached the cap: the assistant stops (T-088), so
   * the message box and the suggestions do nothing until HQ raises it.
   */
  capReached?: boolean;
}) {
  const entries = useAssistantChat((s) => s.entries);
  const text = useAssistantChat((s) => s.draft);
  const setText = useAssistantChat((s) => s.setDraft);
  const queryClient = useQueryClient();
  const threadRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  // Once the chat has started, what fits the moment sits over the message
  // box, in one row that scrolls sideways (the greeting's lines are gone).
  const next = capReached || entries.length === 0 ? [] : followUps(entries, dishes);
  function pick(f: FollowUp) {
    if (f.send) return send(f.command);
    // Needs a number: into the box, caret at the end, to finish and send.
    setText(f.command);
    requestAnimationFrame(() => {
      const el = inputRef.current;
      if (!el) return;
      el.focus();
      el.setSelectionRange(el.value.length, el.value.length);
    });
  }
  const userName = user.fullName.split(" ")[0] ?? "there";

  // The chat outlives the panel: reopened, it shows its latest line.
  useEffect(() => {
    const el = threadRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [entries.length]);

  const refreshLog = () => {
    void queryClient.invalidateQueries({ queryKey: ["assistant-activity"] });
    void queryClient.invalidateQueries({
      queryKey: ["assistant-conversation"],
    });
  };

  function send(value: string) {
    const instruction = value.trim();
    if (instruction === "" || capReached) return;
    const chat = useAssistantChat.getState();
    const conversationId = chat.conversationId ?? `hqc-${nextId()}`;
    const messageId = nextId();
    const result = read(instruction, dishes, items, synonyms, `${messageId}-p`);
    // Every instruction is logged for HQ, whatever came of it (PRD 6.10).
    if ("text" in result)
      logHqInstruction({
        conversationId,
        messageId,
        userId: user.id,
        userName: user.fullName,
        instruction,
        intent: result.intent,
        outcome: result.outcome,
        declineKind: result.declineKind,
        resultRef: null,
        reply: {
          type: "text",
          content: result.text,
          intent: result.intent,
          declineKind: result.declineKind,
        },
      });
    else {
      const line = logged(result);
      logHqInstruction({
        conversationId,
        messageId,
        userId: user.id,
        userName: user.fullName,
        instruction,
        intent: line.intent,
        outcome: "pending",
        declineKind: null,
        resultRef: line.resultRef,
        reply: line.reply,
      });
    }
    chat.append(conversationId, [
      { id: messageId, role: "user", text: instruction },
      "text" in result
        ? {
            id: `${messageId}-p`,
            role: "assistant",
            text: result.text,
            ...(result.choices && {
              question: { messageId, choices: result.choices },
            }),
          }
        : { id: `${messageId}-p`, role: "assistant", card: result },
    ]);
    refreshLog();
  }

  /** A tapped answer settles the question, then goes in as its command. */
  function choose(messageId: string, choice: Choice) {
    answerHqQuestion(messageId);
    send(choice.command);
  }

  function decide(cardId: string, next: Card["state"]) {
    const entry = entries.find((e) => "card" in e && e.card.id === cardId);
    if (entry === undefined || !("card" in entry) || next === "pending") return;
    useAssistantChat.getState().setCard(cardId, next);
    setHqOutcome(cardId.slice(0, -2), next);
    refreshLog();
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
      className={cn(
        "flex h-full flex-col overflow-hidden",
        framed
          ? "rounded-2xl border border-line-hair bg-surface"
          : "bg-transparent",
      )}
    >
      <div
        ref={threadRef}
        role="log"
        aria-live="polite"
        aria-label="Assistant chat"
        className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-5 py-4 text-sm"
      >
        {entries.length === 0 ? (
          // A new chat opens on a greeting and the ready-made lines, stacked
          // full width; they leave once the chat starts, as a chat app's do.
          <div className="flex flex-col items-center px-1 pt-5 text-center">
            <span aria-hidden="true" className="ai-hero aiimg size-16">
              <i className="ai-lid" />
              <AiStar />
            </span>
            <h3 className="mt-4 text-xl leading-7 font-semibold text-ink-heading">
              Hi {userName}, what should I change?
            </h3>
            <p className="mt-2 text-sm leading-5 text-ink-secondary">
              Type a price or a recipe change. I show it first; nothing is
              applied until you confirm.
            </p>
            <ul className="mt-6 flex w-full flex-col gap-2">
              {SUGGESTIONS.map((s) => (
                <li key={s}>
                  <button
                    type="button"
                    onClick={() => send(s)}
                    disabled={capReached}
                    className="flex h-11 w-full cursor-pointer items-center gap-2.5 rounded-full border border-line-control bg-surface px-4 text-left text-sm text-ink transition-control outline-none hover:border-accent-500 hover:bg-accent-tint-97 focus-visible:focus-ring disabled:cursor-not-allowed disabled:border-disabled-line disabled:bg-surface disabled:text-ink-disabled"
                  >
                    <SparklesIcon
                      size={18}
                      aria-hidden="true"
                      className={cn(
                        "flex-none",
                        capReached ? "text-ink-disabled" : "text-accent-500",
                      )}
                    />
                    <span className="truncate">{s}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          entries.map((entry, index) =>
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
                <div className="flex min-w-0 flex-col">
                  <p
                    className={`rounded-[4px_16px_16px_16px] px-3.5 py-2.5 text-ink ${BOT_FILL}`}
                  >
                    {entry.text}
                  </p>
                  {/* Tap-to-choose answers (T-075), only while the question is
                      the latest line: once the chat moves on, it is history. */}
                  {entry.question && index === entries.length - 1 && (
                    <div className="mt-2 flex flex-wrap gap-2">
                      {entry.question.choices.map((choice) => (
                        <button
                          key={choice.command}
                          type="button"
                          onClick={() => choose(entry.question!.messageId, choice)}
                          disabled={capReached}
                          className="inline-flex min-h-9 cursor-pointer items-center rounded-full border border-line-control bg-surface px-3.5 text-left text-sm text-ink transition-control outline-none hover:border-accent-500 hover:bg-accent-tint-97 focus-visible:focus-ring disabled:cursor-not-allowed disabled:border-disabled-line disabled:bg-surface disabled:text-ink-disabled"
                        >
                          {choice.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </BotRow>
            ),
          )
        )}
      </div>

      {next.length > 0 && (
        <ul
          aria-label="Suggestions"
          className={cn(
            "flex shrink-0 gap-2 overflow-x-auto border-t border-line-hair px-4 py-2.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
            // The spend band under it brings its own rule.
            aboveInput === null && "border-b",
          )}
        >
          {next.map((f) => (
            <li key={f.label} className="flex-none">
              <button
                type="button"
                onClick={() => pick(f)}
                title={f.send ? "Send" : "Finish in the message box"}
                className="inline-flex h-9 cursor-pointer items-center rounded-full border border-line-control bg-surface px-3.5 text-sm whitespace-nowrap text-ink transition-control outline-none hover:border-accent-500 hover:bg-accent-tint-97 focus-visible:focus-ring focus-visible:-outline-offset-2"
              >
                {f.label}
              </button>
            </li>
          ))}
        </ul>
      )}
      {aboveInput !== null && <div className="shrink-0">{aboveInput}</div>}
      <form
        className={cn(
          "flex shrink-0 items-end gap-2 px-4 pb-4",
          aboveInput !== null || next.length > 0 ? "pt-3" : "pt-2",
        )}
        onSubmit={(event) => {
          event.preventDefault();
          send(text);
        }}
      >
        <Textarea
          ref={inputRef}
          rows={1}
          value={text}
          aria-label="Price or recipe change"
          disabled={capReached}
          placeholder={
            capReached
              ? "Raise the cap to continue"
              : "Type a price or a recipe change"
          }
          // The DS field (12px radius), one line, as tall as the DS button
          // beside it: 40px = 24px line + 7px each side + the 1px border.
          className="h-10 min-h-10 flex-1 resize-none py-[7px]"
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              send(text);
            }
          }}
        />
        <Button
          type="submit"
          aria-label="Send instruction"
          disabled={capReached}
          className="size-10 px-0"
        >
          <ArrowRightIcon size={18} aria-hidden="true" />
        </Button>
      </form>
    </section>
  );
}

/**
 * PRD T-088: usage and cost are tracked and HQ sets a monthly cap. A glance
 * in the page header — spend against the cap — and the rest on demand: the
 * cap is set perhaps once a month, so its form does not sit on the page.
 */
/** This month's spend against the cap, and the share of it used (0–1). */
export function useAssistantSpend() {
  const spend = useAssistantUsage((u) => u.spend);
  const cap = useAssistantUsage((u) => u.cap);
  const used = cap > 0 ? Math.min(1, spend / cap) : 0;
  return { spend, cap, used };
}

/** From here the panel shows the spend; below it, nothing (as the dot on
 * "Ask assistant" turns). */
export const CAP_WARN_AT = 0.8;

const resetFmt = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  timeZone: TIMEZONE,
});
/** A monthly cap starts again on the 1st of next month (Malaysia time). */
function resetDay() {
  const [y, m] = new Intl.DateTimeFormat("en-CA", { timeZone: TIMEZONE })
    .format(new Date())
    .split("-")
    .map(Number);
  return resetFmt.format(new Date(Date.UTC(y ?? 1970, m ?? 1, 1, 12)));
}

export function AssistantUsage({
  canEdit,
  variant,
}: {
  canEdit: boolean;
  /**
   * "panel": a band over the message box, shown only from 80% of the cap —
   * the spend is not worth a glance until then. "page": a button in the
   * Assistant activity header, where HQ looks at and sets the cap.
   */
  variant: "panel" | "page";
}) {
  const { spend, used } = useAssistantSpend();
  const callsToday = useAssistantUsage((u) => u.callsToday);
  const cap = String(useAssistantUsage((u) => u.cap));
  const saveCap = useAssistantUsage((u) => u.setCap);
  const [draft, setDraft] = useState(cap);
  const [open, setOpen] = useState(false);
  const [pending, run] = usePending();
  const percent = formatPercent(used, { maximumFractionDigits: 0 });
  const error =
    /^\d+(\.\d{1,2})?$/.test(draft.trim()) && Number(draft) > 0
      ? null
      : "Enter an amount above 0.";
  const label = `Assistant spend this month: ${formatMoney(spend.toFixed(2))} of ${formatMoney(Number(cap).toFixed(2))}, ${percent}. Open usage`;
  const openDialog = () => {
    setDraft(cap);
    setOpen(true);
  };
  const atCap = used >= 1;

  return (
    <>
      {variant === "page" ? (
        // What is spent, at a glance: a short bar in the panel band's
        // colours (brand, warning from 80%, error at the cap), then the
        // spend in bold over the cap in grey.
        <Button
          variant="plain"
          aria-label={label}
          onClick={openDialog}
          className="gap-3"
        >
          <span className="font-normal text-ink-secondary">This month</span>
          <span
            aria-hidden="true"
            className="block h-1.5 w-16 overflow-hidden rounded-full bg-line-control"
          >
            <span
              className={cn(
                "block h-full rounded-full",
                atCap
                  ? "bg-error"
                  : used >= CAP_WARN_AT
                    ? "bg-warning"
                    : "bg-accent-500",
              )}
              style={{ width: `${(used * 100).toFixed(1)}%` }}
            />
          </span>
          <span className="tabular-nums">
            <b
              className={cn(
                "font-semibold",
                atCap ? "text-error-text" : "text-ink-strong",
              )}
            >
              {formatMoney(spend.toFixed(2))}
            </b>
            <span className="font-normal text-ink-muted">
              {" / "}
              {formatMoney(Number(cap).toFixed(2))}
            </span>
          </span>
        </Button>
      ) : (
        // Shaped as a usage meter is (Claude Code's, for one): what it is
        // and when it starts again over a full-width bar. Warning from 80%,
        // error at the cap, when the assistant stops. Click for the cap.
        <button
          type="button"
          aria-label={label}
          onClick={openDialog}
          className="flex w-full cursor-pointer flex-col gap-1.5 border-y border-line-hair bg-surface px-4 py-2 text-left outline-none transition-control hover:bg-fill-hover focus-visible:focus-ring focus-visible:-outline-offset-2"
        >
          <span className="flex w-full items-center justify-between gap-3 text-xs leading-4">
            <span
              className={cn(
                "font-medium",
                atCap ? "text-error-text" : "text-ink",
              )}
            >
              {atCap ? "Monthly cap reached" : "Monthly spend"}
            </span>
            <span className="text-ink-secondary tabular-nums">
              Resets {resetDay()} · {percent}
            </span>
          </span>
          <span
            aria-hidden="true"
            className="block h-1.5 w-full overflow-hidden rounded-full bg-line-control"
          >
            <span
              className={cn(
                "block h-full rounded-full",
                atCap ? "bg-error" : "bg-warning",
              )}
              style={{ width: `${(used * 100).toFixed(1)}%` }}
            />
          </span>
        </button>
      )}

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
                  At the cap the assistant stops with a clear message. The tills
                  keep working.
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
                <Field label="Monthly cap (RM)" error={canEdit ? error : null}>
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
