import { useState } from "react";
import { useSearchParams } from "react-router";
import type { Route } from "./+types/history";
import { dayFromToday } from "~/components/ui/date-picker";
import { DateRangeFilter } from "~/components/date-range-filter";
import {
  DocumentNumber,
  StockDocumentDialog,
} from "~/components/stock-document";
import { SearchSelect } from "~/components/ui/search-select";
import { Tooltip } from "~/components/ui/tooltip";

import { FilterBar, SearchInput } from "~/components/filter-bar";
import { TablePagination } from "~/components/pagination";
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
import { Button } from "~/components/ui/button";
import { Select } from "~/components/ui/select";
import { formatDateTime, formatNumber, parseDecimalOrZero } from "~/lib/format";
import { cn } from "~/lib/cn";
import { useAllStockItems, useLedger, useOutlets } from "~/mock/queries";
import type { LedgerKind, LedgerLine } from "~/mock/types";

export const meta: Route.MetaFunction = () => [
  { title: "Stock history · PRB HQ Admin" },
];

const KINDS: LedgerKind[] = ["sale", "receipt", "count", "adjust", "writeoff"];

const KIND_LABEL: Record<LedgerKind, string> = {
  sale: "Sale",
  receipt: "Receipt",
  count: "Count",
  adjust: "Adjustment",
  writeoff: "Write-off",
};

const KIND_TONE: Record<LedgerKind, BadgeVariant> = {
  sale: "neutral",
  receipt: "success",
  count: "info",
  adjust: "warning",
  writeoff: "error",
};

const ALL = "all";

/** Each filter is as wide as what it shows, between 9rem (so short values
    like "Date: All" don't shrink to a stub) and 14rem (the old fixed width;
    longer names are cut). Search, all four and Clear filters fit one line
    at 1280px. */
const FIT = "w-auto min-w-36 max-w-56";
/** Quick ranges for the date filter, each a From and To pair of ISO days. */
const DATE_PRESETS = [
  {
    value: "today",
    label: "Today",
    from: () => dayFromToday(0),
    to: () => dayFromToday(0),
  },
  {
    value: "yesterday",
    label: "Yesterday",
    from: () => dayFromToday(-1),
    to: () => dayFromToday(-1),
  },
  {
    value: "7d",
    label: "Last 7 days",
    from: () => dayFromToday(-6),
    to: () => dayFromToday(0),
  },
] as const;
const CUSTOM = "custom";
/** The link value that asks for every day; no dates at all means the last 7 days. */
const ANY_DATE = "any";
/** Everything people did, without the lines every paid dish writes. */
const NOT_SALE = "not_sale";
/** The DS table rule: 20 rows a page. A busy outlet writes a line per dish sold. */
const PAGE_SIZE = 20;
const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;

function amount(value: string, unit: string, signed: boolean) {
  return `${formatNumber(parseDecimalOrZero(value), { maximumFractionDigits: 3, signed })} ${unit}`.trim();
}

/** PRD 7.3: Out at or below zero, Low at or below the low level. */
function statusOf(balance: number, low: number) {
  return balance <= 0 ? "out" : balance <= low ? "low" : "ok";
}
/** The balance takes the colour of the item's state after the row: every
    Low or Out balance is coloured, so 0 kg always reads red. */
const STATUS_TEXT = {
  ok: null,
  low: "text-warning-text",
  out: "text-error-text",
} as const;

/** The reference alone: its prefix (GR-, C-, an order number) says what it
    is, and the Movement badge beside it already names the kind. */
function Source({
  row,
  onOpen,
}: {
  row: LedgerLine;
  onOpen: (reference: string) => void;
}) {
  const ref = row.correctionNo ?? row.sourceId;
  if (ref === null) return <span className="text-ink-muted">—</span>;
  // The number opens everything its document did to stock.
  return <DocumentNumber reference={ref} onOpen={() => onOpen(ref)} />;
}

/** A refund of a dish not made puts back what its sale took (NR-74): a sale
    line with a plus amount. The badge says so, so the plus is not a puzzle. */
function kindLabel(row: LedgerLine & { kind: LedgerKind }) {
  return row.kind === "sale" && parseDecimalOrZero(row.delta) > 0
    ? "Sale reversed"
    : KIND_LABEL[row.kind];
}

export default function History() {
  const [params, setParams] = useSearchParams();
  // The document whose number was clicked in Source.
  const [document, setDocument] = useState<string | null>(null);
  const outletsQuery = useOutlets();
  const stockItemsQuery = useAllStockItems();

  const outlets = (outletsQuery.data ?? []).filter((o) => !o.archived);
  const outlet =
    outlets.find((o) => o.id === params.get("outlet")) ?? outlets[0] ?? null;
  const outletId = outlet?.id ?? null;

  const day = (key: string) =>
    ISO_DAY.test(params.get(key) ?? "") ? params.get(key)! : "";
  const kindParam = params.get("kind") ?? "";
  const anyDate = params.get("dates") === ANY_DATE;
  const noDates = day("from") === "" && day("to") === "";
  const filters = {
    stockItemId: params.get("item") ?? "",
    kind:
      kindParam === NOT_SALE || KINDS.includes(kindParam as LedgerKind)
        ? kindParam
        : "",
    // No dates in the link means the last 7 days, newest first, so today
    // is on top and an early morning is never an empty page; "dates=any"
    // asks for every day.
    from: noDates && !anyDate ? dayFromToday(-6) : day("from"),
    to: noDates && !anyDate ? dayFromToday(0) : day("to"),
    reference: params.get("ref") ?? "",
  };

  const query = useLedger(outletId, filters);
  const rows = query.data ?? [];
  // One item picked: its name is in the filter, not repeated down a column.
  const showItem = filters.stockItemId === "";
  const pageCount = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const page = Math.min(
    Math.max(1, Number.parseInt(params.get("page") ?? "1", 10) || 1),
    pageCount,
  );
  const pageRows = rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const known = new Map((stockItemsQuery.data ?? []).map((s) => [s.id, s]));
  // Which quick range the Date dropdown names: the one From and To match,
  // All when neither is set, Custom (named, not offered) for any other pair.
  const preset = DATE_PRESETS.find(
    (p) => p.from() === filters.from && p.to() === filters.to,
  );
  const dateChoice =
    preset !== undefined
      ? preset.value
      : filters.from === "" && filters.to === ""
        ? ALL
        : CUSTOM;

  function pickDates(next: string) {
    if (next === ALL) return patch({ from: "", to: "", dates: ANY_DATE });
    // Last 7 days is the page's default: a bare link.
    if (next === "7d") return patch({ from: "", to: "", dates: "" });
    const p = DATE_PRESETS.find((d) => d.value === next);
    patch({ from: p?.from() ?? "", to: p?.to() ?? "", dates: "" });
  }

  // Typing a day keeps the other end as shown (today's default included);
  // emptying both means every day.
  function pickDay(end: "from" | "to", next: string) {
    const range = { from: filters.from, to: filters.to, [end]: next };
    const none = range.from === "" && range.to === "";
    patch({ ...range, dates: none ? ANY_DATE : "" });
  }

  // A number is looked up on every day: people have the order or the
  // delivery note in hand, rarely its date. Only the first letter widens
  // Date to All, so dates picked while searching stay put.
  function pickReference(next: string) {
    if (filters.reference === "" && next.trim() !== "")
      return patch({ ref: next, from: "", to: "", dates: ANY_DATE });
    patch({ ref: next });
  }

  // Anything other than the default (every item and movement, last 7 days).
  const filtered =
    filters.stockItemId !== "" ||
    filters.kind !== "" ||
    filters.reference !== "" ||
    dateChoice !== "7d";

  function patch(next: Record<string, string>) {
    const search = new URLSearchParams(params);
    // Any other filter starts the list again from page 1.
    if (!("page" in next)) search.delete("page");
    for (const [key, value] of Object.entries(next)) {
      if (value === "" || value === ALL) search.delete(key);
      else search.set(key, value);
    }
    setParams(search, { replace: true });
  }

  return (
    <section>
      <PageHeader
        parent={{
          to: outletId === null ? "/stock" : `/stock?outlet=${outletId}`,
          label: "Stock levels",
        }}
        title="Stock history"
      />
      {outletsQuery.isPending ? (
        <LoadingRows label="Loading outlets…" />
      ) : outletsQuery.isError ? (
        <ErrorState
          title="Could not load outlets."
          onRetry={() => void outletsQuery.refetch()}
        />
      ) : outletId === null ? (
        <EmptyState
          title="No outlets yet"
          description="Stock is kept per outlet. Add an outlet first."
        />
      ) : (
        <>
          <FilterBar>
            <SearchInput
              value={filters.reference}
              onChange={pickReference}
              placeholder="Order or GR no."
              minWidth="280px"
            />
            <Select
              label="Outlet"
              showLabel
              className={FIT}
              value={outletId}
              onChange={(next) => patch({ outlet: next })}
              options={outlets.map((o) => ({ value: o.id, label: o.name }))}
            />
            <SearchSelect
              label="Stock item"
              showLabel
              searchPlaceholder="Search stock items"
              className={FIT}
              value={filters.stockItemId === "" ? ALL : filters.stockItemId}
              onChange={(next) => patch({ item: next })}
              options={[
                { value: ALL, label: "All" },
                ...(filters.stockItemId !== "" &&
                !known.has(filters.stockItemId)
                  ? [
                      {
                        value: filters.stockItemId,
                        label: "Unknown stock item",
                      },
                    ]
                  : []),
                ...(stockItemsQuery.data ?? []).map((s) => ({
                  value: s.id,
                  label: s.archived ? `${s.name} (archived)` : s.name,
                })),
              ]}
            />
            <Select
              label="Movement"
              showLabel
              className={FIT}
              value={filters.kind === "" ? ALL : filters.kind}
              onChange={(next) => patch({ kind: next })}
              options={[
                { value: ALL, label: "All" },
                { value: NOT_SALE, label: "All except sales" },
                ...KINDS.map((k) => ({ value: k, label: KIND_LABEL[k] })),
              ]}
            />
            <DateRangeFilter
              className={FIT}
              choice={dateChoice === CUSTOM ? "" : dateChoice}
              options={[
                { value: ALL, label: "All" },
                ...DATE_PRESETS.map((p) => ({
                  value: p.value,
                  label: p.label,
                })),
              ]}
              onPick={pickDates}
              from={filters.from}
              to={filters.to}
              onFrom={(next) => pickDay("from", next)}
              onTo={(next) => pickDay("to", next)}
            />
            {filtered && (
              <Button
                variant="ghost"
                size="compact"
                onClick={() =>
                  patch({
                    item: "",
                    kind: "",
                    ref: "",
                    from: "",
                    to: "",
                    dates: "",
                  })
                }
              >
                Clear filters
              </Button>
            )}
          </FilterBar>
          {query.isPending ? (
            <LoadingRows label="Loading stock history…" />
          ) : query.isError ? (
            <ErrorState
              title="Could not load the stock history."
              onRetry={() => void query.refetch()}
            />
          ) : rows.length === 0 ? (
            <EmptyState
              title={
                filters.reference.trim() !== ""
                  ? `No stock movements for “${filters.reference.trim()}”`
                  : dateChoice === "today"
                    ? "No stock movements today"
                    : dateChoice === "7d"
                      ? "No stock movements in the last 7 days"
                      : "No stock movements"
              }
              description={
                filters.reference.trim() !== ""
                  ? "Check the number. Stock item, Movement and Date still apply."
                  : filtered
                    ? "Try other filters or dates."
                    : "Pick other dates in Date to see earlier movements."
              }
            />
          ) : (
            <>
              <Table>
                <TableHeader>
                  {/* A history reads by time first, as on Audit log; then by
                      weight: what moved, by how much and where that leaves
                      it, why, then who. One line a row: the balance before
                      is kept in the data, and is the change undone. */}
                  <TableRow>
                    <TableHead>When</TableHead>
                    {/* The fixed columns hug their content; the room left over is
                        shared by the two that wrap, Reason taking the most.
                        Their floors keep a cell from thinning into a column
                        of single words: below that the table turns to cards. */}
                    {showItem && (
                      <TableHead className="w-[20%] min-w-34">
                        Stock item
                      </TableHead>
                    )}
                    <TableHead align="right">Change</TableHead>
                    {/* The one balance shown is the one after the change. */}
                    <TableHead align="right">Balance</TableHead>
                    <TableHead>Movement</TableHead>
                    <TableHead>Source</TableHead>
                    <TableHead className="w-[24%] min-w-38">Reason</TableHead>
                    <TableHead>By</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {pageRows.map((row) => {
                    const delta = parseDecimalOrZero(row.delta);
                    const balance = parseDecimalOrZero(row.balanceAfter);
                    // The item's state once this row applied (PRD 7.3).
                    const low = known.get(row.stockItemId)?.lowThreshold;
                    const status =
                      low === undefined
                        ? balance <= 0
                          ? "out"
                          : "ok"
                        : statusOf(balance, parseDecimalOrZero(low));
                    const statusText = STATUS_TEXT[status];
                    // The colour alone does not say where the line is: the
                    // tooltip names it, and screen readers hear it.
                    const statusNote =
                      status === "out"
                        ? "Out of stock"
                        : status === "low" && low !== undefined
                          ? `Low stock: ${amount(low, row.unit, false)} or less`
                          : null;
                    // No longer counts: undone later, or already taken at the sale.
                    const stands =
                      !row.alreadyDeducted && row.undoneByCorrectionNo === null;
                    // A count that found what the book said.
                    const matched = delta === 0 && row.kind === "count";
                    return (
                      <TableRow key={row.id}>
                        {/* When, Source and By never break: Reason is the
                            column that takes the squeeze. */}
                        <TableCell time className="whitespace-nowrap">
                          {formatDateTime(row.at)}
                        </TableCell>
                        {showItem && (
                          <TableCell>
                            <span className="font-medium text-ink-strong">
                              {row.name}
                            </span>
                          </TableCell>
                        )}
                        <TableCell
                          align="right"
                          mono
                          emphasis={stands && !matched ? "strong" : undefined}
                          className={cn(
                            "whitespace-nowrap",
                            delta > 0 && stands && "text-success-text",
                            (!stands || matched) && "text-ink-secondary",
                          )}
                        >
                          {row.alreadyDeducted ? (
                            // Waste of a refunded dish: counted, but the sale already took it out.
                            <div className="flex flex-col items-end in-data-[layout=cards]:items-start">
                              <span>{amount(row.delta, row.unit, true)}</span>
                              <span className="font-sans text-xs text-ink-muted">
                                Deducted at sale
                              </span>
                            </div>
                          ) : matched ? (
                            <span className="font-sans">No change</span>
                          ) : (
                            amount(row.delta, row.unit, true)
                          )}
                        </TableCell>
                        <TableCell
                          align="right"
                          mono
                          className={cn("whitespace-nowrap", statusText)}
                        >
                          {statusNote === null ? (
                            amount(row.balanceAfter, row.unit, false)
                          ) : (
                            <Tooltip content={statusNote}>
                              <span>
                                {amount(row.balanceAfter, row.unit, false)}
                                <span className="sr-only">, {statusNote}</span>
                              </span>
                            </Tooltip>
                          )}
                        </TableCell>
                        <TableCell>
                          {row.kind === null ? (
                            <span className="text-ink-muted">—</span>
                          ) : (
                            <StatusBadge tone={KIND_TONE[row.kind]}>
                              {kindLabel({ ...row, kind: row.kind })}
                            </StatusBadge>
                          )}
                        </TableCell>
                        <TableCell emphasis="quiet">
                          <Source row={row} onOpen={setDocument} />
                        </TableCell>
                        <TableCell>
                          {row.reason ?? (
                            <span className="text-ink-muted">—</span>
                          )}
                          {row.undoneByCorrectionNo !== null && (
                            <span className="block text-xs text-ink-muted">
                              Undone by {row.undoneByCorrectionNo}
                            </span>
                          )}
                        </TableCell>
                        <TableCell
                          emphasis="quiet"
                          className="whitespace-nowrap"
                        >
                          {row.actorName === null ? (
                            <span className="text-ink-muted">System</span>
                          ) : (
                            row.actorName
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
              <TablePagination
                rowCount={rows.length}
                noun={["movement", "movements"]}
                pageIndex={page - 1}
                pageCount={pageCount}
                canPrevious={page > 1}
                canNext={page < pageCount}
                onPrevious={() =>
                  patch({ page: page - 1 === 1 ? "" : String(page - 1) })
                }
                onNext={() => patch({ page: String(page + 1) })}
              />
            </>
          )}
        </>
      )}
      <StockDocumentDialog
        target={
          document === null || outletId === null
            ? null
            : { outletId, reference: document }
        }
        onClose={() => setDocument(null)}
      />
    </section>
  );
}
