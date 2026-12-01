import { useMemo, useState } from "react";
import type { Route } from "./+types/suppliers";

import { columnHelper, DataTable } from "~/components/data-table";
import { FilterBar, SearchInput } from "~/components/filter-bar";
import {
  EmptyState,
  ErrorState,
  LoadingRows,
  PageHeader,
} from "~/components/states";
import { StatusBadge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { Select } from "~/components/ui/select";
import { Tabs, TabsList, TabsPanel, TabsTab } from "~/components/ui/tabs";
import { toast } from "~/components/ui/toast";
import { formatCount, formatDate, formatMoney } from "~/lib/format";
import {
  useDemoIngredients,
  useQuotes,
  useSuppliers,
} from "~/mock/queries";
import { unitPriceOf, type Quote, type Supplier } from "~/mock/demo";

export const meta: Route.MetaFunction = () => [
  { title: "Suppliers · PRB HQ Admin" },
];

type SupplierRow = Supplier & { quoteCount: number; taggedCount: number };
type QuoteRow = Quote & {
  ingredientName: string;
  unit: string;
  supplierName: string;
};

const supplierHelper = columnHelper<SupplierRow>();

const supplierColumns = supplierHelper.columns([
  supplierHelper.accessor("name", {
    header: "Supplier",
    cell: (cell) => (
      <span className="font-medium text-ink-strong">{cell.getValue()}</span>
    ),
  }),
  supplierHelper.accessor("contact", { header: "Contact" }),
  supplierHelper.accessor("phone", { header: "Phone", meta: { mono: true } }),
  supplierHelper.accessor((row) => row.categories.join(", "), {
    id: "categories",
    header: "Supplies",
  }),
  supplierHelper.accessor("quoteCount", {
    header: "Quotes",
    meta: { align: "right" },
  }),
  supplierHelper.accessor("taggedCount", {
    header: "Cost basis for",
    cell: (cell) => formatCount(cell.getValue(), ["item", "items"]),
    meta: { align: "right" },
  }),
]);

const quoteHelper = columnHelper<QuoteRow>();

function quoteColumns(onTag: (quote: QuoteRow) => void) {
  return quoteHelper.columns([
    quoteHelper.accessor("ingredientName", {
      header: "Ingredient",
      cell: (cell) => (
        <span className="font-medium text-ink-strong">{cell.getValue()}</span>
      ),
    }),
    quoteHelper.accessor("supplierName", { header: "Supplier" }),
    quoteHelper.accessor("packLabel", { header: "Pack" }),
    quoteHelper.accessor((row) => Number(row.packPrice), {
      id: "packPrice",
      header: "Pack price",
      cell: (cell) => formatMoney(cell.getValue()),
      meta: { align: "right", mono: true, emphasis: "quiet" },
    }),
    quoteHelper.accessor((row) => unitPriceOf(row), {
      id: "unitPrice",
      header: "Unit price",
      cell: (cell) =>
        `${formatMoney(cell.getValue(), { precise: true })} / ${cell.row.original.unit}`,
      meta: { align: "right", mono: true, emphasis: "strong" },
    }),
    quoteHelper.accessor("updatedAt", {
      header: "Quoted",
      cell: (cell) => formatDate(cell.getValue()),
      meta: { time: true },
    }),
    quoteHelper.accessor("tagged", {
      header: "Cost basis",
      cell: (cell) =>
        cell.getValue() ? (
          <StatusBadge tone="success">Cost basis</StatusBadge>
        ) : (
          <Button
            variant="ghost"
            size="compact"
            onClick={() => onTag(cell.row.original)}
          >
            Use as cost basis
          </Button>
        ),
    }),
  ]);
}

export default function Suppliers() {
  const suppliersQuery = useSuppliers();
  const quotesQuery = useQuotes();
  const ingredientsQuery = useDemoIngredients();
  const [search, setSearch] = useState("");
  const [supplierId, setSupplierId] = useState("all");

  const columns = useMemo(
    () =>
      quoteColumns((quote) =>
        toast.success(`${quote.supplierName} is now the cost basis`, {
          description: quote.ingredientName,
        }),
      ),
    [],
  );

  const supplierRows = useMemo<SupplierRow[]>(
    () =>
      (suppliersQuery.data ?? []).map((supplier) => {
        const quotes = (quotesQuery.data ?? []).filter(
          (q) => q.supplierId === supplier.id,
        );
        return {
          ...supplier,
          quoteCount: quotes.length,
          taggedCount: quotes.filter((q) => q.tagged).length,
        };
      }),
    [suppliersQuery.data, quotesQuery.data],
  );

  const quoteRows = useMemo<QuoteRow[]>(() => {
    const needle = search.trim().toLowerCase();
    return (quotesQuery.data ?? [])
      .filter((q) => supplierId === "all" || q.supplierId === supplierId)
      .map((quote) => {
        const ingredient = ingredientsQuery.data?.find(
          (i) => i.id === quote.ingredientId,
        );
        return {
          ...quote,
          ingredientName: ingredient?.name ?? quote.ingredientId,
          unit: ingredient?.unit ?? "",
          supplierName:
            suppliersQuery.data?.find((s) => s.id === quote.supplierId)?.name ??
            quote.supplierId,
        };
      })
      .filter(
        (q) => needle === "" || q.ingredientName.toLowerCase().includes(needle),
      )
      .sort(
        (a, b) =>
          a.ingredientName.localeCompare(b.ingredientName) ||
          Number(b.tagged) - Number(a.tagged),
      );
  }, [quotesQuery.data, ingredientsQuery.data, suppliersQuery.data, search, supplierId]);

  const supplierOptions = [
    { value: "all", label: "All suppliers" },
    ...(suppliersQuery.data ?? []).map((s) => ({ value: s.id, label: s.name })),
  ];

  const queries = [suppliersQuery, quotesQuery, ingredientsQuery];

  return (
    <section>
      <PageHeader
        title="Suppliers"
      />
      {queries.some((q) => q.isPending) ? (
        <LoadingRows label="Loading suppliers…" />
      ) : queries.some((q) => q.isError) ? (
        <ErrorState
          title="Could not load suppliers."
          onRetry={() => queries.forEach((q) => void q.refetch())}
        />
      ) : (
        <Tabs defaultValue="quotes" variant="underline">
          <TabsList>
            <TabsTab value="quotes">Quotes &amp; cost basis</TabsTab>
            <TabsTab value="suppliers">Suppliers</TabsTab>
          </TabsList>
          <TabsPanel value="quotes">
            <FilterBar>
              <SearchInput
                value={search}
                onChange={setSearch}
                placeholder="Search ingredients"
              />
              <Select
                value={supplierId}
                onChange={setSupplierId}
                options={supplierOptions}
                label="Supplier"
                className="w-64"
              />
            </FilterBar>
            {quoteRows.length === 0 ? (
              <EmptyState
                title="No quotes found"
                description="Try another search or supplier."
              />
            ) : (
              <DataTable
                rows={quoteRows}
                columns={columns}
                noun={["quote", "quotes"]}
                pageSize={15}
              />
            )}
          </TabsPanel>
          <TabsPanel value="suppliers">
            {supplierRows.length === 0 ? (
              <EmptyState
                title="No suppliers yet"
                description="Suppliers appear here once HQ adds them."
              />
            ) : (
              <DataTable
                rows={supplierRows}
                columns={supplierColumns}
                noun={["supplier", "suppliers"]}
              />
            )}
          </TabsPanel>
        </Tabs>
      )}
    </section>
  );
}
