import { closeDetail, orderItems } from "./close-detail";
import { dishes, ledgerLines, registerCloses, stockItems } from "./data";
import type {
  LedgerLine,
  StockDocument,
  StockDocumentLine,
  StockDocumentPart,
} from "./types";

/*
 * Demo only: everything one document did to stock, for the document dialog.
 * The real console reads it from the server: the ledger lines of the document
 * (each sale line names its order line, `sourceType: "order_line"`), plus the
 * order's dishes. Here it comes from the ledger fixtures, or, for an order
 * opened from a register close, from that shift's generated orders.
 */

/** The dish behind each order line of the ledger fixtures: what was sold,
    and what a refund or void was for. The API has to carry this. */
const LINE_DISH: Record<string, { dishId: string | null; name?: string }> = {
  "l-126": { dishId: "d-nlb" },
  "l-108": { dishId: "d-nlb" },
  "l-106": { dishId: "d-ngk" },
  "l-104": { dishId: null, name: "Extra rice (add-on)" },
  "l-103": { dishId: "d-nlb" },
  "l-020": { dishId: "d-nlag" },
  "l-019": { dishId: "d-nlag" },
  "l-014": { dishId: "d-nlag" },
  "l-013": { dishId: "d-nlag" },
  // Refunds and voids.
  "l-127": { dishId: "d-nlb" },
  "l-109": { dishId: "d-nlb" },
  "l-107": { dishId: "d-ngk" },
  "l-105": { dishId: "d-nlb" },
  "l-026": { dishId: "d-nlag" },
  "l-025": { dishId: "d-nlag" },
  "l-024": { dishId: "d-nlag" },
  "l-023": { dishId: "d-nlag" },
  "l-022": { dishId: "d-nlag" },
  "l-021": { dishId: "d-nlag" },
};

/**
 * What a refund or void did. The title names the dish when it is known (on
 * an order of several dishes that is the first thing to know); the note says
 * what it meant for stock where the lines do not already show it.
 */
const EVENT: Record<
  string,
  { title: string; named: (dish: string) => string; note: string }
> = {
  "Refund, made": {
    title: "Refund, dish already made",
    named: (dish) => `Refund: ${dish} ×1, already made`,
    note: "Stock unchanged. Logged as waste.",
  },
  "Refund, not made": {
    title: "Refund, dish not made",
    named: (dish) => `Refund: ${dish} ×1, not made`,
    // The title and the amounts added back already say it.
    note: "",
  },
  "Void, made": {
    title: "Void, dish already made",
    named: (dish) => `Void: ${dish} ×1, already made`,
    note: "Deducted as waste.",
  },
};

const line = (l: LedgerLine): StockDocumentLine => ({
  stockItemId: l.stockItemId,
  name: l.name,
  unit: l.unit,
  delta: l.delta,
  balanceBefore: l.balanceBefore,
  balanceAfter: l.balanceAfter,
  alreadyDeducted: l.alreadyDeducted,
});

const round = (n: number) => String(Number(n.toFixed(3)));

function fromLedger(outletId: string, reference: string): StockDocument | null {
  const lines = ledgerLines
    .filter(
      (l) =>
        l.outletId === outletId && (l.correctionNo ?? l.sourceId) === reference,
    )
    .sort((a, b) => a.at.localeCompare(b.at));
  const first = lines[0];
  if (first === undefined) return null;
  const base = {
    reference,
    outletId,
    at: first.at,
    actorName: first.actorName,
    reason: first.reason,
    order: null,
  };

  if (
    first.sourceType === "goods_receipt" ||
    first.sourceType === "correction"
  ) {
    const parts: StockDocumentPart[] = [
      {
        kind: "lines",
        title: "",
        qty: null,
        note: null,
        at: first.at,
        actorName: first.actorName,
        lines: lines.map(line),
      },
    ];
    return {
      ...base,
      kind:
        first.sourceType === "goods_receipt"
          ? "receipt"
          : first.kind === "count"
            ? "count"
            : first.kind === "writeoff"
              ? "writeoff"
              : "adjust",
      // "Received by …" repeats the actor.
      reason: first.sourceType === "goods_receipt" ? null : first.reason,
      parts,
    };
  }

  // An order: its sale lines by dish, then what a refund or void did after.
  const parts: StockDocumentPart[] = [];
  const sold = lines
    .filter((x) => x.sourceType === "order_line")
    // An add-on reads under the dishes, not above the dish it was added to.
    .sort(
      (a, b) =>
        Number(LINE_DISH[a.id]?.dishId === null) -
        Number(LINE_DISH[b.id]?.dishId === null),
    );
  for (const l of sold) {
    const tag = LINE_DISH[l.id];
    const dish = dishes.find((d) => d.id === tag?.dishId);
    const title = tag?.name ?? dish?.name ?? "Sold";
    const part = parts.find((p) => p.kind === "dish" && p.title === title);
    if (part) part.lines.push(line(l));
    else
      parts.push({
        kind: "dish",
        title,
        qty: 1,
        note: null,
        at: l.at,
        actorName: null,
        lines: [line(l)],
      });
  }
  for (const l of lines.filter((x) => x.sourceType === "order")) {
    const event = EVENT[l.reason ?? ""];
    const dish = dishes.find((d) => d.id === LINE_DISH[l.id]?.dishId);
    const title =
      event === undefined
        ? (l.reason ?? "Change")
        : dish === undefined
          ? event.title
          : event.named(dish.name);
    const note = event?.note ?? "";
    const part = parts.find(
      (p) => p.kind === "event" && p.title === title && p.at === l.at,
    );
    if (part) part.lines.push(line(l));
    else
      parts.push({
        kind: "event",
        title,
        qty: null,
        note: note === "" ? null : note,
        at: l.at,
        actorName: l.actorName,
        lines: [line(l)],
      });
  }
  return {
    ...base,
    kind: "order",
    actorName: null,
    reason: null,
    order: { channel: null, table: null, status: "paid", shift: null },
    parts,
  };
}

function recipeLines(dishId: string, qty: number, sign: 1 | -1) {
  const dish = dishes.find((d) => d.id === dishId);
  return (dish?.recipe ?? []).map((r) => ({
    stockItemId: r.stockItemId,
    name: stockItems.find((s) => s.id === r.stockItemId)?.name ?? r.name,
    unit: r.unit,
    delta: round(sign * qty * Number(r.qty)),
    balanceBefore: null,
    balanceAfter: null,
    alreadyDeducted: false,
  }));
}

function fromClose(closeId: string, reference: string): StockDocument | null {
  const close = registerCloses.find((c) => c.id === closeId);
  if (close === undefined) return null;
  const order = closeDetail(close).orders.find((o) => o.number === reference);
  if (order === undefined) return null;
  const items = orderItems(close, reference);
  const parts: StockDocumentPart[] = items.map((item) => ({
    kind: "dish",
    title: item.name,
    qty: item.qty,
    note: null,
    at: null,
    actorName: null,
    lines: recipeLines(item.dishId, item.qty, -1),
  }));
  // A refunded order: one plate of its first dish, already made.
  const first = items[0];
  if (order.refunded !== null && first !== undefined)
    parts.push({
      kind: "event",
      // The dish is named in the title: on an order of several dishes it
      // is the first thing to know about the refund.
      title: EVENT["Refund, made"]!.named(first.name),
      qty: 1,
      note: EVENT["Refund, made"]!.note,
      at: null,
      actorName: close.closedByName ?? null,
      lines: recipeLines(first.dishId, 1, -1).map((l) => ({
        ...l,
        alreadyDeducted: true,
      })),
    });
  return {
    reference,
    kind: "order",
    outletId: close.outletId,
    at: close.open ? close.openedAt : close.submittedAt,
    actorName: null,
    reason: null,
    order: {
      channel: order.channel,
      table: order.table,
      status: order.status,
      shift: close.open ? "open" : "closed",
    },
    parts,
  };
}

export type StockDocumentTarget = {
  outletId: string;
  reference: string;
  /** Set when the order is opened from a register close. */
  closeId?: string;
};

export function stockDocument(
  target: StockDocumentTarget,
): StockDocument | null {
  return (
    fromLedger(target.outletId, target.reference) ??
    (target.closeId === undefined
      ? null
      : fromClose(target.closeId, target.reference))
  );
}
