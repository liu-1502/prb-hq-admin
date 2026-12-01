import { useMemo, useState } from "react";
import type { Route } from "./+types/sales";

import { buildCsv, ExportCsvButton, type CsvColumn } from "~/components/csv";
import { columnHelper, DataTable } from "~/components/data-table";
import { Panel } from "~/components/panel";
import { ShareBar } from "~/components/share-bar";
import { StatTile } from "~/components/stat-tile";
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
import { StatusBadge } from "~/components/ui/badge";
import { Select } from "~/components/ui/select";
import { cn } from "~/lib/cn";
import {
  formatCount,
  formatDate,
  formatMoney,
  formatNumber,
} from "~/lib/format";
import { useDailySales, useDemoOutlets } from "~/mock/queries";
import { useOutletScope, type RegisterCloseRow, type SalesDay } from "~/mock/demo";

export const meta: Route.MetaFunction = () => [
  { title: "Daily sales · PRB HQ Admin" },
];

const MONEY_FIELDS = [
  "gross",
  "discounts",
  "serviceCharge",
  "sst",
  "net",
  "cash",
  "card",
  "qr",
] as const;

type Totals = { date: string; orders: number } & Record<
  (typeof MONEY_FIELDS)[number],
  number
>;

/** Sums the outlets in scope into one row per business day. */
function totalsByDay(days: SalesDay[]): Totals[] {
  const byDate = new Map<string, Totals>();
  for (const day of days) {
    const row =
      byDate.get(day.date) ??
      ({
        date: day.date,
        orders: 0,
        gross: 0,
        discounts: 0,
        serviceCharge: 0,
        sst: 0,
        net: 0,
        cash: 0,
        card: 0,
        qr: 0,
      } as Totals);
    row.orders += day.orders;
    for (const field of MONEY_FIELDS) row[field] += Number(day[field]);
    byDate.set(day.date, row);
  }
  return [...byDate.values()].sort((a, b) => b.date.localeCompare(a.date));
}

function overShort(close: RegisterCloseRow) {
  return Number(close.countedCash) - Number(close.expectedCash);
}

const helper = columnHelper<Totals>();
const moneyColumn = (
  key: (typeof MONEY_FIELDS)[number],
  header: string,
  emphasis?: "strong" | "quiet",
) =>
  helper.accessor(key, {
    header,
    cell: (cell) => formatMoney(cell.getValue()),
    meta: { align: "right", mono: true, emphasis },
  });

const columns = helper.columns([
  helper.accessor("date", {
    header: "Date",
    cell: (cell) => formatDate(cell.getValue()),
  }),
  helper.accessor("orders", {
    header: "Orders",
    meta: { align: "right", mono: true },
  }),
  moneyColumn("net", "Net", "strong"),
  moneyColumn("gross", "Gross"),
  moneyColumn("discounts", "Discounts", "quiet"),
  moneyColumn("serviceCharge", "Service", "quiet"),
  moneyColumn("sst", "SST", "quiet"),
  moneyColumn("cash", "Cash"),
  moneyColumn("card", "Card"),
  moneyColumn("qr", "QR"),
]);

const amount = (value: number) => value.toFixed(2);

const CSV_COLUMNS: CsvColumn<Totals>[] = [
  { header: "Date", value: (row) => row.date },
  { header: "Orders", value: (row) => String(row.orders) },
  { header: "Gross (MYR)", value: (row) => amount(row.gross) },
  { header: "Discounts (MYR)", value: (row) => amount(row.discounts) },
  { header: "Service charge (MYR)", value: (row) => amount(row.serviceCharge) },
  { header: "SST (MYR)", value: (row) => amount(row.sst) },
  { header: "Net (MYR)", value: (row) => amount(row.net) },
  { header: "Cash (MYR)", value: (row) => amount(row.cash) },
  { header: "Card (MYR)", value: (row) => amount(row.card) },
  { header: "QR (MYR)", value: (row) => amount(row.qr) },
];

function ClosesPanel({
  closes,
  outletName,
  className,
}: {
  closes: RegisterCloseRow[];
  outletName: (id: string) => string;
  className?: string;
}) {
  return (
    <Panel
      title="End-of-day register close"
      description="Cash counted against cash expected from sales."
      className={className}
    >
      {closes.length === 0 ? (
        <p className="text-sm text-ink-secondary">
          No register was closed on this day.
        </p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Register</TableHead>
              <TableHead align="right">Expected</TableHead>
              <TableHead align="right">Counted</TableHead>
              <TableHead align="right" className="whitespace-nowrap">
                Over / short
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {closes.map((close) => {
              const drift = overShort(close);
              return (
                <TableRow key={close.id}>
                  <TableCell>
                    <span className="font-medium text-ink-strong">
                      {close.register}
                    </span>
                    <span className="block text-xs text-ink-muted">
                      {outletName(close.outletId)} · {close.closedBy}
                    </span>
                    {close.note !== null && (
                      <span className="block text-xs text-ink-secondary">
                        {close.note}
                      </span>
                    )}
                  </TableCell>
                  <TableCell align="right" mono emphasis="quiet">
                    {formatMoney(close.expectedCash)}
                  </TableCell>
                  <TableCell align="right" mono emphasis="quiet">
                    {formatMoney(close.countedCash)}
                  </TableCell>
                  <TableCell align="right">
                    {drift === 0 ? (
                      <StatusBadge tone="success">Balanced</StatusBadge>
                    ) : (
                      <span
                        className={cn(
                          "font-mono font-semibold whitespace-nowrap",
                          drift < 0 ? "text-error-text" : "text-warning-text",
                        )}
                      >
                        {drift > 0 ? "Over " : "Short "}
                        {formatMoney(Math.abs(drift))}
                      </span>
                    )}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      )}
    </Panel>
  );
}

export default function Sales() {
  const scope = useOutletScope((s) => s.outletId);
  const salesQuery = useDailySales();
  const outletsQuery = useDemoOutlets();
  const [picked, setPicked] = useState<string | null>(null);

  const scoped = useMemo(() => {
    if (salesQuery.data === undefined) return null;
    const keep = <T extends { outletId: string }>(rows: T[]) =>
      scope === null ? rows : rows.filter((r) => r.outletId === scope);
    return {
      days: keep(salesQuery.data.days),
      closes: keep(salesQuery.data.closes),
    };
  }, [salesQuery.data, scope]);

  const days = useMemo(
    () => (scoped ? totalsByDay(scoped.days) : []),
    [scoped],
  );
  const date = picked ?? days[0]?.date ?? null;
  const day = days.find((d) => d.date === date) ?? null;
  const closes = (scoped?.closes ?? []).filter((c) => c.date === date);
  const drift = closes.reduce((sum, close) => sum + overShort(close), 0);

  return (
    <section>
      <PageHeader
        title="Daily sales"
        actions={
          <>
            <Select
              value={date ?? ""}
              onChange={setPicked}
              options={days.map((d) => ({
                value: d.date,
                label: formatDate(d.date),
              }))}
              label="Business day"
              className="w-44"
            />
            <ExportCsvButton
              name="daily-sales"
              build={() => buildCsv(days, CSV_COLUMNS)}
              disabled={days.length === 0}
            />
          </>
        }
      />
      {salesQuery.isPending ? (
        <LoadingRows label="Loading daily sales…" />
      ) : salesQuery.isError ? (
        <ErrorState
          title="Could not load daily sales."
          onRetry={() => void salesQuery.refetch()}
        />
      ) : day === null ? (
        <EmptyState
          title="No sales yet"
          description="Totals appear after the first business day closes."
        />
      ) : (
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatTile
              label="Net sales"
              value={formatMoney(day.net)}
              hint="incl. service charge and SST"
            />
            <StatTile label="Orders" value={formatNumber(day.orders)} />
            <StatTile
              label="Average ticket"
              value={formatMoney(day.orders === 0 ? 0 : day.net / day.orders)}
            />
            <StatTile
              label="Cash over / short"
              value={
                drift === 0
                  ? "Balanced"
                  : `${drift < 0 ? "Short" : "Over"} ${formatMoney(Math.abs(drift))}`
              }
              hint={formatCount(closes.length, [
                "register close",
                "register closes",
              ])}
            />
          </div>
          <div className="grid items-start gap-4 xl:grid-cols-5">
            <Panel
              title="Payment breakdown"
              description={formatDate(day.date)}
              className="xl:col-span-2"
            >
              <ShareBar
                label="Payment breakdown"
                format={(value) => formatMoney(value)}
                items={[
                  { label: "Cash", value: day.cash, tone: "success" },
                  { label: "Card", value: day.card, tone: "accent" },
                  {
                    label: "QR (DuitNow / e-wallet)",
                    value: day.qr,
                    tone: "warning",
                  },
                ]}
              />
            </Panel>
            <ClosesPanel
              closes={closes}
              outletName={(id) =>
                outletsQuery.data?.find((o) => o.id === id)?.name ?? id
              }
              className="xl:col-span-3"
            />
          </div>
          <Panel
            title="Last 14 days"
            description="Totals for the outlets in scope. Export for accounting as CSV."
          >
            <DataTable
              rows={days}
              columns={columns}
              noun={["day", "days"]}
              pageSize={14}
            />
          </Panel>
        </div>
      )}
    </section>
  );
}
