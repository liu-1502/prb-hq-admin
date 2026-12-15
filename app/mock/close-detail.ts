import { dishes, stockLinesFor } from "./data";
import type {
  CloseDetail,
  CloseOrder,
  CloseSales,
  CloseStockLine,
  RegisterClose,
  Tender,
} from "./types";

/*
 * Demo only: the orders, sales and stock of a shift, built from the close's
 * tender lines so every tab adds up with the Cash tab. The real console reads
 * them from the server (orders and payments of the shift, the ledger lines
 * the shift wrote). Seeded by the close's id, so a close reads the same each
 * time it opens.
 */

function seeded(seed: string) {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h += 0x6d2b79f5;
    let t = h;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const toCents = (value: string | null | undefined) =>
  Math.round(Number(value ?? 0) * 100);
const fromCents = (cents: number) => (cents / 100).toFixed(2);

/** `n` amounts that add up to `total` cents, each a multiple of `step`. */
function split(total: number, n: number, rand: () => number, step: number) {
  if (n <= 0) return [];
  const weights = Array.from({ length: n }, () => 0.4 + rand());
  const sum = weights.reduce((a, b) => a + b, 0);
  const parts = weights.map((w) =>
    Math.max(step, Math.floor(((w / sum) * total) / step) * step),
  );
  parts[n - 1]! += total - parts.reduce((a, b) => a + b, 0);
  return parts;
}

function dayCode(iso: string | null) {
  return (iso ?? "2026-12-01").slice(2, 10).replaceAll("-", "");
}

function buildOrders(close: RegisterClose, rand: () => number): CloseOrder[] {
  const orders: Omit<CloseOrder, "number">[] = [];
  const table = () => `T${1 + Math.floor(rand() * 20)}`;

  if (close.open) {
    // A shift still trading: a few paid, one table still eating.
    orders.push(
      {
        channel: "dine_in",
        table: table(),
        status: "paid",
        tableOpen: false,
        tender: "cash",
        amount: "23.40",
        refunded: null,
      },
      {
        channel: "takeaway",
        table: null,
        status: "paid",
        tableOpen: false,
        tender: "card",
        amount: "11.90",
        refunded: null,
      },
      {
        channel: "dine_in",
        table: table(),
        status: "paid",
        tableOpen: true,
        tender: "cash",
        amount: "41.15",
        refunded: null,
      },
      {
        channel: "dine_in",
        table: table(),
        status: "open",
        tableOpen: true,
        tender: null,
        amount: "0.00",
        refunded: null,
      },
    );
  } else {
    for (const line of close.tenders) {
      // Cash is rounded to 5 sen at payment; cards are exact.
      const amounts = split(
        toCents(line.amount),
        line.orders,
        rand,
        line.tender === "cash" ? 5 : 1,
      );
      const refunds = split(toCents(line.refunded), line.refunds ?? 0, rand, 1);
      amounts.forEach((cents, i) => {
        const takeaway = rand() < 0.2;
        orders.push({
          channel: takeaway ? "takeaway" : "dine_in",
          table: takeaway ? null : table(),
          status: "paid",
          tableOpen: false,
          tender: line.tender as Tender,
          amount: fromCents(cents),
          // The first orders of the tender carry its refunds.
          refunded: i < refunds.length ? fromCents(refunds[i]!) : null,
        });
      });
    }
    // One cancelled before payment, on a busy shift.
    if (orders.length > 40)
      orders.splice(Math.floor(rand() * orders.length), 0, {
        channel: "dine_in",
        table: table(),
        status: "cancelled",
        tableOpen: false,
        tender: null,
        amount: "0.00",
        refunded: null,
      });
  }

  const day = dayCode(close.openedAt);
  let dine = 0;
  let take = 0;
  return orders.map((o) => ({
    ...o,
    number:
      o.channel === "dine_in"
        ? `D${day}-${String(++dine).padStart(4, "0")}`
        : `T${day}-${String(++take).padStart(4, "0")}`,
  }));
}

function buildSales(
  close: RegisterClose,
  orders: CloseOrder[],
  rand: () => number,
): {
  sales: CloseSales;
  sold: Map<string, number>;
  plates: { dish: (typeof dishes)[number]; qty: number }[];
} {
  const paid = orders.filter((o) => o.status === "paid");
  const salesCents = paid.reduce((n, o) => n + toCents(o.amount), 0);
  // Service charge 10% and SST 6% on the subtotal; cash rounding is the rest.
  const subtotal = Math.round(salesCents / 1.16);
  const service = Math.round(subtotal * 0.1);
  const sst = Math.round(subtotal * 0.06);
  const rounding = salesCents - subtotal - service - sst;

  const channels = (["dine_in", "takeaway"] as const)
    .map((channel) => {
      const of = paid.filter((o) => o.channel === channel);
      return {
        channel,
        orders: of.length,
        amount: fromCents(of.reduce((n, o) => n + toCents(o.amount), 0)),
      };
    })
    .filter((c) => c.orders > 0);

  // Dishes sold: enough plates at menu prices to make up the subtotal.
  const menu = dishes.filter(
    (d) => !d.archived && d.prices.dine_in !== undefined && d.recipe.length > 0,
  );
  const weights = menu.map(() => rand() ** 2 + 0.05);
  const avgPrice =
    menu.reduce((n, d, i) => n + weights[i]! * Number(d.prices.dine_in), 0) /
    weights.reduce((a, b) => a + b, 0);
  const plates = subtotal / 100 / avgPrice;
  const wsum = weights.reduce((a, b) => a + b, 0);
  const items = menu
    .map((d, i) => {
      const qty = Math.round((weights[i]! / wsum) * plates);
      return { dish: d, qty, net: qty * toCents(d.prices.dine_in) };
    })
    .filter((x) => x.qty > 0)
    .sort((a, b) => b.qty - a.qty || b.net - a.net);

  // What those plates took from stock, by their recipes (T-064).
  const sold = new Map<string, number>();
  for (const { dish, qty } of items)
    for (const line of dish.recipe)
      sold.set(
        line.stockItemId,
        (sold.get(line.stockItemId) ?? 0) + qty * Number(line.qty),
      );

  const voids =
    !close.open && paid.length > 40
      ? [
          {
            at: close.submittedAt ?? "",
            item: items[1]?.dish.name ?? "Teh Tarik",
            qty: 1,
            reason: "Entered by mistake",
            byName: close.closedByName ?? "",
          },
        ]
      : [];

  return {
    sold,
    plates: items.map(({ dish, qty }) => ({ dish, qty })),
    sales: {
      paidOrders: paid.length,
      sales: fromCents(salesCents),
      averageOrder: fromCents(
        paid.length === 0 ? 0 : Math.round(salesCents / paid.length),
      ),
      cancelled: orders.filter((o) => o.status === "cancelled").length,
      leftOpen: orders.filter((o) => o.status === "open").length,
      subtotal: fromCents(subtotal),
      service: fromCents(service),
      sst: fromCents(sst),
      rounding: fromCents(rounding),
      channels,
      voids,
      topItems: items.slice(0, 8).map((x) => ({
        name: x.dish.name,
        qty: x.qty,
        net: fromCents(x.net),
      })),
    },
  };
}

function buildStock(
  close: RegisterClose,
  sold: Map<string, number>,
  rand: () => number,
): CloseStockLine[] {
  const lines = stockLinesFor(close.outletId);
  const received = [...sold.keys()][Math.floor(rand() * sold.size)];
  const round = (n: number) => Number(n.toFixed(3));
  return [...sold.entries()]
    .map(([id, used]) => {
      const line = lines.find((l) => l.stockItemId === id);
      if (line === undefined) return null;
      const onHand = Number(line.onHand);
      const other = id === received ? Math.max(1, Math.round(used)) : 0;
      // The demo's balances are today's; a test outlet with none starts at 500.
      const atClose = onHand > 0 ? onHand : 500;
      const atOpen = round(atClose + used - other);
      return {
        stockItemId: id,
        name: line.name,
        unit: line.unit,
        atOpen: String(atOpen),
        sold: String(round(-used)),
        other: String(other),
        atClose: String(round(atClose)),
      };
    })
    .filter((l): l is CloseStockLine => l !== null)
    .sort((a, b) => a.name.localeCompare(b.name));
}

export type OrderItem = { dishId: string; name: string; qty: number };

/**
 * The shift's plates dealt out to its paid orders, bigger bills first, so
 * the orders add up to the Sales tab's dishes and the Stock tab's "Sold".
 * Its own seed: the tabs read the same as before this was added.
 */
function dealPlates(
  close: RegisterClose,
  orders: CloseOrder[],
  plates: { dish: (typeof dishes)[number]; qty: number }[],
): Map<string, OrderItem[]> {
  const rand = seeded(`${close.id}:plates`);
  const deck = plates.flatMap(({ dish, qty }) =>
    Array.from({ length: qty }, () => dish),
  );
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [deck[i], deck[j]] = [deck[j]!, deck[i]!];
  }
  const paid = orders.filter((o) => o.status === "paid");
  const total = paid.reduce((n, o) => n + toCents(o.amount), 0);
  const byOrder = new Map<string, OrderItem[]>();
  let dealt = 0;
  paid.forEach((order, index) => {
    const left = deck.length - dealt;
    const after = paid.length - index - 1;
    const share = Math.round((toCents(order.amount) / total) * deck.length);
    // At least one plate each while there are plates; the last takes the rest.
    const take =
      after === 0 ? left : Math.max(1, Math.min(share, left - after));
    const items: OrderItem[] = [];
    for (const dish of deck.slice(dealt, dealt + Math.max(0, take))) {
      const hit = items.find((x) => x.dishId === dish.id);
      if (hit) hit.qty += 1;
      else items.push({ dishId: dish.id, name: dish.name, qty: 1 });
    }
    dealt += Math.max(0, take);
    byOrder.set(order.number, items);
  });
  return byOrder;
}

const itemsCache = new Map<string, Map<string, OrderItem[]>>();

/** The dishes of one order of a shift (demo: see dealPlates). */
export function orderItems(close: RegisterClose, number: string): OrderItem[] {
  closeDetail(close);
  return itemsCache.get(close.id)?.get(number) ?? [];
}

const cache = new Map<string, CloseDetail>();

export function closeDetail(close: RegisterClose): CloseDetail {
  const hit = cache.get(close.id);
  if (hit !== undefined) return hit;
  const rand = seeded(close.id);
  const orders = buildOrders(close, rand);
  const { sales, sold, plates } = buildSales(close, orders, rand);
  const detail = { orders, sales, stock: buildStock(close, sold, rand) };
  itemsCache.set(close.id, dealPlates(close, orders, plates));
  cache.set(close.id, detail);
  return detail;
}
