import { Link, useSearchParams } from "react-router";
import {
  ClipboardListIcon,
  HistoryIcon,
} from "lucide-react";
import type { Route } from "./+types/stock";

import { FilterBar } from "~/components/filter-bar";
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
import { Button, buttonClasses } from "~/components/ui/button";
import { Tooltip } from "~/components/ui/tooltip";
import { Select } from "~/components/ui/select";
import { Switch } from "~/components/ui/switch";
import {
  formatDateTime,
  formatMoney,
  formatNumber,
  parseDecimalOrZero,
} from "~/lib/format";
import { cn } from "~/lib/cn";
import { useMe, useOutlets, useStock } from "~/mock/queries";
import type { StockLine, StockStatus } from "~/mock/types";

export const meta: Route.MetaFunction = () => [
  { title: "Stock levels · PRB HQ Admin" },
];

const STATUS: Record<StockStatus, { tone: BadgeVariant; label: string }> = {
  out: { tone: "error", label: "Out" },
  low: { tone: "warning", label: "Low" },
  ok: { tone: "success", label: "OK" },
};

/**
 * Most urgent first: what is stopping dishes from selling, then out, then
 * low, then the rest — the question HQ opens this page with (T-068: "which
 * dishes are blocked and why"). Alphabetical within each group.
 */
function urgency(row: StockLine) {
  if (row.dishesOff.length > 0 || row.flagReason !== null) return 0;
  if (row.status === "out") return 1;
  if (row.status === "low") return 2;
  return 3;
}

const qty = (value: string, unit: string) =>
  `${formatNumber(value, { maximumFractionDigits: 3 })} ${unit}`;

function StockTable({
  rows,
  outletId,
}: {
  rows: StockLine[];
  outletId: string;
}) {
  const sorted = [...rows].sort(
    (a, b) => urgency(a) - urgency(b) || a.name.localeCompare(b.name),
  );
  return (
    <Table>
      <TableHeader>
        <TableRow>
          {/* Columns in the order HQ reads them: what, how bad, the
              numbers the status comes from (on hand less reserved against
              low at), what it stops, then money. The sort and the summary
              line already bring the dishes off to the top. */}
          <TableHead>Stock item</TableHead>
          <TableHead>Status</TableHead>
          <TableHead align="right">On hand</TableHead>
          <TableHead align="right">Reserved</TableHead>
          <TableHead align="right">Low at</TableHead>
          <TableHead>Dishes off</TableHead>
          <TableHead align="right">Unit cost</TableHead>
          <TableHead align="right">Value</TableHead>
          <TableHead align="right">
            <span className="sr-only">History</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {sorted.map((row) => {
          const unitCost = parseDecimalOrZero(row.unitCost);
          return (
            <TableRow key={row.stockItemId}>
              <TableCell>
                <div className="flex min-w-28 flex-col items-start gap-0.5">
                  <span className="font-medium text-ink-strong">{row.name}</span>
                  {row.flagReason !== null && (
                    <span className="text-xs text-error-text">
                      Flagged unavailable
                      {row.flagReason ? `: ${row.flagReason}` : ""}
                    </span>
                  )}
                </div>
              </TableCell>
              <TableCell>
                <div className="flex flex-wrap gap-1">
                  <StatusBadge tone={STATUS[row.status].tone}>
                    {STATUS[row.status].label}
                  </StatusBadge>
                  {row.needsCount && (
                    <StatusBadge tone="info">Needs count</StatusBadge>
                  )}
                </div>
              </TableCell>
              <TableCell align="right" mono emphasis="strong" className="whitespace-nowrap">
                {qty(row.onHand, row.unit)}
              </TableCell>
              <TableCell align="right" mono className="whitespace-nowrap">
                {parseDecimalOrZero(row.reserved) === 0 ? (
                  <span className="text-ink-muted">—</span>
                ) : (
                  qty(row.reserved, row.unit)
                )}
              </TableCell>
              <TableCell align="right" mono emphasis="quiet" className="whitespace-nowrap">
                {qty(row.lowThreshold, row.unit)}
              </TableCell>
              <TableCell>
                {row.dishesOff.length === 0 ? (
                  <span className="text-ink-muted">—</span>
                ) : (
                  <span className="block min-w-32 text-ink-strong">
                    {row.dishesOff.join(", ")}
                  </span>
                )}
              </TableCell>
              <TableCell align="right" mono emphasis="quiet" className="whitespace-nowrap">
                {unitCost === 0 ? (
                  <span className="text-ink-muted">No cost yet</span>
                ) : (
                  `${formatMoney(unitCost, { precise: true })} / ${row.unit}`
                )}
              </TableCell>
              <TableCell align="right" mono emphasis="quiet" className="whitespace-nowrap">
                {formatMoney(row.stockValue)}
              </TableCell>
              <TableCell align="right">
                {/* Stroked like every row action: the icon alone with the DS
                    tooltip in a table, its word too on a phone's card. */}
                <Tooltip content="History">
                  <Link
                    to={`/stock/history?${new URLSearchParams({ outlet: outletId, item: row.stockItemId, dates: "any" })}`}
                    data-slot="button"
                    className={buttonClasses(
                      "plain",
                      "compact",
                      "size-8 gap-1.5 px-0 hover:bg-accent-tint-97 active:bg-accent-tint-95 max-sm:in-data-[layout=cards]:w-auto max-sm:in-data-[layout=cards]:px-2.5",
                    )}
                    aria-label={`History of ${row.name}`}
                  >
                    <HistoryIcon size={16} aria-hidden="true" />
                    <span className="hidden max-sm:in-data-[layout=cards]:inline">
                      History
                    </span>
                  </Link>
                </Tooltip>
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}

export default function Stock() {
  const [params, setParams] = useSearchParams();
  const outletsQuery = useOutlets();
  const outlets = (outletsQuery.data ?? []).filter((o) => !o.archived);

  const requested = params.get("outlet");
  // With no outlet in the URL, open the one whose hub is enrolled — the
  // outlet that is trading — as Floor plan and the assistant log do.
  const outletId =
    outlets.find((o) => o.id === requested)?.id ??
    outlets.find((o) => o.hubEnrolledAt !== null)?.id ??
    outlets[0]?.id ??
    null;
  const lowOnly = params.get("low") === "1";

  const stockQuery = useStock(outletId, lowOnly);
  const me = useMe();
  const canEdit = me.data?.permissions.includes("edit_stock_catalog") ?? false;

  function patch(next: { outlet?: string; low?: boolean }) {
    setParams(
      (prev) => {
        const search = new URLSearchParams(prev);
        if (next.outlet !== undefined) search.set("outlet", next.outlet);
        if (next.low !== undefined) {
          if (next.low) search.set("low", "1");
          else search.delete("low");
        }
        return search;
      },
      { replace: true },
    );
  }

  const totals = stockQuery.data?.totals;

  return (
    <section>
      <PageHeader
        title="Stock levels"
        actions={
          outletId !== null && (
            <div className="flex flex-wrap gap-2">
              {canEdit && (
                <Button
                  variant="plain"
                  className="gap-1.5"
                  nativeButton={false}
                  render={<Link to={`/stock/opening?outlet=${outletId}`} />}
                >
                  <ClipboardListIcon size={18} /> Load counts
                </Button>
              )}
              <Button
                variant="plain"
                className="gap-1.5"
                nativeButton={false}
                render={<Link to={`/stock/history?outlet=${outletId}`} />}
              >
                <HistoryIcon size={18} /> History
              </Button>
            </div>
          )
        }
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
              className="w-64"
              value={outletId}
              onChange={(next) => patch({ outlet: next })}
              options={outlets.map((o) => ({ value: o.id, label: o.name }))}
            />
            <label className="flex items-center gap-2 text-sm text-ink">
              <Switch
                checked={lowOnly}
                onCheckedChange={(next) => patch({ low: next })}
              />{" "}
              Low or out only
            </label>
          </FilterBar>
          {totals !== undefined && (
            // One line, the consequence first: dishes that cannot be sold.
            <ul className="mb-3 flex flex-wrap items-baseline gap-x-5 gap-y-1 text-sm text-ink-secondary">
              <li className="whitespace-nowrap">
                <b
                  className={cn(
                    "font-semibold tabular-nums",
                    totals.dishesOff > 0 ? "text-error-text" : "text-ink-strong",
                  )}
                >
                  {totals.dishesTotal === 0
                    ? "No menu yet"
                    : `${totals.dishesOff} of ${totals.dishesTotal}`}
                </b>{" "}
                {totals.dishesTotal === 0 ? "" : "dishes off"}
              </li>
              <li className="whitespace-nowrap">
                <b className="font-semibold text-ink-strong tabular-nums">
                  {totals.out}
                </b>{" "}
                out
              </li>
              <li className="whitespace-nowrap">
                <b className="font-semibold text-ink-strong tabular-nums">
                  {totals.low}
                </b>{" "}
                low
              </li>
              <li className="whitespace-nowrap">
                Stock value{" "}
                <b className="font-semibold text-ink-strong tabular-nums">
                  {formatMoney(totals.stockValue)}
                </b>
              </li>
              {stockQuery.data?.asOf != null && (
                <li className="ml-auto whitespace-nowrap text-ink-muted">
                  As of {formatDateTime(stockQuery.data.asOf)}
                </li>
              )}
            </ul>
          )}
          {stockQuery.isPending ? (
            <LoadingRows label="Loading stock…" />
          ) : stockQuery.isError ? (
            <ErrorState
              title="Could not load stock for this outlet."
              onRetry={() => void stockQuery.refetch()}
            />
          ) : stockQuery.data.rows.length === 0 ? (
            <EmptyState
              title={lowOnly ? "Nothing low or out" : "No stock items"}
              description={
                lowOnly
                  ? "Every stock item is above its alert level."
                  : "Add stock items to the catalogue first."
              }
            />
          ) : (
            <StockTable rows={stockQuery.data.rows} outletId={outletId} />
          )}
        </>
      )}
    </section>
  );
}
