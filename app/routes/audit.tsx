import { useDeferredValue, useMemo, useState } from "react";
import { Navigate, useSearchParams } from "react-router";
import { DatePicker } from "~/components/ui/date-picker";
import type { Route } from "./+types/audit";

import { buildCsv, ExportCsvButton, type CsvColumn } from "~/components/csv";
import { columnHelper, DataTable } from "~/components/data-table";
import { FilterBar, SearchInput, FilterGroup } from "~/components/filter-bar";
import { PermissionGate } from "~/components/permission-gate";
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
import { Select } from "~/components/ui/select";
import { Tabs, TabsList, TabsPanel, TabsTab } from "~/components/ui/tabs";
import { formatCount, formatDateTime } from "~/lib/format";
import { useAuthEvents, useOperationEvents, useOutlets } from "~/mock/queries";
import type { AuthEvent, Outlet, OperationEvent } from "~/mock/types";

export const meta: Route.MetaFunction = () => [
  { title: "Audit log · PRB HQ Admin" },
];

const ALL = "all";

function titleCase(value: string) {
  const text = value.replaceAll("_", " ");
  return text === "" ? "Unknown" : text.charAt(0).toUpperCase() + text.slice(1);
}

function where(event: AuthEvent, outlets: Outlet[]) {
  if (event.outletId === null)
    return event.scope === "hq" ? "HQ console" : "—";
  const name =
    outlets.find((o) => o.id === event.outletId)?.name ?? event.outletId;
  return event.tillId === null ? name : `${name} · till`;
}

function AuthTab() {
  const [filters, setFilters] = useState({
    outletId: "",
    type: "",
    from: "",
    to: "",
  });
  const type = useDeferredValue(filters.type);
  const query = useAuthEvents();
  const outletsQuery = useOutlets();
  const outlets = outletsQuery.data ?? [];

  const all = query.data ?? [];
  const needle = type.trim().toLowerCase();
  const rows = all.filter((event) => {
    if (filters.outletId !== "" && event.outletId !== filters.outletId)
      return false;
    if (needle !== "" && !event.type.toLowerCase().includes(needle)) return false;
    const day = event.occurredAt.slice(0, 10);
    if (filters.from !== "" && day < filters.from) return false;
    if (filters.to !== "" && day > filters.to) return false;
    return true;
  });

  const filtered =
    filters.outletId !== "" ||
    filters.type.trim() !== "" ||
    filters.from !== "" ||
    filters.to !== "";

  const patch = (next: Partial<typeof filters>) =>
    setFilters((prev) => ({ ...prev, ...next }));

  return (
    <>
      <FilterBar>
        <SearchInput
          value={filters.type}
          onChange={(next) => patch({ type: next })}
          placeholder="Event type, e.g. login_failure"
        />
        <Select
          label="Outlet"
          className="w-48"
          value={filters.outletId === "" ? ALL : filters.outletId}
          onChange={(next) => patch({ outletId: next === ALL ? "" : next })}
          options={[
            { value: ALL, label: "All outlets" },
            ...outlets.map((o) => ({ value: o.id, label: o.name })),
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
              className="w-40"
              value={filters.to}
              rangeStart={filters.from}
              rangeEnd={filters.to}
              min={filters.from || undefined}
              onChange={(next) => patch({ to: next })}
            />
          </label>
        </FilterGroup>
      </FilterBar>
      {query.isPending ? (
        <LoadingRows label="Loading sign-in events…" />
      ) : query.isError ? (
        <ErrorState
          title="Could not load sign-in events."
          onRetry={() => void query.refetch()}
        />
      ) : rows.length === 0 ? (
        <EmptyState
          title="No events found"
          description={
            filtered
              ? "Try another event type, outlet or date."
              : "Sign-ins and access changes appear here."
          }
        />
      ) : (
        <>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>When</TableHead>
                <TableHead>Event</TableHead>
                <TableHead>Person</TableHead>
                <TableHead>Result</TableHead>
                <TableHead>Done by</TableHead>
                <TableHead>Where</TableHead>
                <TableHead>IP address</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((event) => (
                <TableRow key={event.id}>
                  <TableCell time>
                    {formatDateTime(event.occurredAt)}
                  </TableCell>
                  <TableCell>{titleCase(event.type)}</TableCell>
                  <TableCell className="font-medium text-ink-strong">{event.person ?? "—"}</TableCell>
                  <TableCell>
                    {event.success ? (
                      <StatusBadge tone="success">OK</StatusBadge>
                    ) : (
                      <StatusBadge tone="error">
                        {event.failureReason ?? "Failed"}
                      </StatusBadge>
                    )}
                  </TableCell>
                  <TableCell emphasis="quiet">{event.doneBy ?? "—"}</TableCell>
                  <TableCell>{where(event, outlets)}</TableCell>
                  <TableCell mono emphasis="quiet">{event.ip ?? "—"}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <div className="mt-4 flex items-center justify-between gap-4 text-sm text-ink-secondary">
            <span>
              {formatCount(rows.length, ["event", "events"])} loaded, no more
            </span>
          </div>
        </>
      )}
    </>
  );
}

const EVENT: Record<
  OperationEvent["type"],
  { label: string; tone: BadgeVariant }
> = {
  stock_approval: { label: "Stock approved", tone: "success" },
  stock_rejection: { label: "Stock rejected", tone: "error" },
  availability: { label: "Availability", tone: "warning" },
  refund: { label: "Refund", tone: "warning" },
  void: { label: "Void", tone: "neutral" },
  assistant: { label: "Assistant", tone: "info" },
  menu: { label: "Menu", tone: "info" },
  role: { label: "Role change", tone: "neutral" },
  register_close: { label: "Register close", tone: "neutral" },
};

type OperationRow = OperationEvent & { outletName: string };

const helper = columnHelper<OperationRow>();

const columns = helper.columns([
  helper.accessor("at", {
    header: "When",
    cell: (cell) => formatDateTime(cell.getValue()),
    meta: { time: true },
  }),
  helper.accessor((row) => row.type, {
    id: "type",
    header: "Event",
    cell: (cell) => {
      const meta = EVENT[cell.getValue() as OperationEvent["type"]];
      return <StatusBadge tone={meta.tone}>{meta.label}</StatusBadge>;
    },
  }),
  helper.accessor("summary", {
    header: "What happened",
    enableSorting: false,
    meta: { emphasis: "strong" },
  }),
  helper.accessor("outletName", { header: "Outlet" }),
  helper.accessor("actor", { header: "Actor" }),
  helper.accessor("reference", {
    header: "Reference",
    meta: { mono: true, emphasis: "quiet" },
  }),
]);

const CSV_COLUMNS: CsvColumn<OperationRow>[] = [
  { header: "When (ISO)", value: (row) => row.at },
  { header: "Event", value: (row) => EVENT[row.type].label },
  { header: "Actor", value: (row) => row.actor },
  { header: "Outlet", value: (row) => row.outletName },
  { header: "What happened", value: (row) => row.summary },
  { header: "Reference", value: (row) => row.reference },
];

const TYPE_OPTIONS = [
  { value: ALL, label: "All events" },
  ...Object.entries(EVENT).map(([value, { label }]) => ({ value, label })),
];

function OperationsTab() {
  const eventsQuery = useOperationEvents();
  const outletsQuery = useOutlets();
  const [type, setType] = useState(ALL);
  const [actor, setActor] = useState(ALL);
  const [search, setSearch] = useState("");

  const rows = useMemo<OperationRow[]>(
    () =>
      (eventsQuery.data ?? []).map((event) => ({
        ...event,
        outletName:
          event.outletId === null
            ? "HQ"
            : ((outletsQuery.data ?? []).find((o) => o.id === event.outletId)
                ?.name ?? event.outletId),
      })),
    [eventsQuery.data, outletsQuery.data],
  );

  const needle = search.trim().toLowerCase();
  const visible = rows.filter(
    (row) =>
      (type === ALL || row.type === type) &&
      (actor === ALL || row.actor === actor) &&
      (needle === "" ||
        `${row.summary} ${row.reference}`.toLowerCase().includes(needle)),
  );

  const actorOptions = [
    { value: ALL, label: "All actors" },
    ...[...new Set(rows.map((r) => r.actor))]
      .sort()
      .map((value) => ({ value, label: value })),
  ];

  return (
    <>
      <FilterBar>
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search events"
        />
        <Select
          value={type}
          onChange={setType}
          options={TYPE_OPTIONS}
          label="Event type"
          className="w-48"
        />
        <Select
          value={actor}
          onChange={setActor}
          options={actorOptions}
          label="Actor"
          className="w-48"
        />
        <ExportCsvButton
          name="audit-log"
          build={() => buildCsv(visible, CSV_COLUMNS)}
          disabled={visible.length === 0}
        />
      </FilterBar>
      {eventsQuery.isPending || outletsQuery.isPending ? (
        <LoadingRows label="Loading audit log…" />
      ) : eventsQuery.isError || outletsQuery.isError ? (
        <ErrorState
          title="Could not load the audit log."
          onRetry={() => {
            void eventsQuery.refetch();
            void outletsQuery.refetch();
          }}
        />
      ) : visible.length === 0 ? (
        <EmptyState
          title="No events found"
          description="Try another filter or outlet."
        />
      ) : (
        <DataTable
          rows={visible}
          columns={columns}
          noun={["event", "events"]}
          pageSize={15}
        />
      )}
    </>
  );
}

const TABS = ["auth", "operations"] as const;
type AuditTab = (typeof TABS)[number];

function AuditScreen() {
  const [params, setParams] = useSearchParams();
  const asked = params.get("tab");
  // The Assistant's log was a tab here; it is a page of its own now. Old
  // links keep their filters.
  if (asked === "assistant") {
    const rest = new URLSearchParams(params);
    rest.delete("tab");
    const search = rest.toString();
    return (
      <Navigate
        replace
        to={`/assistant/activity${search === "" ? "" : `?${search}`}`}
      />
    );
  }
  const tab: AuditTab = TABS.includes(asked as AuditTab)
    ? (asked as AuditTab)
    : "auth";
  return (
    <section>
      <PageHeader title="Audit log" />
      <Tabs
        value={tab}
        variant="underline"
        onValueChange={(next) => {
          // Each tab has its own filters; they do not carry over.
          setParams(next === "auth" ? {} : { tab: String(next) }, {
            replace: true,
          });
        }}
      >
        <TabsList>
          <TabsTab value="auth">Sign-in &amp; access</TabsTab>
          <TabsTab value="operations">Operations (demo data)</TabsTab>
        </TabsList>
        <TabsPanel value="auth">
          <AuthTab />
        </TabsPanel>
        <TabsPanel value="operations">
          <OperationsTab />
        </TabsPanel>
      </Tabs>
    </section>
  );
}

export default function Audit() {
  return (
    <PermissionGate permission="view_audit">
      <AuditScreen />
    </PermissionGate>
  );
}
