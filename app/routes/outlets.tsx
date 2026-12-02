import { Link } from "react-router";
import type { Route } from "./+types/outlets";
import { columnHelper, DataTable } from "~/components/data-table";
import { ROW_LINK, RowChevron } from "~/components/row-link";
import { EmptyState, ErrorState, LoadingRows, PageHeader } from "~/components/states";
import { StatusDot } from "~/components/setup";
import { StatusBadge } from "~/components/ui/badge";
import { hubStatus } from "~/lib/hub";
import { formatPercent, parseDecimalOrZero } from "~/lib/format";
import { useOutlets } from "~/mock/queries";
import type { Outlet } from "~/mock/types";

export const meta: Route.MetaFunction = () => [
  { title: "Outlets · PRB HQ Admin" },
];

const helper = columnHelper<Outlet>();

const columns = helper.columns([
  helper.accessor("name", {
    header: "Outlet",
    cell: (cell) => (
      <Link
        to={`/outlets/${cell.row.original.id}`}
        className={ROW_LINK}
      >
        {cell.getValue()}
      </Link>
    ),
  }),
  // Name, whether it trades, its rates; registration and timezone last.
  helper.accessor("archived", {
    header: "Status",
    cell: (cell) =>
      cell.getValue() ? (
        <StatusBadge tone="neutral">Archived</StatusBadge>
      ) : (
        <StatusBadge tone="success">Active</StatusBadge>
      ),
  }),
  // PRD NR-03: HQ sees at a glance which outlet's hub has gone quiet.
  helper.accessor((row) => hubStatus(row).label, {
    id: "hub",
    header: "Hub",
    cell: (cell) => {
      const hub = hubStatus(cell.row.original);
      return <StatusDot tone={hub.tone}>{hub.label}</StatusDot>;
    },
  }),
  helper.accessor((row) => parseDecimalOrZero(row.sstRate), {
    id: "sst",
    header: "SST",
    cell: (cell) => formatPercent(cell.getValue(), { maximumFractionDigits: 2 }),
    meta: { align: "right", mono: true, emphasis: "strong" },
  }),
  helper.accessor((row) => parseDecimalOrZero(row.serviceChargeRate), {
    id: "service",
    header: "Service charge",
    cell: (cell) => formatPercent(cell.getValue(), { maximumFractionDigits: 2 }),
    meta: { align: "right", mono: true, emphasis: "strong" },
  }),
  helper.accessor((row) => row.sstRegistrationNo ?? "Not registered", {
    id: "sstNo",
    header: "SST registration",
    meta: { emphasis: "quiet" },
  }),
  helper.accessor("timezone", { header: "Timezone", meta: { emphasis: "quiet" } }),
  // The whole row opens the outlet; the chevron says so before a hover does.
  helper.display({
    id: "open",
    header: () => <span className="sr-only">Open</span>,
    cell: () => <RowChevron />,
    meta: { align: "right" },
  }),
]);

export default function Outlets() {
  const query = useOutlets();

  return (
    <section>
      <PageHeader
        title="Outlets"
      />
      {query.isPending ? (
        <LoadingRows label="Loading outlets…" rows={3} />
      ) : query.isError ? (
        <ErrorState
          title="Could not load outlets."
          onRetry={() => void query.refetch()}
        />
      ) : query.data.length === 0 ? (
        <EmptyState
          title="No outlets yet"
          description="Outlets appear here once they are set up on the server."
        />
      ) : (
        <DataTable
          rows={query.data}
          columns={columns}
          noun={["outlet", "outlets"]}
          rowHref={(outlet) => `/outlets/${outlet.id}`}
        />
      )}
    </section>
  );
}
