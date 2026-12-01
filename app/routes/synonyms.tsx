import { useDeferredValue, useState } from "react";
import { useSearchParams } from "react-router";
import {
  PlusIcon,
  UploadIcon,
} from "lucide-react";
import type { Route } from "./+types/synonyms";

import { FilterBar, SearchInput } from "~/components/filter-bar";
import { parseCsv } from "~/lib/csv-parse";
import { mockDelay, usePending } from "~/lib/pending";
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
import { toast } from "~/components/ui/toast";
import { useAllStockItems, useDishes, useSynonyms } from "~/mock/queries";
import type { Synonym } from "~/mock/types";

export const meta: Route.MetaFunction = () => [
  { title: "Assistant synonyms · PRB HQ Admin" },
];

type TargetType = Synonym["targetType"];

const TYPE: Record<TargetType, { title: string; plural: string; one: string }> =
  {
    stock_item: { title: "Stock item", plural: "Stock items", one: "stock item" },
    menu_item: { title: "Dish", plural: "Dishes", one: "dish" },
  };

const TYPE_OPTIONS = (Object.keys(TYPE) as TargetType[]).map((value) => ({
  value,
  label: TYPE[value].title,
}));

const ALL = "all";

function SynonymForm({
  synonym,
  onClose,
}: {
  synonym: Synonym | null;
  onClose: () => void;
}) {
  const [term, setTerm] = useState(synonym?.term ?? "");
  const [targetType, setTargetType] = useState<TargetType>(
    synonym?.targetType ?? "stock_item",
  );
  const [picked, setPicked] = useState<string[]>(
    synonym?.targets.map((t) => t.id) ?? [],
  );
  const [search, setSearch] = useState("");
  const [pending, run] = usePending();
  const [submitted, setSubmitted] = useState(false);

  const stockItems = useAllStockItems();
  const dishes = useDishes();
  const source = targetType === "stock_item" ? stockItems : dishes;

  const options = (source.data ?? [])
    .filter((row) => !row.archived || picked.includes(row.id))
    .map((row) => ({ id: row.id, name: row.name, archived: row.archived }));

  const q = search.trim().toLowerCase();
  const visible = options.filter(
    (o) => q === "" || o.name.toLowerCase().includes(q) || picked.includes(o.id),
  );

  const trimmed = term.trim();
  const errors = {
    term:
      trimmed === ""
        ? "Enter the word managers type."
        : trimmed.length > 80
          ? "Use at most 80 characters."
          : null,
    targets:
      picked.length === 0
        ? `Pick at least one ${TYPE[targetType].one}.`
        : picked.length > 10
          ? "Pick at most 10."
          : null,
  };

  function toggle(id: string) {
    setPicked((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  }

  function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setSubmitted(true);
    if (errors.term !== null || errors.targets !== null) return;
    run(() => {
      toast.success(
        synonym === null
          ? `“${trimmed.toLowerCase()}” added`
          : `“${trimmed.toLowerCase()}” saved`,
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
              {synonym === null ? "New synonym" : `Edit “${synonym.term}”`}
            </DialogTitle>
            <DialogDescription>
              A word managers type, in English or Malay, and what the assistant
              reads it as. Pick two or more and the assistant asks which one.
            </DialogDescription>
          </DialogHeader>
          <DialogBody className="gap-4">
            <div className="grid grid-cols-[1fr_11rem] gap-4">
              <Field
                label="Word"
                hint={
                  synonym === null
                    ? "Saved in lower case, e.g. telur."
                    : "The word and the type cannot change."
                }
                error={submitted ? errors.term : null}
              >
                {({ id, describedBy, invalid }) => (
                  <Input
                    placeholder="e.g. beras"
                    id={id}
                    value={term}
                    disabled={synonym !== null}
                    maxLength={100}
                    onChange={(e) => setTerm(e.target.value)}
                    aria-invalid={invalid || undefined}
                    aria-describedby={describedBy}
                  />
                )}
              </Field>
              <Field label="Means a">
                {({ id, describedBy, invalid }) =>
                  synonym === null ? (
                    <Select
                      id={id}
                      describedBy={describedBy}
                      invalid={invalid}
                      value={targetType}
                      options={TYPE_OPTIONS}
                      onChange={(next) => {
                        setTargetType(next as TargetType);
                        setPicked([]);
                      }}
                    />
                  ) : (
                    <Input
                      id={id}
                      value={TYPE[targetType].title}
                      disabled
                      aria-describedby={describedBy}
                    />
                  )
                }
              </Field>
            </div>
            <fieldset className="flex flex-col gap-2">
              <legend className="mb-1 text-sm font-semibold text-ink">
                {targetType === "stock_item" ? "Stock items" : "Dishes"} it means
                ({picked.length} picked)
              </legend>
              <Input
                type="search"
                placeholder={`Search ${targetType === "stock_item" ? "stock items" : "dishes"}`}
                aria-label={`Search ${targetType === "stock_item" ? "stock items" : "dishes"}`}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <div
                className="max-h-56 overflow-y-auto rounded-md border border-line-hair p-1"
                role="group"
                aria-label="Targets"
              >
                {source.isPending ? (
                  <p className="p-2 text-sm text-ink-muted">Loading…</p>
                ) : source.isError ? (
                  <p className="p-2 text-sm text-error-text">
                    Could not load the list. Close and try again.
                  </p>
                ) : visible.length === 0 ? (
                  <p className="p-2 text-sm text-ink-muted">Nothing matches.</p>
                ) : (
                  visible.map((option) => (
                    <label
                      key={option.id}
                      className="flex cursor-pointer items-center gap-2 rounded px-2 py-1.5 text-sm hover:bg-fill-hover"
                    >
                      <Checkbox
                        size="sm"
                        checked={picked.includes(option.id)}
                        onCheckedChange={() => toggle(option.id)}
                      />
                      <span className={option.archived ? "text-ink-muted" : ""}>
                        {option.name}
                        {option.archived ? " (archived)" : ""}
                      </span>
                    </label>
                  ))
                )}
              </div>
              {submitted && errors.targets !== null && (
                <p className="text-xs font-medium text-error-text">
                  {errors.targets}
                </p>
              )}
            </fieldset>
          </DialogBody>
          <DialogFooter>
            <Button type="button" variant="plain" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? "Saving…" : synonym === null ? "Add" : "Save"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

const MAX_IMPORT_ROWS = 1000;

type ImportRow = {
  term: string;
  target_type: string;
  target_names: string[];
};

type RowProblem = { row: number; field: string; reason: string };

function rowProblems(row: ImportRow, index: number): RowProblem[] {
  const problems: RowProblem[] = [];
  const term = row.term.trim();
  if (term === "")
    problems.push({ row: index + 1, field: "term", reason: "Enter a word." });
  else if (term.length > 80)
    problems.push({
      row: index + 1,
      field: "term",
      reason: "At most 80 characters.",
    });

  if (row.target_type !== "stock_item" && row.target_type !== "menu_item")
    problems.push({
      row: index + 1,
      field: "target_type",
      reason: "Use stock_item or menu_item.",
    });

  const count = row.target_names.length;
  if (count === 0 || count > 10)
    problems.push({
      row: index + 1,
      field: "targets",
      reason: "Name 1 to 10 targets.",
    });

  return problems;
}

const IMPORT_COLUMNS = ["term", "target_type", "targets"];

function readImportFile(text: string): {
  rows: ImportRow[] | null;
  errors: RowProblem[];
  fileError: string | null;
} {
  const [header, ...body] = parseCsv(text);
  if (header === undefined)
    return { rows: null, errors: [], fileError: "The file is empty." };

  const columns = header.map((cell) => cell.trim().toLowerCase());
  const missing = IMPORT_COLUMNS.filter((name) => !columns.includes(name));
  if (missing.length > 0)
    return {
      rows: null,
      errors: [],
      fileError: `The first line must name the columns. Missing: ${missing.join(", ")}.`,
    };
  if (body.length === 0)
    return {
      rows: null,
      errors: [],
      fileError: "The file has a header but no rows.",
    };
  if (body.length > MAX_IMPORT_ROWS)
    return {
      rows: null,
      errors: [],
      fileError: `The file has ${body.length} rows. Import at most ${MAX_IMPORT_ROWS} at a time.`,
    };

  const cell = (cells: string[], name: string) =>
    cells[columns.indexOf(name)]?.trim() ?? "";

  const rows = body.map((cells) => ({
    term: cell(cells, "term"),
    target_type: cell(cells, "target_type").toLowerCase(),
    target_names: cell(cells, "targets")
      .split("|")
      .map((name) => name.trim())
      .filter((name) => name !== ""),
  }));

  return { rows, errors: rows.flatMap(rowProblems), fileError: null };
}

function downloadTemplate() {
  const csv = [
    IMPORT_COLUMNS.join(","),
    "telur,stock_item,Eggs",
    "ayam,stock_item,Chicken Breast|Chicken Leg",
    "teh,menu_item,Teh Tarik",
  ].join("\n");
  const url = URL.createObjectURL(
    new Blob([csv], { type: "text/csv;charset=utf-8" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = "assistant-synonyms-template.csv";
  a.click();
  URL.revokeObjectURL(url);
}

function ImportDialog({ onClose }: { onClose: () => void }) {
  const [fileName, setFileName] = useState<string | null>(null);
  const [rows, setRows] = useState<ImportRow[] | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [problems, setProblems] = useState<RowProblem[]>([]);
  const [checking, setChecking] = useState(false);
  const [checked, setChecked] = useState(false);
  const [importing, runImport] = usePending();

  const ready = rows !== null && checked && problems.length === 0;

  async function onFile(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (file === undefined) return;
    setFileName(file.name);
    setChecked(false);
    setProblems([]);
    const result = readImportFile(await file.text());
    setFileError(result.fileError);
    setRows(result.rows);
    if (result.rows === null) return;
    setChecking(true);
    await mockDelay();
    setChecking(false);
    setProblems(result.errors);
    setChecked(true);
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="w-[640px]">
        <DialogHeader>
          <DialogTitle>Import synonyms</DialogTitle>
          <DialogDescription>
            A CSV with the columns term, target_type (stock_item or menu_item)
            and targets: exact names, any case, joined by | (up to 10). A word
            already in the list gets the file&rsquo;s targets instead of its
            own. Up to 1000 rows.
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
          {ready && (
            <p className="text-sm text-ink">
              {rows.length} rows are ready to import.
            </p>
          )}
          {checked && problems.length > 0 && (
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
                    {problems.map((problem, index) => (
                      <TableRow key={index}>
                        <TableCell>
                          {problem.row === 0 ? "File" : problem.row + 1}
                        </TableCell>
                        <TableCell>
                          {problem.field === "target_ids" ||
                          problem.field === "target_names"
                            ? "targets"
                            : problem.field || "—"}
                        </TableCell>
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
              if (rows === null) return;
              runImport(() => {
                toast.success("Synonyms imported", {
                  description: `${rows.length} new, 0 replaced.`,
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

type DialogState =
  | { kind: "form"; synonym: Synonym | null }
  | { kind: "import" };

function SynonymsScreen() {
  const [params, setParams] = useSearchParams();
  const typeParam = params.get("type");
  const pageParam = Number(params.get("page"));
  const search = useDeferredValue(params.get("q") ?? "");
  const filters = {
    search,
    targetType:
      typeParam === "stock_item" || typeParam === "menu_item" ? typeParam : "",
    page: Number.isInteger(pageParam) && pageParam > 0 ? pageParam : 1,
  };

  const query = useSynonyms(filters);
  const [dialog, setDialog] = useState<DialogState | null>(null);
  const filtered = search.trim() !== "" || filters.targetType !== "";

  function patch(next: Record<string, string>, keepPage = false) {
    const search = new URLSearchParams(params);
    if (!keepPage) search.delete("page");
    for (const [key, value] of Object.entries(next)) {
      if (value === "" || value === ALL || (key === "page" && value === "1"))
        search.delete(key);
      else search.set(key, value);
    }
    setParams(search, { replace: true });
  }

  return (
    <section>
      <PageHeader
        title="Assistant synonyms"
        description="Words the assistant reads as a stock item or dish."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button
              variant="plain"
              className="gap-1.5"
              onClick={() => setDialog({ kind: "import" })}
            >
              <UploadIcon size={18} /> Import CSV
            </Button>
            <Button
              className="gap-1.5"
              onClick={() => setDialog({ kind: "form", synonym: null })}
            >
              <PlusIcon size={18} /> New synonym
            </Button>
          </div>
        }
      />
      <FilterBar>
        <SearchInput
          value={params.get("q") ?? ""}
          onChange={(next) => patch({ q: next })}
          placeholder="Search words"
        />
        <Select
          label="Means a"
          className="w-48"
          value={filters.targetType === "" ? ALL : filters.targetType}
          onChange={(next) => patch({ type: next })}
          options={[
            { value: ALL, label: "All types" },
            ...(Object.keys(TYPE) as TargetType[]).map((value) => ({
              value,
              label: TYPE[value].plural,
            })),
          ]}
        />
      </FilterBar>
      {query.isPending ? (
        <LoadingRows label="Loading synonyms…" />
      ) : query.isError ? (
        <ErrorState
          title="Could not load synonyms."
          onRetry={() => void query.refetch()}
        />
      ) : query.data.rows.length === 0 ? (
        <EmptyState
          title={filtered ? "No synonyms match" : "No synonyms yet"}
          description={
            filtered
              ? "Try another word or type."
              : "Add one, e.g. telur for Eggs, or import a CSV."
          }
        />
      ) : (
        <div>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Word</TableHead>
                <TableHead>Reads as</TableHead>
                <TableHead>Means a</TableHead>
                <TableHead align="right">
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {query.data.rows.map((row) => (
                <TableRow key={row.id}>
                  <TableCell mono className="font-medium text-ink-strong">
                    {row.term}
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-col gap-1">
                      <div className="flex flex-wrap gap-1.5">
                        {row.targets.map((target) => (
                          <span
                            key={target.id}
                            className="rounded-full border border-line-control px-2.5 py-0.5 text-xs text-ink"
                          >
                            {target.name}
                          </span>
                        ))}
                      </div>
                      {row.targets.length > 1 && (
                        <span className="text-xs text-ink-muted">
                          The assistant asks which one.
                        </span>
                      )}
                    </div>
                  </TableCell>
                  <TableCell emphasis="quiet">{TYPE[row.targetType].title}</TableCell>
                  <TableCell align="right">
                    <RowAction
                      kind="edit"
                      aria-label={`Edit ${row.term}`}
                      onClick={() => setDialog({ kind: "form", synonym: row })}
                    />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <TablePagination
            rowCount={query.data.total}
            noun={["synonym", "synonyms"]}
            pageIndex={filters.page - 1}
            pageCount={query.data.pageCount}
            canPrevious={filters.page > 1}
            canNext={filters.page < query.data.pageCount}
            onPrevious={() => patch({ page: String(filters.page - 1) }, true)}
            onNext={() => patch({ page: String(filters.page + 1) }, true)}
          />
        </div>
      )}
      {dialog?.kind === "form" && (
        <SynonymForm synonym={dialog.synonym} onClose={() => setDialog(null)} />
      )}
      {dialog?.kind === "import" && (
        <ImportDialog onClose={() => setDialog(null)} />
      )}
    </section>
  );
}

export default function Synonyms() {
  return (
    <PermissionGate permission="edit_menu">
      <SynonymsScreen />
    </PermissionGate>
  );
}
