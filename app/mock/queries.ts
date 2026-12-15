import { useQuery } from "@tanstack/react-query";
import { resolve } from "~/lib/resolve";
import * as data from "./data";
import * as demo from "./demo";
import { closeDetail } from "./close-detail";
import { stockDocument, type StockDocumentTarget } from "./stock-document";
import type { Dish, RegisterClose, StockItem } from "./types";

const LIVE = { staleTime: 30_000 } as const;

export function useMe() {
  return useQuery({
    queryKey: ["me"],
    queryFn: () => resolve(data.me, data.me),
    staleTime: 60_000,
  });
}

/**
 * A hub that reports in the fixtures keeps reporting: its last report is
 * "a few seconds ago" at every read, as a live hub's is (every 10s, NR-03).
 */
function withLiveHub<
  T extends { hubEnrolledAt: string | null; hubLastReportAt: string | null },
>(outlet: T): T {
  return outlet.hubEnrolledAt !== null && outlet.hubLastReportAt !== null
    ? { ...outlet, hubLastReportAt: new Date(Date.now() - 6_000).toISOString() }
    : outlet;
}

export function useOutlets() {
  return useQuery({
    queryKey: ["outlets"],
    queryFn: () => resolve(data.outlets.map(withLiveHub), []),
    ...LIVE,
  });
}

export function useOutlet(id: string) {
  return useQuery({
    queryKey: ["outlets", id],
    queryFn: () => {
      const outlet = data.outlets.find((o) => o.id === id);
      return resolve(outlet === undefined ? null : withLiveHub(outlet), null);
    },
    ...LIVE,
  });
}

export function useTills(outletId: string) {
  return useQuery({
    queryKey: ["tills", outletId],
    queryFn: () =>
      resolve(
        data.tills.filter((t) => t.outletId === outletId),
        [],
      ),
    ...LIVE,
  });
}

export function useCategories() {
  return useQuery({
    queryKey: ["categories"],
    // In till order: lowest sort first, ties as they were added.
    queryFn: () =>
      resolve(
        [...data.categories].sort((a, b) => a.sort - b.sort),
        [],
      ),
    ...LIVE,
  });
}

/*
 * DEMO ONLY: the mock keeps what the Categories tab saves in memory, so a new
 * or edited category shows in the list (and in the dish form) until the page
 * is reloaded. The real console sends these to the API.
 */
export function saveCategory(input: {
  id: string | null;
  name: string;
  sort: number;
}): void {
  const found = data.categories.find((c) => c.id === input.id);
  if (found !== undefined) {
    found.name = input.name;
    found.sort = input.sort;
  } else
    data.categories.push({
      id: `c-${Date.now().toString(36)}`,
      name: input.name,
      sort: input.sort,
      archived: false,
    });
}

export function archiveCategory(id: string): void {
  const found = data.categories.find((c) => c.id === id);
  if (found !== undefined) found.archived = true;
}

/** DEMO ONLY, as `saveCategory`: a dish from the New / Edit dish form. */
export function saveDish(input: {
  id: string | null;
  code: string;
  name: string;
  categoryId: string;
  prices: Partial<Record<"dine_in" | "takeaway", string>>;
  sort: number;
  imageUrl?: string;
}): string {
  const now = new Date().toISOString();
  const found = data.dishes.find((d) => d.id === input.id);
  if (found !== undefined) {
    found.name = input.name;
    found.categoryId = input.categoryId;
    found.prices = input.prices;
    found.sort = input.sort;
    if (input.imageUrl !== undefined) found.imageUrl = input.imageUrl;
    found.updatedAt = now;
    return found.id;
  }
  const id = `d-${Date.now().toString(36)}`;
  data.dishes.push({
    id,
    code: input.code,
    name: input.name,
    categoryId: input.categoryId,
    prices: input.prices,
    sort: input.sort,
    groupIds: [],
    archived: false,
    imageUrl: input.imageUrl ?? null,
    updatedAt: now,
    plateCost: "0.00",
    recipe: [],
    recipeVersion: 0,
    recipeSavedAt: now,
  });
  return id;
}

export function archiveDish(id: string): void {
  const found = data.dishes.find((d) => d.id === id);
  if (found !== undefined) found.archived = true;
}

/** DEMO ONLY, as `saveCategory`: a group from the modifier group form. */
export function saveModifierGroup(input: {
  id: string | null;
  name: string;
  minPicks: number;
  maxPicks: number;
  sort: number;
  options: {
    id: string | null;
    label: string;
    priceDeltas: Partial<Record<"dine_in" | "takeaway", string>>;
    isDefault: boolean;
    showOnTicket: boolean;
  }[];
}): void {
  const found = data.modifierGroups.find((g) => g.id === input.id);
  const before = new Map((found?.options ?? []).map((o) => [o.id, o]));
  const options = input.options.map((o, index) => {
    const kept = o.id === null ? undefined : before.get(o.id);
    return {
      // Keeps what the form does not edit (extra cost, recipe).
      extraCost: "0.00",
      recipe: [],
      ...kept,
      id: o.id ?? `o-${Date.now().toString(36)}-${index}`,
      label: o.label,
      priceDeltas: o.priceDeltas,
      isDefault: o.isDefault,
      showOnTicket: o.showOnTicket,
      sort: index + 1,
    };
  });
  if (found !== undefined) {
    found.name = input.name;
    found.minPicks = input.minPicks;
    found.maxPicks = input.maxPicks;
    found.sort = input.sort;
    found.options = options;
  } else
    data.modifierGroups.push({
      id: `g-${Date.now().toString(36)}`,
      name: input.name,
      minPicks: input.minPicks,
      maxPicks: input.maxPicks,
      sort: input.sort,
      options,
      archived: false,
    });
}

export function archiveModifierGroup(id: string): void {
  const found = data.modifierGroups.find((g) => g.id === id);
  if (found !== undefined) found.archived = true;
}

export function useDishes() {
  return useQuery({
    queryKey: ["dishes"],
    queryFn: () => resolve(data.dishes, []),
    ...LIVE,
  });
}

export function useDish(id: string) {
  return useQuery({
    queryKey: ["dishes", id],
    queryFn: () =>
      resolve<Dish | null>(data.dishes.find((d) => d.id === id) ?? null, null),
    ...LIVE,
  });
}

export type PlateCost = {
  plateCost: string;
  price: string | null;
  margin: string | null;
  foodCostPct: number | null;
  band: "ok" | "warn" | "high" | null;
  missingCosts: string[];
};

/** Food cost bands on the Menu: up to 30% fine, up to 35% watch, above high. */
export function foodCostBand(pct: number): "ok" | "warn" | "high" {
  return pct <= 0.3 ? "ok" : pct <= 0.35 ? "warn" : "high";
}

function plateCostOf(dish: (typeof data.dishes)[number]): PlateCost {
  const price = dish.prices.dine_in ?? null;
  if (dish.recipe.length === 0)
    return {
      plateCost: dish.plateCost,
      price,
      margin: null,
      foodCostPct: null,
      band: null,
      missingCosts: [],
    };
  const plate = Number(dish.plateCost);
  const pct = price === null ? null : plate / Number(price);
  const band = pct === null ? null : foodCostBand(pct);
  return {
    plateCost: dish.plateCost,
    price,
    margin: price === null ? null : (Number(price) - plate).toFixed(2),
    foodCostPct: pct,
    band,
    missingCosts: [],
  };
}

export function usePlateCosts() {
  return useQuery({
    queryKey: ["plate-costs"],
    queryFn: () =>
      resolve(
        new Map(data.dishes.map((d) => [d.id, plateCostOf(d)])),
        new Map<string, PlateCost>(),
      ),
    ...LIVE,
  });
}

export function usePlateCost(dishId: string) {
  return useQuery({
    queryKey: ["plate-costs", dishId],
    queryFn: () => {
      const dish = data.dishes.find((d) => d.id === dishId);
      return resolve<PlateCost | null>(
        dish === undefined ? null : plateCostOf(dish),
        null,
      );
    },
    ...LIVE,
  });
}

export function useModifierGroups() {
  return useQuery({
    queryKey: ["modifier-groups"],
    queryFn: () => resolve(data.modifierGroups, []),
    ...LIVE,
  });
}

export function useDiscounts() {
  return useQuery({
    queryKey: ["discounts"],
    queryFn: () => resolve(data.discounts, []),
    ...LIVE,
  });
}

export function useFloorPlan(outletId: string) {
  return useQuery({
    queryKey: ["floor-plan", outletId],
    queryFn: () => {
      const areas = data.floorAreas
        .filter((a) => a.outletId === outletId)
        .sort((a, b) => a.sort - b.sort);
      const ids = new Set(areas.map((a) => a.id));
      const tables = data.floorTables.filter((t) => ids.has(t.areaId));
      const marks = data.floorMarks.filter((m) => ids.has(m.areaId));
      return resolve(
        { areas, tables, marks },
        { areas: [], tables: [], marks: [] },
      );
    },
    ...LIVE,
  });
}

export function useTenderMethods() {
  return useQuery({
    queryKey: ["tender-methods"],
    queryFn: () => resolve(data.tenderMethods, []),
    ...LIVE,
  });
}

const PAGE_SIZE = 20;

export function useStockItems(params: {
  search: string;
  kind: StockItem["kind"] | null;
  archived: boolean;
  page: number;
}) {
  return useQuery({
    queryKey: ["stock-items", params],
    queryFn: () => {
      const q = params.search.trim().toLowerCase();
      const all = data.stockItems.filter(
        (s) =>
          s.archived === params.archived &&
          (params.kind === null || s.kind === params.kind) &&
          (q === "" || s.name.toLowerCase().includes(q)),
      );
      const start = (params.page - 1) * PAGE_SIZE;
      return resolve(
        {
          rows: all.slice(start, start + PAGE_SIZE),
          total: all.length,
          pageCount: Math.max(1, Math.ceil(all.length / PAGE_SIZE)),
        },
        { rows: [], total: 0, pageCount: 1 },
      );
    },
    ...LIVE,
  });
}

export function useAllStockItems() {
  return useQuery({
    queryKey: ["stock-items", "all"],
    queryFn: () =>
      resolve(
        [...data.stockItems].sort((a, b) => a.name.localeCompare(b.name)),
        [],
      ),
    ...LIVE,
  });
}

export function useStock(outletId: string | null, lowOrOut: boolean) {
  return useQuery({
    queryKey: ["stock", outletId, lowOrOut],
    enabled: outletId !== null,
    queryFn: () => {
      const all = data.stockLinesFor(outletId!);
      const rows = lowOrOut ? all.filter((r) => r.status !== "ok") : all;
      const stockValue = all
        .reduce((sum, r) => sum + Number(r.stockValue), 0)
        .toFixed(2);
      const dishesOff = new Set(all.flatMap((r) => r.dishesOff));
      return resolve(
        {
          asOf: new Date().toISOString(),
          rows,
          totals: {
            stockValue,
            out: all.filter((r) => r.status === "out").length,
            low: all.filter((r) => r.status === "low").length,
            dishesOff: dishesOff.size,
            dishesTotal: data.dishes.length,
          },
        },
        {
          asOf: null,
          rows: [],
          totals: {
            stockValue: "0",
            out: 0,
            low: 0,
            dishesOff: 0,
            dishesTotal: 0,
          },
        },
      );
    },
    ...LIVE,
  });
}

/** Everything one order, receipt or correction did to stock. */
export function useStockDocument(target: StockDocumentTarget | null) {
  return useQuery({
    queryKey: ["stock-document", target],
    queryFn: () => resolve(stockDocument(target!), null),
    enabled: target !== null,
    ...LIVE,
  });
}

/** The orders, sales and stock of one shift, for the close's tabs. */
export function useCloseDetail(close: RegisterClose | null) {
  return useQuery({
    queryKey: ["register-close-detail", close?.id],
    queryFn: () => resolve(closeDetail(close!), null),
    enabled: close !== null,
    ...LIVE,
  });
}

export function useRegisterCloses() {
  return useQuery({
    queryKey: ["register-closes"],
    queryFn: () => resolve(data.registerCloses, []),
    ...LIVE,
  });
}

const SYNONYM_PAGE = 20;

export function useSynonyms(params: {
  search: string;
  targetType: string;
  page: number;
}) {
  return useQuery({
    queryKey: ["synonyms", params],
    queryFn: () => {
      const q = params.search.trim().toLowerCase();
      const all = data.synonyms.filter(
        (s) =>
          (params.targetType === "" || s.targetType === params.targetType) &&
          (q === "" ||
            s.term.includes(q) ||
            s.targets.some((t) => t.name.toLowerCase().includes(q))),
      );
      const start = (params.page - 1) * SYNONYM_PAGE;
      return resolve(
        {
          rows: all.slice(start, start + SYNONYM_PAGE),
          total: all.length,
          pageCount: Math.max(1, Math.ceil(all.length / SYNONYM_PAGE)),
        },
        { rows: [], total: 0, pageCount: 1 },
      );
    },
    ...LIVE,
  });
}

export function useAssistantActivity(filters: {
  outletId: string;
  from: string;
  to: string;
  userId: string;
  outcome: string;
}) {
  return useQuery({
    queryKey: ["assistant-activity", filters],
    queryFn: () => {
      const rows = [...data.assistantActivity]
        // Newest first, whatever order they were written in.
        .sort((a, b) => Date.parse(b.at) - Date.parse(a.at))
        .filter((a) => {
          // "hq" is the HQ console's own log: rows that belong to no outlet.
          const source = filters.outletId === "hq" ? null : filters.outletId;
          if (a.outletId !== source) return false;
          const day = a.at.slice(0, 10);
          if (filters.from !== "" && day < filters.from) return false;
          if (filters.to !== "" && day > filters.to) return false;
          if (filters.userId !== "" && a.userId !== filters.userId)
            return false;
          if (filters.outcome !== "" && a.outcome !== filters.outcome)
            return false;
          return true;
        });
      const counts = {
        total: rows.length,
        applied: rows.filter(
          (r) =>
            r.outcome === "applied" ||
            r.outcome === "clarified_applied" ||
            r.outcome === "sent_to_hq",
        ).length,
        undone: rows.filter((r) => r.outcome === "undone").length,
        declined: rows.filter((r) => r.outcome === "declined").length,
      };
      return resolve(
        { rows, counts },
        { rows: [], counts: { total: 0, applied: 0, undone: 0, declined: 0 } },
      );
    },
    ...LIVE,
  });
}

export function useAssistantConversation(id: string) {
  return useQuery({
    queryKey: ["assistant-conversation", id],
    queryFn: () =>
      resolve(
        data.assistantConversations.find((c) => c.id === id) ?? null,
        null,
      ),
    ...LIVE,
  });
}

const STAFF_PAGE = 15;

export function useStaff(params: {
  search: string;
  outletId: string | null;
  roleId: string | null;
  status: string | null;
  page: number;
}) {
  return useQuery({
    queryKey: ["staff", params],
    queryFn: () => {
      const q = params.search.trim().toLowerCase();
      const all = data.staff.filter((person) => {
        if (
          params.outletId !== null &&
          !person.roles.some((r) => r.outletId === params.outletId)
        )
          return false;
        if (
          params.roleId !== null &&
          !person.roles.some((r) => r.roleId === params.roleId)
        )
          return false;
        if (params.status !== null && person.status !== params.status)
          return false;
        if (q === "") return true;
        return [person.fullName, person.email, person.employeeCode]
          .filter((x): x is string => x !== null)
          .some((field) => field.toLowerCase().includes(q));
      });
      const start = (params.page - 1) * STAFF_PAGE;
      return resolve(
        {
          rows: all.slice(start, start + STAFF_PAGE),
          total: all.length,
          pageCount: Math.max(1, Math.ceil(all.length / STAFF_PAGE)),
        },
        { rows: [], total: 0, pageCount: 1 },
      );
    },
    ...LIVE,
  });
}

export function useRoles() {
  return useQuery({
    queryKey: ["roles"],
    queryFn: () => resolve(data.roles, []),
    ...LIVE,
  });
}

export function useAuthEvents() {
  return useQuery({
    queryKey: ["auth-events"],
    queryFn: () => resolve(data.authEvents, []),
    ...LIVE,
  });
}

export function useOperationEvents() {
  return useQuery({
    queryKey: ["operation-events"],
    queryFn: () => resolve(data.operationEvents, []),
    ...LIVE,
  });
}

/* ── Demo screens ──────────────────────────────────────────────────── */

export function useDemoOutlets() {
  return useQuery({
    queryKey: ["demo", "outlets"],
    queryFn: () => resolve(demo.demoOutlets, []),
    ...LIVE,
  });
}

export function useDemoDishes() {
  return useQuery({
    queryKey: ["demo", "dishes"],
    queryFn: () => resolve(demo.demoDishes, []),
    ...LIVE,
  });
}

export function useDemoIngredients() {
  return useQuery({
    queryKey: ["demo", "ingredients"],
    queryFn: () => resolve(demo.demoIngredients, []),
    ...LIVE,
  });
}

export function usePromotions() {
  return useQuery({
    queryKey: ["demo", "promotions"],
    queryFn: () => resolve(demo.demoPromotions, []),
    ...LIVE,
  });
}

export function useSuppliers() {
  return useQuery({
    queryKey: ["demo", "suppliers"],
    queryFn: () => resolve(demo.demoSuppliers, []),
    ...LIVE,
  });
}

export function useQuotes() {
  return useQuery({
    queryKey: ["demo", "quotes"],
    queryFn: () => resolve(demo.demoQuotes, []),
    ...LIVE,
  });
}

export function useDemoMovements() {
  return useQuery({
    queryKey: ["demo", "movements"],
    queryFn: () => resolve(demo.demoMovements, []),
    ...LIVE,
  });
}

export function useDemoBalances() {
  return useQuery({
    queryKey: ["demo", "balances"],
    queryFn: () => resolve(demo.demoBalances, []),
    ...LIVE,
  });
}

export function useStockRequests() {
  return useQuery({
    queryKey: ["demo", "requests"],
    queryFn: () => resolve(demo.demoRequests, []),
    ...LIVE,
  });
}

export function useLedger(
  outletId: string | null,
  filters: {
    stockItemId: string;
    kind: string;
    from: string;
    to: string;
    /** Part of an order, receipt (GR-) or correction (C-) number. */
    reference?: string;
  },
) {
  return useQuery({
    queryKey: ["stock-ledger", outletId, filters],
    enabled: outletId !== null,
    queryFn: () => {
      const rows = data.ledgerLines
        .filter((line) => {
          if (line.outletId !== outletId) return false;
          if (
            filters.stockItemId !== "" &&
            line.stockItemId !== filters.stockItemId
          )
            return false;
          // "not_sale" keeps what people did and drops the lines paying writes.
          if (filters.kind === "not_sale") {
            if (line.kind === "sale") return false;
          } else if (filters.kind !== "" && line.kind !== filters.kind)
            return false;
          const reference = (filters.reference ?? "").trim().toLowerCase();
          if (
            reference !== "" &&
            !(line.correctionNo ?? line.sourceId ?? "")
              .toLowerCase()
              .includes(reference)
          )
            return false;
          const day = line.at.slice(0, 10);
          if (filters.from !== "" && day < filters.from) return false;
          if (filters.to !== "" && day > filters.to) return false;
          return true;
        })
        .sort((a, b) => b.at.localeCompare(a.at));
      return resolve(rows, []);
    },
    ...LIVE,
  });
}

export function useOpeningBalances(outletId: string | null) {
  return useQuery({
    queryKey: ["opening-balances", outletId],
    enabled: outletId !== null,
    queryFn: () => resolve(data.openingBalancesFor(outletId!), []),
    ...LIVE,
  });
}

export function useDailySales() {
  return useQuery({
    queryKey: ["demo", "sales"],
    queryFn: () => resolve(demo.demoSales, { days: [], closes: [] }),
    ...LIVE,
  });
}

export function useVoids() {
  return useQuery({
    queryKey: ["demo", "voids"],
    queryFn: () => resolve(demo.demoVoids, []),
    ...LIVE,
  });
}
