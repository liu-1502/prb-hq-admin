/**
 * Demo data for the screens the console still keeps behind the sidebar
 * (`live: false` in the nav): a second, made-up chain with two outlets.
 */
import { create } from "zustand";

export type DemoOutlet = {
  id: string;
  code: string;
  name: string;
  address: string;
  pilot: boolean;
  status: "live";
  sstRate: string;
  serviceChargeRate: string;
  hours: { day: string; open: string; close: string; closed: boolean }[];
  printers: {
    id: string;
    name: string;
    kind: "receipt" | "kitchen";
    address: string;
    online: boolean;
  }[];
};

const DAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

function hours(open: string, close: string, closedDay: string | null) {
  return DAYS.map((day) => ({ day, open, close, closed: day === closedDay }));
}

export const demoOutlets: DemoOutlet[] = [
  {
    id: "o-bangsar",
    code: "BSR",
    name: "PRB Bangsar",
    address: "22 Jalan Telawi 3, Bangsar Baru, 59100 Kuala Lumpur",
    pilot: true,
    status: "live",
    sstRate: "0.06",
    serviceChargeRate: "0.10",
    hours: hours("10:00", "22:00", null),
    printers: [
      { id: "p-bsr-1", name: "Front counter", kind: "receipt", address: "192.168.1.21", online: true },
      { id: "p-bsr-2", name: "Kitchen hot line", kind: "kitchen", address: "192.168.1.22", online: true },
      { id: "p-bsr-3", name: "Drinks bar", kind: "kitchen", address: "192.168.1.23", online: false },
    ],
  },
  {
    id: "o-montkiara",
    code: "MKR",
    name: "PRB Mont Kiara",
    address: "Lot G-12, Publika, 1 Jalan Dutamas 1, 50480 Kuala Lumpur",
    pilot: false,
    status: "live",
    sstRate: "0.06",
    serviceChargeRate: "0.10",
    hours: hours("11:00", "23:00", "Monday"),
    printers: [
      { id: "p-mkr-1", name: "Front counter", kind: "receipt", address: "192.168.2.21", online: true },
      { id: "p-mkr-2", name: "Kitchen", kind: "kitchen", address: "192.168.2.22", online: true },
    ],
  },
];

/** The outlet scope the demo screens share. */
type OutletScope = {
  outletId: string | null;
  setOutletId: (id: string | null) => void;
};

export const useOutletScope = create<OutletScope>()((set) => ({
  outletId: null,
  setOutletId: (outletId) => set({ outletId }),
}));

export type DemoIngredient = {
  id: string;
  name: string;
  unit: string;
  category: string;
  costPerUnit: string;
  archived: boolean;
};

function ingredient(
  id: string,
  name: string,
  unit: string,
  category: string,
  costPerUnit: string,
): DemoIngredient {
  return { id, name, unit, category, costPerUnit, archived: false };
}

export const demoIngredients: DemoIngredient[] = [
  ingredient("i-rice", "Jasmine rice", "g", "Dry goods", "0.0042"),
  ingredient("i-coconut-milk", "Coconut milk", "ml", "Dairy & milk", "0.0120"),
  ingredient("i-egg", "Egg (grade A)", "pc", "Protein", "0.5500"),
  ingredient("i-anchovies", "Fried anchovies", "g", "Dry goods", "0.0600"),
  ingredient("i-peanuts", "Roasted peanuts", "g", "Dry goods", "0.0250"),
  ingredient("i-cucumber", "Cucumber", "g", "Produce", "0.0080"),
  ingredient("i-sambal", "Sambal (house)", "g", "Sauces", "0.0200"),
  ingredient("i-chicken", "Chicken thigh", "g", "Protein", "0.0220"),
  ingredient("i-prawn", "Prawns (medium)", "g", "Protein", "0.0700"),
  ingredient("i-kway-teow", "Flat rice noodles", "g", "Noodles", "0.0060"),
  ingredient("i-yellow-noodle", "Yellow noodles", "g", "Noodles", "0.0070"),
  ingredient("i-bean-sprouts", "Bean sprouts", "g", "Produce", "0.0050"),
  ingredient("i-soy", "Dark soy sauce", "ml", "Sauces", "0.0100"),
  ingredient("i-tea", "Tea dust (BOH)", "g", "Beverage", "0.1200"),
  ingredient("i-condensed", "Condensed milk", "ml", "Dairy & milk", "0.0150"),
  ingredient("i-evaporated", "Evaporated milk", "ml", "Dairy & milk", "0.0120"),
  ingredient("i-sugar", "White sugar", "g", "Dry goods", "0.0030"),
  ingredient("i-ice", "Ice", "g", "Beverage", "0.0005"),
  ingredient("i-lime", "Calamansi lime", "pc", "Produce", "0.4000"),
  ingredient("i-coffee", "Kopi powder", "g", "Beverage", "0.1000"),
  ingredient("i-roti-dough", "Roti dough", "g", "Dry goods", "0.0055"),
  ingredient("i-dhal", "Dhal curry", "g", "Sauces", "0.0045"),
  ingredient("i-cendol", "Cendol jelly", "g", "Dessert", "0.0200"),
  ingredient("i-gula-melaka", "Gula Melaka syrup", "ml", "Dessert", "0.0300"),
  { ...ingredient("i-kerabu-rice", "Blue pea rice", "g", "Dry goods", "0.0065"), archived: true },
];

export type DemoDish = {
  id: string;
  name: string;
  category: string;
  price: string;
  active: boolean;
};

function dish(id: string, name: string, category: string, price: string, active = true): DemoDish {
  return { id, name, category, price, active };
}

export const demoDishes: DemoDish[] = [
  dish("d-nasi-lemak", "Nasi Lemak", "Rice", "15.90"),
  dish("d-nasi-lemak-ayam", "Nasi Lemak Ayam Goreng", "Rice", "21.90"),
  dish("d-nasi-goreng", "Nasi Goreng Kampung", "Rice", "14.90"),
  dish("d-char-kway-teow", "Char Kway Teow", "Noodles", "16.90"),
  dish("d-mee-goreng", "Mee Goreng Mamak", "Noodles", "14.90"),
  dish("d-prawn-mee", "Prawn Mee", "Noodles", "18.90"),
  dish("d-roti-canai", "Roti Canai", "Roti", "3.50"),
  dish("d-roti-telur", "Roti Telur", "Roti", "4.80"),
  dish("d-teh-tarik", "Teh Tarik", "Drinks", "4.90"),
  dish("d-kopi-o-ais", "Kopi O Ais", "Drinks", "4.50"),
  dish("d-limau-ais", "Limau Ais", "Drinks", "4.50"),
  dish("d-cendol", "Cendol", "Desserts", "7.90"),
  dish("d-ayam-goreng", "Ayam Goreng (1 pc)", "Sides", "8.90"),
  dish("d-nasi-kerabu", "Nasi Kerabu", "Rice", "16.90", false),
];

export type PromotionType = "price_point" | "set_deal" | "percent_off";

export type Promotion = {
  id: string;
  name: string;
  type: PromotionType;
  value: string;
  dishIds: string[];
  outletIds: string[];
  startDate: string;
  endDate: string;
  startTime: string;
  endTime: string;
  days: number[];
  status: "active" | "scheduled" | "paused" | "ended";
  source: "admin" | "assistant";
  createdBy: string;
};

const EVERY_DAY = [1, 2, 3, 4, 5, 6, 7];
const WEEKDAYS = [1, 2, 3, 4, 5];

export const demoPromotions: Promotion[] = [
  { id: "pr-1", name: "Lunch Nasi Lemak RM 12.90", type: "price_point", value: "12.90", dishIds: ["d-nasi-lemak"], outletIds: ["o-bangsar", "o-montkiara"], startDate: "2026-10-01", endDate: "2026-12-31", startTime: "11:00", endTime: "14:30", days: WEEKDAYS, status: "active", source: "admin", createdBy: "Aisyah Rahman" },
  { id: "pr-2", name: "Roti + Teh Tarik set", type: "set_deal", value: "7.50", dishIds: ["d-roti-canai", "d-teh-tarik"], outletIds: ["o-bangsar"], startDate: "2026-10-15", endDate: "2026-11-30", startTime: "07:00", endTime: "11:00", days: EVERY_DAY, status: "active", source: "assistant", createdBy: "Hafiz Osman" },
  { id: "pr-3", name: "Happy hour drinks 20% off", type: "percent_off", value: "0.20", dishIds: ["d-teh-tarik", "d-kopi-o-ais", "d-limau-ais"], outletIds: ["o-montkiara"], startDate: "2026-11-10", endDate: "2026-12-10", startTime: "15:00", endTime: "17:00", days: WEEKDAYS, status: "scheduled", source: "admin", createdBy: "Aisyah Rahman" },
  { id: "pr-4", name: "Weekend Cendol 15% off", type: "percent_off", value: "0.15", dishIds: ["d-cendol"], outletIds: ["o-bangsar", "o-montkiara"], startDate: "2026-10-01", endDate: "2026-11-30", startTime: "12:00", endTime: "22:00", days: [6, 7], status: "paused", source: "admin", createdBy: "Daniel Lim" },
  { id: "pr-5", name: "Merdeka Char Kway Teow RM 13", type: "price_point", value: "13.00", dishIds: ["d-char-kway-teow"], outletIds: ["o-bangsar"], startDate: "2026-08-25", endDate: "2026-09-16", startTime: "10:00", endTime: "22:00", days: EVERY_DAY, status: "ended", source: "admin", createdBy: "Daniel Lim" },
];

/** The signed-in demo user the demo screens attribute changes to. */
export const demoUser = {
  id: "u-hq-01",
  name: "Aisyah Rahman",
  role: "hq_approver",
};

/* ── Suppliers & quotes ────────────────────────────────────────────── */

export type Supplier = {
  id: string;
  name: string;
  contact: string;
  phone: string;
  categories: string[];
};

export const demoSuppliers: Supplier[] = [
  { id: "s-beras", name: "Beras Jaya Trading", contact: "Encik Rahim", phone: "+60 3-7781 2201", categories: ["Dry goods", "Noodles"] },
  { id: "s-ayam", name: "Ayam Segar Sdn Bhd", contact: "Puan Salmah", phone: "+60 3-6142 8830", categories: ["Protein"] },
  { id: "s-laut", name: "Laut Fresh Seafood", contact: "Mr Tan Boon Kiat", phone: "+60 12-000 0001", categories: ["Protein"] },
  { id: "s-pasar", name: "Pasar Borong Selayang Produce", contact: "Kumar", phone: "+60 17-000 0002", categories: ["Produce", "Sauces"] },
  { id: "s-susu", name: "Susu & Co Distributors", contact: "Ms Lim Hui Min", phone: "+60 3-8070 1166", categories: ["Dairy & milk", "Beverage", "Dessert"] },
];

export type Quote = {
  id: string;
  supplierId: string;
  ingredientId: string;
  packLabel: string;
  packQty: string;
  packPrice: string;
  updatedAt: string;
  tagged: boolean;
};

const PACK: Record<string, { qty: number; label: string }> = {
  g: { qty: 5000, label: "5 kg" },
  ml: { qty: 2000, label: "2 L" },
  pc: { qty: 30, label: "Tray of 30" },
};

function supplierFor(category: string, ingredientId: string) {
  if (ingredientId === "i-prawn") return "s-laut";
  return (
    demoSuppliers.find((s) => s.categories.includes(category))?.id ?? "s-pasar"
  );
}

const TAGGED_QUOTES: Quote[] = demoIngredients
  .filter((i) => !i.archived)
  .map((i) => ({
    id: `q-${i.id}`,
    supplierId: supplierFor(i.category, i.id),
    ingredientId: i.id,
    packLabel: PACK[i.unit]!.label,
    packQty: String(PACK[i.unit]!.qty),
    packPrice: (Number(i.costPerUnit) * PACK[i.unit]!.qty).toFixed(2),
    updatedAt: "2026-10-20T02:00:00Z",
    tagged: true,
  }));

const ALTERNATE_QUOTES: Quote[] = [
  { id: "q-alt-chicken", supplierId: "s-pasar", ingredientId: "i-chicken", packLabel: "10 kg", packQty: "10000", packPrice: "205.00", updatedAt: "2026-11-01T03:00:00Z", tagged: false },
  { id: "q-alt-rice", supplierId: "s-pasar", ingredientId: "i-rice", packLabel: "10 kg", packQty: "10000", packPrice: "45.50", updatedAt: "2026-10-28T03:00:00Z", tagged: false },
  { id: "q-alt-prawn", supplierId: "s-ayam", ingredientId: "i-prawn", packLabel: "2 kg", packQty: "2000", packPrice: "152.00", updatedAt: "2026-10-30T03:00:00Z", tagged: false },
  { id: "q-alt-coconut", supplierId: "s-pasar", ingredientId: "i-coconut-milk", packLabel: "1 L", packQty: "1000", packPrice: "11.20", updatedAt: "2026-10-25T03:00:00Z", tagged: false },
];

export const demoQuotes: Quote[] = [...TAGGED_QUOTES, ...ALTERNATE_QUOTES];

export function unitPriceOf(quote: Quote) {
  const qty = Number(quote.packQty);
  return qty === 0 ? 0 : Number(quote.packPrice) / qty;
}

/* ── Stock ledger, balances and requests ───────────────────────────── */

export type MovementKind =
  | "sale"
  | "receipt"
  | "count"
  | "adjustment"
  | "waste";

export type StockMovement = {
  id: string;
  outletId: string;
  ingredientId: string;
  at: string;
  kind: MovementKind;
  delta: string;
  balanceAfter: string;
  requestedBy: string;
  approvedBy: string | null;
  reference: string;
  exceptions: string[];
};

export const demoMovements: StockMovement[] = (
  [
    ["h-040", "o-bangsar", "i-chicken", "2026-11-02T13:12:00Z", "sale", "-180", "1850", "System", null, "BSR-10482"],
    ["h-039", "o-bangsar", "i-rice", "2026-11-02T13:12:00Z", "sale", "-150", "8130", "System", null, "BSR-10482"],
    ["h-038", "o-montkiara", "i-cendol", "2026-11-02T12:55:00Z", "sale", "-60", "-120", "System", null, "MKR-08211", ["negative"]],
    ["h-037", "o-montkiara", "i-cendol", "2026-11-02T12:20:00Z", "sale", "-60", "-60", "System", null, "MKR-08190", ["negative"]],
    ["h-036", "o-montkiara", "i-bean-sprouts", "2026-11-02T11:40:00Z", "waste", "-1800", "640", "Mei Ling Tan", "Daniel Lim", "sr-0003", ["unusual"]],
    ["h-035", "o-bangsar", "i-chicken", "2026-11-02T11:05:00Z", "adjustment", "-900", "2030", "Hafiz Osman", "Aisyah Rahman", "sr-0008", ["repeated", "unusual"]],
    ["h-034", "o-bangsar", "i-chicken", "2026-11-01T16:20:00Z", "adjustment", "-600", "2930", "Hafiz Osman", "Daniel Lim", "sr-0002", ["repeated"]],
    ["h-033", "o-bangsar", "i-prawn", "2026-11-01T02:45:00Z", "receipt", "3000", "3900", "Hafiz Osman", "Aisyah Rahman", "sr-0006"],
    ["h-032", "o-montkiara", "i-tea", "2026-10-30T16:00:00Z", "count", "-150", "1450", "Mei Ling Tan", "Aisyah Rahman", "sr-0004"],
    ["h-031", "o-bangsar", "i-sambal", "2026-10-30T12:30:00Z", "sale", "-40", "3260", "System", null, "BSR-10301", ["stale"]],
    ["h-030", "o-montkiara", "i-yellow-noodle", "2026-10-30T12:10:00Z", "sale", "-200", "7400", "System", null, "MKR-08002"],
    ["h-029", "o-montkiara", "i-chicken", "2026-10-29T10:00:00Z", "receipt", "8000", "11200", "Mei Ling Tan", "Aisyah Rahman", "sr-0001"],
    ["h-028", "o-bangsar", "i-coconut-milk", "2026-10-29T09:30:00Z", "waste", "-500", "4100", "Hafiz Osman", "Daniel Lim", "sr-0000"],
  ] as const
).map(
  ([id, outletId, ingredientId, at, kind, delta, balanceAfter, requestedBy, approvedBy, reference, exceptions = []]) => ({
    id,
    outletId,
    ingredientId,
    at,
    kind: kind as MovementKind,
    delta,
    balanceAfter,
    requestedBy,
    approvedBy,
    reference,
    exceptions: [...exceptions],
  }),
);

export type StockBalance = {
  outletId: string;
  ingredientId: string;
  onHand: string;
  parLevel: string;
  lastCountAt: string;
};

const PAR: Record<string, number> = { g: 6000, ml: 5000, pc: 150 };

function balancesFor(
  outletId: string,
  seed: number,
  lastCountAt: string,
): StockBalance[] {
  return demoIngredients
    .filter((i) => !i.archived)
    .map((ingredient, index) => {
      const par = PAR[ingredient.unit]!;
      const share = (((index * 37 + seed * 11) % 23) + 1) / 10;
      return {
        outletId,
        ingredientId: ingredient.id,
        onHand: String(Math.round(par * share)),
        parLevel: String(par),
        lastCountAt,
      };
    });
}

/** The ledger wins where it has a later movement. */
function withLedger(balances: StockBalance[]): StockBalance[] {
  return balances.map((balance) => {
    const latest = demoMovements
      .filter(
        (m) =>
          m.outletId === balance.outletId &&
          m.ingredientId === balance.ingredientId,
      )
      .sort((a, b) => b.at.localeCompare(a.at))[0];
    return latest === undefined
      ? balance
      : { ...balance, onHand: latest.balanceAfter };
  });
}

const BANGSAR = balancesFor("o-bangsar", 1, "2026-11-02T14:30:00Z").map((b) =>
  b.ingredientId === "i-sambal"
    ? { ...b, lastCountAt: "2026-10-12T14:30:00Z" }
    : b,
);
const MONTKIARA = balancesFor("o-montkiara", 2, "2026-11-01T15:10:00Z");

export const demoBalances: StockBalance[] = withLedger([
  ...BANGSAR,
  ...MONTKIARA,
]);

export type RequestKind = "receipt" | "count" | "adjustment";

export type StockRequest = {
  id: string;
  outletId: string;
  ingredientId: string;
  kind: RequestKind;
  quantity: string;
  reason: string;
  evidence: string | null;
  requestedAt: string;
  requestedBy: string;
  requestedByName: string;
  status: "pending" | "approved" | "rejected";
  decidedBy: string | null;
  decidedAt: string | null;
  decisionReason: string | null;
  previousBalance: string | null;
  newBalance: string | null;
};

const HAFIZ = { requestedBy: "u-bsr-02", requestedByName: "Hafiz Osman" };
const MEI = { requestedBy: "u-mkr-03", requestedByName: "Mei Ling Tan" };
const AISYAH = { requestedBy: "u-hq-01", requestedByName: "Aisyah Rahman" };

const PENDING = {
  status: "pending",
  decidedBy: null,
  decidedAt: null,
  decisionReason: null,
  previousBalance: null,
  newBalance: null,
} as const;

export const demoRequests: StockRequest[] = [
  { id: "sr-0012", outletId: "o-bangsar", ingredientId: "i-chicken", kind: "receipt", quantity: "10000", reason: "Morning delivery from Ayam Segar", evidence: "DO-55812.jpg", requestedAt: "2026-11-03T01:20:00Z", ...HAFIZ, ...PENDING },
  { id: "sr-0011", outletId: "o-montkiara", ingredientId: "i-cendol", kind: "count", quantity: "0", reason: "End-of-day count, tub empty", evidence: null, requestedAt: "2026-11-02T15:05:00Z", ...MEI, ...PENDING },
  { id: "sr-0010", outletId: "o-montkiara", ingredientId: "i-bean-sprouts", kind: "adjustment", quantity: "-1800", reason: "Wilted batch written off", evidence: "waste-photo-1102.jpg", requestedAt: "2026-11-02T13:40:00Z", ...MEI, ...PENDING },
  { id: "sr-0009", outletId: "o-bangsar", ingredientId: "i-rice", kind: "receipt", quantity: "25000", reason: "5 × 5 kg bags from Beras Jaya", evidence: "INV-77410.pdf", requestedAt: "2026-11-02T09:10:00Z", ...HAFIZ, ...PENDING },
  { id: "sr-0007", outletId: "o-bangsar", ingredientId: "i-sambal", kind: "adjustment", quantity: "2000", reason: "Central kitchen batch moved to Bangsar (HQ entry)", evidence: null, requestedAt: "2026-11-02T06:30:00Z", ...AISYAH, ...PENDING },
  { ...HAFIZ, id: "sr-0006", outletId: "o-bangsar", ingredientId: "i-prawn", kind: "receipt", quantity: "3000", reason: "Delivery from Laut Fresh", evidence: "DO-55790.jpg", requestedAt: "2026-11-01T02:00:00Z", status: "approved", decidedBy: "Aisyah Rahman", decidedAt: "2026-11-01T02:45:00Z", decisionReason: null, previousBalance: "900", newBalance: "3900" },
  { ...MEI, id: "sr-0005", outletId: "o-montkiara", ingredientId: "i-coconut-milk", kind: "adjustment", quantity: "-4000", reason: "Spilled carton", evidence: null, requestedAt: "2026-10-31T11:00:00Z", status: "rejected", decidedBy: "Daniel Lim", decidedAt: "2026-10-31T12:10:00Z", decisionReason: "4 L is a full case. Send a photo and the case label, then submit again.", previousBalance: null, newBalance: null },
  { ...MEI, id: "sr-0004", outletId: "o-montkiara", ingredientId: "i-tea", kind: "count", quantity: "1450", reason: "Weekly count", evidence: null, requestedAt: "2026-10-30T15:30:00Z", status: "approved", decidedBy: "Aisyah Rahman", decidedAt: "2026-10-30T16:00:00Z", decisionReason: null, previousBalance: "1600", newBalance: "1450" },
];

/* ── Daily sales ───────────────────────────────────────────────────── */

export type SalesDay = {
  outletId: string;
  date: string;
  orders: number;
  gross: string;
  discounts: string;
  serviceCharge: string;
  sst: string;
  net: string;
  cash: string;
  card: string;
  qr: string;
};

export type RegisterCloseRow = {
  id: string;
  outletId: string;
  date: string;
  register: string;
  closedBy: string;
  closedAt: string;
  expectedCash: string;
  countedCash: string;
  note: string | null;
};

const BUSINESS_DAYS = [
  ...Array.from({ length: 12 }, (_, i) => `2026-10-${String(20 + i).padStart(2, "0")}`),
  "2026-11-01",
  "2026-11-02",
];

const cents = (value: number) => Math.round(value * 100);
const fromCents = (value: number) => value / 100;
const money = (value: number) => cents(value) / 100;
const asString = (value: number) => money(value).toFixed(2);
const share = (value: number, pct: number) => fromCents(cents(value * pct));

function dayOf(
  outletId: string,
  date: string,
  index: number,
  baseline: number,
): SalesDay {
  const weekday = (2 + index) % 7;
  const weekendLift = weekday === 0 || weekday === 6 ? 1.3 : 1;
  const gross = fromCents(
    cents((baseline + Math.sin(index * 1.3) * baseline * 0.12) * weekendLift),
  );
  const discounts = share(gross, 0.035);
  const subtotal = gross - discounts;
  const serviceCharge = share(subtotal, 0.1);
  const sst = share(subtotal + serviceCharge, 0.06);
  const net = subtotal + serviceCharge + sst;
  const cash = share(net, 0.28 + Math.cos(index) * 0.04);
  const qr = share(net, 0.31);
  return {
    outletId,
    date,
    orders: Math.round(money(gross) / 26.4),
    gross: asString(gross),
    discounts: asString(discounts),
    serviceCharge: asString(serviceCharge),
    sst: asString(sst),
    net: asString(net),
    cash: asString(cash),
    card: asString(net - cash - qr),
    qr: asString(qr),
  };
}

/** A fixed drift per day so the over/short figures stay stable. */
const DRIFT = [0, 0, -1750, 0, 420, 0, 0, -210, 0, 0, 1200, 0, 0, -1750];

function closesOf(
  day: SalesDay,
  index: number,
  registers: string[],
  closedBy: string,
): RegisterCloseRow[] {
  const total = cents(Number(day.cash));
  const each = Math.floor(total / registers.length);
  return registers.map((register, i) => {
    const expected =
      i === registers.length - 1 ? total - each * (registers.length - 1) : each;
    const drift = i === 0 ? (DRIFT[index] ?? 0) : 0;
    return {
      id: `eod-${day.outletId}-${day.date}-${i + 1}`,
      outletId: day.outletId,
      date: day.date,
      register,
      closedBy,
      closedAt: `${day.date}T14:45:00Z`,
      expectedCash: asString(fromCents(expected)),
      countedCash: asString(fromCents(expected + drift)),
      note:
        drift === 0
          ? null
          : drift < 0
            ? "Recounted twice; difference stands."
            : "Tip left in drawer.",
    };
  });
}

const BANGSAR_DAYS = BUSINESS_DAYS.map((date, i) =>
  dayOf("o-bangsar", date, i, 8400),
);
const MONTKIARA_DAYS = BUSINESS_DAYS.map((date, i) =>
  dayOf("o-montkiara", date, i + 3, 6200),
);

export const demoSales = {
  days: [...BANGSAR_DAYS, ...MONTKIARA_DAYS],
  closes: [
    ...BANGSAR_DAYS.flatMap((day, i) =>
      closesOf(day, i, ["Till 1", "Till 2"], "Hafiz Osman"),
    ),
    ...MONTKIARA_DAYS.flatMap((day, i) =>
      closesOf(day, (i + 5) % 14, ["Till 1"], "Mei Ling Tan"),
    ),
  ],
};

/* ── Refunds & voids ───────────────────────────────────────────────── */

export type VoidRecord = {
  id: string;
  outletId: string;
  at: string;
  kind: "refund" | "void";
  order: string;
  amount: string;
  reason: string;
  requestedBy: string;
  approvedBy: string;
  method: "cash" | "card" | "qr";
};

export const demoVoids: VoidRecord[] = (
  [
    ["rv-10", "o-bangsar", "2026-11-02T12:40:00Z", "void", "BSR-10471", "15.90", "Duplicate order rung up", "Nurul Huda", "Hafiz Osman", "card"],
    ["rv-09", "o-montkiara", "2026-11-02T11:15:00Z", "refund", "MKR-08199", "7.90", "Cendol melted on delivery (GrabFood)", "Arjun Pillai", "Mei Ling Tan", "qr"],
    ["rv-08", "o-bangsar", "2026-11-02T08:30:00Z", "refund", "BSR-10455", "21.90", "Wrong dish served", "Nurul Huda", "Hafiz Osman", "cash"],
    ["rv-07", "o-bangsar", "2026-11-01T13:05:00Z", "refund", "BSR-10398", "48.60", "Customer complaint: cold food", "Siti Aminah", "Hafiz Osman", "card"],
    ["rv-06", "o-montkiara", "2026-11-01T10:20:00Z", "void", "MKR-08144", "4.50", "Drink entered twice", "Arjun Pillai", "Mei Ling Tan", "cash"],
    ["rv-05", "o-montkiara", "2026-10-31T10:00:00Z", "void", "MKR-08102", "36.80", "Customer left before food arrived", "Arjun Pillai", "Mei Ling Tan", "card"],
    ["rv-04", "o-bangsar", "2026-10-30T12:10:00Z", "refund", "BSR-10260", "16.90", "Prawn allergy not noted", "Siti Aminah", "Hafiz Osman", "qr"],
    ["rv-03", "o-bangsar", "2026-10-29T06:50:00Z", "void", "BSR-10201", "9.80", "Training mistake", "Nurul Huda", "Hafiz Osman", "cash"],
  ] as const
).map(([id, outletId, at, kind, order, amount, reason, requestedBy, approvedBy, method]) => ({
  id,
  outletId,
  at,
  kind: kind as VoidRecord["kind"],
  order,
  amount,
  reason,
  requestedBy,
  approvedBy,
  method: method as VoidRecord["method"],
}));
