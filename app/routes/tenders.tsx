import { useState } from "react";
import {
  PlusIcon,
} from "lucide-react";
import type { Route } from "./+types/tenders";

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
import { SetupSegmented } from "~/components/setup";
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
import { Switch } from "~/components/ui/switch";
import { toast } from "~/components/ui/toast";
import { usePending } from "~/lib/pending";
import { useTenderMethods } from "~/mock/queries";
import type { Tender, TenderMethod } from "~/mock/types";

export const meta: Route.MetaFunction = () => [
  { title: "Tenders · PRB HQ Admin" },
];

const KIND_LABEL: Record<Tender, string> = {
  cash: "Cash",
  card: "Card",
  qr: "QR",
  ewallet: "E-wallet",
};

const KIND_OPTIONS = (Object.keys(KIND_LABEL) as Tender[]).map((value) => ({
  value,
  label: KIND_LABEL[value],
}));

type Draft = {
  name: string;
  kind: Tender;
  countedAtClose: boolean;
  opensDrawer: boolean;
  rounds: boolean;
  placement: "front" | "more";
  referenceRequired: boolean;
  sort: string;
};

function toDraft(method: TenderMethod | null): Draft {
  return {
    name: method?.name ?? "",
    kind: method?.kind ?? "card",
    countedAtClose: method?.countedAtClose ?? false,
    opensDrawer: method?.opensDrawer ?? false,
    rounds: method?.rounds ?? false,
    placement: method?.placement ?? "front",
    referenceRequired: method?.referenceRequired ?? false,
    sort: method === null ? "" : String(method.sort),
  };
}

function validate(draft: Draft, takenNames: string[]) {
  const name = draft.name.trim();
  return {
    name:
      name === ""
        ? "Enter a name. It is what the cashier taps."
        : takenNames.some((t) => t.toLowerCase() === name.toLowerCase())
          ? "Another tender already has this name."
          : null,
    sort:
      draft.sort.trim() === "" || /^\d+$/.test(draft.sort.trim())
        ? null
        : "Enter a whole number, 0 or more.",
  };
}

function TenderForm({
  method,
  takenNames,
  onClose,
}: {
  method: TenderMethod | null;
  takenNames: string[];
  onClose: () => void;
}) {
  const [draft, setDraft] = useState(() => toDraft(method));
  const [submitted, setSubmitted] = useState(false);
  const [pending, run] = usePending();
  const errors = validate(draft, takenNames);
  const errorFor = (key: keyof typeof errors) =>
    submitted ? errors[key] : null;
  const update = (patch: Partial<Draft>) =>
    setDraft((prev) => ({ ...prev, ...patch }));

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="w-[520px]">
        <form
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            setSubmitted(true);
            if (Object.values(errors).some((e) => e !== null)) return;
            run(() => {
              toast.success(
                method === null
                  ? `${draft.name.trim()} added`
                  : `${draft.name.trim()} saved`,
              );
              onClose();
            });
          }}
        >
          <DialogHeader>
            <DialogTitle>
              {method === null ? "New tender" : "Edit tender"}
            </DialogTitle>
            <DialogDescription>
              The tills show this list at payment, lowest sort number first.
            </DialogDescription>
          </DialogHeader>
          <DialogBody className="gap-4">
            <div className="grid grid-cols-[1fr_10rem] gap-4">
              <Field label="Name" error={errorFor("name")}>
                {({ id, describedBy, invalid }) => (
                  <Input
                    placeholder="e.g. DuitNow QR"
                    id={id}
                    value={draft.name}
                    aria-invalid={invalid || undefined}
                    aria-describedby={describedBy}
                    onChange={(e) => update({ name: e.target.value })}
                  />
                )}
              </Field>
              <Field label="Sort" hint="Blank = 0." error={errorFor("sort")}>
                {({ id, describedBy, invalid }) => (
                  <Input
                    placeholder="e.g. 10"
                    id={id}
                    inputMode="numeric"
                    value={draft.sort}
                    aria-invalid={invalid || undefined}
                    aria-describedby={describedBy}
                    onChange={(e) => update({ sort: e.target.value })}
                  />
                )}
              </Field>
            </div>
            <Field
              label="Kind"
              hint="How the till treats it. Only cash is counted in the drawer."
            >
              {({ id, describedBy }) => (
                <Select
                  id={id}
                  describedBy={describedBy}
                  className="w-48"
                  value={draft.kind}
                  options={KIND_OPTIONS}
                  onChange={(next) => update({ kind: next as Tender })}
                />
              )}
            </Field>
            {/* PRD NR-51: where the till shows it, and whether the cashier
                must type the terminal's reference (T-051). */}
            <div className="flex flex-col gap-1.5">
              <span className="text-sm font-semibold text-ink">
                Shown on the payment screen
              </span>
              <SetupSegmented
                label="Shown on the payment screen"
                value={draft.placement}
                options={[
                  { value: "front", label: "Up front" },
                  { value: "more", label: "Under More" },
                ]}
                onChange={(next) => update({ placement: next })}
              />
              <p className="text-xs text-ink-muted">
                Keep the ones paid most often up front; the rest wait under
                More.
              </p>
            </div>
            <label className="flex items-center gap-2 text-sm text-ink">
              <Checkbox
                checked={draft.referenceRequired}
                onCheckedChange={(next) => update({ referenceRequired: next })}
              />{" "}
              Needs a reference (the terminal&rsquo;s approval or transaction
              number)
            </label>
            <label className="flex items-center gap-2 text-sm text-ink">
              <Checkbox
                checked={draft.countedAtClose}
                onCheckedChange={(next) => update({ countedAtClose: next })}
              />{" "}
              Counted at the register close
            </label>
            <label className="flex items-center gap-2 text-sm text-ink">
              <Checkbox
                checked={draft.opensDrawer}
                onCheckedChange={(next) => update({ opensDrawer: next })}
              />{" "}
              Opens the cash drawer
            </label>
            <label className="flex items-center gap-2 text-sm text-ink">
              <Checkbox
                checked={draft.rounds}
                onCheckedChange={(next) => update({ rounds: next })}
              />{" "}
              Rounds the total to the nearest 5 sen
            </label>
          </DialogBody>
          <DialogFooter>
            <Button type="button" variant="plain" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? "Saving…" : method === null ? "Create" : "Save"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

type DialogState =
  | { kind: "form"; method: TenderMethod | null }
  | { kind: "archive"; method: TenderMethod };

function TendersScreen() {
  const query = useTenderMethods();
  const [showArchived, setShowArchived] = useState(false);
  const [dialog, setDialog] = useState<DialogState | null>(null);

  const all = query.data ?? [];
  const rows = all
    .filter((t) => showArchived || !t.archived)
    .sort((a, b) => a.sort - b.sort);
  const archivedCount = all.filter((t) => t.archived).length;

  return (
    <section>
      <PageHeader
        title="Tenders"
        description="Ways a table can pay, as the tills list them."
        actions={
          <Button
            className="gap-1.5"
            onClick={() => setDialog({ kind: "form", method: null })}
          >
            <PlusIcon size={18} /> New tender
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
        <LoadingRows label="Loading tenders…" />
      ) : query.isError ? (
        <ErrorState
          title="Could not load tenders."
          onRetry={() => void query.refetch()}
        />
      ) : rows.length === 0 ? (
        <EmptyState
          title="No tenders yet"
          description="Add at least one before the tills can take payment."
        />
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Tender</TableHead>
              <TableHead>Kind</TableHead>
              <TableHead>Shown</TableHead>
              <TableHead>Reference</TableHead>
              <TableHead>At the close</TableHead>
              <TableHead>Status</TableHead>
              <TableHead align="right">Sort</TableHead>
              <TableHead align="right">
                <span className="sr-only">Actions</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((method) => (
              <TableRow
                key={method.id}
                className={method.archived ? "text-ink-muted" : undefined}
              >
                <TableCell className="font-medium text-ink-strong">
                  {method.name}
                </TableCell>
                <TableCell emphasis="quiet">{KIND_LABEL[method.kind]}</TableCell>
                <TableCell>
                  {method.placement === "front" ? "Up front" : "Under More"}
                </TableCell>
                <TableCell>
                  {method.referenceRequired ? (
                    "Required"
                  ) : (
                    <span className="text-ink-muted">—</span>
                  )}
                </TableCell>
                <TableCell>
                  <div className="flex flex-wrap gap-1">
                    {method.countedAtClose && (
                      <StatusBadge tone="info">Counted</StatusBadge>
                    )}
                    {method.opensDrawer && (
                      <StatusBadge tone="neutral">Opens drawer</StatusBadge>
                    )}
                    {method.rounds && (
                      <StatusBadge tone="neutral">Rounds</StatusBadge>
                    )}
                    {!method.countedAtClose &&
                      !method.opensDrawer &&
                      !method.rounds && (
                        <span className="text-ink-muted">—</span>
                      )}
                  </div>
                </TableCell>
                <TableCell>
                  {method.archived ? (
                    <StatusBadge tone="neutral">Archived</StatusBadge>
                  ) : (
                    <StatusBadge tone="success">On the tills</StatusBadge>
                  )}
                </TableCell>
                <TableCell align="right" mono emphasis="quiet">
                  {method.sort}
                </TableCell>
                <TableCell align="right">
                  {!method.archived && (
                    <div className="flex justify-end gap-2">
                      <RowAction
                        kind="edit" aria-label={`Edit ${method.name}`}
                        onClick={() => setDialog({ kind: "form", method })}
                      />
                      <RowAction
                        kind="archive" aria-label={`Archive ${method.name}`}
                        disabled={method.kind === "cash"}
                        onClick={() => setDialog({ kind: "archive", method })}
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
        <TenderForm
          method={dialog.method}
          takenNames={all
            .filter((t) => !t.archived && t.id !== dialog.method?.id)
            .map((t) => t.name)}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog?.kind === "archive" && (
        <ConfirmDialog
          title={`Archive ${dialog.method.name}?`}
          description="Cashiers can no longer pick it. Payments already taken with it keep it. This cannot be undone from the console."
          confirmLabel="Archive"
          destructive
          onConfirm={() => {
            toast.success(`${dialog.method.name} archived`);
            setDialog(null);
          }}
          onClose={() => setDialog(null)}
        />
      )}
    </section>
  );
}

export default function Tenders() {
  return (
    <PermissionGate permission="manage_outlets">
      <TendersScreen />
    </PermissionGate>
  );
}
