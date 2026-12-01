import { useDeferredValue, useState } from "react";
import {
  PlusIcon,
  UploadIcon,
} from "lucide-react";
import type { Route } from "./+types/ingredients";

import { ConfirmDialog } from "~/components/confirm-dialog";
import { parseCsv } from "~/lib/csv-parse";
import { mockDelay, usePending } from "~/lib/pending";
import { FilterBar, SearchInput } from "~/components/filter-bar";
import { TablePagination } from "~/components/pagination";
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
import { Input, InputGroup, InputPrefix, InputSuffix } from "~/components/ui/input";
import { Select } from "~/components/ui/select";
import { Switch } from "~/components/ui/switch";
import { toast } from "~/components/ui/toast";
import {
  formatCount,
  formatList,
  formatMoney,
  formatNumber,
} from "~/lib/format";
import {
  useAllStockItems,
  useDishes,
  useMe,
  useStockItems,
} from "~/mock/queries";
import type { StockItem, StockItemKind, StockUnit } from "~/mock/types";

export const meta: Route.MetaFunction = () => [
  { title: "Stock items · PRB HQ Admin" },
];

const KINDS: StockItemKind[] = ["ingredient", "packaging", "supply", "smallware"];
const UNITS: StockUnit[] = ["kg", "pcs", "portions"];

const KIND_LABEL: Record<StockItemKind, string> = {
  ingredient: "Ingredient",
  packaging: "Packaging",
  supply: "Supply",
  smallware: "Smallware",
};

const UNIT_LABEL: Record<StockUnit, string> = {
  kg: "Kilograms (kg)",
  pcs: "Pieces (pcs)",
  portions: "Portions",
};

const KIND_OPTIONS = KINDS.map((k) => ({ value: k, label: KIND_LABEL[k] }));
const UNIT_OPTIONS = UNITS.map((u) => ({ value: u, label: UNIT_LABEL[u] }));

const ALL = "all";
const FILTER_OPTIONS = [
  { value: ALL, label: "All kinds" },
  ...KIND_OPTIONS,
];

type Draft = {
  name: string;
  kind: StockItemKind;
  unit: StockUnit;
  lowThreshold: string;
  manualUnitCost: string;
  inHouse: boolean;
};

/** The API pads decimals; the form shows them the short way. */
function trimZeros(value: string) {
  return value.includes(".")
    ? value.replace(/0+$/, "").replace(/\.$/, "")
    : value;
}

function toDraft(item: StockItem | null): Draft {
  return {
    name: item?.name ?? "",
    kind: item?.kind ?? "ingredient",
    unit: item?.unit ?? "kg",
    lowThreshold: item === null ? "" : trimZeros(item.lowThreshold),
    manualUnitCost:
      item?.manualUnitCost == null ? "" : trimZeros(item.manualUnitCost),
    inHouse: item?.inHouse ?? false,
  };
}

function decimalError(value: string, places: number, noun: string) {
  const raw = value.trim();
  if (raw === "") return null;
  return new RegExp(`^\\d+(\\.\\d{1,${places}})?$`).test(raw)
    ? null
    : `Enter ${noun} of 0 or more, with up to ${places} decimals.`;
}

function validate(draft: Draft) {
  return {
    name: draft.name.trim() === "" ? "Enter a name." : null,
    lowThreshold: decimalError(draft.lowThreshold, 3, "a quantity"),
    manualUnitCost: decimalError(draft.manualUnitCost, 4, "a cost"),
  };
}

const COST_SOURCE: Record<StockItem["costSource"], string> = {
  quote: "from the supplier quote",
  manual: "set by hand",
  none: "no cost yet",
};

/** Shown when editing: what the item costs now and which dishes use it. */
function UsageSummary({ item }: { item: StockItem }) {
  const dishes = useDishes();
  if (dishes.isPending)
    return (
      <p className="text-sm text-ink-muted">Loading where it is used…</p>
    );
  if (dishes.isError)
    return (
      <p className="text-sm text-ink-muted">
        Could not load where it is used.
      </p>
    );
  const used = dishes.data.filter((dish) =>
    dish.recipe.some((line) => line.stockItemId === item.id),
  );
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 rounded-md bg-fill-hover p-3 text-sm">
      <dt className="text-ink-muted">Cost in use</dt>
      <dd className="text-ink">
        {item.costSource === "none"
          ? "No cost yet"
          : `${formatMoney(item.unitCost, { precise: true })} / ${item.unit}, ${COST_SOURCE[item.costSource]}`}
      </dd>
      <dt className="text-ink-muted">Used in</dt>
      <dd className="text-ink">
        {used.length === 0 ? "No dishes" : formatList(used.map((d) => d.name))}
      </dd>
    </dl>
  );
}

function StockItemForm({
  item,
  onClose,
}: {
  item: StockItem | null;
  onClose: () => void;
}) {
  const [draft, setDraft] = useState(() => toDraft(item));
  const [submitted, setSubmitted] = useState(false);
  const [pending, run] = usePending();
  const dishesQuery = useDishes();
  const errors = validate(draft);
  const errorFor = (key: keyof typeof errors) =>
    submitted ? errors[key] : null;

  const update = (patch: Partial<Draft>) =>
    setDraft((prev) => ({ ...prev, ...patch }));

  function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setSubmitted(true);
    if (Object.values(errors).some((e) => e !== null)) return;
    run(() => {
      // Changing the cost of an item moves the plate cost of every dish on it.
      const review =
        item === null ||
        draft.manualUnitCost.trim() ===
          (item.manualUnitCost == null ? "" : trimZeros(item.manualUnitCost))
          ? []
          : (dishesQuery.data ?? []).filter((dish) =>
              dish.recipe.some((line) => line.stockItemId === item.id),
            );
      if (review.length > 0)
        toast.warning(`Check the recipes that use ${draft.name}`, {
          description: formatList(review.map((dish) => dish.name)),
        });
      else
        toast.success(
          item === null ? `${draft.name} added` : `${draft.name} saved`,
        );
      onClose();
    });
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="w-[520px]">
        <form onSubmit={onSubmit} noValidate>
          <DialogHeader>
            <DialogTitle>
              {item === null ? "New stock item" : "Edit stock item"}
            </DialogTitle>
            <DialogDescription>
              Outlets count, order and cost stock in this unit. Names are
              unique, archived items included.
            </DialogDescription>
          </DialogHeader>
          <DialogBody className="gap-4">
            <Field label="Name" error={errorFor("name")}>
              {({ id, describedBy, invalid }) => (
                <Input
                  placeholder="e.g. Jasmine rice"
                  id={id}
                  value={draft.name}
                  onChange={(e) => update({ name: e.target.value })}
                  aria-invalid={invalid || undefined}
                  aria-describedby={describedBy}
                />
              )}
            </Field>
            <div className="grid grid-cols-2 gap-4">
              <Field
                label="Kind"
                hint={item === null ? null : "The kind cannot change after create."}
              >
                {({ id, describedBy }) =>
                  item === null ? (
                    <Select
                      id={id}
                      describedBy={describedBy}
                      value={draft.kind}
                      onChange={(next) => update({ kind: next as StockItemKind })}
                      options={KIND_OPTIONS}
                    />
                  ) : (
                    <Input id={id} value={KIND_LABEL[draft.kind]} disabled />
                  )
                }
              </Field>
              <Field
                label="Unit"
                hint={
                  item?.unitLocked
                    ? "Locked: this item has stock movements."
                    : item === null
                      ? null
                      : "Changing it flags the recipes that use it."
                }
              >
                {({ id, describedBy }) =>
                  item?.unitLocked ? (
                    <Input id={id} value={UNIT_LABEL[draft.unit]} disabled />
                  ) : (
                    <Select
                      id={id}
                      describedBy={describedBy}
                      value={draft.unit}
                      onChange={(next) => update({ unit: next as StockUnit })}
                      options={UNIT_OPTIONS}
                    />
                  )
                }
              </Field>
              <Field
                label="Low stock alert"
                hint="Blank = 0."
                error={errorFor("lowThreshold")}
              >
                {({ id, describedBy, invalid }) => (
                  <InputGroup>
                    <Input
                      id={id}
                      inputMode="decimal"
                      value={draft.lowThreshold}
                      placeholder="0"
                      onChange={(e) => update({ lowThreshold: e.target.value })}
                      aria-invalid={invalid || undefined}
                      aria-describedby={describedBy}
                    />
                    <InputSuffix>{draft.unit}</InputSuffix>
                  </InputGroup>
                )}
              </Field>
              <Field
                label="Manual unit cost"
                hint="Blank = use the supplier quote."
                error={errorFor("manualUnitCost")}
              >
                {({ id, describedBy, invalid }) => (
                  <InputGroup>
                    <InputPrefix>RM</InputPrefix>
                    <Input
                      placeholder="e.g. 3.50"
                      id={id}
                      inputMode="decimal"
                      value={draft.manualUnitCost}
                      onChange={(e) => update({ manualUnitCost: e.target.value })}
                      aria-invalid={invalid || undefined}
                      aria-describedby={describedBy}
                    />
                  </InputGroup>
                )}
              </Field>
            </div>
            {draft.kind !== "packaging" && (
              <label className="flex items-center gap-2 text-sm text-ink">
                <Switch
                  checked={draft.inHouse}
                  onCheckedChange={(next) => update({ inHouse: next })}
                />{" "}
                Made in-house (a prep item, not bought)
              </label>
            )}
            {item !== null && <UsageSummary item={item} />}
          </DialogBody>
          <DialogFooter>
            <Button type="button" variant="plain" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? "Saving…" : item === null ? "Create" : "Save"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

const TEMPLATE_COLUMNS = [
  "name",
  "unit",
  "low_threshold",
  "manual_unit_cost",
  "in_house",
];

function downloadTemplate() {
  const csv = [
    TEMPLATE_COLUMNS.join(","),
    ["Basmati Rice", "kg", "5", "", "false"].join(","),
  ].join("\n");
  const url = URL.createObjectURL(
    new Blob([csv], { type: "text/csv;charset=utf-8" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = "stock-items-template.csv";
  a.click();
  URL.revokeObjectURL(url);
}

const MAX_IMPORT_ROWS = 500;

type ImportRow = {
  name: string;
  unit: string;
  low_threshold?: string;
  manual_unit_cost?: string;
  in_house?: boolean;
};

type RowProblem = { row: number; field: string; reason: string };

function parseBool(value: string) {
  const raw = value.trim().toLowerCase();
  if (raw !== "") return ["true", "yes", "y", "1"].includes(raw);
  return undefined;
}

function readImportFile(text: string): {
  rows: ImportRow[] | null;
  error: string | null;
} {
  const [header, ...body] = parseCsv(text);
  if (header === undefined)
    return { rows: null, error: "The file is empty." };

  const columns = header.map((cell) => cell.trim().toLowerCase());
  const required = ["name", "unit"].filter((name) => !columns.includes(name));
  if (required.length > 0)
    return {
      rows: null,
      error: `The first line must name the columns. Missing: ${required.join(", ")}.`,
    };
  if (body.length === 0)
    return { rows: null, error: "The file has a header but no rows." };
  if (body.length > MAX_IMPORT_ROWS)
    return {
      rows: null,
      error: `The file has ${body.length} rows. Import at most ${MAX_IMPORT_ROWS} at a time.`,
    };

  const cell = (cells: string[], name: string) =>
    cells[columns.indexOf(name)]?.trim() ?? "";

  return {
    rows: body.map((cells) => {
      const low = cell(cells, "low_threshold");
      const cost = cell(cells, "manual_unit_cost");
      const inHouse = parseBool(cell(cells, "in_house"));
      return {
        name: cell(cells, "name"),
        unit: cell(cells, "unit"),
        ...(low !== "" && { low_threshold: low }),
        ...(cost !== "" && { manual_unit_cost: cost }),
        ...(inHouse !== undefined && { in_house: inHouse }),
      };
    }),
    error: null,
  };
}

type DryRun = {
  errors: RowProblem[];
  created: number;
  updated: number;
  unchanged: number;
};

/** Stands in for the server's dry run: the same checks, against the fixtures. */
function dryRun(rows: ImportRow[], existing: StockItem[]): DryRun {
  const errors: RowProblem[] = [];
  const seen = new Map<string, number>();
  let created = 0;
  let updated = 0;

  rows.forEach((row, index) => {
    const name = row.name.trim();
    if (name === "") {
      errors.push({ row: index + 1, field: "name", reason: "Enter a name." });
    } else if (name.length > 80) {
      errors.push({
        row: index + 1,
        field: "name",
        reason: "At most 80 characters.",
      });
    }
    const earlier = seen.get(name.toLowerCase());
    if (earlier !== undefined)
      errors.push({
        row: index + 1,
        field: "name",
        reason: `The same name is on line ${earlier + 2}.`,
      });
    seen.set(name.toLowerCase(), index);

    if (!UNITS.includes(row.unit.trim() as StockUnit))
      errors.push({
        row: index + 1,
        field: "unit",
        reason: `Use ${UNITS.join(", ")}.`,
      });

    const low = decimalError(row.low_threshold ?? "", 3, "a quantity");
    if (low !== null)
      errors.push({ row: index + 1, field: "low_threshold", reason: low });

    const cost = decimalError(row.manual_unit_cost ?? "", 4, "a cost");
    if (cost !== null)
      errors.push({ row: index + 1, field: "manual_unit_cost", reason: cost });

    const match = existing.find(
      (item) => item.name.toLowerCase() === name.toLowerCase(),
    );
    if (match === undefined) created += 1;
    else if (
      match.unit !== row.unit.trim() ||
      match.lowThreshold !== (row.low_threshold ?? match.lowThreshold)
    )
      updated += 1;
  });

  return {
    errors,
    created,
    updated,
    unchanged: rows.length - created - updated,
  };
}

function countsLine(result: DryRun) {
  return `${result.created} new, ${result.updated} changed, ${result.unchanged} unchanged.`;
}

function ImportDialog({ onClose }: { onClose: () => void }) {
  const itemsQuery = useAllStockItems();
  const [fileName, setFileName] = useState<string | null>(null);
  const [rows, setRows] = useState<ImportRow[] | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [checked, setChecked] = useState<DryRun | null>(null);
  const [checking, setChecking] = useState(false);
  const [importing, runImport] = usePending();

  const ready = rows !== null && checked !== null && checked.errors.length === 0;

  async function onFile(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (file === undefined) return;
    setFileName(file.name);
    setChecked(null);
    const result = readImportFile(await file.text());
    setRows(result.rows);
    setFileError(result.error);
    if (result.rows === null) return;
    setChecking(true);
    await mockDelay();
    setChecking(false);
    setChecked(dryRun(result.rows, itemsQuery.data ?? []));
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="w-[600px]">
        <DialogHeader>
          <DialogTitle>Import stock items</DialogTitle>
          <DialogDescription>
            A CSV with the columns name, unit, low_threshold, manual_unit_cost
            and in_house. Existing names are updated; blank cells keep the
            current value. Up to 500 rows.
          </DialogDescription>
        </DialogHeader>
        <DialogBody className="gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex cursor-pointer items-center rounded-md border border-line-control px-3 py-1.5 text-sm font-medium text-ink hover:bg-fill-hover focus-within:focus-ring">
              <input
                type="file"
                accept=".csv,text/csv"
                className="sr-only"
                onChange={(event) => void onFile(event)}
              />
              {fileName === null ? "Choose a CSV file" : "Choose another file"}
            </label>
            {fileName !== null && (
              <span className="text-sm text-ink-secondary">{fileName}</span>
            )}
            <Button
              type="button"
              variant="ghost"
              size="compact"
              className="ml-auto gap-1.5"
              onClick={downloadTemplate}
            >
              <UploadIcon size={16} /> Template
            </Button>
          </div>
          {fileError !== null && (
            <p role="alert" className="text-sm font-medium text-error-text">
              {fileError}
            </p>
          )}
          {checking && (
            <p className="text-sm text-ink-muted">
              Checking {rows?.length ?? 0} rows…
            </p>
          )}
          {checked !== null && checked.errors.length === 0 && (
            <p className="text-sm text-ink">
              {rows?.length ?? 0} rows are ready. {countsLine(checked)}
            </p>
          )}
          {checked !== null && checked.errors.length > 0 && (
            <div className="flex flex-col gap-2">
              <p role="alert" className="text-sm font-medium text-error-text">
                Fix these rows and choose the file again. Nothing was imported.
              </p>
              <div className="max-h-64 overflow-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Line</TableHead>
                      <TableHead>Column</TableHead>
                      <TableHead>Problem</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {checked.errors.map((problem, index) => (
                      <TableRow key={index}>
                        <TableCell>{problem.row + 1}</TableCell>
                        <TableCell>{problem.field || "—"}</TableCell>
                        <TableCell>{problem.reason}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </div>
          )}
        </DialogBody>
        <DialogFooter>
          <Button type="button" variant="plain" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="button"
            disabled={!ready || importing}
            onClick={() => {
              if (checked === null) return;
              runImport(() => {
                toast.success("Stock items imported", {
                  description: countsLine(checked),
                });
                onClose();
              });
            }}
          >
            {importing
              ? "Importing…"
              : rows === null
                ? "Import"
                : `Import ${rows.length} rows`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function StockItemTable({
  rows,
  canEdit,
  onEdit,
  onArchive,
  onRestore,
}: {
  rows: StockItem[];
  canEdit: boolean;
  onEdit: (item: StockItem) => void;
  onArchive: (item: StockItem) => void;
  onRestore: (item: StockItem) => void;
}) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          {/* Name and the unit everything is counted in; what it costs, when it
              runs low, what uses it; the kind last. */}
          <TableHead>Name</TableHead>
          <TableHead>Unit</TableHead>
          <TableHead align="right">Unit cost</TableHead>
          <TableHead align="right">Low stock alert</TableHead>
          <TableHead align="right">Used in</TableHead>
          <TableHead>Kind</TableHead>
          {canEdit && (
            <TableHead align="right">
              <span className="sr-only">Actions</span>
            </TableHead>
          )}
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((row) => (
          <TableRow
            key={row.id}
            className={row.archived ? "text-ink-muted" : undefined}
          >
            <TableCell>
              <div className="flex items-center gap-2">
                <span className="font-medium text-ink-strong">{row.name}</span>
                {row.inHouse && <StatusBadge tone="info">In-house</StatusBadge>}
                {row.archived && (
                  <StatusBadge tone="neutral">Archived</StatusBadge>
                )}
              </div>
            </TableCell>
            <TableCell mono emphasis="quiet">{row.unit}</TableCell>
            <TableCell align="right" mono emphasis="strong">
              {row.costSource === "none" ? (
                <span className="text-ink-muted">No cost yet</span>
              ) : (
                <span className="inline-flex flex-col items-end">
                  <span>
                    {formatMoney(row.unitCost, { precise: true })} / {row.unit}
                  </span>
                  <span className="font-sans text-xs text-ink-muted">
                    {row.costSource === "manual"
                      ? "Set by hand"
                      : "Supplier quote"}
                  </span>
                </span>
              )}
            </TableCell>
            <TableCell align="right" mono>
              {formatNumber(row.lowThreshold)}
            </TableCell>
            <TableCell align="right">
              {formatCount(row.usedIn, ["dish", "dishes"])}
            </TableCell>
            <TableCell emphasis="quiet">{KIND_LABEL[row.kind]}</TableCell>
            {canEdit && (
              <TableCell align="right">
                <div className="flex justify-end gap-2">
                  <RowAction kind="edit" aria-label={`Edit ${row.name}`} onClick={() => onEdit(row)} />
                  {row.archived ? (
                    <RowAction kind="restore" aria-label={`Restore ${row.name}`} onClick={() => onRestore(row)} />
                  ) : (
                    <RowAction kind="archive" aria-label={`Archive ${row.name}`} onClick={() => onArchive(row)} />
                  )}
                </div>
              </TableCell>
            )}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

type DialogState =
  | { kind: "form"; item: StockItem | null }
  | { kind: "import" }
  | { kind: "archive"; item: StockItem };

const INITIAL = {
  kind: null as StockItemKind | null,
  search: "",
  archived: false,
  page: 1,
};

export default function Ingredients() {
  const [filters, setFilters] = useState(INITIAL);
  const search = useDeferredValue(filters.search);
  const query = useStockItems({ ...filters, search });
  const me = useMe();
  const canEdit = me.data?.permissions.includes("edit_stock_catalog") ?? false;
  const [dialog, setDialog] = useState<DialogState | null>(null);

  const filtered = filters.kind !== null || filters.search.trim() !== "";
  const patch = (next: Partial<typeof INITIAL>) =>
    setFilters((prev) => ({ ...prev, ...next, page: 1 }));

  return (
    <section>
      <PageHeader
        title="Stock items"
        description="Master list of what outlets count, order and cost."
        actions={
          canEdit && (
            <div className="flex gap-2">
              <Button
                variant="plain"
                className="gap-1.5"
                onClick={() => setDialog({ kind: "import" })}
              >
                <UploadIcon size={18} /> Import CSV
              </Button>
              <Button
                className="gap-1.5"
                onClick={() => setDialog({ kind: "form", item: null })}
              >
                <PlusIcon size={18} /> New stock item
              </Button>
            </div>
          )
        }
      />
      <FilterBar>
        <SearchInput
          value={filters.search}
          onChange={(next) => patch({ search: next })}
          placeholder="Search stock items"
        />
        <Select
          label="Kind"
          className="w-44"
          value={filters.kind ?? ALL}
          onChange={(next) =>
            patch({ kind: next === ALL ? null : (next as StockItemKind) })
          }
          options={FILTER_OPTIONS}
        />
        <label className="flex items-center gap-2 text-sm text-ink">
          <Switch
            checked={filters.archived}
            onCheckedChange={(next) => patch({ archived: next })}
          />{" "}
          Archived only
        </label>
      </FilterBar>
      {query.isPending ? (
        <LoadingRows label="Loading stock items…" />
      ) : query.isError ? (
        <ErrorState
          title="Could not load stock items."
          onRetry={() => void query.refetch()}
        />
      ) : query.data.rows.length === 0 && filters.page > 1 ? (
        <EmptyState
          title="No stock items on this page"
          description="The rows that were here no longer match."
          action={
            <Button
              variant="plain"
              size="compact"
              onClick={() => setFilters((prev) => ({ ...prev, page: 1 }))}
            >
              Go to the first page
            </Button>
          }
        />
      ) : query.data.rows.length === 0 ? (
        <EmptyState
          title={
            filters.archived ? "No archived stock items" : "No stock items found"
          }
          description={
            filtered
              ? "Try another search or kind."
              : canEdit && !filters.archived
                ? "Add one with “New stock item”, or import a CSV."
                : null
          }
        />
      ) : (
        <div>
          <StockItemTable
            rows={query.data.rows}
            canEdit={canEdit}
            onEdit={(item) => setDialog({ kind: "form", item })}
            onArchive={(item) => setDialog({ kind: "archive", item })}
            onRestore={(item) => toast.success(`${item.name} restored`)}
          />
          <TablePagination
            rowCount={query.data.total}
            noun={["stock item", "stock items"]}
            pageIndex={filters.page - 1}
            pageCount={query.data.pageCount}
            canPrevious={filters.page > 1}
            canNext={filters.page < query.data.pageCount}
            onPrevious={() =>
              setFilters((prev) => ({ ...prev, page: prev.page - 1 }))
            }
            onNext={() =>
              setFilters((prev) => ({ ...prev, page: prev.page + 1 }))
            }
          />
        </div>
      )}
      {dialog?.kind === "form" && (
        <StockItemForm item={dialog.item} onClose={() => setDialog(null)} />
      )}
      {dialog?.kind === "import" && (
        <ImportDialog onClose={() => setDialog(null)} />
      )}
      {dialog?.kind === "archive" && (
        <ConfirmDialog
          title={`Archive ${dialog.item.name}?`}
          description="Outlets can no longer pick it. You can restore it from “Archived only”."
          confirmLabel="Archive"
          destructive
          onConfirm={() => {
            toast.success(`${dialog.item.name} archived`);
            setDialog(null);
          }}
          onClose={() => setDialog(null)}
        />
      )}
    </section>
  );
}
