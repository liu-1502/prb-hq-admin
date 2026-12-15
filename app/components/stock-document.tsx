import { useState } from "react";
import { Dialog as BaseDialog } from "@base-ui-components/react/dialog";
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
import { ErrorState, LoadingRows } from "~/components/states";
import { cn } from "~/lib/cn";
import {
  formatDate,
  formatDateTime,
  formatNumber,
  parseDecimalOrZero,
} from "~/lib/format";
import { useOutlets, useStockDocument } from "~/mock/queries";
import type { StockDocumentTarget } from "~/mock/stock-document";
import type {
  StockDocument,
  StockDocumentLine,
  StockDocumentPart,
} from "~/mock/types";

/*
 * Everything one document did to stock, read-only: an order (what each dish
 * took, and what a refund or void did after), a goods receipt, or a
 * correction. Opened from a document number: the Source column of Stock
 * history, and the Orders tab of a register close.
 */

const TITLE: Record<StockDocument["kind"], string> = {
  order: "Order",
  receipt: "Goods receipt",
  count: "Stock count",
  adjust: "Adjustment",
  writeoff: "Write-off",
};

const CHANNEL = { dine_in: "Dine-in", takeaway: "Takeaway" } as const;

function amount(value: string, unit: string) {
  return `${formatNumber(parseDecimalOrZero(value), { maximumFractionDigits: 3, signed: true })} ${unit}`.trim();
}

/** A number that opens its document: an order, GR- or C- number. */
export function DocumentNumber({
  reference,
  onOpen,
}: {
  reference: string;
  onOpen: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={`See what ${reference} did to stock`}
      // Always underlined: in a row that also colours amounts and balances,
      // colour alone did not say this one can be clicked.
      className="cursor-pointer rounded-xs font-mono font-medium whitespace-nowrap text-accent-700 underline underline-offset-2 outline-none focus-visible:focus-ring"
    >
      {reference}
    </button>
  );
}

/** A quantity held, not a change: no sign. */
function quantity(value: string, unit: string) {
  return `${formatNumber(parseDecimalOrZero(value), { maximumFractionDigits: 3 })} ${unit}`.trim();
}

function Lines({
  lines,
  count,
}: {
  lines: StockDocumentLine[];
  /** A count: each line also says what the book held and what was
      counted, and one that matched the book says so in words. */
  count: boolean;
}) {
  return (
    <ul className={cn("flex flex-col", count ? "gap-3" : "gap-1.5")}>
      {lines.map((line, index) => {
        const delta = parseDecimalOrZero(line.delta);
        const unchanged = count && delta === 0;
        return (
          <li
            key={`${line.stockItemId}-${index}`}
            className="flex items-baseline justify-between gap-4 text-sm"
          >
            <span className="flex min-w-0 flex-col gap-0.5">
              <span className="text-ink">{line.name}</span>
              {count &&
                line.balanceBefore !== null &&
                line.balanceAfter !== null && (
                  <span className="text-xs text-ink-secondary">
                    Expected {quantity(line.balanceBefore, line.unit)} · Counted{" "}
                    {quantity(line.balanceAfter, line.unit)}
                  </span>
                )}
            </span>
            <span
              className={cn(
                "shrink-0 whitespace-nowrap",
                unchanged
                  ? "text-ink-secondary"
                  : delta > 0
                    ? "font-mono font-medium text-success-text"
                    : "font-mono font-medium text-ink",
              )}
            >
              {unchanged ? "No change" : amount(line.delta, line.unit)}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

/** "12:45 pm" on the document's own day, else the date and time. */
function shortTime(at: string, documentAt: string | null) {
  const full = formatDateTime(at);
  return formatDate(at) === formatDate(documentAt)
    ? full.slice(full.lastIndexOf(", ") + 2)
    : full;
}

/**
 * One thing the document did, most useful first: what it was, what that
 * meant for stock, the lines, and last who did it and when (the audit detail).
 */
function Part({ part, doc }: { part: StockDocumentPart; doc: StockDocument }) {
  // A correction's reason is its "why"; a refund or void carries a note.
  const effect =
    part.kind === "lines"
      ? doc.reason === null || doc.reason === ""
        ? null
        : `Reason: ${doc.reason}`
      : part.note;
  const actor = part.kind === "lines" ? doc.actorName : part.actorName;
  const by =
    part.kind === "dish"
      ? []
      : [
          actor === null ? null : `By ${actor}`,
          // A receipt or correction is dated in the dialog's header.
          part.kind === "event" && part.at !== null
            ? shortTime(part.at, doc.at)
            : null,
        ].filter((x) => x !== null);
  // Waste logged for a dish already made moved no stock (it came off at the
  // sale), so it is not listed: the same figures twice read as a second
  // deduction. The note says it in words.
  const moved = part.lines.filter((line) => !line.alreadyDeducted);
  return (
    // No panel: a hairline between blocks tells one from the next.
    <section className="flex shrink-0 flex-col gap-2 py-4 first:pt-0 last:pb-0">
      {/* A receipt or correction has one block, and the dialog's title
          already names it: no heading to repeat it. */}
      {part.kind !== "lines" && (
        <h3 className="text-sm font-medium text-ink-strong">
          {part.title}
          {part.kind === "dish" && part.qty !== null && (
            <span className="font-normal text-ink-secondary"> ×{part.qty}</span>
          )}
        </h3>
      )}
      {moved.length > 0 && <Lines lines={moved} count={doc.kind === "count"} />}
      {/* The small print, one level: what it meant for stock, then who. */}
      {(effect !== null || by.length > 0) && (
        <footer className="flex flex-col gap-0.5 text-xs text-ink-secondary">
          {effect !== null && <p>{effect}</p>}
          {by.length > 0 && <p>{by.join(" · ")}</p>}
        </footer>
      )}
    </section>
  );
}

function Body({ doc }: { doc: StockDocument }) {
  const order = doc.order;
  const nothing =
    order?.status === "open"
      ? "Not paid yet, so nothing is deducted. Stock comes off when the order is paid; until then what it holds counts under In open orders on Stock levels."
      : order?.status === "cancelled"
        ? "Cancelled before payment: nothing was deducted."
        : doc.parts.length === 0
          ? "This document has no stock lines."
          : null;
  if (nothing !== null)
    return (
      <p className="rounded-xl bg-fill-hover px-3 py-3 text-sm text-ink-secondary">
        {nothing}
      </p>
    );
  return (
    <div className="flex shrink-0 flex-col divide-y divide-line-hair">
      {doc.parts.map((part, index) => (
        <Part key={index} part={part} doc={doc} />
      ))}
    </div>
  );
}

/** Where and when, on one centred line under the title. */
function subtitle(doc: StockDocument | null, outletName: string | null) {
  if (doc === null) return outletName ?? "";
  const order = doc.order;
  return [
    outletName,
    order?.channel == null
      ? null
      : `${CHANNEL[order.channel]}${order.table === null ? "" : ` · table ${order.table}`}`,
    // From a register close the mock has no time for the order itself, and
    // the shift's own time is on the dialog behind this one.
    doc.at === null || order?.shift != null ? null : formatDateTime(doc.at),
  ]
    .filter((x) => x !== null)
    .join(" · ");
}

export function StockDocumentDialog({
  target,
  onClose,
  nested = false,
}: {
  target: StockDocumentTarget | null;
  onClose: () => void;
  /** Opened over another dialog. A nested dialog gets no backdrop of its
      own, so the one behind stays live: a click on its Close, which looks
      the same as this one's, closed both. This puts a backdrop between. */
  nested?: boolean;
}) {
  // The last document stays drawn while the dialog fades out.
  const [shown, setShown] = useState(target);
  if (target !== null && target !== shown) setShown(target);
  const query = useStockDocument(shown);
  const outlets = useOutlets();
  const doc = query.data ?? null;
  const outletName =
    outlets.data?.find((o) => o.id === shown?.outletId)?.name ?? null;

  return (
    <Dialog open={target !== null} onOpenChange={(open) => !open && onClose()}>
      {nested && (
        <BaseDialog.Portal>
          <BaseDialog.Backdrop
            forceRender
            className="fixed inset-0 z-50 bg-overlay transition-opacity duration-150 ease-out data-ending-style:opacity-0 data-starting-style:opacity-0"
          />
        </BaseDialog.Portal>
      )}
      <DialogContent className="w-[480px]">
        <DialogHeader>
          <DialogTitle>
            {doc === null ? "" : `${TITLE[doc.kind]} `}
            <span className="font-mono">{shown?.reference}</span>
          </DialogTitle>
          <DialogDescription className="text-ink-secondary">
            {subtitle(doc, outletName)}
          </DialogDescription>
        </DialogHeader>
        <DialogBody className="max-h-[70vh] gap-4 overflow-y-auto">
          {query.isPending ? (
            <LoadingRows label="Loading the document…" />
          ) : query.isError ? (
            <ErrorState
              title="Could not load this document."
              onRetry={() => void query.refetch()}
            />
          ) : doc === null ? (
            <p className="rounded-xl bg-fill-hover px-3 py-3 text-sm text-ink-secondary">
              No stock lines carry this number at this outlet.
            </p>
          ) : (
            <Body doc={doc} />
          )}
        </DialogBody>
        <DialogFooter>
          <Button type="button" variant="plain" onClick={onClose}>
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
