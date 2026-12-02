import { DatePicker } from "~/components/ui/date-picker";
import { useMemo, useState } from "react";
import {
  PlusIcon,
} from "lucide-react";
import type { Route } from "./+types/promotions";

import { columnHelper, DataTable } from "~/components/data-table";
import { FilterBar, SearchInput } from "~/components/filter-bar";
import {
  EmptyState,
  ErrorState,
  LoadingRows,
  PageHeader,
} from "~/components/states";
import { StatusBadge, type BadgeVariant } from "~/components/ui/badge";
import { RowAction } from "~/components/row-action";
import { Button } from "~/components/ui/button";
import { Checkbox } from "~/components/ui/checkbox";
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
import { Input } from "~/components/ui/input";
import { Select } from "~/components/ui/select";
import { Tabs, TabsList, TabsTab } from "~/components/ui/tabs";
import { toast } from "~/components/ui/toast";
import { usePending } from "~/lib/pending";
import { cn } from "~/lib/cn";
import { formatDate, formatMoney, formatPercent, parseDecimal } from "~/lib/format";
import {
  useDemoDishes,
  useDemoOutlets,
  usePromotions,
} from "~/mock/queries";
import { useOutletScope, type Promotion, type PromotionType } from "~/mock/demo";

export const meta: Route.MetaFunction = () => [
  { title: "Promotions · PRB HQ Admin" },
];

const TYPE_LABEL: Record<PromotionType, string> = {
  price_point: "Price point",
  set_deal: "Set deal",
  percent_off: "Percent off",
};

const TYPE_OPTIONS = Object.entries(TYPE_LABEL).map(([value, label]) => ({
  value,
  label,
}));

const DAY_LABELS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const STATUS: Record<
  Promotion["status"],
  { tone: BadgeVariant; label: string }
> = {
  active: { tone: "success", label: "Active" },
  scheduled: { tone: "info", label: "Scheduled" },
  paused: { tone: "warning", label: "Paused" },
  ended: { tone: "neutral", label: "Ended" },
};

function offerOf(promotion: Promotion) {
  switch (promotion.type) {
    case "price_point":
      return formatMoney(promotion.value);
    case "set_deal":
      return `Set at ${formatMoney(promotion.value)}`;
    case "percent_off":
      return `${formatPercent(parseDecimal(promotion.value))} off`;
  }
}

function daysOf(days: number[]) {
  if (days.length === 7) return "Every day";
  if (days.join() === "1,2,3,4,5") return "Mon–Fri";
  return days.map((d) => DAY_LABELS[d - 1]).join(", ");
}

function toggle(values: string[], value: string) {
  return values.includes(value)
    ? values.filter((v) => v !== value)
    : [...values, value];
}

function CheckList({
  options,
  selected,
  onChange,
  invalid,
  className,
}: {
  options: { id: string; label: string }[];
  selected: string[];
  onChange: (next: string[]) => void;
  invalid?: boolean;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col gap-2 overflow-y-auto rounded-xl border p-3",
        invalid ? "border-error" : "border-line-input",
        className,
      )}
    >
      {options.map((option) => (
        <label
          key={option.id}
          className="flex cursor-pointer items-center gap-2.5 text-sm text-ink"
        >
          <Checkbox
            size="sm"
            checked={selected.includes(option.id)}
            onCheckedChange={() => onChange(toggle(selected, option.id))}
          />
          {option.label}
        </label>
      ))}
    </div>
  );
}

function DayPicker({
  days,
  onChange,
}: {
  days: number[];
  onChange: (next: number[]) => void;
}) {
  return (
    <div role="group" aria-label="Days" className="flex flex-wrap gap-1.5">
      {DAY_LABELS.map((label, index) => {
        const day = index + 1;
        const picked = days.includes(day);
        return (
          <button
            key={label}
            type="button"
            aria-pressed={picked}
            onClick={() =>
              onChange(
                picked ? days.filter((d) => d !== day) : [...days, day],
              )
            }
            className={cn(
              "h-8 cursor-pointer rounded-md border px-2.5 text-sm transition-control focus-visible:focus-ring",
              picked
                ? "border-accent-600 bg-accent-tint-94 text-accent-700"
                : "border-line-control text-ink-secondary hover:bg-fill-hover",
            )}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}

type Draft = {
  name: string;
  type: PromotionType;
  value: string;
  dishIds: string[];
  outletIds: string[];
  startDate: string;
  endDate: string;
  startTime: string;
  endTime: string;
  days: number[];
};

function toDraft(promotion: Promotion | null, outletId: string | null): Draft {
  if (promotion === null)
    return {
      name: "",
      type: "price_point",
      value: "",
      dishIds: [],
      outletIds: outletId === null ? [] : [outletId],
      startDate: "",
      endDate: "",
      startTime: "11:00",
      endTime: "14:30",
      days: [1, 2, 3, 4, 5, 6, 7],
    };
  return {
    ...promotion,
    value:
      promotion.type === "percent_off"
        ? String(Math.round(Number(promotion.value) * 1e4) / 100)
        : promotion.value,
  };
}

function valueError(type: PromotionType, raw: string) {
  const n = Number(raw);
  if (raw.trim() === "" || !Number.isFinite(n) || n <= 0)
    return type === "percent_off"
      ? "Enter a percent from 1 to 100."
      : "Enter a price above RM 0.";
  if (type === "percent_off" && n > 100)
    return "Enter a percent from 1 to 100.";
  return null;
}

function validate(draft: Draft) {
  return {
    name: draft.name.trim() === "" ? "Enter a promotion name." : null,
    value: valueError(draft.type, draft.value),
    dishIds:
      draft.type === "set_deal" && draft.dishIds.length < 2
        ? "A set deal needs at least 2 dishes."
        : draft.dishIds.length === 0
          ? "Pick at least 1 dish."
          : null,
    outletIds: draft.outletIds.length === 0 ? "Pick at least 1 outlet." : null,
    dates:
      draft.startDate === "" || draft.endDate === ""
        ? "Enter a start and an end date."
        : draft.endDate < draft.startDate
          ? "The end date must be on or after the start date."
          : null,
    times:
      draft.startTime === "" ||
      draft.endTime === "" ||
      draft.endTime <= draft.startTime
        ? "The end time must be after the start time."
        : null,
    days: draft.days.length === 0 ? "Pick at least 1 day." : null,
  };
}

function PromotionForm({
  promotion,
  dishes,
  outlets,
  onClose,
}: {
  promotion: Promotion | null;
  dishes: { id: string; name: string; active: boolean }[];
  outlets: { id: string; name: string }[];
  onClose: () => void;
}) {
  const scope = useOutletScope((s) => s.outletId);
  const [draft, setDraft] = useState(() => toDraft(promotion, scope));
  const [pending, run] = usePending();
  const [submitted, setSubmitted] = useState(false);
  const errors = validate(draft);
  const errorFor = (value: string | null) => (submitted ? value : null);
  const update = (patch: Partial<Draft>) =>
    setDraft((prev) => ({ ...prev, ...patch }));

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="w-[640px]">
        <form
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            setSubmitted(true);
            if (Object.values(errors).some((e) => e !== null)) return;
            run(() => {
              toast.success(
                promotion === null ? "Promotion created" : "Promotion saved",
              );
              onClose();
            });
          }}
        >
          <DialogHeader>
            <DialogTitle>
              {promotion === null ? "New promotion" : "Edit promotion"}
            </DialogTitle>
            <DialogDescription>
              The till applies it automatically inside the time window.
            </DialogDescription>
          </DialogHeader>
          <DialogBody className="max-h-[65vh] gap-4 overflow-y-auto">
            <Field label="Name" error={errorFor(errors.name)}>
              {({ id, describedBy, invalid }) => (
                <Input
                  placeholder="e.g. Lunch set RM 12"
                  id={id}
                  value={draft.name}
                  aria-invalid={invalid || undefined}
                  aria-describedby={describedBy}
                  onChange={(e) => update({ name: e.target.value })}
                />
              )}
            </Field>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Type">
                {({ id, describedBy }) => (
                  <Select
                    id={id}
                    describedBy={describedBy}
                    value={draft.type}
                    options={TYPE_OPTIONS}
                    onChange={(next) => update({ type: next as PromotionType })}
                  />
                )}
              </Field>
              <Field
                label={
                  draft.type === "percent_off" ? "Discount (%)" : "Price (RM)"
                }
                error={errorFor(errors.value)}
              >
                {({ id, describedBy, invalid }) => (
                  <Input
                    placeholder="e.g. 12.00"
                    id={id}
                    inputMode="decimal"
                    value={draft.value}
                    aria-invalid={invalid || undefined}
                    aria-describedby={describedBy}
                    onChange={(e) => update({ value: e.target.value })}
                  />
                )}
              </Field>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Dishes" error={errorFor(errors.dishIds)}>
                {() => (
                  <CheckList
                    className="h-44"
                    options={dishes
                      .filter((d) => d.active)
                      .map((d) => ({ id: d.id, label: d.name }))}
                    selected={draft.dishIds}
                    onChange={(next) => update({ dishIds: next })}
                    invalid={errorFor(errors.dishIds) !== null}
                  />
                )}
              </Field>
              <Field label="Outlets" error={errorFor(errors.outletIds)}>
                {() => (
                  <CheckList
                    options={outlets.map((o) => ({ id: o.id, label: o.name }))}
                    selected={draft.outletIds}
                    onChange={(next) => update({ outletIds: next })}
                    invalid={errorFor(errors.outletIds) !== null}
                  />
                )}
              </Field>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Start date">
                {({ id }) => (
                  <DatePicker
                    id={id}
                    value={draft.startDate}
                    rangeStart={draft.startDate}
                    rangeEnd={draft.endDate}
                    onChange={(next) => update({ startDate: next })}
                  />
                )}
              </Field>
              <Field label="End date" error={errorFor(errors.dates)}>
                {({ id, describedBy, invalid }) => (
                  <DatePicker
                    id={id}
                    value={draft.endDate}
                    rangeStart={draft.startDate}
                    rangeEnd={draft.endDate}
                    aria-invalid={invalid || undefined}
                    aria-describedby={describedBy}
                    onChange={(next) => update({ endDate: next })}
                  />
                )}
              </Field>
              <Field label="From">
                {({ id }) => (
                  <Input
                    id={id}
                    type="time"
                    value={draft.startTime}
                    onChange={(e) => update({ startTime: e.target.value })}
                  />
                )}
              </Field>
              <Field label="To" error={errorFor(errors.times)}>
                {({ id, describedBy, invalid }) => (
                  <Input
                    id={id}
                    type="time"
                    value={draft.endTime}
                    aria-invalid={invalid || undefined}
                    aria-describedby={describedBy}
                    onChange={(e) => update({ endTime: e.target.value })}
                  />
                )}
              </Field>
            </div>
            <Field label="Days" error={errorFor(errors.days)}>
              {() => (
                <DayPicker
                  days={draft.days}
                  onChange={(next) => update({ days: next })}
                />
              )}
            </Field>
          </DialogBody>
          <DialogFooter>
            <Button type="button" variant="plain" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? "Saving…" : "Save promotion"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

const helper = columnHelper<Promotion>();

export default function Promotions() {
  const scope = useOutletScope((s) => s.outletId);
  const promotionsQuery = usePromotions();
  const dishesQuery = useDemoDishes();
  const outletsQuery = useDemoOutlets();
  const [status, setStatus] = useState("all");
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<Promotion | "new" | null>(null);

  const dishName = (id: string) =>
    dishesQuery.data?.find((d) => d.id === id)?.name ?? id;
  const outletName = (id: string) =>
    outletsQuery.data?.find((o) => o.id === id)?.name ?? id;

  const columns = useMemo(
    () =>
      helper.columns([
        helper.accessor("name", {
          header: "Promotion",
          cell: (cell) => (
            <div className="flex flex-col gap-0.5">
              <span className="font-medium text-ink-strong">
                {cell.getValue()}
              </span>
              <span className="text-xs text-ink-muted">
                {cell.row.original.source === "assistant"
                  ? "Created via assistant"
                  : "Created in admin"}{" "}
                · {cell.row.original.createdBy}
              </span>
            </div>
          ),
        }),
        helper.accessor((row) => TYPE_LABEL[row.type], {
          id: "type",
          header: "Type",
        }),
        helper.accessor((row) => offerOf(row), {
          id: "offer",
          header: "Offer",
          meta: { mono: true, emphasis: "strong" },
        }),
        helper.accessor((row) => row.dishIds.map(dishName).join(", "), {
          id: "dishes",
          header: "Dishes",
        }),
        helper.accessor("startDate", {
          header: "When",
          cell: (cell) => {
            const row = cell.row.original;
            return (
              <div className="flex flex-col gap-0.5 text-sm">
                <span>
                  {formatDate(row.startDate)} – {formatDate(row.endDate)}
                </span>
                <span className="text-ink-secondary">
                  {daysOf(row.days)}, {row.startTime}–{row.endTime}
                </span>
              </div>
            );
          },
        }),
        helper.accessor((row) => row.outletIds.map(outletName).join(", "), {
          id: "outlets",
          header: "Outlets",
        }),
        helper.accessor((row) => row.status, {
          id: "status",
          header: "Status",
          cell: (cell) => {
            const meta = STATUS[cell.getValue() as Promotion["status"]];
            return <StatusBadge tone={meta.tone}>{meta.label}</StatusBadge>;
          },
        }),
        helper.display({
          id: "actions",
          header: () => <span className="sr-only">Actions</span>,
          cell: (cell) => {
            const row = cell.row.original;
            // None, one or two buttons by status: left-aligned, so each
            // row's buttons start at the same edge.
            return (
              <div data-align="start" className="flex gap-2">
                {(row.status === "active" || row.status === "paused") && (
                  <RowAction
                    kind={row.status === "active" ? "pause" : "resume"}
                    onClick={() =>
                      toast.success(
                        row.status === "active"
                          ? `${row.name} paused`
                          : `${row.name} resumed`,
                      )
                    }
                  />
                )}
                {row.status !== "ended" && (
                  <RowAction kind="edit" aria-label={`Edit ${row.name}`} onClick={() => setEditing(row)} />
                )}
              </div>
            );
          },
        }),
      ]),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [dishesQuery.data, outletsQuery.data],
  );

  const needle = search.trim().toLowerCase();
  const rows = (promotionsQuery.data ?? []).filter(
    (promotion) =>
      (status === "all" || promotion.status === status) &&
      (scope === null || promotion.outletIds.includes(scope)) &&
      (needle === "" || promotion.name.toLowerCase().includes(needle)),
  );

  const queries = [promotionsQuery, dishesQuery, outletsQuery];

  return (
    <section>
      <PageHeader
        title="Promotions"
        actions={
          <Button onClick={() => setEditing("new")}>
            <PlusIcon size={18} /> New promotion
          </Button>
        }
      />
      <FilterBar>
        <Tabs value={status} onValueChange={(next) => setStatus(String(next))}>
          <TabsList aria-label="Status">
            <TabsTab value="all">All</TabsTab>
            <TabsTab value="active">Active</TabsTab>
            <TabsTab value="scheduled">Scheduled</TabsTab>
            <TabsTab value="paused">Paused</TabsTab>
            <TabsTab value="ended">Ended</TabsTab>
          </TabsList>
        </Tabs>
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search promotions"
        />
      </FilterBar>
      {queries.some((q) => q.isPending) ? (
        <LoadingRows label="Loading promotions…" />
      ) : queries.some((q) => q.isError) ? (
        <ErrorState
          title="Could not load promotions."
          onRetry={() => queries.forEach((q) => void q.refetch())}
        />
      ) : rows.length === 0 ? (
        <EmptyState
          title="No promotions found"
          description="Try another status or outlet, or create a promotion."
        />
      ) : (
        <DataTable
          rows={rows}
          columns={columns}
          noun={["promotion", "promotions"]}
        />
      )}
      {editing !== null && dishesQuery.data && outletsQuery.data && (
        <PromotionForm
          promotion={editing === "new" ? null : editing}
          dishes={dishesQuery.data}
          outlets={outletsQuery.data}
          onClose={() => setEditing(null)}
        />
      )}
    </section>
  );
}
