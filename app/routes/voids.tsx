import { useMemo, useState } from "react";
import type { Route } from "./+types/voids";

import { buildCsv, ExportCsvButton, type CsvColumn } from "~/components/csv";
import { columnHelper, DataTable } from "~/components/data-table";
import { FilterBar, SearchInput } from "~/components/filter-bar";
import { StatTile } from "~/components/stat-tile";
import {
  EmptyState,
  ErrorState,
  LoadingRows,
  PageHeader,
} from "~/components/states";
import { StatusBadge } from "~/components/ui/badge";
import { Tabs, TabsList, TabsTab } from "~/components/ui/tabs";
import { formatCount, formatDateTime, formatMoney } from "~/lib/format";
import { useDemoOutlets, useVoids } from "~/mock/queries";
import { useOutletScope, type VoidRecord } from "~/mock/demo";

export const meta: Route.MetaFunction = () => [
  { title: "Refunds & voids · PRB HQ Admin" },
];

const METHOD_LABEL: Record<VoidRecord["method"], string> = {
  cash: "Cash",
  card: "Card",
  qr: "QR",
};

type Row = VoidRecord & { outletName: string };

const helper = columnHelper<Row>();

const columns = helper.columns([
  helper.accessor("at", {
    header: "When",
    cell: (cell) => formatDateTime(cell.getValue()),
    meta: { time: true },
  }),
  helper.accessor("kind", {
    header: "Type",
    cell: (cell) => (
      <StatusBadge tone={cell.getValue() === "refund" ? "warning" : "neutral"}>
        {cell.getValue() === "refund" ? "Refund" : "Void"}
      </StatusBadge>
    ),
  }),
  helper.accessor("outletName", { header: "Outlet" }),
  helper.accessor("order", { header: "Order", meta: { mono: true } }),
  helper.accessor((row) => Number(row.amount), {
    id: "amount",
    header: "Amount",
    cell: (cell) => formatMoney(cell.getValue()),
    meta: { align: "right", mono: true, emphasis: "strong" },
  }),
  helper.accessor((row) => METHOD_LABEL[row.method], {
    id: "method",
    header: "Tender",
  }),
  helper.accessor("reason", { header: "Reason" }),
  helper.accessor("requestedBy", {
    header: "Who",
    cell: (cell) => (
      <div className="flex flex-col text-sm">
        <span>{cell.getValue()}</span>
        <span className="text-ink-muted">
          approved by {cell.row.original.approvedBy}
        </span>
      </div>
    ),
  }),
]);

const CSV_COLUMNS: CsvColumn<Row>[] = [
  { header: "When (ISO)", value: (row) => row.at },
  { header: "Type", value: (row) => row.kind },
  { header: "Outlet", value: (row) => row.outletName },
  { header: "Order", value: (row) => row.order },
  { header: "Amount (MYR)", value: (row) => row.amount },
  { header: "Tender", value: (row) => METHOD_LABEL[row.method] },
  { header: "Reason", value: (row) => row.reason },
  { header: "Requested by", value: (row) => row.requestedBy },
  { header: "Approved by", value: (row) => row.approvedBy },
];

export default function Voids() {
  const scope = useOutletScope((s) => s.outletId);
  const voidsQuery = useVoids();
  const outletsQuery = useDemoOutlets();
  const [kind, setKind] = useState("all");
  const [search, setSearch] = useState("");

  const rows = useMemo<Row[]>(() => {
    const needle = search.trim().toLowerCase();
    return (voidsQuery.data ?? [])
      .filter(
        (record) =>
          (scope === null || record.outletId === scope) &&
          (kind === "all" || record.kind === kind) &&
          (needle === "" ||
            `${record.order} ${record.reason} ${record.requestedBy} ${record.approvedBy}`
              .toLowerCase()
              .includes(needle)),
      )
      .map((record) => ({
        ...record,
        outletName:
          outletsQuery.data?.find((o) => o.id === record.outletId)?.name ??
          record.outletId,
      }));
  }, [voidsQuery.data, outletsQuery.data, scope, kind, search]);

  const totalOf = (of: VoidRecord["kind"]) =>
    rows.filter((r) => r.kind === of).reduce((sum, r) => sum + Number(r.amount), 0);

  return (
    <section>
      <PageHeader
        title="Refunds & voids"
        actions={
          <ExportCsvButton
            name="refunds-voids"
            build={() => buildCsv(rows, CSV_COLUMNS)}
            disabled={rows.length === 0}
          />
        }
      />
      {voidsQuery.isSuccess && outletsQuery.isSuccess && (
        <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatTile
            label="Refunds"
            value={formatMoney(totalOf("refund"))}
            hint={`${formatCount(rows.filter((r) => r.kind === "refund").length, ["refund", "refunds"])} in view`}
          />
          <StatTile
            label="Voids"
            value={formatMoney(totalOf("void"))}
            hint={`${formatCount(rows.filter((r) => r.kind === "void").length, ["void", "voids"])} in view`}
          />
        </div>
      )}
      <FilterBar>
        <Tabs value={kind} onValueChange={(next) => setKind(String(next))}>
          <TabsList aria-label="Type">
            <TabsTab value="all">All</TabsTab>
            <TabsTab value="refund">Refunds</TabsTab>
            <TabsTab value="void">Voids</TabsTab>
          </TabsList>
        </Tabs>
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search order, reason or staff"
        />
      </FilterBar>
      {voidsQuery.isPending || outletsQuery.isPending ? (
        <LoadingRows label="Loading refunds and voids…" />
      ) : voidsQuery.isError || outletsQuery.isError ? (
        <ErrorState
          title="Could not load refunds and voids."
          onRetry={() => {
            void voidsQuery.refetch();
            void outletsQuery.refetch();
          }}
        />
      ) : rows.length === 0 ? (
        <EmptyState
          title="No refunds or voids"
          description="Try another type, search or outlet."
        />
      ) : (
        <DataTable rows={rows} columns={columns} noun={["record", "records"]} />
      )}
    </section>
  );
}
