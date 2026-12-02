import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import {
  ArrowDownIcon,
  ArrowUpIcon,
  PencilIcon,
  PlusIcon,
  Trash2Icon, TriangleAlertIcon } from "lucide-react";
import type { Route } from "./+types/dish";

import { ConfirmDialog } from "~/components/confirm-dialog";
import { DishThumb } from "~/components/dish-thumb";
import { Panel } from "~/components/panel";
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
import { Button } from "~/components/ui/button";
import { Select } from "~/components/ui/select";
import { toast } from "~/components/ui/toast";
import {
  hasLineErrors,
  NO_PICK,
  RecipeLinesEditor,
  toDraftLines,
  validateLines,
  type DraftLine,
} from "~/components/recipe-lines";
import {
  formatDateTime,
  formatMoney,
  formatNumber,
  formatPercent,
} from "~/lib/format";
import { IMAGE_TYPES, imageError } from "~/lib/image";
import { usePending } from "~/lib/pending";
import {
  archiveDish,
  useAllStockItems,
  useCategories,
  useDish,
  useModifierGroups,
  usePlateCost,
  type PlateCost,
} from "~/mock/queries";
import type { Channel, Dish, ModifierGroup } from "~/mock/types";

export const meta: Route.MetaFunction = () => [{ title: "Dish · PRB HQ Admin" }];

const CHANNELS: Channel[] = ["dine_in", "takeaway"];
const CHANNEL_LABEL: Record<Channel, string> = {
  dine_in: "Dine-in",
  takeaway: "Takeaway",
};
const BAND_TONE = { ok: "success", warn: "warning", high: "error" } as const;

const RECIPE_HINT =
  "Stock one portion takes. Sales deduct by it; food cost is plate cost over the dine-in price.";

function Price({ value }: { value: string | undefined }) {
  if (value === undefined)
    return <span className="text-ink-muted">Not sold</span>;
  return <>{formatMoney(value)}</>;
}

function Stat({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="rounded-md bg-fill-hover px-3 py-2">
      <dt className="text-xs text-ink-muted">{label}</dt>
      <dd className="mt-0.5 font-mono text-sm text-ink-strong">{children}</dd>
    </div>
  );
}

function CostSummary({
  summary,
  price,
}: {
  summary: PlateCost;
  price: string | null;
}) {
  return (
    <div className="flex flex-col gap-2">
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Plate cost">{formatMoney(summary.plateCost)}</Stat>
        <Stat label="Dine-in price">
          {price === null ? (
            <span className="text-ink-muted">Not sold</span>
          ) : (
            formatMoney(price)
          )}
        </Stat>
        <Stat label="Margin">
          {summary.margin === null ? "—" : formatMoney(summary.margin)}
        </Stat>
        <Stat label="Food cost">
          {summary.foodCostPct === null || summary.band === null ? (
            <span className="text-ink-muted">—</span>
          ) : (
            <StatusBadge tone={BAND_TONE[summary.band]}>
              {formatPercent(summary.foodCostPct)}
            </StatusBadge>
          )}
        </Stat>
      </dl>
    </div>
  );
}

function RecipeTable({ dish }: { dish: Dish }) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Stock item</TableHead>
          <TableHead align="right">Qty per portion</TableHead>
          <TableHead align="right">Unit cost</TableHead>
          <TableHead align="right">Line cost</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {dish.recipe.map((line) => {
          const lineCost = Number(line.qty) * Number(line.unitCost);
          return (
            <TableRow key={line.stockItemId}>
              <TableCell>
                <div className="flex items-center gap-2">
                  <span className="font-medium text-ink-strong">
                    {line.name}
                  </span>
                  {line.optional && (
                    <StatusBadge tone="neutral">Optional</StatusBadge>
                  )}
                </div>
              </TableCell>
              <TableCell align="right" mono>
                {formatNumber(line.qty, { maximumFractionDigits: 3 })}{" "}
                {line.unit}
              </TableCell>
              <TableCell align="right" mono emphasis="quiet">
                {Number(line.unitCost) === 0 ? (
                  <span className="text-ink-muted">No cost yet</span>
                ) : (
                  `${formatMoney(line.unitCost, { precise: true })} / ${line.unit}`
                )}
              </TableCell>
              <TableCell align="right" mono emphasis="strong">
                {formatMoney(lineCost, { precise: true })}
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}

function OptionCosts({
  dish,
  groups,
}: {
  dish: Dish;
  groups: ModifierGroup[];
}) {
  const options = groups
    .filter((g) => dish.groupIds.includes(g.id))
    .flatMap((g) => g.options)
    .filter((o) => Number(o.extraCost) > 0 || o.priceDeltas.dine_in);

  if (options.length === 0) return null;

  return (
    <div>
      <h3 className="mb-2 text-sm font-semibold text-ink">
        Modifier options
      </h3>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Option</TableHead>
            <TableHead align="right">Extra charge (dine-in)</TableHead>
            <TableHead align="right">Extra cost</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {options.map((option) => (
            <TableRow key={option.id}>
              <TableCell className="font-medium text-ink-strong">{option.label}</TableCell>
              <TableCell align="right" mono>
                {formatMoney(option.priceDeltas.dine_in ?? "0")}
              </TableCell>
              <TableCell align="right" mono>
                {formatMoney(option.extraCost, { precise: true })}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <p className="mt-1 text-xs text-ink-muted">
        Option recipes are set on the Modifier groups tab.
      </p>
    </div>
  );
}

function move<T>(items: T[], from: number, to: number) {
  const next = [...items];
  const [moved] = next.splice(from, 1);
  if (moved !== undefined) next.splice(to, 0, moved);
  return next;
}

const NONE = "";

function ruleOf(group: ModifierGroup) {
  const { minPicks, maxPicks } = group;
  if (minPicks === maxPicks) return `Pick ${minPicks}`;
  if (minPicks === 0)
    return maxPicks === 0 ? "Optional" : `Pick up to ${maxPicks}`;
  return `Pick ${minPicks} to ${maxPicks}`;
}

function GroupsPanel({
  dish,
  groups,
}: {
  dish: Dish;
  groups: ModifierGroup[];
}) {
  const [picked, setPicked] = useState(dish.groupIds);
  const [groupsPending, runGroups] = usePending();
  const dirty = picked.join() !== dish.groupIds.join();
  const addable = groups.filter(
    (g) => !g.archived && !picked.includes(g.id),
  );
  const editable = !dish.archived;

  return (
    <Panel
      title="Modifier groups"
      description="The cashier is asked these in this order. Edit the groups themselves on the Modifier groups tab."
    >
      {picked.length === 0 ? (
        <p className="text-sm text-ink-muted">
          No modifier groups. The dish is rung up as is.
        </p>
      ) : (
        <ol className="flex flex-col divide-y divide-line-hair rounded-md border border-line-hair">
          {picked.map((id, index) => {
            const group = groups.find((g) => g.id === id);
            return (
              <li key={id} className="flex items-center gap-3 px-3 py-2">
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-ink-strong">
                    {group?.name ?? id}{" "}
                    {group?.archived && (
                      <span className="text-xs font-normal text-error-text">
                        (archived: remove it)
                      </span>
                    )}
                  </p>
                  {group !== undefined && (
                    <p className="truncate text-xs text-ink-muted">
                      {ruleOf(group)} ·{" "}
                      {group.options.map((o) => o.label).join(", ")}
                    </p>
                  )}
                </div>
                {editable && (
                  <div className="flex">
                    <Button
                      variant="ghost"
                      size="compact"
                      aria-label="Move up"
                      disabled={index === 0}
                      onClick={() => setPicked(move(picked, index, index - 1))}
                    >
                      <ArrowUpIcon size={16} />
                    </Button>
                    <Button
                      variant="ghost"
                      size="compact"
                      aria-label="Move down"
                      disabled={index === picked.length - 1}
                      onClick={() => setPicked(move(picked, index, index + 1))}
                    >
                      <ArrowDownIcon size={16} />
                    </Button>
                    <Button
                      variant="ghost"
                      size="compact"
                      aria-label={`Remove ${group?.name ?? id}`}
                      onClick={() => setPicked(picked.filter((x) => x !== id))}
                    >
                      <Trash2Icon size={16} />
                    </Button>
                  </div>
                )}
              </li>
            );
          })}
        </ol>
      )}
      {editable && (
        <div className="mt-4 flex flex-wrap items-center gap-3">
          {addable.length > 0 && (
            <Select
              label="Add a modifier group"
              className="w-64"
              value={NONE}
              onChange={(next) => next !== NONE && setPicked([...picked, next])}
              options={[
                { value: NONE, label: "Add a modifier group…" },
                ...addable.map((g) => ({ value: g.id, label: g.name })),
              ]}
            />
          )}
          <div className="ml-auto flex gap-2">
            <Button
              variant="plain"
              disabled={!dirty}
              onClick={() => setPicked(dish.groupIds)}
            >
              Reset
            </Button>
            <Button
              disabled={!dirty || groupsPending}
              onClick={() =>
                runGroups(() => toast.success("Modifier groups saved"))
              }
            >
              {groupsPending ? "Saving…" : "Save groups"}
            </Button>
          </div>
        </div>
      )}
    </Panel>
  );
}

function RecipeEditor({
  dish,
  onDone,
}: {
  dish: Dish;
  onDone: () => void;
}) {
  const stockItems = useAllStockItems();
  const [lines, setLines] = useState<DraftLine[]>(() =>
    toDraftLines(dish.recipe),
  );
  const [submitted, setSubmitted] = useState(false);
  const [savePending, runSave] = usePending();
  const result = validateLines(lines, { allowEmpty: false });
  const unchanged =
    lines.length === dish.recipe.length &&
    lines.every(
      (line, i) =>
        line.stockItemId === dish.recipe[i]!.stockItemId &&
        line.qty.trim() === dish.recipe[i]!.qty &&
        line.optional === dish.recipe[i]!.optional,
    );

  const complete = lines.filter(
    (line) => line.stockItemId !== NO_PICK && line.qty.trim() !== "",
  );
  const price = dish.prices.dine_in ?? null;
  const plateCost = complete.reduce((sum, line) => {
    const item = stockItems.data?.find((s) => s.id === line.stockItemId);
    return sum + Number(line.qty) * Number(item?.unitCost ?? 0);
  }, 0);
  const pct = price === null ? null : plateCost / Number(price);
  const preview: PlateCost = {
    plateCost: plateCost.toFixed(4),
    price,
    margin: price === null ? null : (Number(price) - plateCost).toFixed(2),
    foodCostPct: pct,
    band: pct === null ? null : pct <= 0.3 ? "ok" : pct <= 0.35 ? "warn" : "high",
    missingCosts: [],
  };

  if (stockItems.isPending)
    return <LoadingRows label="Loading stock items…" />;
  if (stockItems.isError)
    return (
      <ErrorState
        title="Could not load stock items."
        onRetry={() => void stockItems.refetch()}
      />
    );

  return (
    <div className="flex flex-col gap-4">
      <RecipeLinesEditor
        lines={lines}
        stockItems={stockItems.data}
        withOptional
        errors={submitted ? result.lines : null}
        onChange={setLines}
      />
      {submitted && result.empty !== null && (
        <p role="alert" className="text-sm font-medium text-error-text">
          {result.empty}
        </p>
      )}
      {complete.length > 0 && (
        <div>
          <p className="mb-2 text-xs text-ink-muted">Preview, not saved yet</p>
          <CostSummary summary={preview} price={price} />
        </div>
      )}
      <div className="flex justify-end gap-2">
        <Button variant="plain" onClick={onDone}>
          Cancel
        </Button>
        <Button
          disabled={unchanged || savePending}
          onClick={() => {
            setSubmitted(true);
            if (hasLineErrors(result)) return;
            runSave(() => {
              toast.success(
                `Recipe saved as version ${dish.recipeVersion + 1}`,
              );
              onDone();
            });
          }}
        >
          {savePending
            ? "Saving…"
            : dish.recipe.length === 0
              ? "Save recipe"
              : "Save as new version"}
        </Button>
      </div>
    </div>
  );
}

function RecipeVersions({ dish }: { dish: Dish }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="flex flex-col gap-2 text-xs text-ink-muted">
      <div className="flex flex-wrap items-center gap-2">
        <span>
          Version {dish.recipeVersion} · saved{" "}
          {formatDateTime(dish.recipeSavedAt)}
        </span>
        {dish.recipeVersion > 1 && (
          <Button
            variant="ghost"
            size="compact"
            aria-expanded={open}
            onClick={() => setOpen(!open)}
          >
            {open ? "Hide history" : "Show history"}
          </Button>
        )}
      </div>
      {open && (
        <ol className="flex flex-col gap-1">
          {Array.from({ length: dish.recipeVersion }, (_, i) => {
            const version = dish.recipeVersion - i;
            return (
              <li key={version}>
                Version {version} · {formatDateTime(dish.recipeSavedAt)}
                {version === dish.recipeVersion && " · current"}
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}

function RecipePanel({
  dish,
  summary,
  groups,
}: {
  dish: Dish;
  summary: PlateCost | null;
  groups: ModifierGroup[];
}) {
  const [editing, setEditing] = useState(false);
  const editable = !dish.archived;
  const hasRecipe = dish.recipe.length > 0;

  if (editing)
    return (
      <Panel
        title={
          hasRecipe
            ? `Edit recipe (version ${dish.recipeVersion})`
            : "New recipe"
        }
        description={RECIPE_HINT}
      >
        <RecipeEditor dish={dish} onDone={() => setEditing(false)} />
      </Panel>
    );

  return (
    <Panel
      title="Recipe & plate cost"
      description={RECIPE_HINT}
      actions={
        editable &&
        hasRecipe && (
          <Button
            variant="plain"
            size="compact"
            className="gap-1.5"
            onClick={() => setEditing(true)}
          >
            <PencilIcon size={16} /> Edit recipe
          </Button>
        )
      }
    >
      {!hasRecipe ? (
        // PRD NR-17: a dish with no recipe can't be sold at any outlet. The
        // whole notice is in the warning colour, as the dish is off the tills.
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-warning-line bg-(--alert-warning) px-4 py-3"
        >
          <div className="flex items-start gap-2">
            <TriangleAlertIcon
              size={20}
              aria-hidden="true"
              fill="currentColor"
              stroke="white"
              className="mt-0.5 shrink-0 text-warning"
            />
            <p className="text-sm text-ink">
              <span className="font-semibold">Not on sale.</span> A dish with
              no recipe can&rsquo;t be sold at any outlet. Add its recipe to
              put it on the tills.
            </p>
          </div>
          {editable && (
            <Button
              size="compact"
              className="gap-1.5"
              onClick={() => setEditing(true)}
            >
              <PlusIcon size={16} /> Add recipe
            </Button>
          )}
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {summary !== null && (
            <CostSummary summary={summary} price={dish.prices.dine_in ?? null} />
          )}
          <RecipeTable dish={dish} />
          <OptionCosts dish={dish} groups={groups} />
          <RecipeVersions dish={dish} />
        </div>
      )}
    </Panel>
  );
}

function DishScreen({ dishId }: { dishId: string }) {
  const dishQuery = useDish(dishId);
  const categoriesQuery = useCategories();
  const groupsQuery = useModifierGroups();
  const costQuery = usePlateCost(dishId);
  const [dialog, setDialog] = useState<"edit" | "archive" | null>(null);
  const queryClient = useQueryClient();
  const [imageProblem, setImageProblem] = useState<string | null>(null);
  const [uploading, runUpload] = usePending();
  const [removing, runRemove] = usePending();

  const queries = [dishQuery, categoriesQuery, groupsQuery];
  if (queries.some((q) => q.isPending))
    return <LoadingRows label="Loading dish…" />;
  if (dishQuery.data === null)
    return (
      <EmptyState
        title="Dish not found"
        description="Go back to the menu and pick one from the list."
      />
    );
  if (!dishQuery.data || !categoriesQuery.data || !groupsQuery.data)
    return (
      <ErrorState
        title="Could not load this dish."
        onRetry={() => queries.forEach((q) => void q.refetch())}
      />
    );

  const dish = dishQuery.data;
  const category = categoriesQuery.data.find((c) => c.id === dish.categoryId);

  return (
    <section>
      <PageHeader
        parent={{ to: "/menu", label: "Menu" }}
        title={dish.name}
        description={`${dish.code} · ${category?.name ?? "No category"}`}
        actions={
          dish.archived ? (
            <StatusBadge tone="neutral">Archived</StatusBadge>
          ) : (
            <>
              <Button variant="plain" onClick={() => setDialog("archive")}>
                Archive
              </Button>
              <Button
                variant="plain"
                className="gap-1.5"
                onClick={() => setDialog("edit")}
              >
                <PencilIcon size={18} /> Edit dish
              </Button>
            </>
          )
        }
      />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Panel title="Prices">
          <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
            {CHANNELS.map((channel) => (
              <div key={channel} className="contents">
                <dt className="text-ink-muted">{CHANNEL_LABEL[channel]}</dt>
                <dd className="font-mono text-ink">
                  <Price value={dish.prices[channel]} />
                </dd>
              </div>
            ))}
            <dt className="text-ink-muted">Sort</dt>
            <dd className="font-mono text-ink">{dish.sort}</dd>
            <dt className="text-ink-muted">Last changed</dt>
            <dd className="text-ink">{formatDateTime(dish.updatedAt)}</dd>
          </dl>
        </Panel>
        <Panel
          title="Image"
          description="Shown on the till. JPEG, PNG or WebP, up to 2 MB."
        >
          <div className="flex items-start gap-4">
            <DishThumb
              url={dish.imageUrl}
              name={dish.name}
              className="size-28"
            />
            <div className="flex flex-col items-start gap-2">
              {!dish.archived && (
                <label
                  className={`inline-flex h-8 items-center rounded-md border border-line-control bg-surface px-3 text-sm font-medium text-ink-strong focus-within:focus-ring ${
                    uploading || removing
                      ? "pointer-events-none opacity-60"
                      : "cursor-pointer hover:bg-fill-hover"
                  }`}
                >
                  <input
                    type="file"
                    accept={IMAGE_TYPES.join(",")}
                    className="sr-only"
                    disabled={uploading || removing}
                    onChange={(event) => {
                      const picked = event.target.files?.[0];
                      event.target.value = "";
                      if (picked === undefined) return;
                      const problem = imageError(picked);
                      setImageProblem(problem);
                      if (problem === null)
                        runUpload(() => toast.success("Image saved"));
                    }}
                  />
                  {uploading
                    ? "Uploading…"
                    : dish.imageUrl === null
                      ? "Upload image"
                      : "Replace image"}
                </label>
              )}
              {dish.imageUrl !== null && !dish.archived && (
                <Button
                  variant="ghost"
                  size="compact"
                  disabled={uploading || removing}
                  onClick={() => {
                    setImageProblem(null);
                    runRemove(() => toast.success("Image removed"));
                  }}
                >
                  {removing ? "Removing…" : "Remove image"}
                </Button>
              )}
              {imageProblem !== null && (
                <p role="alert" className="text-sm font-medium text-error-text">
                  {imageProblem}
                </p>
              )}
            </div>
          </div>
        </Panel>
        <div className="lg:col-span-2">
          <RecipePanel
            dish={dish}
            summary={costQuery.data ?? null}
            groups={groupsQuery.data}
          />
        </div>
        <div className="lg:col-span-2">
          <GroupsPanel
            key={dish.groupIds.join()}
            dish={dish}
            groups={groupsQuery.data}
          />
        </div>
      </div>
      {dialog === "archive" && (
        <ConfirmDialog
          title={`Archive ${dish.name}?`}
          description="Tills stop showing it within a minute. This cannot be undone from the console."
          confirmLabel="Archive"
          destructive
          onConfirm={() => {
            archiveDish(dish.id);
            void queryClient.invalidateQueries({ queryKey: ["dishes"] });
            setDialog(null);
            toast.success(`${dish.name} archived`);
          }}
          onClose={() => setDialog(null)}
        />
      )}
    </section>
  );
}

export default function DishRoute({ params }: Route.ComponentProps) {
  return (
    <PermissionGate permission="edit_menu">
      <DishScreen key={params.dishId} dishId={params.dishId} />
    </PermissionGate>
  );
}
