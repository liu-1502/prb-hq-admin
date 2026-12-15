import { useQueryClient } from "@tanstack/react-query";
import { Fragment, useId, useState } from "react";
import { Link, useSearchParams } from "react-router";
import {
  ArrowDownIcon,
  ArrowUpIcon,
  ChevronRightIcon,
  PlusIcon,
  Trash2Icon,
  UploadIcon,
} from "lucide-react";
import type { Route } from "./+types/menu";

import { ConfirmDialog } from "~/components/confirm-dialog";
import { DishThumb } from "~/components/dish-thumb";
import { FilterBar, SearchInput } from "~/components/filter-bar";
import { TablePagination } from "~/components/pagination";
import { PermissionGate } from "~/components/permission-gate";
import { RowAction } from "~/components/row-action";
import { ROW_LINK, RowChevron, useRowLink } from "~/components/row-link";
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
import { Button, buttonClasses } from "~/components/ui/button";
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
import { Input, InputGroup, InputPrefix } from "~/components/ui/input";
import { Select } from "~/components/ui/select";
import { Switch } from "~/components/ui/switch";
import { Checkbox } from "~/components/ui/checkbox";
import {
  hasLineErrors,
  NO_PICK,
  RecipeLinesEditor,
  toDraftLines,
  validateLines,
  type DraftLine,
} from "~/components/recipe-lines";
import { Tabs, TabsList, TabsPanel, TabsTab } from "~/components/ui/tabs";
import { toast } from "~/components/ui/toast";
import {
  formatCount,
  formatList,
  formatMoney,
  formatPercent,
} from "~/lib/format";
import { cn } from "~/lib/cn";
import { parseCsv } from "~/lib/csv-parse";
import { mockDelay, usePending } from "~/lib/pending";
import { IMAGE_TYPES, imageError } from "~/lib/image";
import {
  archiveCategory,
  archiveModifierGroup,
  saveCategory,
  saveDish,
  saveModifierGroup,
  useAllStockItems,
  useCategories,
  useDishes,
  useModifierGroups,
  usePlateCosts,
  type PlateCost,
} from "~/mock/queries";
import type {
  Category,
  Channel,
  Dish,
  ModifierGroup,
  ModifierOption,
  StockItem,
} from "~/mock/types";

export const meta: Route.MetaFunction = () => [{ title: "Menu · PRB HQ Admin" }];

const ALL = "all";
const PAGE_SIZE = 20;
const CHANNELS: Channel[] = ["dine_in", "takeaway"];
const CHANNEL_LABEL: Record<Channel, string> = {
  dine_in: "Dine-in",
  takeaway: "Takeaway",
};

const BAND_TONE = { ok: "success", warn: "warning", high: "error" } as const;

function Price({ value }: { value: string | undefined }) {
  if (value === undefined)
    return <span className="text-ink-muted">Not sold</span>;
  return <>{formatMoney(value)}</>;
}

/**
 * Food cost in the list: plain when it is within 30%, a badge only when it is
 * not (warning to 35%, error above). A colour on every row hid the few that
 * need a look among the many that don't.
 */
function FoodCostBadge({ cost }: { cost: PlateCost }) {
  if (cost.foodCostPct === null || cost.band === null)
    return <span className="text-ink-muted">—</span>;
  if (cost.band === "ok")
    return (
      <span className="font-mono tabular-nums">
        {formatPercent(cost.foodCostPct)}
      </span>
    );
  return (
    <StatusBadge tone={BAND_TONE[cost.band]}>
      {formatPercent(cost.foodCostPct)}
    </StatusBadge>
  );
}

/** Columns the dish list sorts by. "category" is the menu's own order. */
type DishSortKey = "category" | "name" | "dine_in" | "takeaway" | "plate" | "food";
type DishSort = { key: DishSortKey; dir: "asc" | "desc" };

/** Words first A→Z; amounts highest first, as you look for the costly ones. */
const FIRST_DIR: Record<DishSortKey, DishSort["dir"]> = {
  category: "asc",
  name: "asc",
  dine_in: "desc",
  takeaway: "desc",
  plate: "desc",
  food: "desc",
};

/** Food cost filter: by the bands the badge shows. */
const COST_FILTERS = [
  { value: "any", label: "Any food cost" },
  { value: "warn", label: "Above 30%" },
  { value: "high", label: "Above 35%" },
] as const;
type CostFilter = (typeof COST_FILTERS)[number]["value"];

function CostCells({
  cost,
  hasRecipe,
}: {
  cost: PlateCost | null | "loading" | "error";
  hasRecipe: boolean;
}) {
  if (cost === "loading" || cost === "error") {
    const mark = cost === "loading" ? "…" : "—";
    return (
      <>
        <TableCell align="right" className="text-ink-muted">
          {mark}
        </TableCell>
        <TableCell align="right" className="text-ink-muted">
          {mark}
        </TableCell>
      </>
    );
  }
  // No recipe: the dish can't be sold (PRD NR-17), so say so in the warning
  // colour. A recipe with no dine-in price has a plate cost but no food cost.
  if (!hasRecipe || cost === null)
    return (
      <>
        <TableCell align="right" className="text-warning-text">
          No recipe
        </TableCell>
        <TableCell align="right" className="text-ink-muted">
          —
        </TableCell>
      </>
    );
  if (cost.foodCostPct === null)
    return (
      <>
        <TableCell align="right" mono emphasis="quiet">
          {formatMoney(cost.plateCost)}
        </TableCell>
        <TableCell align="right" className="text-ink-muted">
          —
        </TableCell>
      </>
    );
  return (
    <>
      <TableCell align="right" mono emphasis="quiet">
        <span className="inline-flex flex-col items-end">
          <span>{formatMoney(cost.plateCost)}</span>
          {cost.missingCosts.length > 0 && (
            <span className="font-sans text-xs text-warning-text">
              Some costs missing
            </span>
          )}
        </span>
      </TableCell>
      <TableCell align="right">
        <FoodCostBadge cost={cost} />
      </TableCell>
    </>
  );
}

function validatePrice(value: string) {
  return /^\d+(\.\d{1,2})?$/.test(value.trim())
    ? null
    : "Enter an amount of 0 or more, with up to 2 decimals.";
}

function validateSort(value: string) {
  return value.trim() === "" || /^\d+$/.test(value.trim())
    ? null
    : "Enter a whole number, 0 or more.";
}

function ImagePicker({
  file,
  onChange,
}: {
  file: File | null;
  onChange: (file: File | null) => void;
}) {
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState<string | null>(null);

  function onFile(event: React.ChangeEvent<HTMLInputElement>) {
    const picked = event.target.files?.[0];
    event.target.value = "";
    if (picked === undefined) return;
    const problem = imageError(picked);
    setError(problem);
    if (problem !== null) return;
    const reader = new FileReader();
    reader.onload = () =>
      setPreview(typeof reader.result === "string" ? reader.result : null);
    reader.readAsDataURL(picked);
    onChange(picked);
  }

  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-sm font-semibold text-ink">Image</span>
      <div className="flex items-center gap-3">
        <DishThumb
          url={file === null ? null : preview}
          name={file?.name ?? "New dish"}
          className="size-16"
        />
        <div className="flex flex-col items-start gap-1">
          <div className="flex items-center gap-2">
            <label
              className={buttonClasses(
                "plain",
                "compact",
                "focus-within:focus-ring",
              )}
            >
              <input
                type="file"
                accept={IMAGE_TYPES.join(",")}
                className="sr-only"
                onChange={onFile}
              />
              {file === null ? "Choose image" : "Change image"}
            </label>
            {file !== null && (
              <Button
                type="button"
                variant="ghost"
                size="compact"
                onClick={() => {
                  onChange(null);
                  setPreview(null);
                }}
              >
                Remove
              </Button>
            )}
          </div>
          <span className="text-xs text-ink-muted">
            Optional. JPEG, PNG or WebP, up to 2 MB. Shown on the till.
          </span>
        </div>
      </div>
      {error !== null && (
        <p role="alert" className="text-sm font-medium text-error-text">
          {error}
        </p>
      )}
    </div>
  );
}

/** Under each price: blank means the dish is not sold on that channel. */
const NOT_SOLD: Record<Channel, string> = {
  dine_in: "Blank if not sold dine-in.",
  takeaway: "Blank if not sold for takeaway.",
};

function PriceFields({
  draft,
  errors,
  onChange,
}: {
  draft: Record<Channel, string>;
  errors: Partial<Record<Channel, string | null>>;
  onChange: (next: Record<Channel, string>) => void;
}) {
  return (
    <div className="grid grid-cols-2 items-start gap-4">
      {CHANNELS.map((channel) => (
        <Field
          key={channel}
          label={`${CHANNEL_LABEL[channel]} price`}
          hint={NOT_SOLD[channel]}
          error={errors[channel] ?? null}
        >
          {({ id, describedBy, invalid }) => (
            <InputGroup>
              <InputPrefix>RM</InputPrefix>
              <Input
                placeholder="0.00"
                id={id}
                inputMode="decimal"
                value={draft[channel]}
                onChange={(e) =>
                  onChange({ ...draft, [channel]: e.target.value })
                }
                aria-invalid={invalid || undefined}
                aria-describedby={describedBy}
              />
            </InputGroup>
          )}
        </Field>
      ))}
    </div>
  );
}

function DishForm({
  dish,
  categories,
  onClose,
}: {
  dish: Dish | null;
  categories: Category[];
  onClose: () => void;
}) {
  const pickable = categories.filter(
    (c) => !c.archived || c.id === dish?.categoryId,
  );
  const [code, setCode] = useState(dish?.code ?? "");
  const [name, setName] = useState(dish?.name ?? "");
  const [categoryId, setCategoryId] = useState(
    dish?.categoryId ?? pickable[0]?.id ?? "",
  );
  const [sort, setSort] = useState(dish === null ? "" : String(dish.sort));
  const [prices, setPrices] = useState<Record<Channel, string>>({
    dine_in: dish?.prices.dine_in ?? "",
    takeaway: dish?.prices.takeaway ?? "",
  });
  const [image, setImage] = useState<File | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const bothBlank =
    prices.dine_in.trim() === "" && prices.takeaway.trim() === "";
  const priceOf = (value: string) =>
    value.trim() === "" ? null : validatePrice(value);
  const errors = {
    code: code.trim() === "" ? "Enter a code." : null,
    name: name.trim() === "" ? "Enter a name." : null,
    categoryId: categoryId === "" ? "Choose a category." : null,
    dine_in: bothBlank
      ? "Enter a price for at least one channel."
      : priceOf(prices.dine_in),
    takeaway: priceOf(prices.takeaway),
    sort: validateSort(sort),
  };
  const errorFor = (value: string | null) => (submitted ? value : null);
  const [pending, run] = usePending();
  const queryClient = useQueryClient();

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="w-[560px]">
        <form
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            setSubmitted(true);
            if (Object.values(errors).some((e) => e !== null)) return;
            run(() => {
              const money = (v: string) =>
                v.trim() === "" ? undefined : Number(v.trim()).toFixed(2);
              const dineIn = money(prices.dine_in);
              const takeaway = money(prices.takeaway);
              saveDish({
                id: dish?.id ?? null,
                code: code.trim().toUpperCase(),
                name: name.trim(),
                categoryId,
                prices: {
                  ...(dineIn === undefined ? {} : { dine_in: dineIn }),
                  ...(takeaway === undefined ? {} : { takeaway }),
                },
                sort: sort.trim() === "" ? 0 : Number(sort.trim()),
                imageUrl: image === null ? undefined : URL.createObjectURL(image),
              });
              void queryClient.invalidateQueries({ queryKey: ["dishes"] });
              void queryClient.invalidateQueries({ queryKey: ["plate-costs"] });
              if (dish === null)
                toast.success(`${name.trim()} added`, {
                  description: "Add modifier groups and a recipe here.",
                });
              else toast.success(`${name.trim()} saved`);
              onClose();
            });
          }}
        >
          <DialogHeader>
            <DialogTitle>{dish === null ? "New dish" : "Edit dish"}</DialogTitle>
            {/* Each price says what its blank means, under the field. */}
            <DialogDescription>
              Tills pick up changes within a minute.
            </DialogDescription>
          </DialogHeader>
          {/* One grid of two equal columns, so every field lines up with the
              ones above it: name and code, category and sort, the two
              prices; the image across both. Name leads: it is how people
              know the dish. */}
          <DialogBody className="gap-5">
            <div className="grid grid-cols-2 items-start gap-4">
              <Field label="Name" error={errorFor(errors.name)}>
                {({ id, describedBy, invalid }) => (
                  <Input
                    placeholder="e.g. Nasi Lemak Biasa"
                    id={id}
                    autoFocus={dish === null}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    aria-invalid={invalid || undefined}
                    aria-describedby={describedBy}
                  />
                )}
              </Field>
              <Field
                label="Code"
                // Said on edit too, where the field is locked, so the
                // grey box has a reason.
                hint="Can’t be changed once saved."
                error={errorFor(errors.code)}
              >
                {({ id, describedBy, invalid }) => (
                  <Input
                    placeholder="e.g. NL01"
                    id={id}
                    value={code}
                    disabled={dish !== null}
                    autoCapitalize="characters"
                    spellCheck={false}
                    onChange={(e) => setCode(e.target.value)}
                    aria-invalid={invalid || undefined}
                    aria-describedby={describedBy}
                  />
                )}
              </Field>
            </div>
            <div className="grid grid-cols-2 items-start gap-4">
              <Field label="Category" error={errorFor(errors.categoryId)}>
                {({ id, describedBy, invalid }) =>
                  pickable.length === 0 ? (
                    <Input
                      id={id}
                      value="Add a category first"
                      disabled
                      aria-describedby={describedBy}
                    />
                  ) : (
                    <Select
                      id={id}
                      describedBy={describedBy}
                      invalid={invalid}
                      value={categoryId}
                      onChange={setCategoryId}
                      options={pickable.map((c) => ({
                        value: c.id,
                        label: c.name,
                      }))}
                    />
                  )
                }
              </Field>
              <Field
                label="Sort"
                hint="Lower numbers show first. Blank = 0."
                error={errorFor(errors.sort)}
              >
                {({ id, describedBy, invalid }) => (
                  <Input
                    placeholder="e.g. 10"
                    id={id}
                    inputMode="numeric"
                    value={sort}
                    onChange={(e) => setSort(e.target.value)}
                    aria-invalid={invalid || undefined}
                    aria-describedby={describedBy}
                  />
                )}
              </Field>
            </div>
            <PriceFields
              draft={prices}
              errors={{
                dine_in: errorFor(errors.dine_in),
                takeaway: errorFor(errors.takeaway),
              }}
              onChange={setPrices}
            />
            {dish === null && (
              <ImagePicker file={image} onChange={setImage} />
            )}
          </DialogBody>
          <DialogFooter>
            <Button type="button" variant="plain" onClick={onClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={pickable.length === 0 || pending}
            >
              {pending ? "Saving…" : dish === null ? "Create" : "Save"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/*
 * The dish list keeps its table on a narrower page by dropping, in turn,
 * what is least needed to judge a dish's price and cost: the modifier groups
 * (they are on the dish's page), then the Category column (said under the
 * code instead). Container widths, so it follows the space the list has, not
 * the window; the table turns to cards only once even that does not fit.
 */
const HIDE_NARROWER = "@max-[62rem]/dishes:hidden";
const HIDE_NARROW = "@max-[50rem]/dishes:hidden";
const SHOW_NARROW = "hidden @max-[50rem]/dishes:inline";

function DishTable({
  rows,
  groups,
  categoryName,
  sort = null,
  onSort,
}: {
  rows: Dish[];
  groups: ModifierGroup[];
  /** null hides the Category column, for the table nested under a category. */
  categoryName: ((id: string) => string) | null;
  /** Given, the headers sort the list (the Dishes tab); not under a category. */
  sort?: DishSort | null;
  onSort?: (key: DishSortKey) => void;
}) {
  const costs = usePlateCosts();
  const rowLink = useRowLink();
  const head = (key: DishSortKey) =>
    onSort === undefined
      ? {}
      : {
          sortable: true,
          direction: sort?.key === key ? sort.dir : null,
          onClick: () => onSort(key),
        };
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead {...head("name")}>Dish</TableHead>
          {categoryName !== null && (
            <TableHead {...head("category")} className={HIDE_NARROW}>
              Category
            </TableHead>
          )}
          <TableHead align="right" {...head("dine_in")}>
            Dine-in
          </TableHead>
          <TableHead align="right" {...head("takeaway")}>
            Takeaway
          </TableHead>
          <TableHead align="right" {...head("plate")}>
            Plate cost
          </TableHead>
          <TableHead align="right" {...head("food")}>
            Food cost
          </TableHead>
          <TableHead className={HIDE_NARROWER}>Modifier groups</TableHead>
          <TableHead align="right">
            <span className="sr-only">Open</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((dish) => {
          const link = rowLink(`/menu/${dish.id}`);
          return (
          <TableRow
            key={dish.id}
            className={cn(dish.archived && "text-ink-muted", link.className)}
            onClick={link.onClick}
          >
            <TableCell>
              <div className="flex items-center gap-3">
                <DishThumb url={dish.imageUrl} name={dish.name} />
                <div className="flex flex-col">
                  <Link
                    to={`/menu/${dish.id}`}
                    className={ROW_LINK}
                  >
                    {dish.name}
                  </Link>
                  <span className="text-xs text-ink-muted">
                    <span className="font-mono">{dish.code}</span>
                    {categoryName !== null && (
                      // The Category column's place, once it is hidden.
                      <span className={SHOW_NARROW}>
                        {" · "}
                        {categoryName(dish.categoryId)}
                      </span>
                    )}
                  </span>
                </div>
                {dish.archived ? (
                  <StatusBadge tone="neutral">Archived</StatusBadge>
                ) : (
                  dish.recipe.length === 0 && (
                    // PRD NR-17: a dish with no recipe can't be sold anywhere.
                    <StatusBadge tone="warning">Not on sale</StatusBadge>
                  )
                )}
              </div>
            </TableCell>
            {categoryName !== null && (
              <TableCell emphasis="quiet" className={HIDE_NARROW}>
                {categoryName(dish.categoryId)}
              </TableCell>
            )}
            <TableCell align="right" mono emphasis="strong">
              <Price value={dish.prices.dine_in} />
            </TableCell>
            <TableCell align="right" mono>
              <Price value={dish.prices.takeaway} />
            </TableCell>
            <CostCells
              hasRecipe={dish.recipe.length > 0}
              cost={
                costs.isPending
                  ? "loading"
                  : costs.isError
                    ? "error"
                    : (costs.data.get(dish.id) ?? null)
              }
            />
            <TableCell emphasis="quiet" className={HIDE_NARROWER}>
              {dish.groupIds.length === 0 ? (
                <span className="text-ink-muted">None</span>
              ) : (
                dish.groupIds
                  .map((id) => groups.find((g) => g.id === id)?.name ?? id)
                  .join(", ")
              )}
            </TableCell>
            <TableCell align="right">
              <RowChevron />
            </TableCell>
          </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}

function DishesTab({
  dishes,
  categories,
  groups,
}: {
  dishes: Dish[];
  categories: Category[];
  groups: ModifierGroup[];
}) {
  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState(ALL);
  const [showArchived, setShowArchived] = useState(false);
  const [page, setPage] = useState(0);
  const [creating, setCreating] = useState(false);
  const [costFilter, setCostFilter] = useState<CostFilter>("any");
  const [sort, setSort] = useState<DishSort>({ key: "category", dir: "asc" });
  const costs = usePlateCosts();

  const categoryName = (id: string) =>
    categories.find((c) => c.id === id)?.name ?? "—";
  const categoryIndex = (id: string) => categories.findIndex((c) => c.id === id);
  // A dish with no recipe has no cost to sort or filter by.
  const costOf = (dish: Dish) =>
    dish.recipe.length === 0 ? null : (costs.data?.get(dish.id) ?? null);
  const sortValue = (dish: Dish): number | string | null => {
    switch (sort.key) {
      case "category":
        return categoryIndex(dish.categoryId);
      case "name":
        return dish.name.toLowerCase();
      case "dine_in":
      case "takeaway": {
        const price = dish.prices[sort.key];
        return price === undefined ? null : Number(price);
      }
      case "plate": {
        const cost = costOf(dish);
        return cost === null ? null : Number(cost.plateCost);
      }
      case "food":
        return costOf(dish)?.foodCostPct ?? null;
    }
  };
  const onSort = (key: DishSortKey) =>
    reset(() =>
      setSort((now) =>
        now.key === key
          ? { key, dir: now.dir === "asc" ? "desc" : "asc" }
          : { key, dir: FIRST_DIR[key] },
      ),
    );

  const needle = search.trim().toLowerCase();
  const rows = dishes
    .filter(
      (dish) =>
        (showArchived || !dish.archived) &&
        (categoryId === ALL || dish.categoryId === categoryId) &&
        (costFilter === "any" ||
          (costFilter === "warn"
            ? costOf(dish)?.band === "warn" || costOf(dish)?.band === "high"
            : costOf(dish)?.band === "high")) &&
        (needle === "" ||
          dish.name.toLowerCase().includes(needle) ||
          dish.code.toLowerCase().includes(needle)),
    )
    .map((dish) => ({ dish, value: sortValue(dish) }))
    // Dishes with nothing to sort by (not sold there, no recipe) go last
    // either way; ties keep the menu's order.
    .sort((a, b) => {
      if (a.value === null || b.value === null)
        return a.value === null ? (b.value === null ? 0 : 1) : -1;
      const order =
        typeof a.value === "string"
          ? a.value.localeCompare(String(b.value))
          : a.value - Number(b.value);
      return (
        (sort.dir === "asc" ? order : -order) ||
        categoryIndex(a.dish.categoryId) - categoryIndex(b.dish.categoryId)
      );
    })
    .map(({ dish }) => dish);

  const pageCount = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const pageIndex = Math.min(page, pageCount - 1);
  const visible = rows.slice(pageIndex * PAGE_SIZE, (pageIndex + 1) * PAGE_SIZE);

  const reset = (apply: () => void) => {
    apply();
    setPage(0);
  };

  return (
    <>
      <FilterBar>
        <SearchInput
          value={search}
          onChange={(next) => reset(() => setSearch(next))}
          placeholder="Search name or code"
          minWidth="25rem"
        />
        <Select
          label="Category"
          className="w-48"
          value={categoryId}
          onChange={(next) => reset(() => setCategoryId(next))}
          options={[
            { value: ALL, label: "All categories" },
            ...categories
              .filter((c) => !c.archived)
              .map((c) => ({ value: c.id, label: c.name })),
          ]}
        />
        <Select
          label="Food cost"
          className="w-40"
          value={costFilter}
          onChange={(next) => reset(() => setCostFilter(next as CostFilter))}
          options={COST_FILTERS.map((f) => ({ value: f.value, label: f.label }))}
        />
        <label className="flex items-center gap-2 text-sm text-ink">
          <Switch
            checked={showArchived}
            onCheckedChange={(next) => reset(() => setShowArchived(next))}
          />{" "}
          Show archived
        </label>
        <Button className="ml-auto gap-1.5" onClick={() => setCreating(true)}>
          <PlusIcon size={18} /> New dish
        </Button>
      </FilterBar>
      {rows.length === 0 ? (
        <EmptyState
          title="No dishes found"
          description={
            dishes.length === 0
              ? "Add the first dish, or import a CSV."
              : "Try another search, category or food cost."
          }
        />
      ) : (
        <>
          <div className="@container/dishes">
            <DishTable
              rows={visible}
              groups={groups}
              // One category picked: its name would repeat on every row.
              categoryName={categoryId === ALL ? categoryName : null}
              sort={sort}
              onSort={onSort}
            />
          </div>
          <TablePagination
            rowCount={rows.length}
            noun={["dish", "dishes"]}
            pageIndex={pageIndex}
            pageCount={pageCount}
            canPrevious={pageIndex > 0}
            canNext={pageIndex < pageCount - 1}
            onPrevious={() => setPage(pageIndex - 1)}
            onNext={() => setPage(pageIndex + 1)}
          />
        </>
      )}
      {creating && (
        <DishForm
          dish={null}
          categories={categories}
          onClose={() => setCreating(false)}
        />
      )}
    </>
  );
}

function CategoryForm({
  category,
  onClose,
}: {
  category: Category | null;
  onClose: () => void;
}) {
  const [name, setName] = useState(category?.name ?? "");
  const [sort, setSort] = useState(
    category === null ? "" : String(category.sort),
  );
  const [submitted, setSubmitted] = useState(false);
  const [pending, run] = usePending();
  const queryClient = useQueryClient();
  const error = name.trim() === "" ? "Enter a name." : null;
  const sortError = /^\d*$/.test(sort.trim()) ? null : "Enter a whole number.";

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="w-[440px]">
        <form
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            setSubmitted(true);
            if (error !== null || sortError !== null) return;
            run(() => {
              const trimmed = sort.trim();
              saveCategory({
                id: category?.id ?? null,
                name: name.trim(),
                sort: trimmed === "" ? 0 : Number(trimmed),
              });
              void queryClient.invalidateQueries({ queryKey: ["categories"] });
              toast.success(
                category === null
                  ? `${name.trim()} created`
                  : `${name.trim()} saved`,
              );
              onClose();
            });
          }}
        >
          <DialogHeader>
            <DialogTitle>
              {category === null ? "New category" : "Edit category"}
            </DialogTitle>
            <DialogDescription>
              The till groups dishes by category, lowest sort number first.
            </DialogDescription>
          </DialogHeader>
          <DialogBody className="gap-4">
            <Field label="Name" error={submitted ? error : null}>
              {({ id, describedBy, invalid }) => (
                <Input
                  placeholder="e.g. Rice"
                  id={id}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  aria-invalid={invalid || undefined}
                  aria-describedby={describedBy}
                />
              )}
            </Field>
            <Field
              label="Sort"
              hint="Blank = 0."
              error={submitted ? sortError : null}
            >
              {({ id, describedBy, invalid }) => (
                <Input
                  placeholder="e.g. 10"
                  id={id}
                  inputMode="numeric"
                  value={sort}
                  onChange={(e) => setSort(e.target.value)}
                  aria-invalid={invalid || undefined}
                  aria-describedby={describedBy}
                />
              )}
            </Field>
          </DialogBody>
          <DialogFooter>
            <Button type="button" variant="plain" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? "Saving…" : category === null ? "Create" : "Save"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

type CategoryDialog =
  | { kind: "form"; category: Category | null }
  | { kind: "archive"; category: Category };

function CategoriesTab({
  categories,
  dishes,
  groups,
}: {
  categories: Category[];
  dishes: Dish[];
  groups: ModifierGroup[];
}) {
  const [params, setParams] = useSearchParams();
  const [showArchived, setShowArchived] = useState(false);
  const [dialog, setDialog] = useState<CategoryDialog | null>(null);
  const queryClient = useQueryClient();

  const rows = categories.filter((c) => showArchived || !c.archived);
  const liveCount = (id: string) =>
    dishes.filter((d) => d.categoryId === id && !d.archived).length;
  const dishesIn = (id: string) =>
    dishes.filter((d) => d.categoryId === id && (showArchived || !d.archived));

  const open = new Set(
    (params.get("open") ?? "").split(",").filter((x) => x !== ""),
  );

  function toggle(id: string) {
    const next = new Set(open);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    const search = new URLSearchParams(params);
    if (next.size === 0) search.delete("open");
    else search.set("open", [...next].join(","));
    setParams(search, { replace: true });
  }

  return (
    <>
      <FilterBar>
        <label className="flex items-center gap-2 text-sm text-ink">
          <Switch checked={showArchived} onCheckedChange={setShowArchived} />{" "}
          Show archived
        </label>
        <Button
          className="ml-auto gap-1.5"
          onClick={() => setDialog({ kind: "form", category: null })}
        >
          <PlusIcon size={18} /> New category
        </Button>
      </FilterBar>
      {rows.length === 0 ? (
        <EmptyState
          title="No categories yet"
          description="Add a category before the first dish."
        />
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Category</TableHead>
              <TableHead align="right">Dishes</TableHead>
              <TableHead align="right">Sort</TableHead>
              <TableHead align="right">
                <span className="sr-only">Actions</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((category) => {
              const expanded = open.has(category.id);
              const inside = dishesIn(category.id);
              return (
                <Fragment key={category.id}>
                  <TableRow
                    className={category.archived ? "text-ink-muted" : undefined}
                  >
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          aria-expanded={expanded}
                          aria-controls={`category-dishes-${category.id}`}
                          onClick={() => toggle(category.id)}
                          className="-ml-1 flex items-center gap-1.5 rounded-xs px-1 font-medium text-ink-strong outline-none hover:text-accent-700 focus-visible:focus-ring"
                        >
                          <ChevronRightIcon
                            size={16}
                            aria-hidden="true"
                            className={`text-ink-muted transition-transform ${expanded ? "rotate-90" : ""}`}
                          />
                          {category.name}
                        </button>
                        {category.archived && (
                          <StatusBadge tone="neutral">Archived</StatusBadge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell align="right">
                      <Button
                        variant="ghost"
                        size="compact"
                        aria-label={`${expanded ? "Hide" : "Show"} dishes in ${category.name}`}
                        onClick={() => toggle(category.id)}
                      >
                        {formatCount(liveCount(category.id), [
                          "dish",
                          "dishes",
                        ])}
                      </Button>
                    </TableCell>
                    <TableCell align="right" mono emphasis="quiet">
                      {category.sort}
                    </TableCell>
                    <TableCell align="right">
                      {!category.archived && (
                        <div className="flex justify-end gap-2">
                          <RowAction
                            kind="edit"
                            aria-label={`Edit ${category.name}`}
                            onClick={() => setDialog({ kind: "form", category })}
                          />
                          <RowAction
                            kind="archive"
                            aria-label={`Archive ${category.name}`}
                            onClick={() =>
                              setDialog({ kind: "archive", category })
                            }
                          />
                        </div>
                      )}
                    </TableCell>
                  </TableRow>
                  {expanded && (
                    <TableRow
                      id={`category-dishes-${category.id}`}
                      className="hover:bg-transparent"
                    >
                      <TableCell colSpan={4} className="bg-table-band p-3">
                        {inside.length === 0 ? (
                          <p className="px-1 text-sm text-ink-muted">
                            No dishes in {category.name}.
                          </p>
                        ) : (
                          <DishTable
                            rows={inside}
                            groups={groups}
                            categoryName={null}
                          />
                        )}
                      </TableCell>
                    </TableRow>
                  )}
                </Fragment>
              );
            })}
          </TableBody>
        </Table>
      )}
      {dialog?.kind === "form" && (
        <CategoryForm
          category={dialog.category}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog?.kind === "archive" && (
        <ConfirmDialog
          title={`Archive ${dialog.category.name}?`}
          description="No new dishes can go in it. This cannot be undone from the console."
          confirmLabel="Archive"
          destructive
          onConfirm={() => {
            archiveCategory(dialog.category.id);
            void queryClient.invalidateQueries({ queryKey: ["categories"] });
            toast.success(`${dialog.category.name} archived`);
            setDialog(null);
          }}
          onClose={() => setDialog(null)}
        />
      )}
    </>
  );
}

function ruleOf(group: ModifierGroup) {
  const { minPicks, maxPicks } = group;
  if (minPicks === maxPicks) return `Pick ${minPicks}`;
  if (minPicks === 0)
    return maxPicks === 0 ? "Optional" : `Pick up to ${maxPicks}`;
  return `Pick ${minPicks} to ${maxPicks}`;
}

type GroupDialog =
  | { kind: "form"; group: ModifierGroup | null }
  | { kind: "recipes"; group: ModifierGroup }
  | { kind: "archive"; group: ModifierGroup };

type OptionDraft = {
  key: string;
  id: string | null;
  label: string;
  deltas: Record<Channel, string>;
  isDefault: boolean;
  showOnTicket: boolean;
};

let optionSeq = 0;

function newOption(): OptionDraft {
  optionSeq += 1;
  return {
    key: `option-${optionSeq}`,
    id: null,
    label: "",
    deltas: { dine_in: "", takeaway: "" },
    isDefault: false,
    showOnTicket: true,
  };
}

function toGroupDraft(group: ModifierGroup | null) {
  if (group === null)
    return {
      name: "",
      minPicks: "0",
      maxPicks: "1",
      sort: "",
      options: [newOption()],
    };
  return {
    name: group.name,
    minPicks: String(group.minPicks),
    maxPicks: String(group.maxPicks),
    sort: String(group.sort),
    options: group.options.map((option) => ({
      key: option.id,
      id: option.id,
      label: option.label,
      deltas: {
        dine_in: option.priceDeltas.dine_in ?? "",
        takeaway: option.priceDeltas.takeaway ?? "",
      },
      isDefault: option.isDefault,
      showOnTicket: option.showOnTicket,
    })),
  };
}

type GroupDraft = ReturnType<typeof toGroupDraft>;

function wholeNumber(value: string) {
  return /^\d+$/.test(value.trim()) ? Number(value.trim()) : null;
}

function deltaError(value: string) {
  return value.trim() === "" || /^\d+(\.\d{1,2})?$/.test(value.trim())
    ? null
    : "0 or more, up to 2 decimals.";
}

function validateGroup(draft: GroupDraft) {
  const min = wholeNumber(draft.minPicks);
  const max = wholeNumber(draft.maxPicks);
  const preselected = draft.options.filter((o) => o.isDefault).length;
  return {
    name: draft.name.trim() === "" ? "Enter a name." : null,
    minPicks: min === null ? "Enter a whole number, 0 or more." : null,
    maxPicks:
      max === null || max < 1
        ? "Enter a whole number, 1 or more."
        : min !== null && min > max
          ? "Max must be at least min."
          : max > draft.options.length
            ? "Max cannot be more than the number of options."
            : null,
    sort: validateSort(draft.sort),
    options:
      draft.options.length === 0
        ? "Add at least one option."
        : max !== null && preselected > max
          ? `At most ${max} ${max === 1 ? "option" : "options"} can be preselected.`
          : null,
    labels: Object.fromEntries(
      draft.options.map((o) => [
        o.key,
        o.label.trim() === "" ? "Enter a label." : null,
      ]),
    ) as Record<string, string | null>,
    deltas: Object.fromEntries(
      draft.options.map((o) => [
        o.key,
        deltaError(o.deltas.dine_in) ?? deltaError(o.deltas.takeaway),
      ]),
    ) as Record<string, string | null>,
  };
}

function groupHasErrors(errors: ReturnType<typeof validateGroup>) {
  const { labels, deltas, ...rest } = errors;
  return [
    ...Object.values(rest),
    ...Object.values(labels),
    ...Object.values(deltas),
  ].some((value) => value !== null);
}

function move<T>(items: T[], from: number, to: number) {
  const next = [...items];
  const [moved] = next.splice(from, 1);
  if (moved !== undefined) next.splice(to, 0, moved);
  return next;
}

function OptionsEditor({
  options,
  errors,
  onChange,
}: {
  options: OptionDraft[];
  errors: ReturnType<typeof validateGroup> | null;
  onChange: (next: OptionDraft[]) => void;
}) {
  const uid = useId();
  const patch = (key: string, next: Partial<OptionDraft>) =>
    onChange(options.map((o) => (o.key === key ? { ...o, ...next } : o)));

  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-1 text-sm font-semibold text-ink">
        Options
      </legend>
      <div className="grid grid-cols-[1fr_7rem_7rem_6.5rem] items-center gap-2 px-2 text-xs text-ink-muted">
        <span>Label</span>
        {CHANNELS.map((channel) => (
          <span key={channel}>+ {CHANNEL_LABEL[channel]}</span>
        ))}
        <span className="sr-only">Actions</span>
      </div>
      {options.map((option, index) => {
        const labelError = errors?.labels[option.key] ?? null;
        const deltaProblem = errors?.deltas[option.key] ?? null;
        const errorId = `${uid}-${option.key}-error`;
        return (
          <div
            key={option.key}
            className="flex flex-col gap-1 rounded-md border border-line-hair p-2"
          >
            <div className="grid grid-cols-[1fr_7rem_7rem_6.5rem] items-center gap-2">
              <Input
                placeholder="e.g. Extra spicy"
                aria-label={`Option ${index + 1} label`}
                value={option.label}
                onChange={(e) => patch(option.key, { label: e.target.value })}
                aria-invalid={labelError !== null || undefined}
                aria-describedby={labelError === null ? undefined : errorId}
              />
              {CHANNELS.map((channel) => (
                <InputGroup key={channel}>
                  <InputPrefix>RM</InputPrefix>
                  <Input
                    aria-label={`Option ${index + 1} extra charge, ${CHANNEL_LABEL[channel]}`}
                    inputMode="decimal"
                    placeholder="0"
                    value={option.deltas[channel]}
                    onChange={(e) =>
                      patch(option.key, {
                        deltas: { ...option.deltas, [channel]: e.target.value },
                      })
                    }
                    aria-invalid={deltaProblem !== null || undefined}
                  />
                </InputGroup>
              ))}
              <div className="flex">
                <Button
                  type="button"
                  variant="ghost"
                  size="compact"
                  aria-label="Move up"
                  disabled={index === 0}
                  onClick={() => onChange(move(options, index, index - 1))}
                >
                  <ArrowUpIcon size={16} />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="compact"
                  aria-label="Move down"
                  disabled={index === options.length - 1}
                  onClick={() => onChange(move(options, index, index + 1))}
                >
                  <ArrowDownIcon size={16} />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="compact"
                  aria-label={`Remove ${option.label || `option ${index + 1}`}`}
                  onClick={() =>
                    onChange(options.filter((o) => o.key !== option.key))
                  }
                >
                  <Trash2Icon size={16} />
                </Button>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-4 text-sm text-ink">
              <label className="flex items-center gap-2">
                <Checkbox
                  checked={option.isDefault}
                  onCheckedChange={(next) =>
                    patch(option.key, { isDefault: next === true })
                  }
                />{" "}
                Preselected
              </label>
              <label className="flex items-center gap-2">
                <Checkbox
                  checked={option.showOnTicket}
                  onCheckedChange={(next) =>
                    patch(option.key, { showOnTicket: next === true })
                  }
                />{" "}
                Print on kitchen ticket
              </label>
              {(labelError ?? deltaProblem) !== null && (
                <span
                  id={errorId}
                  className="text-xs font-medium text-error-text"
                >
                  {labelError ?? deltaProblem}
                </span>
              )}
            </div>
          </div>
        );
      })}
      {errors?.options != null && (
        <p role="alert" className="text-xs font-medium text-error-text">
          {errors.options}
        </p>
      )}
      <Button
        type="button"
        variant="plain"
        size="compact"
        className="self-start gap-1.5"
        onClick={() => onChange([...options, newOption()])}
      >
        <PlusIcon size={16} /> Add option
      </Button>
    </fieldset>
  );
}

function GroupForm({
  group,
  onClose,
}: {
  group: ModifierGroup | null;
  onClose: () => void;
}) {
  const [draft, setDraft] = useState(() => toGroupDraft(group));
  const [submitted, setSubmitted] = useState(false);
  const [pending, run] = usePending();
  const queryClient = useQueryClient();
  const errors = validateGroup(draft);
  const errorFor = (value: string | null) => (submitted ? value : null);
  const update = (patch: Partial<GroupDraft>) =>
    setDraft((prev) => ({ ...prev, ...patch }));

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="w-[720px]">
        <form
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            setSubmitted(true);
            if (groupHasErrors(errors)) return;
            run(() => {
              saveModifierGroup({
                id: group?.id ?? null,
                name: draft.name.trim(),
                minPicks: Number(draft.minPicks.trim()),
                maxPicks: Number(draft.maxPicks.trim()),
                sort: draft.sort.trim() === "" ? 0 : Number(draft.sort.trim()),
                options: draft.options.map((o) => ({
                  id: o.id,
                  label: o.label.trim(),
                  priceDeltas: Object.fromEntries(
                    (["dine_in", "takeaway"] as const)
                      .filter((c) => o.deltas[c].trim() !== "")
                      .map((c) => [c, Number(o.deltas[c].trim()).toFixed(2)]),
                  ),
                  isDefault: o.isDefault,
                  showOnTicket: o.showOnTicket,
                })),
              });
              void queryClient.invalidateQueries({
                queryKey: ["modifier-groups"],
              });
              toast.success(
                group === null
                  ? `${draft.name.trim()} added`
                  : `${draft.name.trim()} saved`,
              );
              onClose();
            });
          }}
        >
          <DialogHeader>
            <DialogTitle>
              {group === null ? "New modifier group" : "Edit modifier group"}
            </DialogTitle>
            <DialogDescription>
              Choices the cashier picks for a dish, like temperature or spice.
              One group can go on many dishes; a change here applies to all of
              them.
            </DialogDescription>
          </DialogHeader>
          <DialogBody className="max-h-[65vh] gap-4 overflow-y-auto">
            <Field label="Name" error={errorFor(errors.name)}>
              {({ id, describedBy, invalid }) => (
                <Input
                  placeholder="e.g. Spice level"
                  id={id}
                  value={draft.name}
                  onChange={(e) => update({ name: e.target.value })}
                  aria-invalid={invalid || undefined}
                  aria-describedby={describedBy}
                />
              )}
            </Field>
            <div className="grid grid-cols-3 gap-4">
              <Field
                label="Min picks"
                hint="0 = optional."
                error={errorFor(errors.minPicks)}
              >
                {({ id, describedBy, invalid }) => (
                  <Input
                    placeholder="e.g. 0"
                    id={id}
                    inputMode="numeric"
                    value={draft.minPicks}
                    onChange={(e) => update({ minPicks: e.target.value })}
                    aria-invalid={invalid || undefined}
                    aria-describedby={describedBy}
                  />
                )}
              </Field>
              <Field label="Max picks" error={errorFor(errors.maxPicks)}>
                {({ id, describedBy, invalid }) => (
                  <Input
                    placeholder="e.g. 1"
                    id={id}
                    inputMode="numeric"
                    value={draft.maxPicks}
                    onChange={(e) => update({ maxPicks: e.target.value })}
                    aria-invalid={invalid || undefined}
                    aria-describedby={describedBy}
                  />
                )}
              </Field>
              <Field
                label="Sort"
                hint="Blank = 0."
                error={errorFor(errors.sort)}
              >
                {({ id, describedBy, invalid }) => (
                  <Input
                    placeholder="e.g. 10"
                    id={id}
                    inputMode="numeric"
                    value={draft.sort}
                    onChange={(e) => update({ sort: e.target.value })}
                    aria-invalid={invalid || undefined}
                    aria-describedby={describedBy}
                  />
                )}
              </Field>
            </div>
            <OptionsEditor
              options={draft.options}
              errors={submitted ? errors : null}
              onChange={(next) => update({ options: next })}
            />
          </DialogBody>
          <DialogFooter>
            <Button type="button" variant="plain" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? "Saving…" : group === null ? "Create" : "Save"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function OptionRecipeEditor({
  option,
  stockItems,
}: {
  option: ModifierOption;
  stockItems: StockItem[];
}) {
  const [lines, setLines] = useState<DraftLine[]>(() =>
    toDraftLines(option.recipe ?? []),
  );
  const [submitted, setSubmitted] = useState(false);
  const [pending, run] = usePending();
  const result = validateLines(lines, { allowEmpty: true });
  const saved = option.recipe ?? [];
  const unchanged =
    lines.length === saved.length &&
    lines.every(
      (line, i) =>
        line.stockItemId === saved[i]!.stockItemId &&
        line.qty.trim() === saved[i]!.qty,
    );
  const complete = lines.filter(
    (line) => line.stockItemId !== NO_PICK && line.qty.trim() !== "",
  );
  const extraCost = complete.reduce((sum, line) => {
    const item = stockItems.find((s) => s.id === line.stockItemId);
    return sum + Number(line.qty) * Number(item?.unitCost ?? 0);
  }, 0);

  return (
    <div className="flex flex-col gap-4">
      <RecipeLinesEditor
        lines={lines}
        stockItems={stockItems}
        withOptional={false}
        errors={submitted ? result.lines : null}
        onChange={setLines}
      />
      {lines.length === 0 && (
        <p className="text-sm text-ink-muted">
          No stock items: &ldquo;{option.label}&rdquo; deducts nothing.
        </p>
      )}
      <p className="text-sm text-ink">
        Extra cost per portion:{" "}
        <span className="font-mono">
          {formatMoney(extraCost, { precise: true })}
        </span>
        {lines.length !== complete.length && (
          <span className="text-ink-muted"> (complete lines only)</span>
        )}
      </p>
      <div className="flex justify-end">
        <Button
          disabled={unchanged || pending}
          onClick={() => {
            setSubmitted(true);
            if (hasLineErrors(result)) return;
            run(() => toast.success(`Recipe for ${option.label} saved`));
          }}
        >
          {pending ? "Saving…" : `Save ${option.label}`}
        </Button>
      </div>
    </div>
  );
}

function OptionRecipesDialog({
  group,
  onClose,
}: {
  group: ModifierGroup;
  onClose: () => void;
}) {
  const [optionId, setOptionId] = useState(group.options[0]?.id ?? "");
  const stockItems = useAllStockItems();
  const option = group.options.find((o) => o.id === optionId) ?? null;

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="w-[720px]">
        <DialogHeader>
          <DialogTitle>Option recipes · {group.name}</DialogTitle>
          <DialogDescription>
            Stock each option adds to a portion. It applies on every dish with
            this group. Leave an option empty when it only changes how the dish
            is made.
          </DialogDescription>
        </DialogHeader>
        <DialogBody className="max-h-[65vh] gap-4 overflow-y-auto">
          {group.options.length === 0 ? (
            <p className="text-sm text-ink-muted">This group has no options.</p>
          ) : (
            <>
              <Select
                label="Option"
                className="w-72"
                value={optionId}
                onChange={setOptionId}
                options={group.options.map((o) => ({
                  value: o.id,
                  label: o.label,
                }))}
              />
              {stockItems.isPending ? (
                <LoadingRows label="Loading stock items…" />
              ) : stockItems.isError ? (
                <ErrorState
                  title="Could not load stock items."
                  onRetry={() => void stockItems.refetch()}
                />
              ) : (
                option !== null && (
                  <OptionRecipeEditor
                    key={option.id}
                    option={option}
                    stockItems={stockItems.data}
                  />
                )
              )}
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

function GroupsTab({
  groups,
  dishes,
}: {
  groups: ModifierGroup[];
  dishes: Dish[];
}) {
  const [showArchived, setShowArchived] = useState(false);
  const [dialog, setDialog] = useState<GroupDialog | null>(null);
  const queryClient = useQueryClient();
  const rows = groups.filter((g) => showArchived || !g.archived);
  const usedBy = (id: string) =>
    dishes.filter((d) => !d.archived && d.groupIds.includes(id)).length;

  return (
    <>
      <FilterBar>
        <label className="flex items-center gap-2 text-sm text-ink">
          <Switch checked={showArchived} onCheckedChange={setShowArchived} />{" "}
          Show archived
        </label>
        <Button
          className="ml-auto gap-1.5"
          onClick={() => setDialog({ kind: "form", group: null })}
        >
          <PlusIcon size={18} /> New modifier group
        </Button>
      </FilterBar>
      {rows.length === 0 ? (
        <EmptyState
          title="No modifier groups yet"
          description="Add one, then attach it to dishes from the dish page."
        />
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Group</TableHead>
              <TableHead>Rule</TableHead>
              <TableHead>Options</TableHead>
              <TableHead align="right">Dishes</TableHead>
              <TableHead align="right">
                <span className="sr-only">Actions</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((group) => (
              <TableRow
                key={group.id}
                className={group.archived ? "text-ink-muted" : undefined}
              >
                <TableCell>
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-ink-strong">
                      {group.name}
                    </span>
                    {group.archived && (
                      <StatusBadge tone="neutral">Archived</StatusBadge>
                    )}
                  </div>
                </TableCell>
                <TableCell emphasis="quiet">{ruleOf(group)}</TableCell>
                <TableCell>
                  <span className="line-clamp-2">
                    {group.options
                      .map((o) => (o.isDefault ? `${o.label} (default)` : o.label))
                      .join(", ")}
                  </span>
                </TableCell>
                <TableCell align="right">
                  {formatCount(usedBy(group.id), ["dish", "dishes"])}
                </TableCell>
                <TableCell align="right">
                  {!group.archived && (
                    <div className="flex justify-end gap-2">
                      <RowAction
                        kind="recipes"
                        onClick={() => setDialog({ kind: "recipes", group })}
                      />
                      <RowAction
                        kind="edit"
                        aria-label={`Edit ${group.name}`}
                        onClick={() => setDialog({ kind: "form", group })}
                      />
                      <RowAction
                        kind="archive"
                        aria-label={`Archive ${group.name}`}
                        onClick={() => setDialog({ kind: "archive", group })}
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
        <GroupForm group={dialog.group} onClose={() => setDialog(null)} />
      )}
      {dialog?.kind === "recipes" && (
        <OptionRecipesDialog
          group={dialog.group}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog?.kind === "archive" && (
        <ConfirmDialog
          title={`Archive ${dialog.group.name}?`}
          description={`It can no longer be attached to dishes. ${formatCount(usedBy(dialog.group.id), ["dish uses", "dishes use"])} it now. This cannot be undone from the console.`}
          confirmLabel="Archive"
          destructive
          onConfirm={() => {
            archiveModifierGroup(dialog.group.id);
            void queryClient.invalidateQueries({
              queryKey: ["modifier-groups"],
            });
            toast.success(`${dialog.group.name} archived`);
            setDialog(null);
          }}
          onClose={() => setDialog(null)}
        />
      )}
    </>
  );
}

const TEMPLATES = {
  items: "code,name,category,price_dine_in,price_takeaway,sort,modifier_groups",
  modifiers:
    "group,min_picks,max_picks,option,price_delta_dine_in,price_delta_takeaway,is_default,show_on_ticket,sort",
} as const;

const KIND_OPTIONS = [
  { value: "modifiers", label: "Modifier groups" },
  { value: "items", label: "Dishes" },
];

const MAX_IMPORT_BYTES = 1048576;

type ImportProblem = { row: number; column: string; message: string };

type MenuDryRun = {
  created: string[];
  updated: string[];
  errors: ImportProblem[];
};

function changeLine(result: MenuDryRun) {
  const parts = [
    ...result.created.map((name) => `${name} new`),
    ...result.updated.map((name) => `${name} changed`),
  ];
  return parts.length === 0 ? "Nothing to change." : `${formatList(parts)}.`;
}

/** Stands in for the server's dry run: the header and each row, nothing written. */
function checkMenuCsv(
  kind: keyof typeof TEMPLATES,
  text: string,
  known: { dishes: Dish[]; groups: ModifierGroup[] },
): MenuDryRun {
  const expected = TEMPLATES[kind].split(",");
  const [header, ...body] = parseCsv(text);
  if (header === undefined)
    return {
      created: [],
      updated: [],
      errors: [{ row: 1, column: "", message: "The file is empty." }],
    };

  const columns = header.map((cell) => cell.trim().toLowerCase());
  const missing = expected.filter((name) => !columns.includes(name));
  if (missing.length > 0)
    return {
      created: [],
      updated: [],
      errors: [
        {
          row: 1,
          column: missing[0] ?? "",
          message: `The first line must name the columns. Missing: ${missing.join(", ")}.`,
        },
      ],
    };

  const errors: ImportProblem[] = [];
  const created: string[] = [];
  const updated: string[] = [];
  const cell = (cells: string[], name: string) =>
    cells[columns.indexOf(name)]?.trim() ?? "";
  const nameColumn = kind === "items" ? "name" : "group";
  const seen = new Set<string>();

  body.forEach((cells, index) => {
    const line = index + 2;
    const name = cell(cells, nameColumn);
    if (name === "")
      errors.push({
        row: line,
        column: nameColumn,
        message: "Enter a name.",
      });

    for (const column of expected) {
      const value = cell(cells, column);
      if (
        (column.startsWith("price") || column.startsWith("price_delta")) &&
        value !== "" &&
        !/^\d+(\.\d{1,2})?$/.test(value)
      )
        errors.push({ row: line, column, message: "Invalid value" });
      if (
        (column === "sort" ||
          column === "min_picks" ||
          column === "max_picks") &&
        value !== "" &&
        !/^\d+$/.test(value)
      )
        errors.push({ row: line, column, message: "Invalid value" });
    }

    if (name === "" || seen.has(name.toLowerCase())) return;
    seen.add(name.toLowerCase());
    const exists =
      kind === "items"
        ? known.dishes.some((d) => d.code === cell(cells, "code"))
        : known.groups.some(
            (g) => g.name.toLowerCase() === name.toLowerCase(),
          );
    if (exists) updated.push(name);
    else created.push(name);
  });

  return { created, updated, errors };
}

function downloadTemplate(kind: keyof typeof TEMPLATES) {
  const url = URL.createObjectURL(
    new Blob([`${TEMPLATES[kind]}\r\n`], { type: "text/csv;charset=utf-8" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = `menu-${kind}-template.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

function ImportDialog({
  dishes,
  groups,
  onClose,
}: {
  dishes: Dish[];
  groups: ModifierGroup[];
  onClose: () => void;
}) {
  const [kind, setKind] = useState<keyof typeof TEMPLATES>("modifiers");
  const [file, setFile] = useState<File | null>(null);
  const [checking, setChecking] = useState(false);
  const [checked, setChecked] = useState<MenuDryRun | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [importing, runImport] = usePending();

  const problems = checked?.errors ?? [];
  const ready = file !== null && checked !== null && problems.length === 0;

  async function check(nextKind: keyof typeof TEMPLATES, picked: File | null) {
    setChecked(null);
    if (picked === null) return;
    if (picked.size > MAX_IMPORT_BYTES) {
      setFileError("The file is over 1 MB. Split it into smaller files.");
      return;
    }
    setFileError(null);
    setChecking(true);
    const text = await picked.text();
    await mockDelay();
    setChecked(checkMenuCsv(nextKind, text, { dishes, groups }));
    setChecking(false);
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="w-[640px]">
        <DialogHeader>
          <DialogTitle>Import menu CSV</DialogTitle>
          <DialogDescription>
            Import modifier groups first, then dishes that use them. Each file is
            checked before anything is written. Up to 1 MB.
          </DialogDescription>
        </DialogHeader>
        <DialogBody className="gap-4">
          <div className="grid grid-cols-[12rem_1fr] items-end gap-4">
            <Field label="File holds">
              {({ id, describedBy }) => (
                <Select
                  id={id}
                  describedBy={describedBy}
                  value={kind}
                  options={KIND_OPTIONS}
                  onChange={(next) => {
                    const picked = next as keyof typeof TEMPLATES;
                    setKind(picked);
                    void check(picked, file);
                  }}
                />
              )}
            </Field>
            <div className="flex flex-wrap items-center gap-3">
              <label className="inline-flex h-10 cursor-pointer items-center rounded-md border border-line-control bg-surface px-3 text-sm font-medium text-ink-strong hover:bg-fill-hover focus-within:focus-ring">
                <input
                  type="file"
                  accept=".csv,text/csv"
                  className="sr-only"
                  onChange={(event) => {
                    const picked = event.target.files?.[0] ?? null;
                    event.target.value = "";
                    setFile(picked);
                    void check(kind, picked);
                  }}
                />
                {file === null ? "Choose a CSV file" : "Choose another file"}
              </label>
              {file !== null && (
                <span className="truncate text-sm text-ink-secondary">
                  {file.name}
                </span>
              )}
            </div>
          </div>
          <p className="text-xs text-ink-muted">
            Columns: <code className="font-mono">{TEMPLATES[kind]}</code>.{" "}
            <button
              type="button"
              className="font-medium text-accent-700 underline underline-offset-2"
              onClick={() => downloadTemplate(kind)}
            >
              Download a template
            </button>
            .
            {kind === "items" &&
              " Join modifier groups with |; leave the cell blank to keep a dish's links."}
          </p>
          {fileError !== null && (
            <p role="alert" className="text-sm font-medium text-error-text">
              {fileError}
            </p>
          )}
          {checking && (
            <p className="text-sm text-ink-muted">Checking the file…</p>
          )}
          {checked !== null && problems.length === 0 && (
            <p className="text-sm text-ink">
              The file is ready. {changeLine(checked)}
            </p>
          )}
          {problems.length > 0 && (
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
                        <TableCell>{problem.row}</TableCell>
                        <TableCell>{problem.column || "—"}</TableCell>
                        <TableCell>{problem.message}</TableCell>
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
                toast.success("Menu imported", {
                  description: changeLine(checked),
                });
                onClose();
              });
            }}
          >
            {importing ? "Importing…" : "Import"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

const TABS = ["dishes", "categories", "groups"] as const;

function MenuScreen() {
  const [params, setParams] = useSearchParams();
  const tab = TABS.find((t) => t === params.get("tab")) ?? "dishes";
  const dishesQuery = useDishes();
  const categoriesQuery = useCategories();
  const groupsQuery = useModifierGroups();
  const [importing, setImporting] = useState(false);

  const queries = [dishesQuery, categoriesQuery, groupsQuery];

  return (
    <section>
      <PageHeader
        title="Menu"
        description="Dishes, prices and modifiers, shared by every outlet."
        actions={
          <Button
            variant="plain"
            className="gap-1.5"
            onClick={() => setImporting(true)}
          >
            <UploadIcon size={18} /> Import CSV
          </Button>
        }
      />
      {queries.some((q) => q.isPending) ? (
        <LoadingRows label="Loading the menu…" />
      ) : !dishesQuery.data || !categoriesQuery.data || !groupsQuery.data ? (
        <ErrorState
          title="Could not load the menu."
          onRetry={() => queries.forEach((q) => void q.refetch())}
        />
      ) : (
        <Tabs
          value={tab}
          variant="underline"
          onValueChange={(next) =>
            setParams(
              next === "dishes"
                ? new URLSearchParams()
                : new URLSearchParams({ tab: String(next) }),
              { replace: true },
            )
          }
        >
          <TabsList>
            <TabsTab value="dishes">Dishes</TabsTab>
            <TabsTab value="categories">Categories</TabsTab>
            <TabsTab value="groups">Modifier groups</TabsTab>
          </TabsList>
          <TabsPanel value="dishes">
            <DishesTab
              dishes={dishesQuery.data}
              categories={categoriesQuery.data}
              groups={groupsQuery.data}
            />
          </TabsPanel>
          <TabsPanel value="categories">
            <CategoriesTab
              categories={categoriesQuery.data}
              dishes={dishesQuery.data}
              groups={groupsQuery.data}
            />
          </TabsPanel>
          <TabsPanel value="groups">
            <GroupsTab groups={groupsQuery.data} dishes={dishesQuery.data} />
          </TabsPanel>
        </Tabs>
      )}
      {importing && (
        <ImportDialog
          dishes={dishesQuery.data ?? []}
          groups={groupsQuery.data ?? []}
          onClose={() => setImporting(false)}
        />
      )}
    </section>
  );
}

export default function Menu() {
  return (
    <PermissionGate permission="edit_menu">
      <MenuScreen />
    </PermissionGate>
  );
}
