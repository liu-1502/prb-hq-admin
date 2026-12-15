import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router";
import {
  DownloadIcon,
  UploadIcon,
} from "lucide-react";
import type { Route } from "./+types/opening";

import { ConfirmDialog } from "~/components/confirm-dialog";
import { FilterBar, SearchInput } from "~/components/filter-bar";
import { Panel } from "~/components/panel";
import { StateResult } from "~/components/state-illustration";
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
import { Button } from "~/components/ui/button";
import { Field } from "~/components/ui/field";
import { Input } from "~/components/ui/input";
import { Select } from "~/components/ui/select";
import { toast } from "~/components/ui/toast";
import { buildCsv } from "~/components/csv";
import { cn } from "~/lib/cn";
import { parseCsv } from "~/lib/csv-parse";
import { usePending } from "~/lib/pending";
import { formatCount, formatNumber, parseDecimalOrZero } from "~/lib/format";
import { useDishes, useOutlets, useStock } from "~/mock/queries";
import type { Outlet, StockLine } from "~/mock/types";

export const meta: Route.MetaFunction = () => [
  { title: "Load counted stock · PRB HQ Admin" },
];

const MAX_LINES = 500;
const COUNT_COLUMNS = ["name", "counted"];

function readCountFile(text: string): {
  rows: { name: string; counted: string }[] | null;
  error: string | null;
} {
  const [header, ...body] = parseCsv(text);
  if (header === undefined) return { rows: null, error: "The file is empty." };

  const columns = header.map((cell) => cell.trim().toLowerCase());
  const missing = COUNT_COLUMNS.filter((name) => !columns.includes(name));
  if (missing.length > 0)
    return {
      rows: null,
      error: `The first line must name the columns. Missing: ${missing.join(", ")}.`,
    };
  if (body.length === 0)
    return { rows: null, error: "The file has a header but no rows." };
  if (body.length > MAX_LINES)
    return {
      rows: null,
      error: `The file has ${body.length} rows. Load at most ${MAX_LINES} at a time.`,
    };

  const cell = (cells: string[], name: string) =>
    cells[columns.indexOf(name)]?.trim() ?? "";
  return {
    rows: body.map((cells) => ({
      name: cell(cells, "name"),
      counted: cell(cells, "counted"),
    })),
    error: null,
  };
}

type CheckedLine = {
  stockItemId: string;
  name: string;
  unit: string;
  before: string;
  counted: string;
  delta: string;
  status: string;
};

type SentLine = { stockItemId: string | null; name: string; counted: string };

type LineProblem = { line: number; name: string; code: string; message: string };

type CheckResult = {
  lines: CheckedLine[];
  missing: { stockItemId: string; name: string }[];
  errors: LineProblem[];
};

const PROBLEM_LABEL: Record<string, string> = {
  UNKNOWN_ITEM: "Not a stock item",
  STOCK_ITEM_ARCHIVED: "Archived",
  DUPLICATE_ITEM: "Counted twice",
  INVALID_COUNTED: "Bad count",
  INVALID_LINE: "Bad line",
};

function problemLabel(code: string) {
  return PROBLEM_LABEL[code] ?? code;
}

function countError(value: string) {
  const raw = value.trim();
  if (raw === "") return null;
  if (!/^\d+(\.\d{1,3})?$/.test(raw))
    return "A number, 0 or more, up to 3 decimals.";
  return null;
}

function quantity(value: string, unit: string, signed = false) {
  const text = formatNumber(parseDecimalOrZero(value), {
    maximumFractionDigits: 3,
    signed,
  });
  return unit === "" || unit === "pcs" ? text : `${text} ${unit}`;
}

function download(name: string, csv: string) {
  const url = URL.createObjectURL(
    new Blob([csv], { type: "text/csv;charset=utf-8" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

function ProblemTable({
  result,
  sent,
}: {
  result: CheckResult;
  sent: SentLine[];
}) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Stock item</TableHead>
          <TableHead>Counted</TableHead>
          <TableHead>Problem</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {result.errors.map((problem, index) => {
          const line = sent[problem.line - 1];
          return (
            <TableRow key={index}>
              <TableCell className="font-medium text-ink-strong">
                {line?.name || problem.name || `Line ${problem.line}`}
              </TableCell>
              <TableCell mono>{line?.counted || "—"}</TableCell>
              <TableCell>
                <span className="font-medium text-error-text">
                  {problemLabel(problem.code)}
                </span>{" "}
                <span className="text-ink-secondary">· {problem.message}</span>
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}

function CheckTable({ lines }: { lines: CheckedLine[] }) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Stock item</TableHead>
          <TableHead align="right">On hand before</TableHead>
          <TableHead align="right">Counted</TableHead>
          <TableHead align="right">Change</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {lines.map((line) => {
          const delta = parseDecimalOrZero(line.delta);
          return (
            <TableRow
              key={line.stockItemId}
              className={delta === 0 ? "text-ink-muted" : undefined}
            >
              <TableCell
                className={cn(
                  "font-medium",
                  delta === 0 ? "text-ink-muted" : "text-ink-strong",
                )}
              >
                {line.name}
              </TableCell>
              <TableCell align="right" mono emphasis="quiet">
                {quantity(line.before, line.unit)}
              </TableCell>
              <TableCell
                align="right"
                mono
                emphasis={delta === 0 ? undefined : "strong"}
              >
                {quantity(line.counted, line.unit)}
              </TableCell>
              <TableCell
                align="right"
                mono
                className={cn(
                  delta !== 0 && "font-semibold",
                  delta > 0 && "text-success-text",
                  delta < 0 && "text-error-text",
                )}
              >
                {delta === 0
                  ? "No change"
                  : quantity(line.delta, line.unit, true)}
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}

function CountSheet({ outlet }: { outlet: Outlet }) {
  const stockQuery = useStock(outlet.id, false);
  const dishesQuery = useDishes();
  const [counts, setCounts] = useState<Record<string, string>>({});
  const [unknown, setUnknown] = useState<{ name: string; counted: string }[]>(
    [],
  );
  const [note, setNote] = useState("");
  const [search, setSearch] = useState("");
  const [fileError, setFileError] = useState<string | null>(null);
  const [checked, setChecked] = useState<CheckResult | null>(null);
  const [sent, setSent] = useState<SentLine[] | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [checking, runCheck] = usePending();
  const [loading, runLoad] = usePending();
  const [loaded, setLoaded] = useState<CheckResult | null>(null);

  const rows: StockLine[] = useMemo(
    () => [...(stockQuery.data?.rows ?? [])].sort((a, b) =>
      a.name.localeCompare(b.name),
    ),
    [stockQuery.data],
  );

  const entered = [
    ...rows.flatMap((row) =>
      (counts[row.stockItemId] ?? "").trim() === ""
        ? []
        : [{ stockItemId: row.stockItemId, name: row.name, counted: counts[row.stockItemId]! }],
    ),
    ...unknown.map((u) => ({ stockItemId: null, name: u.name, counted: u.counted })),
  ];
  const badCounts = rows.filter(
    (row) => countError(counts[row.stockItemId] ?? "") !== null,
  ).length;

  const needle = search.trim().toLowerCase();
  const visible = rows.filter(
    (row) => needle === "" || row.name.toLowerCase().includes(needle),
  );

  function reset() {
    setChecked(null);
    setSent(null);
  }

  function clearAll() {
    setCounts({});
    setUnknown([]);
    setNote("");
    setChecked(null);
    setSent(null);
    setLoaded(null);
    setFileError(null);
  }

  function setCount(id: string, value: string) {
    reset();
    setCounts((prev) => ({ ...prev, [id]: value }));
  }

  async function onFile(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (file === undefined) return;

    const result = readCountFile(await file.text());
    setFileError(result.error);
    if (result.rows === null) return;

    reset();
    const byName = new Map(
      rows.map((row) => [row.name.trim().toLowerCase(), row.stockItemId]),
    );
    const next: Record<string, string> = {};
    const strays: { name: string; counted: string }[] = [];
    for (const row of result.rows) {
      if (row.counted === "") continue;
      const id = byName.get(row.name.trim().toLowerCase());
      if (id === undefined) strays.push(row);
      else next[id] = row.counted;
    }
    setCounts(next);
    setUnknown(strays);
    toast.success(`${file.name} loaded into the table`, {
      description: `${Object.keys(next).length} counted${strays.length > 0 ? `, ${strays.length} not in this outlet's list` : ""}. Check before loading.`,
    });
  }

  /**
   * Stands in for the server's dry run. Every line that was sent is checked,
   * the ones typed into the table and the names the CSV brought along.
   */
  function check() {
    if (entered.length === 0 || badCounts > 0 || entered.length > MAX_LINES)
      return;

    const sentLines: SentLine[] = entered;
    const errors: LineProblem[] = [];
    const lines: CheckedLine[] = [];
    const seen = new Set<string>();

    sentLines.forEach((line, index) => {
      const key = line.name.trim().toLowerCase();
      if (seen.has(key)) {
        errors.push({
          line: index + 1,
          name: line.name,
          code: "DUPLICATE_ITEM",
          message: "Only one count per stock item.",
        });
        return;
      }
      seen.add(key);

      if (line.stockItemId === null) {
        errors.push({
          line: index + 1,
          name: line.name,
          code: "UNKNOWN_ITEM",
          message: "No stock item of this outlet has this name.",
        });
        return;
      }

      const row = rows.find((r) => r.stockItemId === line.stockItemId);
      if (row === undefined) return;
      const counted = line.counted.trim();
      lines.push({
        stockItemId: row.stockItemId,
        name: row.name,
        unit: row.unit,
        before: row.onHand,
        counted,
        delta: (
          parseDecimalOrZero(counted) - parseDecimalOrZero(row.onHand)
        ).toFixed(3),
        status: "applied",
      });
    });

    const countedIds = new Set(lines.map((line) => line.stockItemId));
    const inRecipes = new Set(
      (dishesQuery.data ?? []).flatMap((dish) =>
        dish.recipe.map((line) => line.stockItemId),
      ),
    );
    const missing = rows
      .filter(
        (row) =>
          inRecipes.has(row.stockItemId) && !countedIds.has(row.stockItemId),
      )
      .map((row) => ({ stockItemId: row.stockItemId, name: row.name }));

    runCheck(() => {
      setSent(sentLines);
      setChecked({ lines, missing, errors });
    });
  }

  const ready = checked !== null && checked.errors.length === 0;
  const changed =
    checked?.lines.filter((l) => parseDecimalOrZero(l.delta) !== 0).length ?? 0;

  if (loaded !== null) {
    const pending = loaded.lines.some((line) => line.status === "pending");
    return (
      <Panel>
        {/* As the till reports a submitted close: success when it posted,
            warning when it still waits on someone else. */}
        <div className="mb-5">
          <StateResult
            kind={pending ? "warning" : "success"}
            title={pending ? "Sent to HQ for approval" : "Counts loaded"}
          >
            {pending
              ? "This deployment approves stock corrections at HQ: the balances change once they are approved."
              : `${formatCount(loaded.lines.filter((l) => parseDecimalOrZero(l.delta) !== 0).length, ["balance", "balances"])} changed at ${outlet.name}. Lines equal to the balance posted nothing.`}
          </StateResult>
        </div>
        <CheckTable lines={loaded.lines} />
        <div className="mt-4 flex flex-wrap justify-end gap-2">
          <Button
            variant="plain"
            nativeButton={false}
            render={<Link to={`/stock/history?outlet=${outlet.id}&kind=count`} />}
          >
            See the stock history
          </Button>
          <Button
            variant="plain"
            nativeButton={false}
            render={<Link to={`/stock?outlet=${outlet.id}`} />}
          >
            Back to stock
          </Button>
          <Button onClick={clearAll}>Load another count</Button>
        </div>
      </Panel>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <Panel
        title="1. Counts"
        description={`Type what was counted, in each item's unit, or import a CSV (name, counted). Leave an item empty to keep its balance. ${formatCount(entered.length, ["line", "lines"])} to load.`}
      >
        <FilterBar>
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search stock items"
          />
          <label className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-md border border-line-control bg-surface px-3 text-sm font-medium text-ink-strong hover:bg-fill-hover focus-within:focus-ring">
            <input
              type="file"
              accept=".csv,text/csv"
              className="sr-only"
              onChange={(e) => void onFile(e)}
            />
            <UploadIcon size={16} /> Import CSV
          </label>
          <Button
            variant="ghost"
            size="compact"
            className="gap-1.5"
            onClick={() =>
              download(
                `counts-${outlet.name}.csv`,
                buildCsv(
                  rows.length > 0
                    ? rows.map((r) => ({ name: r.name, counted: "" }))
                    : [{ name: "Basmati Rice", counted: "31.5" }],
                  [
                    { header: "name", value: (r) => r.name },
                    { header: "counted", value: (r) => r.counted },
                  ],
                ),
              )
            }
          >
            <DownloadIcon size={16} /> Count sheet
          </Button>
          {entered.length > 0 && (
            <Button variant="ghost" size="compact" onClick={clearAll}>
              Clear counts
            </Button>
          )}
        </FilterBar>
        {fileError !== null && (
          <p role="alert" className="mb-3 text-sm font-medium text-error-text">
            {fileError}
          </p>
        )}
        {stockQuery.isPending ? (
          <LoadingRows label="Loading stock items…" />
        ) : stockQuery.isError ? (
          <ErrorState
            title="Could not load the stock of this outlet."
            onRetry={() => void stockQuery.refetch()}
          />
        ) : rows.length === 0 ? (
          <EmptyState
            title="No stock items"
            description="Add stock items to the catalogue first."
          />
        ) : (
          <div className="max-h-[28rem] overflow-y-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Stock item</TableHead>
                  <TableHead align="right">On hand now</TableHead>
                  <TableHead>Counted</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {visible.map((row) => {
                  const value = counts[row.stockItemId] ?? "";
                  const error = countError(value);
                  return (
                    <TableRow key={row.stockItemId}>
                      <TableCell className="font-medium text-ink-strong">
                        {row.name}
                      </TableCell>
                      <TableCell align="right" mono emphasis="quiet">
                        {formatNumber(row.onHand, { maximumFractionDigits: 3 })}{" "}
                        {row.unit === "pcs" ? "" : row.unit}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Input
                            aria-label={`Counted ${row.name}`}
                            inputMode="decimal"
                            className="w-32"
                            value={value}
                            placeholder="—"
                            aria-invalid={error !== null || undefined}
                            aria-describedby={
                              error === null
                                ? undefined
                                : `count-${row.stockItemId}-error`
                            }
                            onChange={(e) =>
                              setCount(row.stockItemId, e.target.value)
                            }
                          />
                          <span className="text-xs text-ink-muted">
                            {row.unit}
                          </span>
                          {error !== null && (
                            <span
                              id={`count-${row.stockItemId}-error`}
                              className="text-xs font-medium text-error-text"
                            >
                              {error}
                            </span>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
        {unknown.length > 0 && (
          <p className="mt-3 text-sm text-warning-text">
            Not in this outlet&rsquo;s list, sent by name for the check:{" "}
            {unknown.map((u) => `${u.name} (${u.counted})`).join(", ")}.
          </p>
        )}
      </Panel>

      <Panel
        title="2. Check"
        description="Nothing changes until you load. The check shows each balance before and after."
      >
        <div className="flex flex-wrap items-end gap-3">
          <div className="w-full max-w-md">
            <Field
              label="Note"
              hint='Optional. Added to the reason "Opening balance" in the history.'
            >
              {({ id, describedBy }) => (
                <Input
                  placeholder="e.g. Opening count, 1 Dec"
                  id={id}
                  value={note}
                  maxLength={200}
                  aria-describedby={describedBy}
                  onChange={(e) => {
                    reset();
                    setNote(e.target.value);
                  }}
                />
              )}
            </Field>
          </div>
          <Button
            variant="outline"
            className="mb-[22px]"
            disabled={entered.length === 0 || badCounts > 0 || checking}
            onClick={check}
          >
            {checking
              ? "Checking…"
              : `Check ${formatCount(entered.length, ["line", "lines"])}`}
          </Button>
        </div>
        {badCounts > 0 && (
          <p className="text-sm text-error-text">
            Fix {formatCount(badCounts, ["count", "counts"])} in the table
            first.
          </p>
        )}
        {entered.length > MAX_LINES && (
          <p className="text-sm text-error-text">
            Load at most {MAX_LINES} lines at a time.
          </p>
        )}
        {checked !== null && sent !== null && checked.errors.length > 0 && (
          <div className="mt-2 flex flex-col gap-2">
            <p role="alert" className="text-sm font-medium text-error-text">
              Fix {formatCount(checked.errors.length, ["line", "lines"])} and
              check again. Nothing can be loaded while a line has a problem.
            </p>
            <ProblemTable result={checked} sent={sent} />
          </div>
        )}
        {ready && (
          <div className="mt-2 flex flex-col gap-3">
            <p className="text-sm text-ink">
              {formatCount(checked.lines.length, ["line", "lines"])} checked:{" "}
              {formatCount(changed, ["balance changes", "balances change"])},{" "}
              {checked.lines.length - changed}{" "}
              {checked.lines.length - changed === 1 ? "stays" : "stay"} the same.
            </p>
            <CheckTable lines={checked.lines} />
            {checked.missing.length > 0 && (
              <details className="text-sm text-ink-secondary">
                <summary className="cursor-pointer">
                  {formatCount(checked.missing.length, [
                    "ingredient used in a recipe is",
                    "ingredients used in recipes are",
                  ])}{" "}
                  not counted (a hint, not an error)
                </summary>
                <p className="mt-2">
                  {checked.missing.map((item) => item.name).join(", ")}
                </p>
              </details>
            )}
          </div>
        )}
      </Panel>

      <div className="flex flex-wrap items-center justify-end gap-3">
        <Button
          disabled={!ready || loading}
          onClick={() => setConfirming(true)}
        >
          {loading
            ? "Loading…"
            : ready
              ? `Load ${formatCount(checked.lines.length, ["count", "counts"])}`
              : "Load counts"}
        </Button>
      </div>

      {confirming && ready && (
        <ConfirmDialog
          title={`Load ${formatCount(checked.lines.length, ["count", "counts"])} at ${outlet.name}?`}
          description={`${formatCount(changed, ["balance is", "balances are"])} set to the counted figure and the difference is posted to the stock history. This is not undone from the console.`}
          confirmLabel="Load counts"
          onConfirm={() => {
            setConfirming(false);
            runLoad(() => {
              setLoaded(checked);
              toast.success(`Counts loaded at ${outlet.name}`, {
                description: formatCount(checked.lines.length, [
                  "line",
                  "lines",
                ]),
              });
            });
          }}
          onClose={() => setConfirming(false)}
        />
      )}
    </div>
  );
}

function OpeningScreen() {
  const [params, setParams] = useSearchParams();
  const outletsQuery = useOutlets();
  const outlets = (outletsQuery.data ?? []).filter((o) => !o.archived);
  // With no outlet in the URL, start on the one whose hub is enrolled — the
  // outlet that is trading — as Stock and Floor plan do, never on whichever
  // comes first: loading counts into the wrong outlet is hard to undo.
  const outlet =
    outlets.find((o) => o.id === params.get("outlet")) ??
    outlets.find((o) => o.hubEnrolledAt !== null) ??
    outlets[0] ??
    null;

  return (
    <section>
      <PageHeader
        parent={{
              to: outlet === null ? "/stock" : `/stock?outlet=${outlet.id}`,
              label: "Stock levels",
            }}
        title="Load counted stock"
        description="Enter counts, check them, then load them as balances."
      />
      {outletsQuery.isPending ? (
        <LoadingRows label="Loading outlets…" />
      ) : outletsQuery.isError ? (
        <ErrorState
          title="Could not load outlets."
          onRetry={() => void outletsQuery.refetch()}
        />
      ) : outlet === null ? (
        <EmptyState
          title="No outlets yet"
          description="Stock is kept per outlet. Add an outlet first."
        />
      ) : (
        <>
          <FilterBar>
            <Select
              label="Outlet"
              className="w-64"
              value={outlet.id}
              onChange={(next) =>
                setParams({ outlet: next }, { replace: true })
              }
              options={outlets.map((o) => ({ value: o.id, label: o.name }))}
            />
          </FilterBar>
          <CountSheet key={outlet.id} outlet={outlet} />
        </>
      )}
    </section>
  );
}

export default function Opening() {
  return (
    <PermissionGate permission="edit_stock_catalog">
      <OpeningScreen />
    </PermissionGate>
  );
}
