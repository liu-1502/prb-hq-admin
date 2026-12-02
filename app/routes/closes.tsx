import { useState } from "react";
import { TriangleAlertIcon } from "lucide-react";
import { DatePicker } from "~/components/ui/date-picker";
import { useSearchParams } from "react-router";
import type { Route } from "./+types/closes";

import { FilterBar, FilterGroup } from "~/components/filter-bar";
import { TablePagination } from "~/components/pagination";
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
import { StatusBadge } from "~/components/ui/badge";
import { Tabs, TabsList, TabsTab } from "~/components/ui/tabs";
import { cn } from "~/lib/cn";
import { RowAction } from "~/components/row-action";
import { ROW_LINK, RowChevron } from "~/components/row-link";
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
import { Select } from "~/components/ui/select";
import { Switch } from "~/components/ui/switch";
import { Textarea } from "~/components/ui/textarea";
import { toast } from "~/components/ui/toast";
import { needsReview } from "~/lib/closes";
import { usePending } from "~/lib/pending";
import {
  formatDate,
  formatDateTime,
  formatMoney,
  parseDecimal,
} from "~/lib/format";
import { useMe, useOutlets, useRegisterCloses } from "~/mock/queries";
import * as fixtures from "~/mock/data";
import type { RegisterClose, Tender } from "~/mock/types";

export const meta: Route.MetaFunction = () => [
  { title: "Register closes · PRB HQ Admin" },
];

const TENDER_LABEL: Record<Tender, string> = {
  cash: "Cash",
  card: "Card",
  ewallet: "E-wallet",
  qr: "QR",
};

function OverShort({ value }: { value: string | null }) {
  const n = parseDecimal(value);
  if (n === null) return <span className="text-ink-muted">—</span>;
  if (n === 0) return <StatusBadge tone="success">Balanced</StatusBadge>;
  const label = `${n > 0 ? "+" : "−"}${formatMoney(Math.abs(n))}`;
  return (
    <StatusBadge tone={n < 0 ? "error" : "warning"}>{label}</StatusBadge>
  );
}

function ReviewBadge({ close }: { close: RegisterClose }) {
  if (close.open)
    return close.stale ? (
      <StatusBadge tone="error">
        Open since {formatDate(close.openedAt)}
      </StatusBadge>
    ) : (
      <StatusBadge tone="info">Shift open</StatusBadge>
    );
  switch (close.review) {
    case "pending_review":
      return <StatusBadge tone="warning">Needs review</StatusBadge>;
    case "reviewed":
      return <StatusBadge tone="success">Reviewed</StatusBadge>;
    case "auto_cleared":
      return <span className="text-sm text-ink-muted">Not needed</span>;
    default:
      return <span className="text-ink-muted">—</span>;
  }
}

/** The tablet's own clock, shown only when it is a minute or more adrift. */
function TillClock({
  server,
  device,
}: {
  server: string | null;
  device: string | null;
}) {
  if (server === null || device === null) return null;
  if (Math.abs(Date.parse(server) - Date.parse(device)) < 60_000) return null;
  return (
    <span className="text-xs text-ink-muted">
      {" "}
      (till clock: {formatDateTime(device)})
    </span>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <>
      <dt className="text-ink-secondary">{label}</dt>
      <dd className="text-ink">{children}</dd>
    </>
  );
}

function money(value: string | null) {
  return value === null ? "—" : formatMoney(value);
}

function CloseDetail({
  close,
  tillName,
  onClose,
}: {
  close: RegisterClose;
  tillName: string;
  onClose: () => void;
}) {
  const me = useMe();
  const canReview =
    me.data?.permissions.includes("review_register_closes") ?? false;
  const [note, setNote] = useState("");
  const [pending, run] = usePending();

  const totalOrders = close.tenders.reduce((n, t) => n + t.orders, 0);
  const totalAmount = close.tenders
    .reduce((n, t) => n + Number(t.amount), 0)
    .toFixed(2);

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="w-[640px]">
        <DialogHeader>
          <DialogTitle>
            {tillName} ·{" "}
            {close.open ? "open shift" : formatDateTime(close.submittedAt)}
          </DialogTitle>
          <DialogDescription>
            Counted cash against what the till expected. Over or short needs a
            reason from the outlet and a review at HQ.
          </DialogDescription>
        </DialogHeader>
        <DialogBody className="max-h-[70vh] gap-5 overflow-y-auto">
          <section>
            <h3 className="mb-2 text-sm font-semibold text-ink">Shift</h3>
            <dl className="grid grid-cols-[9rem_1fr] gap-x-4 gap-y-1.5 text-sm">
              <Row label="Opened">
                {formatDateTime(close.openedAt)}
                {close.openedByName !== null && ` by ${close.openedByName}`}
                <TillClock server={close.openedAt} device={close.openedAtDevice} />
              </Row>
              <Row label="Closed">
                {close.open ? (
                  <ReviewBadge close={close} />
                ) : (
                  <>
                    {formatDateTime(close.submittedAt)}
                    {close.closedByName !== null && ` by ${close.closedByName}`}
                    <TillClock
                      server={close.submittedAt}
                      device={close.closedAtDevice}
                    />
                  </>
                )}
              </Row>
              <Row label="Opening float">{money(close.openingFloat)}</Row>
            </dl>
          </section>
          {!close.open && (
            <>
              <section>
                <h3 className="mb-2 text-sm font-semibold text-ink">
                  Sales by tender
                </h3>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Tender</TableHead>
                      <TableHead align="right">Orders</TableHead>
                      <TableHead align="right">Amount</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {close.tenders.map((line) => (
                      <TableRow key={line.tender}>
                        <TableCell>{TENDER_LABEL[line.tender]}</TableCell>
                        <TableCell align="right" mono>
                          {line.orders}
                        </TableCell>
                        <TableCell align="right" mono>
                          {formatMoney(line.amount)}
                        </TableCell>
                      </TableRow>
                    ))}
                    <TableRow>
                      <TableCell className="font-semibold">Total</TableCell>
                      <TableCell align="right" mono className="font-semibold">
                        {totalOrders}
                      </TableCell>
                      <TableCell align="right" mono className="font-semibold">
                        {formatMoney(totalAmount)}
                      </TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              </section>
              <section>
                <h3 className="mb-2 text-sm font-semibold text-ink">Cash</h3>
                <dl className="grid grid-cols-[9rem_1fr] gap-x-4 gap-y-1.5 text-sm">
                  <Row label="Opening float">{money(close.openingFloat)}</Row>
                  <Row label="+ Cash sales">{money(close.cashSales)}</Row>
                  <Row label="− Cash refunds">{money(close.cashRefunds)}</Row>
                  <Row label="= Expected">{money(close.cashExpected)}</Row>
                  <Row label="Counted">{money(close.cashCounted)}</Row>
                  <Row label="Over / short">
                    <OverShort value={close.overShort} />
                  </Row>
                  <Row label="Reason">
                    {close.reason ?? (
                      <span className="text-ink-muted">None given</span>
                    )}
                  </Row>
                </dl>
                {close.expectedMismatch && (
                  <p className="mt-2 text-xs text-warning-text">
                    The till&rsquo;s expected cash differed from the
                    server&rsquo;s after sync: the till may have been offline for
                    some sales.
                  </p>
                )}
              </section>
              <section>
                <h3 className="mb-2 text-sm font-semibold text-ink">
                  HQ review
                </h3>
                {close.review === "auto_cleared" && (
                  <p className="text-sm text-ink-muted">
                    Not needed: the count balanced.
                  </p>
                )}
                {close.review === "reviewed" && (
                  <div className="flex flex-col gap-1 text-sm">
                    <p>
                      <ReviewBadge close={close} />{" "}
                      {formatDateTime(close.reviewedAt)}
                      {close.reviewedByName !== null &&
                        ` by ${close.reviewedByName}`}
                    </p>
                    {close.reviewNote !== null && (
                      <p className="text-ink-secondary">
                        &ldquo;{close.reviewNote}&rdquo;
                      </p>
                    )}
                  </div>
                )}
                {close.review === "pending_review" &&
                  (canReview ? (
                    <div className="flex flex-col gap-2">
                      <label className="flex flex-col gap-1 text-sm text-ink">
                        Note (optional)
                        <Textarea
                          value={note}
                          onChange={(e) => setNote(e.target.value)}
                          rows={2}
                          placeholder="e.g. Checked with the manager: float topped up from petty cash."
                        />
                      </label>
                      <Button
                        className="self-end"
                        disabled={pending}
                        onClick={() =>
                          run(() => {
                            toast.success("Close marked reviewed");
                            onClose();
                          })
                        }
                      >
                        {pending ? "Saving…" : "Mark reviewed"}
                      </Button>
                    </div>
                  ) : (
                    <p className="text-sm text-ink-muted">
                      Waiting for review by someone who can review register
                      closes.
                    </p>
                  ))}
              </section>
            </>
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

const ALL = "all";

const PAGE_SIZE = 20;

/**
 * The status filter as tabs, All first. Needs review and Still open carry
 * their counts: they are the two that ask HQ to do something.
 */
const STATUS_TABS = [
  { value: "", label: "All", counted: false },
  { value: "pending_review", label: "Needs review", counted: true },
  { value: "reviewed", label: "Reviewed", counted: false },
  { value: "auto_cleared", label: "Balanced", counted: false },
  { value: "open", label: "Still open", counted: true },
] as const;

function matchesStatus(close: RegisterClose, status: string) {
  if (status === "") return true;
  if (status === "open") return close.open;
  return !close.open && close.review === status;
}

/**
 * What HQ has to act on (PRD 7.8): a difference waiting for its review, or a
 * shift left open past its day, so the till day is not locked. A shift open
 * today is normal and is not here.
 */
function needsAction(close: RegisterClose) {
  return needsReview(close) || (close.open && close.stale);
}

function ClosesScreen() {
  const [params, setParams] = useSearchParams();
  const outletsQuery = useOutlets();
  const closesQuery = useRegisterCloses();
  const [openId, setOpenId] = useState<string | null>(null);

  const outletId = params.get("outlet") ?? "";
  const statusParam = params.get("status") ?? "";
  const status = STATUS_TABS.some((t) => t.value === statusParam)
    ? statusParam
    : "";
  const overShortOnly = params.get("over") === "1";
  const from = params.get("from") ?? "";
  const to = params.get("to") ?? "";
  const page = Math.max(1, Number(params.get("page")) || 1);

  const filtered =
    outletId !== "" || overShortOnly || from !== "" || to !== "";

  function patch(next: Record<string, string | boolean | number | undefined>) {
    const search = new URLSearchParams(params);
    search.delete("page");
    for (const [key, value] of Object.entries(next)) {
      if (value === "" || value === false || value === undefined)
        search.delete(key);
      else search.set(key, value === true ? "1" : String(value));
    }
    setParams(search, { replace: true });
  }

  const outlets = outletsQuery.data ?? [];
  const multiOutlet = outlets.length > 1;
  const outletName = (id: string) =>
    outlets.find((o) => o.id === id)?.name ?? "—";
  const tillName = (id: string) =>
    fixtures.tills.find((t) => t.id === id)?.name ?? "Till";

  // The filters narrow every tab; the tabs count what the filters leave.
  const scoped = (closesQuery.data ?? []).filter((close) => {
    if (outletId !== "" && close.outletId !== outletId) return false;
    if (overShortOnly && (close.overShort === null || Number(close.overShort) === 0))
      return false;
    const when = close.submittedAt ?? close.openedAt ?? "";
    if (from !== "" && when.slice(0, 10) < from) return false;
    if (to !== "" && when.slice(0, 10) > to) return false;
    return true;
  });
  // One table, what needs action on top: differences waiting for a review,
  // then shifts left open past their day; then every other close, newest
  // first, today's open shift included.
  const when = (close: RegisterClose) =>
    close.submittedAt ?? close.openedAt ?? "";
  const rank = (close: RegisterClose) =>
    needsReview(close) ? 0 : needsAction(close) ? 1 : 2;
  const all = scoped.filter((close) => matchesStatus(close, status)).sort(
    (a, b) => rank(a) - rank(b) || when(b).localeCompare(when(a)),
  );

  const pageCount = Math.max(1, Math.ceil(all.length / PAGE_SIZE));
  const rows = all.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const open = scoped.find((c) => c.id === openId) ?? null;

  const closesTable = (list: RegisterClose[]) => (
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Closed</TableHead>
            {multiOutlet && outletId === "" && <TableHead>Outlet</TableHead>}
            <TableHead>Till</TableHead>
            <TableHead align="right">Expected</TableHead>
            <TableHead align="right">Counted</TableHead>
            <TableHead align="right">Over / short</TableHead>
            <TableHead>HQ review</TableHead>
            <TableHead>Reason</TableHead>
            <TableHead align="right">
              <span className="sr-only">Actions</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {list.map((close) => (
            // The whole row opens the close, as rows open their page on Outlets
            // and Menu; the till's name is the real button for the keyboard.
            <TableRow
              key={close.id}
              className="group cursor-pointer"
              onClick={(event) => {
                if ((event.target as Element).closest("a, button, input, label"))
                  return;
                setOpenId(close.id);
              }}
            >
              <TableCell time>
                {close.open ? (
                  <span>Opened {formatDateTime(close.openedAt)}</span>
                ) : (
                  formatDateTime(close.submittedAt)
                )}
              </TableCell>
              {multiOutlet && outletId === "" && (
                <TableCell>{outletName(close.outletId)}</TableCell>
              )}
              <TableCell>
                <button
                  type="button"
                  className={cn(ROW_LINK, "cursor-pointer text-left focus-visible:focus-ring rounded-xs")}
                  onClick={() => setOpenId(close.id)}
                >
                  {tillName(close.tillId)}
                </button>
              </TableCell>
              <TableCell
                align="right"
                mono
                emphasis={close.expectedMismatch ? undefined : "quiet"}
                className={cn(
                  "whitespace-nowrap",
                  close.expectedMismatch && "text-warning-text",
                )}
                title={
                  close.expectedMismatch
                    ? "Expected cash changed after sync: the till may have been offline for some sales."
                    : undefined
                }
              >
                {close.cashExpected === null ? (
                  <span className="text-ink-muted">—</span>
                ) : (
                  <span className="flex items-center justify-end gap-1.5">
                    {/* The flag sits on the figure it is about, in the
                        warning colour with it, not under the reason. */}
                    {close.expectedMismatch && (
                      <>
                        <TriangleAlertIcon size={14} aria-hidden="true" />
                        <span className="sr-only">
                          Changed after sync:
                        </span>
                      </>
                    )}
                    {formatMoney(close.cashExpected)}
                  </span>
                )}
              </TableCell>
              <TableCell align="right" mono emphasis="quiet">
                {close.cashCounted === null ? (
                  <span className="text-ink-muted">—</span>
                ) : (
                  formatMoney(close.cashCounted)
                )}
              </TableCell>
              <TableCell align="right">
                <OverShort value={close.overShort} />
              </TableCell>
              <TableCell>
                <ReviewBadge close={close} />
              </TableCell>
              {/* One line: the row stays 48px. The width follows the screen
                  (128px on a 1280 laptop, 176 from 1366, 256 from 1536)
                  so the table fits without a sideways scroll; the whole
                  reason is on hover and in the close's detail. */}
              <TableCell
                emphasis="quiet"
                className="w-32 max-w-32 min-[1366px]:w-44 min-[1366px]:max-w-44 2xl:w-64 2xl:max-w-64"
                title={close.reason ?? undefined}
              >
                {close.reason === null ? (
                  <span className="text-ink-muted">—</span>
                ) : (
                  <span className="block truncate">{close.reason}</span>
                )}
              </TableCell>
              <TableCell align="right">
                {/* Review is the one thing to do on its row, so it stays a
                    filled button; any other row shows the chevron the
                    clickable rows have elsewhere. */}
                {close.review === "pending_review" ? (
                  <RowAction kind="review" onClick={() => setOpenId(close.id)} />
                ) : (
                  <RowChevron />
                )}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
  );

  return (
    <section>
      <PageHeader title="Register closes" />
      <Tabs
        value={status}
        variant="underline"
        onValueChange={(next) => patch({ status: String(next) })}
        className="mb-4"
      >
        <TabsList>
          {STATUS_TABS.map((t) => {
            const n = scoped.filter((close) => matchesStatus(close, t.value)).length;
            return (
              <TabsTab key={t.label} value={t.value}>
                {t.label}
                {t.counted && n > 0 && (
                  <span className="ml-1.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-fill-active px-1.5 text-xs font-semibold text-ink-strong tabular-nums">
                    {n}
                  </span>
                )}
              </TabsTab>
            );
          })}
        </TabsList>
      </Tabs>
      <FilterBar>
        {multiOutlet && (
          <Select
            label="Outlet"
            className="w-52"
            value={outletId === "" ? ALL : outletId}
            onChange={(next) => patch({ outlet: next === ALL ? "" : next })}
            options={[
              { value: ALL, label: "All outlets" },
              ...outlets.map((o) => ({ value: o.id, label: o.name })),
            ]}
          />
        )}
        <FilterGroup>
          <label className="flex items-center gap-2 text-sm text-ink-secondary">
            <DatePicker
              placeholder="From"
              aria-label="From"
              className="w-40"
              value={from}
              rangeStart={from}
              rangeEnd={to}
              max={to || undefined}
              onChange={(next) => patch({ from: next })}
            />
          </label>
          <label className="flex items-center gap-2 text-sm text-ink-secondary">
            To
            <DatePicker
              placeholder="Any date"
              aria-label="To"
              className="w-40"
              value={to}
              rangeStart={from}
              rangeEnd={to}
              min={from || undefined}
              onChange={(next) => patch({ to: next })}
            />
          </label>
        </FilterGroup>
        <label className="flex items-center gap-2 text-sm text-ink">
          <Switch
            checked={overShortOnly}
            onCheckedChange={(next) => patch({ over: next })}
          />{" "}
          Only over / short
        </label>
        {filtered && (
          <Button
            variant="ghost"
            size="compact"
            onClick={() =>
              setParams(new URLSearchParams(status === "" ? {} : { status }), {
                replace: true,
              })
            }
          >
            Clear filters
          </Button>
        )}
      </FilterBar>
      {closesQuery.isPending ? (
        <LoadingRows label="Loading register closes…" />
      ) : closesQuery.isError ? (
        <ErrorState
          title="Could not load register closes."
          onRetry={() => void closesQuery.refetch()}
        />
      ) : rows.length === 0 && page > 1 ? (
        <EmptyState
          title="No closes on this page"
          description="The rows that were here no longer match."
          action={
            <Button
              variant="plain"
              size="compact"
              onClick={() => patch({ page: "" })}
            >
              Go to the first page
            </Button>
          }
        />
      ) : rows.length === 0 ? (
        <EmptyState
          title={
            status === "pending_review"
              ? "Nothing to review"
              : status === "open"
                ? "No shift is open"
                : "No register closes"
          }
          description={
            filtered
              ? "Try other filters or dates."
              : "Closes appear here when a till ends a shift."
          }
        />
      ) : (
        <div>
          {closesTable(rows)}
          <TablePagination
            rowCount={all.length}
            noun={["close", "closes"]}
            pageIndex={page - 1}
            pageCount={pageCount}
            canPrevious={page > 1}
            canNext={page < pageCount}
            onPrevious={() => patch({ page: page - 1 })}
            onNext={() => patch({ page: page + 1 })}
          />
        </div>
      )}
      {open !== null && (
        <CloseDetail
          close={open}
          tillName={tillName(open.tillId)}
          onClose={() => setOpenId(null)}
        />
      )}
    </section>
  );
}

export default function Closes() {
  return (
    <PermissionGate permission="review_register_closes">
      <ClosesScreen />
    </PermissionGate>
  );
}
