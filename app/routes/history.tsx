import { useSearchParams } from "react-router";
import type { Route } from "./+types/history";
import { DatePicker } from "~/components/ui/date-picker";

import { FilterBar, FilterGroup } from "~/components/filter-bar";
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
import {
  formatCount,
  formatDateTime,
  formatNumber,
  parseDecimalOrZero,
} from "~/lib/format";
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

const SOURCE_LABEL: Record<string, string> = {
  order_line: "Order line",
  order: "Order",
  goods_receipt: "Goods receipt",
  correction: "Correction",
};

const ALL = "all";
const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;

function amount(value: string, unit: string, signed: boolean) {
  return `${formatNumber(parseDecimalOrZero(value), { maximumFractionDigits: 3, signed })} ${unit}`.trim();
}

function Source({ row }: { row: LedgerLine }) {
  if (row.correctionNo === null) {
    if (row.sourceType === null)
      return <span className="text-ink-muted">—</span>;
    return (
      <div className="flex flex-col">
        <span>{SOURCE_LABEL[row.sourceType] ?? row.sourceType}</span>
        {row.sourceId !== null && (
          <span className="font-mono text-xs text-ink-muted">
            {row.sourceId}
          </span>
        )}
      </div>
    );
  }
  return (
    <div className="flex flex-col">
      <span className="font-mono">{row.correctionNo}</span>
      {row.reversesCorrectionNo !== null && (
        <span className="text-xs text-ink-muted">
          Undo of {row.reversesCorrectionNo}
        </span>
      )}
    </div>
  );
}

/** "Undo of C-0030" is already said by the Source cell. */
function reasonOf(row: LedgerLine) {
  return row.reversesCorrectionNo !== null &&
    row.reason === `Undo of ${row.reversesCorrectionNo}`
    ? null
    : row.reason;
}

export default function History() {
  const [params, setParams] = useSearchParams();
  const outletsQuery = useOutlets();
  const stockItemsQuery = useAllStockItems();

  const outlets = (outletsQuery.data ?? []).filter((o) => !o.archived);
  const outlet =
    outlets.find((o) => o.id === params.get("outlet")) ?? outlets[0] ?? null;
  const outletId = outlet?.id ?? null;

  const day = (key: string) =>
    ISO_DAY.test(params.get(key) ?? "") ? params.get(key)! : "";
  const kindParam = params.get("kind") ?? "";
  const filters = {
    stockItemId: params.get("item") ?? "",
    kind: KINDS.includes(kindParam as LedgerKind) ? kindParam : "",
    from: day("from"),
    to: day("to"),
  };

  const query = useLedger(outletId, filters);
  const rows = query.data ?? [];
  const known = new Map((stockItemsQuery.data ?? []).map((s) => [s.id, s]));
  const filtered =
    filters.stockItemId !== "" ||
    filters.kind !== "" ||
    filters.from !== "" ||
    filters.to !== "";

  function patch(next: Record<string, string>) {
    const search = new URLSearchParams(params);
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
              label: "Stock",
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
            <Select
              label="Outlet"
              className="w-56"
              value={outletId}
              onChange={(next) => patch({ outlet: next })}
              options={outlets.map((o) => ({ value: o.id, label: o.name }))}
            />
            <Select
              label="Stock item"
              className="w-56"
              value={filters.stockItemId === "" ? ALL : filters.stockItemId}
              onChange={(next) => patch({ item: next })}
              options={[
                { value: ALL, label: "All stock items" },
                ...(filters.stockItemId !== "" && !known.has(filters.stockItemId)
                  ? [{ value: filters.stockItemId, label: "Unknown stock item" }]
                  : []),
                ...(stockItemsQuery.data ?? []).map((s) => ({
                  value: s.id,
                  label: s.archived ? `${s.name} (archived)` : s.name,
                })),
              ]}
            />
            <Select
              label="Movement"
              className="w-44"
              value={filters.kind === "" ? ALL : filters.kind}
              onChange={(next) => patch({ kind: next })}
              options={[
                { value: ALL, label: "All movements" },
                ...KINDS.map((k) => ({ value: k, label: KIND_LABEL[k] })),
              ]}
            />
            <FilterGroup>
              <label className="flex items-center gap-2 text-sm text-ink-secondary">
                <DatePicker
                  placeholder="From"
                  aria-label="From"
                  className="w-40"
                  value={filters.from}
                  rangeStart={filters.from}
                  rangeEnd={filters.to}
                  max={filters.to || undefined}
                  onChange={(next) => patch({ from: next })}
                />
              </label>
              <label className="flex items-center gap-2 text-sm text-ink-secondary">
                To
                <DatePicker
                  placeholder="Any date"
                  aria-label="To"
                  className="w-40"
                  value={filters.to}
                  rangeStart={filters.from}
                  rangeEnd={filters.to}
                  min={filters.from || undefined}
                  onChange={(next) => patch({ to: next })}
                />
              </label>
            </FilterGroup>
            {filtered && (
              <Button
                variant="ghost"
                size="compact"
                onClick={() => patch({ item: "", kind: "", from: "", to: "" })}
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
              title="No stock movements"
              description={
                filtered
                  ? "Try other filters or dates."
                  : "Movements appear when the outlet sells, receives, counts or writes off stock."
              }
            />
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>When</TableHead>
                    <TableHead>Stock item</TableHead>
                    <TableHead>Movement</TableHead>
                    <TableHead align="right">Change</TableHead>
                    <TableHead align="right">Balance after</TableHead>
                    <TableHead>Reason</TableHead>
                    <TableHead>By</TableHead>
                    <TableHead>Source</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((row) => {
                    const delta = parseDecimalOrZero(row.delta);
                    const balance = parseDecimalOrZero(row.balanceAfter);
                    return (
                      <TableRow key={row.id}>
                        <TableCell time>{formatDateTime(row.at)}</TableCell>
                        <TableCell>
                          <span className="font-medium text-ink-strong">
                            {row.name}
                          </span>
                        </TableCell>
                        <TableCell>
                          {row.kind === null ? (
                            <span className="text-ink-muted">—</span>
                          ) : (
                            <StatusBadge tone={KIND_TONE[row.kind]}>
                              {KIND_LABEL[row.kind]}
                            </StatusBadge>
                          )}
                        </TableCell>
                        <TableCell
                          align="right"
                          mono
                          emphasis="strong"
                          className={cn("whitespace-nowrap", delta > 0 && "text-success-text")}
                        >
                          {amount(row.delta, row.unit, true)}
                        </TableCell>
                        <TableCell
                          align="right"
                          mono
                          className={cn("whitespace-nowrap", balance < 0 && "text-error-text")}
                        >
                          {amount(row.balanceAfter, row.unit, false)}
                        </TableCell>
                        <TableCell>
                          {reasonOf(row) ?? (
                            <span className="text-ink-muted">—</span>
                          )}
                        </TableCell>
                        <TableCell emphasis="quiet">
                          {row.actorName ?? (
                            <span className="text-ink-muted">System</span>
                          )}
                        </TableCell>
                        <TableCell emphasis="quiet">
                          <Source row={row} />
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
              <div className="mt-3 flex items-center justify-between gap-3 text-sm text-ink-secondary">
                <span>
                  {formatCount(rows.length, ["movement", "movements"])}
                </span>
              </div>
            </>
          )}
        </>
      )}
    </section>
  );
}
