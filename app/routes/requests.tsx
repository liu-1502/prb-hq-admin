import { useMemo, useState } from "react";
import type { Route } from "./+types/requests";

import { columnHelper, DataTable } from "~/components/data-table";
import { FilterBar } from "~/components/filter-bar";
import {
  EmptyState,
  ErrorState,
  LoadingRows,
  PageHeader,
} from "~/components/states";
import { StatusBadge, type BadgeVariant } from "~/components/ui/badge";
import { RowAction } from "~/components/row-action";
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
import { Field } from "~/components/ui/field";
import { Tabs, TabsList, TabsTab } from "~/components/ui/tabs";
import { Textarea } from "~/components/ui/textarea";
import { toast } from "~/components/ui/toast";
import { formatDateTime, formatNumber, parseDecimalOrZero } from "~/lib/format";
import {
  useDemoBalances,
  useDemoIngredients,
  useDemoOutlets,
  useStockRequests,
} from "~/mock/queries";
import {
  demoUser,
  useOutletScope,
  type DemoIngredient,
  type StockBalance,
  type StockRequest,
} from "~/mock/demo";

export const meta: Route.MetaFunction = () => [
  { title: "Stock requests · PRB HQ Admin" },
];

const KIND_LABEL: Record<StockRequest["kind"], string> = {
  receipt: "Receipt",
  count: "Stock count",
  adjustment: "Adjustment",
};

const STATUS: Record<
  StockRequest["status"],
  { tone: BadgeVariant; label: string }
> = {
  pending: { tone: "warning", label: "Pending" },
  approved: { tone: "success", label: "Approved" },
  rejected: { tone: "error", label: "Rejected" },
};

function quantity(request: StockRequest, unit: string) {
  const n = parseDecimalOrZero(request.quantity);
  return `${formatNumber(n, { signed: request.kind !== "count" })} ${unit}`;
}

function quantityLabel(request: StockRequest, unit: string) {
  return request.kind === "count"
    ? `Counted ${quantity(request, unit)}`
    : quantity(request, unit);
}

function balanceAfter(request: StockRequest, onHand: number) {
  const n = parseDecimalOrZero(request.quantity);
  return request.kind === "count" ? n : onHand + n;
}

/** HQ never approves its own request. */
function canDecide(request: StockRequest) {
  return request.status === "pending" && request.requestedBy !== demoUser.id;
}

function isOwn(request: StockRequest) {
  return request.requestedBy === demoUser.id;
}

const helper = columnHelper<StockRequest>();

function columnsFor(
  ingredientOf: (id: string) => DemoIngredient | undefined,
  outletName: (id: string) => string,
  onReview: (request: StockRequest) => void,
) {
  return helper.columns([
    helper.accessor("id", { header: "Request", meta: { mono: true } }),
    helper.accessor((row) => outletName(row.outletId), {
      id: "outlet",
      header: "Outlet",
    }),
    helper.accessor(
      (row) => ingredientOf(row.ingredientId)?.name ?? row.ingredientId,
      { id: "ingredient", header: "Ingredient" },
    ),
    helper.accessor((row) => KIND_LABEL[row.kind], {
      id: "kind",
      header: "Type",
    }),
    helper.accessor(
      (row) => quantityLabel(row, ingredientOf(row.ingredientId)?.unit ?? ""),
      {
        id: "quantity",
        header: "Quantity",
        enableSorting: false,
        meta: { align: "right", mono: true, emphasis: "strong" },
      },
    ),
    helper.accessor("requestedAt", {
      header: "Requested",
      cell: (cell) => (
        <div className="flex flex-col text-sm">
          <span>{cell.row.original.requestedByName}</span>
          <span className="text-ink-muted">
            {formatDateTime(cell.getValue())}
          </span>
        </div>
      ),
    }),
    helper.accessor("status", {
      header: "Status",
      cell: (cell) => {
        const row = cell.row.original;
        return (
          <div className="flex flex-col items-start gap-1">
            <StatusBadge tone={STATUS[row.status].tone}>
              {STATUS[row.status].label}
            </StatusBadge>
            {row.status === "pending" && isOwn(row) && (
              <span className="text-xs text-ink-secondary">
                Your request · another approver decides
              </span>
            )}
            {row.decidedBy !== null && (
              <span className="text-xs text-ink-secondary">
                by {row.decidedBy}
              </span>
            )}
          </div>
        );
      },
    }),
    helper.display({
      id: "actions",
      header: () => <span className="sr-only">Actions</span>,
      cell: (cell) => (
        <RowAction
          kind={cell.row.original.status === "pending" ? "review" : "view"}
          onClick={() => onReview(cell.row.original)}
        />
      ),
    }),
  ]);
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="text-xs text-ink-muted">{label}</dt>
      <dd className="text-sm text-ink-strong">{children}</dd>
    </div>
  );
}

function RequestFacts({
  request,
  ingredient,
  outletName,
  balance,
}: {
  request: StockRequest;
  ingredient: DemoIngredient | null;
  outletName: string;
  balance: StockBalance | null;
}) {
  const unit = ingredient?.unit ?? "";
  const onHand = parseDecimalOrZero(balance?.onHand);
  const [before, after, label] =
    request.status === "approved"
      ? [
          parseDecimalOrZero(request.previousBalance),
          parseDecimalOrZero(request.newBalance),
          "Posted balance",
        ]
      : [
          onHand,
          balanceAfter(request, onHand),
          request.status === "pending"
            ? "Balance if approved"
            : "Balance (unchanged)",
        ];

  return (
    <dl className="grid grid-cols-2 gap-x-6 gap-y-3">
      <Row label="Outlet">{outletName}</Row>
      <Row label="Ingredient">{ingredient?.name ?? request.ingredientId}</Row>
      <Row label="Type">{KIND_LABEL[request.kind]}</Row>
      <Row label="Quantity">
        <span className="font-mono">{quantityLabel(request, unit)}</span>
      </Row>
      <Row label="Requested by">
        {request.requestedByName}
        <span className="block text-xs text-ink-muted">
          {formatDateTime(request.requestedAt)}
        </span>
      </Row>
      <Row label="Evidence">{request.evidence ?? "None attached"}</Row>
      <div className="col-span-2">
        <Row label="Reason">{request.reason}</Row>
      </div>
      <div className="col-span-2 rounded-xl bg-fill-hover p-3">
        <Row label={label}>
          <span className="font-mono">
            {request.status === "rejected"
              ? `${formatNumber(onHand)} ${unit}`
              : `${formatNumber(before)} ${unit} → ${formatNumber(after)} ${unit}`}
          </span>
          {request.status === "pending" && after < 0 && (
            <span className="mt-1 block text-sm text-error-text">
              Approving makes this balance negative.
            </span>
          )}
        </Row>
      </div>
      {request.decidedBy !== null && (
        <div className="col-span-2">
          <Row
            label={
              request.status === "approved" ? "Approved by" : "Rejected by"
            }
          >
            {request.decidedBy} · {formatDateTime(request.decidedAt)}
            {request.decisionReason !== null && (
              <span className="mt-1 block text-ink-secondary">
                Reason: {request.decisionReason}
              </span>
            )}
          </Row>
        </div>
      )}
    </dl>
  );
}

function Decision({
  request,
  onClose,
}: {
  request: StockRequest;
  onClose: () => void;
}) {
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const allowed = canDecide(request);
  const error =
    submitted && reason.trim() === ""
      ? "Enter a reason. The branch sees it with the rejection."
      : null;

  return (
    <>
      {rejecting && (
        <div className="px-5 pb-4">
          <Field label="Reason for rejection" error={error}>
            {({ id, describedBy, invalid }) => (
              <Textarea
                id={id}
                rows={3}
                autoFocus
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                aria-invalid={invalid || undefined}
                aria-describedby={describedBy}
              />
            )}
          </Field>
        </div>
      )}
      {!allowed && isOwn(request) && (
        <p className="mx-5 mb-4 rounded-xl border border-warning-line bg-warning-bg px-3 py-2 text-sm text-warning-text">
          Self-approval is not allowed. Another HQ approver must decide this
          request.
        </p>
      )}
      <DialogFooter>
        {rejecting ? (
          <>
            <Button variant="plain" onClick={() => setRejecting(false)}>
              Back
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                setSubmitted(true);
                if (reason.trim() === "") return;
                toast.success(`${request.id} rejected`);
                onClose();
              }}
            >
              Confirm reject
            </Button>
          </>
        ) : (
          <>
            <Button variant="plain" onClick={onClose}>
              Close
            </Button>
            <Button
              variant="plain"
              onClick={() => setRejecting(true)}
              disabled={!allowed}
            >
              Reject
            </Button>
            <Button
              disabled={!allowed}
              onClick={() => {
                toast.success(`${request.id} approved`);
                onClose();
              }}
            >
              Approve
            </Button>
          </>
        )}
      </DialogFooter>
    </>
  );
}

export default function Requests() {
  const scope = useOutletScope((s) => s.outletId);
  const requestsQuery = useStockRequests();
  const ingredientsQuery = useDemoIngredients();
  const outletsQuery = useDemoOutlets();
  const balancesQuery = useDemoBalances();
  const [status, setStatus] = useState("pending");
  const [openId, setOpenId] = useState<string | null>(null);

  const columns = useMemo(
    () =>
      columnsFor(
        (id) => ingredientsQuery.data?.find((i) => i.id === id),
        (id) => outletsQuery.data?.find((o) => o.id === id)?.name ?? id,
        (request) => setOpenId(request.id),
      ),
    [ingredientsQuery.data, outletsQuery.data],
  );

  const scoped = (requestsQuery.data ?? []).filter(
    (r) => scope === null || r.outletId === scope,
  );
  const rows = scoped.filter((r) => status === "all" || r.status === status);
  const pendingCount = scoped.filter((r) => r.status === "pending").length;
  const open = requestsQuery.data?.find((r) => r.id === openId) ?? null;

  const queries = [
    requestsQuery,
    ingredientsQuery,
    outletsQuery,
    balancesQuery,
  ];

  return (
    <section>
      <PageHeader
        title="Stock requests"
      />
      <FilterBar>
        <Tabs value={status} onValueChange={(next) => setStatus(String(next))}>
          <TabsList aria-label="Status">
            <TabsTab value="pending">
              {requestsQuery.isSuccess ? `Pending (${pendingCount})` : "Pending"}
            </TabsTab>
            <TabsTab value="approved">Approved</TabsTab>
            <TabsTab value="rejected">Rejected</TabsTab>
            <TabsTab value="all">All</TabsTab>
          </TabsList>
        </Tabs>
      </FilterBar>
      {queries.some((q) => q.isPending) ? (
        <LoadingRows label="Loading stock requests…" />
      ) : queries.some((q) => q.isError) ? (
        <ErrorState
          title="Could not load stock requests."
          onRetry={() => queries.forEach((q) => void q.refetch())}
        />
      ) : rows.length === 0 ? (
        <EmptyState
          title={
            status === "pending"
              ? "Nothing waiting for approval"
              : "No requests found"
          }
          description="Try another status or outlet."
        />
      ) : (
        <DataTable
          rows={rows}
          columns={columns}
          noun={["request", "requests"]}
        />
      )}
      {open !== null && (
        <Dialog open onOpenChange={(next) => !next && setOpenId(null)}>
          <DialogContent className="w-[560px]">
            <DialogHeader>
              <DialogTitle>
                <span className="flex items-center gap-2">
                  Request <span className="font-mono">{open.id}</span>
                  <StatusBadge tone={STATUS[open.status].tone}>
                    {STATUS[open.status].label}
                  </StatusBadge>
                </span>
              </DialogTitle>
              <DialogDescription>
                Approval posts one audited movement to the outlet ledger.
              </DialogDescription>
            </DialogHeader>
            <DialogBody>
              <RequestFacts
                request={open}
                ingredient={
                  ingredientsQuery.data?.find(
                    (i) => i.id === open.ingredientId,
                  ) ?? null
                }
                outletName={
                  outletsQuery.data?.find((o) => o.id === open.outletId)?.name ??
                  open.outletId
                }
                balance={
                  balancesQuery.data?.find(
                    (b) =>
                      b.outletId === open.outletId &&
                      b.ingredientId === open.ingredientId,
                  ) ?? null
                }
              />
            </DialogBody>
            {open.status === "pending" && (
              <Decision request={open} onClose={() => setOpenId(null)} />
            )}
          </DialogContent>
        </Dialog>
      )}
    </section>
  );
}
