import { useState } from "react";
import { TriangleAlertIcon } from "lucide-react";
import { dayFromToday } from "~/components/ui/date-picker";
import {
  DateRangeFilter,
  dateChoiceOf,
  dateOptions,
  presetRange,
} from "~/components/date-range-filter";
import { Link, useSearchParams } from "react-router";
import type { Route } from "./+types/closes";

import { FilterBar } from "~/components/filter-bar";
import {
  DocumentNumber,
  StockDocumentDialog,
} from "~/components/stock-document";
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
import { Tabs, TabsList, TabsPanel, TabsTab } from "~/components/ui/tabs";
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
import {
  useCloseDetail,
  useMe,
  useOutlets,
  useRegisterCloses,
} from "~/mock/queries";
import * as fixtures from "~/mock/data";
import type {
  CloseOrder,
  CloseSales,
  CloseStockLine,
  RegisterClose,
  Tender,
} from "~/mock/types";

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

/** A small figure for the Sales tab: four fit across the dialog. */
function Figure({
  label,
  value,
  hint,
}: {
  label: string;
  value: string;
  hint?: string;
}) {
  return (
    <div className="rounded-xl border border-line-hair p-3">
      <p className="text-xs text-ink-secondary">{label}</p>
      <p className="mt-1 font-mono text-base font-semibold text-ink-heading tabular-nums">
        {value}
      </p>
      {hint !== undefined && (
        <p className="mt-0.5 text-xs text-ink-muted">{hint}</p>
      )}
    </div>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <h3 className="mb-2 text-sm font-semibold text-ink">{children}</h3>;
}

const CHANNEL_LABEL = { dine_in: "Dine-in", takeaway: "Takeaway" } as const;

function signed(value: string) {
  const n = Number(value);
  return n > 0 ? `+${value}` : n < 0 ? `−${value.slice(1)}` : "0";
}

function reopenedLabel(n: number) {
  return n === 1 ? "Reopened once" : `Reopened ${n} times`;
}

/**
 * The till's count and HQ's review. The count comes first: it is what the
 * review is about. Earlier closes the till cancelled by reopening follow it,
 * so a reviewer sees every count of the shift, not only the last one.
 */
function CashTab({
  close,
  onClose,
}: {
  close: RegisterClose;
  onClose: () => void;
}) {
  const me = useMe();
  const canReview =
    me.data?.permissions.includes("review_register_closes") ?? false;
  const [note, setNote] = useState("");
  const [pending, run] = usePending();

  const sum = (pick: (line: RegisterClose["tenders"][number]) => number) =>
    close.tenders.reduce((n, line) => n + pick(line), 0);
  const splitPayments = close.tenders.some(
    (line) => line.payments !== undefined && line.payments !== line.orders,
  );
  const net = (line: RegisterClose["tenders"][number]) =>
    Number(line.amount) - Number(line.refunded ?? 0);

  return (
    <div className="flex flex-col gap-5">
      <section>
        <SectionTitle>Shift</SectionTitle>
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
            <SectionTitle>Cash</SectionTitle>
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
                The till&rsquo;s expected cash differed from the server&rsquo;s
                after sync: the till may have been offline for some sales.
              </p>
            )}
          </section>
          {close.reopens.length > 0 && (
            <section>
              <SectionTitle>{reopenedLabel(close.reopens.length)}</SectionTitle>
              <p className="-mt-1 mb-2 text-xs text-ink-secondary">
                Each reopen cancelled the close before it. The cash above is the
                latest close.
              </p>
              <ol className="flex flex-col gap-2">
                {close.reopens.map((r, i) => (
                  <li
                    key={r.at}
                    className="rounded-xl border border-line-hair p-3 text-sm"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-medium text-ink">
                        {i + 1}. Closed {formatDateTime(r.cancelled.closedAt)}
                      </p>
                      <OverShort value={r.cancelled.overShort} />
                    </div>
                    <dl className="mt-2 grid grid-cols-[9rem_1fr] gap-x-4 gap-y-1">
                      <Row label="Expected">{money(r.cancelled.expected)}</Row>
                      <Row label="Counted">{money(r.cancelled.counted)}</Row>
                      <Row label="Reason">
                        {r.cancelled.reason ?? (
                          <span className="text-ink-muted">None given</span>
                        )}
                      </Row>
                      <Row label="HQ review">
                        <span className="text-ink-muted">
                          {r.cancelled.review === "auto_cleared"
                            ? "Not needed"
                            : "Not reviewed before the reopen"}
                        </span>
                      </Row>
                      <Row label="Reopened">
                        {formatDateTime(r.at)} by {r.byName}
                      </Row>
                      <Row label="Why">{r.reason}</Row>
                      <Row label="Cash in drawer">{money(r.cashInDrawer)}</Row>
                    </dl>
                  </li>
                ))}
              </ol>
            </section>
          )}
          <section>
            <SectionTitle>Sales by tender</SectionTitle>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Tender</TableHead>
                  <TableHead align="right">Orders</TableHead>
                  {splitPayments && (
                    <TableHead align="right">Payments</TableHead>
                  )}
                  <TableHead align="right">Sales</TableHead>
                  <TableHead align="right">Refunds</TableHead>
                  <TableHead align="right">Refunded</TableHead>
                  <TableHead align="right">Net</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {close.tenders.map((line) => (
                  <TableRow key={line.tender}>
                    <TableCell>{TENDER_LABEL[line.tender]}</TableCell>
                    <TableCell align="right" mono>
                      {line.orders}
                    </TableCell>
                    {splitPayments && (
                      <TableCell align="right" mono>
                        {line.payments ?? line.orders}
                      </TableCell>
                    )}
                    <TableCell align="right" mono>
                      {formatMoney(line.amount)}
                    </TableCell>
                    <TableCell align="right" mono>
                      {line.refunds ?? 0}
                    </TableCell>
                    <TableCell
                      align="right"
                      mono
                      className={cn(
                        Number(line.refunded ?? 0) > 0 && "text-warning-text",
                      )}
                    >
                      {Number(line.refunded ?? 0) > 0
                        ? `−${formatMoney(line.refunded!)}`
                        : formatMoney(0)}
                    </TableCell>
                    <TableCell align="right" mono>
                      {formatMoney(net(line))}
                    </TableCell>
                  </TableRow>
                ))}
                <TableRow>
                  <TableCell className="font-semibold">Total</TableCell>
                  <TableCell align="right" mono className="font-semibold">
                    {sum((l) => l.orders)}
                  </TableCell>
                  {splitPayments && (
                    <TableCell align="right" mono className="font-semibold">
                      {sum((l) => l.payments ?? l.orders)}
                    </TableCell>
                  )}
                  <TableCell align="right" mono className="font-semibold">
                    {formatMoney(sum((l) => Number(l.amount)))}
                  </TableCell>
                  <TableCell align="right" mono className="font-semibold">
                    {sum((l) => l.refunds ?? 0)}
                  </TableCell>
                  <TableCell align="right" mono className="font-semibold">
                    {sum((l) => Number(l.refunded ?? 0)) > 0
                      ? `−${formatMoney(sum((l) => Number(l.refunded ?? 0)))}`
                      : formatMoney(0)}
                  </TableCell>
                  <TableCell align="right" mono className="font-semibold">
                    {formatMoney(sum(net))}
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </section>
          <section>
            <SectionTitle>HQ review</SectionTitle>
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
                  Waiting for review by someone who can review register closes.
                </p>
              ))}
          </section>
        </>
      )}
    </div>
  );
}

const ORDER_PAGE = 20;

/** Every order the shift took a payment for, a page at a time. */
function OrdersTab({
  close,
  orders,
}: {
  close: RegisterClose;
  orders: CloseOrder[];
}) {
  const [page, setPage] = useState(0);
  // The order whose number was clicked: what it did to stock.
  const [document, setDocument] = useState<string | null>(null);
  const pageCount = Math.max(1, Math.ceil(orders.length / ORDER_PAGE));
  const rows = orders.slice(page * ORDER_PAGE, (page + 1) * ORDER_PAGE);
  return (
    <div className="flex flex-col gap-2">
      <p className="text-xs text-ink-secondary">
        Amounts count only this shift&rsquo;s payments. An order paid across two
        shifts shows each shift&rsquo;s part.
      </p>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Order</TableHead>
            <TableHead>Channel</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Paid with</TableHead>
            <TableHead align="right">Amount</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((o) => (
            <TableRow key={o.number}>
              <TableCell>
                <DocumentNumber
                  reference={o.number}
                  onOpen={() => setDocument(o.number)}
                />
              </TableCell>
              <TableCell>
                {CHANNEL_LABEL[o.channel]}
                {o.table !== null && (
                  <span className="text-ink-secondary"> · table {o.table}</span>
                )}
              </TableCell>
              <TableCell>
                {o.status === "paid" ? (
                  <StatusBadge tone="success">Paid</StatusBadge>
                ) : o.status === "open" ? (
                  <StatusBadge tone="info">Not paid</StatusBadge>
                ) : (
                  <StatusBadge tone="neutral">Cancelled</StatusBadge>
                )}
                {o.tableOpen && o.status === "paid" && (
                  <span className="mt-0.5 block text-xs text-ink-muted">
                    Table not cleared yet
                  </span>
                )}
              </TableCell>
              <TableCell>
                {o.tender === null ? (
                  <span className="text-ink-muted">—</span>
                ) : (
                  TENDER_LABEL[o.tender]
                )}
              </TableCell>
              <TableCell align="right" mono>
                {o.status === "paid" ? (
                  formatMoney(o.amount)
                ) : (
                  <span className="text-ink-muted">—</span>
                )}
                {o.refunded !== null && (
                  <span className="block text-xs text-warning-text">
                    Refunded {formatMoney(o.refunded)}
                  </span>
                )}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <TablePagination
        rowCount={orders.length}
        noun={["order", "orders"]}
        pageIndex={page}
        pageCount={pageCount}
        canPrevious={page > 0}
        canNext={page < pageCount - 1}
        onPrevious={() => setPage(page - 1)}
        onNext={() => setPage(page + 1)}
      />
      <StockDocumentDialog
        nested
        target={
          document === null
            ? null
            : {
                outletId: close.outletId,
                reference: document,
                closeId: close.id,
              }
        }
        onClose={() => setDocument(null)}
      />
    </div>
  );
}

function SalesTab({ sales }: { sales: CloseSales }) {
  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Figure label="Paid orders" value={String(sales.paidOrders)} />
        <Figure label="Sales" value={formatMoney(sales.sales)} />
        <Figure label="Average order" value={formatMoney(sales.averageOrder)} />
        <Figure
          label="Cancelled"
          value={String(sales.cancelled)}
          hint={
            sales.leftOpen > 0
              ? `${sales.leftOpen} ${sales.leftOpen === 1 ? "order" : "orders"} not paid yet`
              : undefined
          }
        />
      </div>
      <section>
        <SectionTitle>Money from paid orders</SectionTitle>
        <dl className="grid max-w-sm grid-cols-[1fr_auto] gap-x-4 gap-y-1.5 text-sm">
          <dt className="text-ink-secondary">Subtotal</dt>
          <dd className="text-right font-mono tabular-nums">
            {formatMoney(sales.subtotal)}
          </dd>
          <dt className="text-ink-secondary">Service charge</dt>
          <dd className="text-right font-mono tabular-nums">
            {formatMoney(sales.service)}
          </dd>
          <dt className="text-ink-secondary">SST</dt>
          <dd className="text-right font-mono tabular-nums">
            {formatMoney(sales.sst)}
          </dd>
          <dt className="text-ink-secondary">Cash rounding</dt>
          <dd className="text-right font-mono tabular-nums">
            {Number(sales.rounding) < 0
              ? `−${formatMoney(sales.rounding.slice(1))}`
              : formatMoney(sales.rounding)}
          </dd>
          <dt className="border-t border-line-hair pt-1.5 font-semibold text-ink">
            Total
          </dt>
          <dd className="border-t border-line-hair pt-1.5 text-right font-mono font-semibold tabular-nums">
            {formatMoney(sales.sales)}
          </dd>
        </dl>
      </section>
      <section>
        <SectionTitle>By channel</SectionTitle>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Channel</TableHead>
              <TableHead align="right">Orders</TableHead>
              <TableHead align="right">Amount</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sales.channels.map((c) => (
              <TableRow key={c.channel}>
                <TableCell>{CHANNEL_LABEL[c.channel]}</TableCell>
                <TableCell align="right" mono>
                  {c.orders}
                </TableCell>
                <TableCell align="right" mono>
                  {formatMoney(c.amount)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </section>
      <section>
        <SectionTitle>Voids</SectionTitle>
        {sales.voids.length === 0 ? (
          <p className="text-sm text-ink-muted">
            Nothing was voided in this shift.
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Item</TableHead>
                <TableHead align="right">Qty</TableHead>
                <TableHead>Reason</TableHead>
                <TableHead>By</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sales.voids.map((v, i) => (
                <TableRow key={i}>
                  <TableCell>{v.item}</TableCell>
                  <TableCell align="right" mono>
                    {v.qty}
                  </TableCell>
                  <TableCell>{v.reason}</TableCell>
                  <TableCell>{v.byName}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </section>
      <section>
        <SectionTitle>Top items</SectionTitle>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead align="right">#</TableHead>
              <TableHead>Item</TableHead>
              <TableHead align="right">Qty</TableHead>
              <TableHead align="right">Net</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sales.topItems.map((item, i) => (
              <TableRow key={item.name}>
                <TableCell align="right" mono emphasis="quiet">
                  {i + 1}
                </TableCell>
                <TableCell>{item.name}</TableCell>
                <TableCell align="right" mono>
                  {item.qty}
                </TableCell>
                <TableCell align="right" mono>
                  {formatMoney(item.net)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </section>
    </div>
  );
}

/** Outlet stock over the shift; each item opens its Stock history. */
function StockTab({
  close,
  stock,
}: {
  close: RegisterClose;
  stock: CloseStockLine[];
}) {
  const from = (close.openedAt ?? "").slice(0, 10);
  const to = (close.submittedAt ?? close.openedAt ?? "").slice(0, 10);
  return (
    <div className="flex flex-col gap-2">
      <p className="text-xs text-ink-secondary">
        Stock is counted for the whole outlet, not this till.{" "}
        <span className="font-semibold text-ink">Other changes</span> are other
        tills, receipts, counts, and sales synced after the close.
      </p>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Stock item</TableHead>
            <TableHead align="right">At open</TableHead>
            <TableHead align="right">Sold</TableHead>
            <TableHead align="right">Other changes</TableHead>
            <TableHead align="right">At close</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {stock.map((line) => (
            <TableRow key={line.stockItemId}>
              <TableCell>
                <Link
                  className={cn(
                    ROW_LINK,
                    "rounded-xs focus-visible:focus-ring",
                  )}
                  to={`/stock/history?${new URLSearchParams({
                    outlet: close.outletId,
                    item: line.stockItemId,
                    from,
                    to,
                  })}`}
                >
                  {line.name}
                </Link>
                <span className="text-ink-muted"> · {line.unit}</span>
              </TableCell>
              <TableCell align="right" mono>
                {line.atOpen}
              </TableCell>
              <TableCell align="right" mono>
                {signed(line.sold)}
              </TableCell>
              <TableCell
                align="right"
                mono
                emphasis={line.other === "0" ? "quiet" : undefined}
              >
                {signed(line.other)}
              </TableCell>
              <TableCell align="right" mono className="font-semibold">
                {line.atClose}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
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
  const detail = useCloseDetail(close);
  const [tab, setTab] = useState("cash");
  const loading = <LoadingRows label="Loading the shift…" />;

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="w-[720px]">
        <DialogHeader>
          <DialogTitle>
            {tillName} ·{" "}
            {close.open ? "open shift" : formatDateTime(close.submittedAt)}
          </DialogTitle>
          <DialogDescription>
            {close.open
              ? "Still trading: the cash is counted when the till closes the shift."
              : "Counted cash against what the till expected. Over or short needs a reason from the outlet and a review at HQ."}
          </DialogDescription>
        </DialogHeader>
        <DialogBody className="max-h-[70vh] gap-4 overflow-y-auto">
          <Tabs
            value={tab}
            variant="underline"
            onValueChange={(next) => setTab(String(next))}
          >
            <TabsList>
              <TabsTab value="cash">
                {close.open ? "Shift" : "Cash and review"}
              </TabsTab>
              <TabsTab value="orders">
                Orders
                {detail.data != null && ` (${detail.data.orders.length})`}
              </TabsTab>
              {/* Sales and stock add up when the shift closes. */}
              {!close.open && <TabsTab value="sales">Sales</TabsTab>}
              {!close.open && (
                <TabsTab value="stock">
                  Stock
                  {detail.data != null && ` (${detail.data.stock.length})`}
                </TabsTab>
              )}
            </TabsList>
            <TabsPanel value="cash" className="pt-4">
              <CashTab close={close} onClose={onClose} />
            </TabsPanel>
            <TabsPanel value="orders" className="pt-4">
              {detail.data != null ? (
                <OrdersTab close={close} orders={detail.data.orders} />
              ) : (
                loading
              )}
            </TabsPanel>
            <TabsPanel value="sales" className="pt-4">
              {detail.data != null ? (
                <SalesTab sales={detail.data.sales} />
              ) : (
                loading
              )}
            </TabsPanel>
            <TabsPanel value="stock" className="pt-4">
              {detail.data != null ? (
                <StockTab close={close} stock={detail.data.stock} />
              ) : (
                loading
              )}
            </TabsPanel>
          </Tabs>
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
              {close.reopens.length > 0 && (
                <span className="block text-xs text-warning-text">
                  {reopenedLabel(close.reopens.length)}
                </span>
              )}
            </TableCell>
            {multiOutlet && outletId === "" && (
              <TableCell>{outletName(close.outletId)}</TableCell>
            )}
            <TableCell>
              <button
                type="button"
                className={cn(
                  ROW_LINK,
                  "cursor-pointer text-left focus-visible:focus-ring rounded-xs",
                )}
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
        <DateRangeFilter
          className="w-56"
          choice={dateChoiceOf(from, to, dayFromToday(0))}
          options={dateOptions(true)}
          onPick={(next) => patch(presetRange(next, dayFromToday(0)))}
          from={from}
          to={to}
          onFrom={(next) => patch({ from: next })}
          onTo={(next) => patch({ to: next })}
        />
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
