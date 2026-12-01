import { useState } from "react";
import {
  PlusIcon,
} from "lucide-react";
import type { Route } from "./+types/discounts";

import { ConfirmDialog } from "~/components/confirm-dialog";
import { FilterBar } from "~/components/filter-bar";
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
import { Input } from "~/components/ui/input";
import { Select } from "~/components/ui/select";
import { Switch } from "~/components/ui/switch";
import { toast } from "~/components/ui/toast";
import { usePending } from "~/lib/pending";
import { formatDateTime, formatMoney, parseDecimal } from "~/lib/format";
import { useDiscounts } from "~/mock/queries";
import type { DiscountPreset } from "~/mock/types";

export const meta: Route.MetaFunction = () => [
  { title: "Discounts · PRB HQ Admin" },
];

const KIND_OPTIONS = [
  { value: "percent", label: "Percent off the order" },
  { value: "fixed", label: "Amount off the order (RM)" },
];

function describe(kind: DiscountPreset["kind"], value: string) {
  if (kind === "fixed") return `${formatMoney(value)} off`;
  const n = parseDecimal(value);
  const shown =
    n === null
      ? value
      : new Intl.NumberFormat("en-MY", { maximumFractionDigits: 2 }).format(n);
  return `${shown}% off`;
}

function validateValue(kind: DiscountPreset["kind"], raw: string) {
  const value = raw.trim();
  if (value === "") return "Enter a value.";
  if (!/^\d+(\.\d{1,2})?$/.test(value))
    return "Use a number with at most 2 decimals.";
  const n = Number(value);
  if (n <= 0) return "Must be above 0.";
  if (kind === "percent" && n > 100) return "A percent discount is at most 100.";
  return null;
}

function DiscountForm({
  preset,
  takenNames,
  onClose,
}: {
  preset: DiscountPreset | null;
  takenNames: string[];
  onClose: () => void;
}) {
  const [name, setName] = useState(preset?.name ?? "");
  const [kind, setKind] = useState<DiscountPreset["kind"]>(
    preset?.kind ?? "percent",
  );
  const [value, setValue] = useState(preset?.value ?? "");
  const [submitted, setSubmitted] = useState(false);
  const [pending, run] = usePending();

  const taken = new Set(takenNames.map((n) => n.trim().toLowerCase()));
  const errors = {
    name:
      name.trim() === ""
        ? "Enter a name."
        : taken.has(name.trim().toLowerCase())
          ? "Another discount on the tills has this name."
          : null,
    value: validateValue(kind, value),
  };
  const errorFor = (key: keyof typeof errors) =>
    submitted ? errors[key] : null;

  function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setSubmitted(true);
    if (errors.name !== null || errors.value !== null) return;
    run(() => {
      toast.success(preset === null ? "Discount created" : "Discount saved");
      onClose();
    });
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="w-[460px]">
        <form onSubmit={onSubmit} noValidate>
          <DialogHeader>
            <DialogTitle>
              {preset === null ? "New discount" : "Edit discount"}
            </DialogTitle>
            <DialogDescription>
              {preset === null
                ? "Cashiers pick it from the till to take this off a whole order."
                : "Orders that already have this discount keep the value they were given."}
            </DialogDescription>
          </DialogHeader>
          <DialogBody className="gap-4">
            <Field
              label="Name"
              hint="Shown on the till and the receipt, e.g. Staff 10%."
              error={errorFor("name")}
            >
              {({ id, describedBy, invalid }) => (
                <Input
                  placeholder="e.g. Staff 10%"
                  id={id}
                  value={name}
                  maxLength={80}
                  onChange={(e) => setName(e.target.value)}
                  aria-invalid={invalid || undefined}
                  aria-describedby={describedBy}
                />
              )}
            </Field>
            <Field label="Type">
              {({ id, describedBy, invalid }) => (
                <Select
                  id={id}
                  describedBy={describedBy}
                  invalid={invalid}
                  value={kind}
                  onChange={(next) => setKind(next as DiscountPreset["kind"])}
                  options={KIND_OPTIONS}
                />
              )}
            </Field>
            <Field
              label={kind === "percent" ? "Percent" : "Amount (RM)"}
              hint={
                errors.value === null
                  ? describe(kind, value.trim())
                  : kind === "percent"
                    ? "Above 0, at most 100."
                    : "Above 0, e.g. 5.00."
              }
              error={errorFor("value")}
            >
              {({ id, describedBy, invalid }) => (
                <Input
                  placeholder="e.g. 10"
                  id={id}
                  inputMode="decimal"
                  value={value}
                  onChange={(e) => setValue(e.target.value)}
                  aria-invalid={invalid || undefined}
                  aria-describedby={describedBy}
                  className="w-40"
                />
              )}
            </Field>
          </DialogBody>
          <DialogFooter>
            <Button type="button" variant="plain" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? "Saving…" : preset === null ? "Create" : "Save"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

type DialogState =
  | { kind: "form"; preset: DiscountPreset | null }
  | { kind: "archive"; preset: DiscountPreset };

function DiscountsScreen() {
  const query = useDiscounts();
  const [showArchived, setShowArchived] = useState(false);
  const [dialog, setDialog] = useState<DialogState | null>(null);

  const all = query.data ?? [];
  const rows = all.filter((d) => showArchived || !d.archived);
  const archivedCount = all.filter((d) => d.archived).length;

  return (
    <section>
      <PageHeader
        title="Discounts"
        description="Order-level discounts cashiers apply on the till."
        actions={
          <Button
            className="gap-1.5"
            onClick={() => setDialog({ kind: "form", preset: null })}
          >
            <PlusIcon size={18} /> New discount
          </Button>
        }
      />
      {archivedCount > 0 && (
        <FilterBar>
          <label className="flex items-center gap-2 text-sm text-ink">
            <Switch checked={showArchived} onCheckedChange={setShowArchived} />{" "}
            Show archived ({archivedCount})
          </label>
        </FilterBar>
      )}
      {query.isPending ? (
        <LoadingRows label="Loading discounts…" />
      ) : query.isError ? (
        <ErrorState
          title="Could not load discounts."
          onRetry={() => void query.refetch()}
        />
      ) : rows.length === 0 ? (
        <EmptyState
          title={
            archivedCount > 0 ? "No discounts on the tills" : "No discounts yet"
          }
          description={
            archivedCount > 0
              ? "Every discount is archived. Add a new one for the tills."
              : "Add one, e.g. Staff 10%, and cashiers can pick it on the till."
          }
          action={
            <Button
              variant="plain"
              size="compact"
              onClick={() => setDialog({ kind: "form", preset: null })}
            >
              New discount
            </Button>
          }
        />
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Discount</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Last changed</TableHead>
              <TableHead align="right">
                <span className="sr-only">Actions</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => (
              <TableRow
                key={row.id}
                className={row.archived ? "text-ink-muted" : undefined}
              >
                <TableCell className="font-medium text-ink-strong">
                  {row.name}
                </TableCell>
                <TableCell
                  mono
                  emphasis={row.archived ? undefined : "strong"}
                >
                  {describe(row.kind, row.value)}
                </TableCell>
                <TableCell>
                  {row.archived ? (
                    <StatusBadge tone="neutral">Archived</StatusBadge>
                  ) : (
                    <StatusBadge tone="success">On the tills</StatusBadge>
                  )}
                </TableCell>
                <TableCell time>{formatDateTime(row.updatedAt)}</TableCell>
                <TableCell align="right">
                  {!row.archived && (
                    <div className="flex justify-end gap-2">
                      <RowAction
                        kind="edit" aria-label={`Edit ${row.name}`}
                        onClick={() => setDialog({ kind: "form", preset: row })}
                      />
                      <RowAction
                        kind="archive" aria-label={`Archive ${row.name}`}
                        onClick={() =>
                          setDialog({ kind: "archive", preset: row })
                        }
                      />
                    </div>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
      {dialog?.kind === "form" && (
        <DiscountForm
          preset={dialog.preset}
          takenNames={all
            .filter((d) => !d.archived && d.id !== dialog.preset?.id)
            .map((d) => d.name)}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog?.kind === "archive" && (
        <ConfirmDialog
          title={`Archive ${dialog.preset.name}?`}
          description="Cashiers can no longer pick it. Orders that already have it keep it. This cannot be undone from the console."
          confirmLabel="Archive"
          destructive
          onConfirm={() => {
            const { preset } = dialog;
            setDialog(null);
            toast.success(`${preset.name} archived`);
          }}
          onClose={() => setDialog(null)}
        />
      )}
    </section>
  );
}

export default function Discounts() {
  return (
    <PermissionGate permission="manage_suppliers_promotions">
      <DiscountsScreen />
    </PermissionGate>
  );
}
