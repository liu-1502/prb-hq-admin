/**
 * Fixtures standing in for the HQ API. Values mirror what the dev console
 * shows so every screen reads like the real thing.
 */
import { asset } from "~/lib/asset";
import type {
  AssistantActivity,
  AssistantConversation,
  AuthEvent,
  Category,
  LedgerKind,
  LedgerLine,
  OpeningBalance,
  DiscountPreset,
  Dish,
  FloorArea,
  FloorMark,
  FloorTable,
  ModifierGroup,
  OperationEvent,
  Outlet,
  RegisterClose,
  Role,
  RoleAssignment,
  Staff,
  StockItem,
  StockLine,
  Synonym,
  TenderMethod,
  Till,
} from "./types";

export const ALL_PERMISSIONS = [
  "manage_outlets",
  "view_dashboard",
  "edit_menu",
  "manage_suppliers_promotions",
  "review_register_closes",
  "manage_users",
  "view_audit",
  "edit_stock_catalog",
  "approve_stock",
];

export const me = {
  id: "u-hq-01",
  fullName: "Admin",
  email: "admin@example.com",
  roleName: "HQ admin",
  permissions: ALL_PERMISSIONS,
};

export const outlets: Outlet[] = [
  {
    id: "o-e2e-test",
    name: "E2E-TEST",
    timezone: "Asia/Kuala_Lumpur",
    sstRegistrationNo: null,
    address: "Unit 3, Jalan Testing 1\n47800 Petaling Jaya",
    sstRate: "0.06",
    serviceChargeRate: "0.10",
    paidTableCloseHours: "2",
    archived: false,
    writeAuthority: "cloud",
    hubEnrolledAt: null,
    hubLastReportAt: null,
  },
  {
    id: "o-prb-pilot",
    name: "PRB Pilot 123",
    timezone: "Asia/Kuala_Lumpur",
    sstRegistrationNo: null,
    address: "Lot G-12, Jalan Telawi 3\nBangsar Baru, 59100 Kuala Lumpur",
    sstRate: "0.06",
    serviceChargeRate: "0.10",
    paidTableCloseHours: "2",
    archived: false,
    writeAuthority: "hub",
    hubEnrolledAt: "2026-11-18T10:24:00+08:00",
    hubLastReportAt: new Date(Date.now() - 6_000).toISOString(),
  },
];

export const tills: Till[] = [
  { id: "t-01", outletId: "o-prb-pilot", name: "Claude test till (delete me)", state: "archived", pairedAt: "2026-12-01T01:54:00+08:00" },
  { id: "t-02", outletId: "o-prb-pilot", name: "Claude test till (delete me)", state: "archived", pairedAt: "2026-12-01T01:54:00+08:00" },
  { id: "t-03", outletId: "o-prb-pilot", name: "Claude test till (delete me)", state: "archived", pairedAt: "2026-12-01T01:54:00+08:00" },
  { id: "t-04", outletId: "o-prb-pilot", name: "Claude test till A (delete me)", state: "paired", pairedAt: "2026-12-01T08:43:00+08:00" },
  { id: "t-05", outletId: "o-prb-pilot", name: "Claude test till B (delete me)", state: "paired", pairedAt: "2026-12-01T08:46:00+08:00" },
  { id: "t-06", outletId: "o-prb-pilot", name: "NAM TEST", state: "paired", pairedAt: "2026-11-25T22:22:00+08:00" },
  { id: "t-07", outletId: "o-prb-pilot", name: "NN", state: "paired", pairedAt: "2026-11-16T22:45:00+08:00" },
  { id: "t-08", outletId: "o-prb-pilot", name: "Nam's Villa", state: "paired", pairedAt: "2026-11-14T21:30:00+08:00" },
  { id: "t-09", outletId: "o-e2e-test", name: "E2E-0d891a Till", state: "paired", pairedAt: "2026-12-01T01:53:00+08:00" },
  { id: "t-10", outletId: "o-e2e-test", name: "Counter 1", state: "unpaired", pairedAt: null },
];

export const categories: Category[] = [
  { id: "c-rice", name: "Rice", sort: 1, archived: false },
  { id: "c-noodles", name: "Noodles", sort: 2, archived: false },
  { id: "c-roti", name: "Roti", sort: 3, archived: false },
  { id: "c-drinks", name: "Drinks", sort: 4, archived: false },
  { id: "c-desserts", name: "Desserts", sort: 5, archived: false },
];

export const modifierGroups: ModifierGroup[] = [
  {
    id: "g-spice",
    name: "Spice level",
    minPicks: 1,
    maxPicks: 1,
    sort: 1,
    archived: false,
    options: [
      { id: "mo-mild", label: "Mild", priceDeltas: {}, isDefault: false, showOnTicket: true, sort: 1, extraCost: "0", recipe: [] },
      { id: "mo-normal", label: "Normal", priceDeltas: {}, isDefault: true, showOnTicket: true, sort: 2, extraCost: "0", recipe: [] },
      { id: "mo-extra", label: "Extra spicy", priceDeltas: {}, isDefault: false, showOnTicket: true, sort: 3, extraCost: "0.08", recipe: [{ stockItemId: "s-sambal", name: "Sambal (house)", qty: "0.009", unit: "kg", unitCost: "9.00", optional: false }] },
    ],
  },
  {
    id: "g-temp",
    name: "Temperature",
    minPicks: 1,
    maxPicks: 1,
    sort: 2,
    archived: false,
    options: [
      { id: "mo-hot", label: "Hot", priceDeltas: {}, isDefault: true, showOnTicket: true, sort: 1, extraCost: "0", recipe: [] },
      { id: "mo-iced", label: "Iced", priceDeltas: { dine_in: "0.50", takeaway: "0.50" }, isDefault: false, showOnTicket: true, sort: 2, extraCost: "0.06", recipe: [{ stockItemId: "s-ice", name: "Ice", qty: "0.12", unit: "kg", unitCost: "0.50", optional: false }] },
    ],
  },
  {
    id: "g-sweet",
    name: "Sweetness",
    minPicks: 1,
    maxPicks: 1,
    sort: 3,
    archived: false,
    options: [
      { id: "mo-sw-normal", label: "Normal", priceDeltas: {}, isDefault: true, showOnTicket: true, sort: 1, extraCost: "0", recipe: [] },
      { id: "mo-sw-less", label: "Less sweet", priceDeltas: {}, isDefault: false, showOnTicket: true, sort: 2, extraCost: "0", recipe: [] },
      { id: "mo-sw-kosong", label: "Kosong (no sugar)", priceDeltas: {}, isDefault: false, showOnTicket: true, sort: 3, extraCost: "0", recipe: [] },
    ],
  },
  {
    id: "g-addons",
    name: "Add-ons",
    minPicks: 0,
    maxPicks: 3,
    sort: 4,
    archived: false,
    options: [
      { id: "mo-egg", label: "Fried egg", priceDeltas: { dine_in: "2.00", takeaway: "2.00" }, isDefault: false, showOnTicket: true, sort: 1, extraCost: "0.55", recipe: [{ stockItemId: "s-egg", name: "Eggs (grade A)", qty: "1", unit: "pcs", unitCost: "0.55", optional: false }] },
      { id: "mo-rice", label: "Extra rice", priceDeltas: { dine_in: "1.50", takeaway: "1.50" }, isDefault: false, showOnTicket: true, sort: 2, extraCost: "0.32", recipe: [{ stockItemId: "s-rice", name: "Jasmine rice", qty: "0.1", unit: "kg", unitCost: "3.20", optional: false }] },
      { id: "mo-sambal", label: "Extra sambal", priceDeltas: { dine_in: "1.00", takeaway: "1.00" }, isDefault: false, showOnTicket: true, sort: 3, extraCost: "0.27", recipe: [{ stockItemId: "s-sambal", name: "Sambal (house)", qty: "0.03", unit: "kg", unitCost: "9.00", optional: false }] },
    ],
  },
];

/** Served from /public so the rebuild needs no network. */
const NASI_LEMAK_IMAGE = asset("dish-placeholder.svg");

export const dishes: Dish[] = [
  {
    id: "d-nlag", code: "NLAG", name: "Nasi Lemak Ayam Goreng 123", categoryId: "c-rice",
    prices: { dine_in: "11.90", takeaway: "11.90" }, sort: 1,
    groupIds: ["g-spice", "g-addons"], archived: false, imageUrl: NASI_LEMAK_IMAGE,
    updatedAt: "2026-11-16T23:09:00+08:00", plateCost: "4.69",
    recipeVersion: 1, recipeSavedAt: "2026-11-14T02:09:00+08:00",
    recipe: [
      { stockItemId: "s-rice", name: "Jasmine rice", qty: "0.15", unit: "kg", unitCost: "3.20", optional: false },
      { stockItemId: "s-coconut", name: "Coconut milk", qty: "0.05", unit: "kg", unitCost: "6.50", optional: false },
      { stockItemId: "s-chicken", name: "Chicken thigh", qty: "0.2", unit: "kg", unitCost: "12.50", optional: false },
      { stockItemId: "s-egg", name: "Eggs (grade A)", qty: "0.5", unit: "pcs", unitCost: "0.55", optional: false },
      { stockItemId: "s-anchovy", name: "Fried anchovies", qty: "0.01", unit: "kg", unitCost: "45.00", optional: false },
      { stockItemId: "s-peanut", name: "Roasted peanuts", qty: "0.01", unit: "kg", unitCost: "18.00", optional: false },
      { stockItemId: "s-cucumber", name: "Cucumber", qty: "0.03", unit: "kg", unitCost: "4.00", optional: true },
      { stockItemId: "s-sambal", name: "Sambal (house)", qty: "0.04", unit: "kg", unitCost: "9.00", optional: false },
    ],
  },
  {
    id: "d-nlb", code: "NLB", name: "Nasi Lemak Biasa", categoryId: "c-rice",
    prices: { dine_in: "6.90", takeaway: "6.90" }, sort: 2,
    groupIds: ["g-spice", "g-addons"], archived: false, imageUrl: null,
    updatedAt: "2026-11-16T23:02:00+08:00", plateCost: "2.19",
    recipeVersion: 1, recipeSavedAt: "2026-11-14T02:09:00+08:00",
    recipe: [
      { stockItemId: "s-rice", name: "Jasmine rice", qty: "0.15", unit: "kg", unitCost: "3.20", optional: false },
      { stockItemId: "s-coconut", name: "Coconut milk", qty: "0.05", unit: "kg", unitCost: "6.50", optional: false },
      { stockItemId: "s-egg", name: "Eggs (grade A)", qty: "0.5", unit: "pcs", unitCost: "0.55", optional: false },
      { stockItemId: "s-anchovy", name: "Fried anchovies", qty: "0.01", unit: "kg", unitCost: "45.00", optional: false },
      { stockItemId: "s-sambal", name: "Sambal (house)", qty: "0.04", unit: "kg", unitCost: "9.00", optional: false },
    ],
  },
  {
    id: "d-ngk", code: "NGK", name: "Nasi Goreng Kampung", categoryId: "c-rice",
    prices: { dine_in: "11.90", takeaway: "11.90" }, sort: 3,
    groupIds: ["g-spice", "g-addons"], archived: false, imageUrl: null,
    updatedAt: "2026-11-15T18:40:00+08:00", plateCost: "2.45",
    recipeVersion: 2, recipeSavedAt: "2026-11-14T02:09:00+08:00",
    recipe: [
      { stockItemId: "s-rice", name: "Jasmine rice", qty: "0.2", unit: "kg", unitCost: "3.20", optional: false },
      { stockItemId: "s-anchovy", name: "Fried anchovies", qty: "0.01", unit: "kg", unitCost: "45.00", optional: false },
      { stockItemId: "s-sambal", name: "Sambal (house)", qty: "0.05", unit: "kg", unitCost: "9.00", optional: false },
    ],
  },
  {
    id: "d-ztest", code: "ZTEST", name: "ZZ Test Kuih", categoryId: "c-rice",
    prices: { dine_in: "4.80", takeaway: "5.00" }, sort: 9,
    groupIds: ["g-addons"], archived: false, imageUrl: null,
    updatedAt: "2026-11-27T10:12:00+08:00", plateCost: "4.40",
    recipeVersion: 1, recipeSavedAt: "2026-11-27T10:12:00+08:00",
    recipe: [
      { stockItemId: "s-cendol", name: "Cendol jelly", qty: "0.55", unit: "kg", unitCost: "8.00", optional: false },
    ],
  },
  {
    id: "d-ckt", code: "CKT", name: "Char Kway Teow", categoryId: "c-noodles",
    prices: { dine_in: "12.90", takeaway: "12.90" }, sort: 1,
    groupIds: ["g-spice"], archived: false, imageUrl: null,
    updatedAt: "2026-11-14T02:09:00+08:00", plateCost: "4.20",
    recipeVersion: 1, recipeSavedAt: "2026-11-14T02:09:00+08:00",
    recipe: [
      { stockItemId: "s-kway-teow", name: "Flat rice noodles", qty: "0.2", unit: "kg", unitCost: "5.50", optional: false },
      { stockItemId: "s-prawn", name: "Prawns (medium)", qty: "0.06", unit: "kg", unitCost: "28.00", optional: false },
      { stockItemId: "s-sprouts", name: "Bean sprouts Test", qty: "0.05", unit: "kg", unitCost: "3.50", optional: false },
      { stockItemId: "s-egg", name: "Eggs (grade A)", qty: "1", unit: "pcs", unitCost: "0.55", optional: false },
    ],
  },
  {
    id: "d-mgm", code: "MGM", name: "Mee Goreng Mamak", categoryId: "c-noodles",
    prices: { dine_in: "10.90", takeaway: "10.90" }, sort: 2,
    groupIds: ["g-spice", "g-addons"], archived: false, imageUrl: null,
    updatedAt: "2026-11-14T02:09:00+08:00", plateCost: "2.93",
    recipeVersion: 1, recipeSavedAt: "2026-11-14T02:09:00+08:00",
    recipe: [
      { stockItemId: "s-yellow-noodle", name: "Yellow noodles", qty: "0.2", unit: "kg", unitCost: "5.00", optional: false },
      { stockItemId: "s-egg", name: "Eggs (grade A)", qty: "1", unit: "pcs", unitCost: "0.55", optional: false },
      { stockItemId: "s-sprouts", name: "Bean sprouts Test", qty: "0.05", unit: "kg", unitCost: "3.50", optional: false },
    ],
  },
  {
    id: "d-mrb", code: "MRB", name: "Mee Rebus", categoryId: "c-noodles",
    prices: { dine_in: "9.90", takeaway: "9.90" }, sort: 3,
    groupIds: ["g-spice", "g-temp"], archived: false, imageUrl: null,
    updatedAt: "2026-11-14T02:09:00+08:00", plateCost: "4.00",
    recipeVersion: 1, recipeSavedAt: "2026-11-14T02:09:00+08:00",
    recipe: [
      { stockItemId: "s-yellow-noodle", name: "Yellow noodles", qty: "0.2", unit: "kg", unitCost: "5.00", optional: false },
      { stockItemId: "s-cucumber", name: "Cucumber", qty: "0.03", unit: "kg", unitCost: "4.00", optional: false },
      { stockItemId: "s-egg", name: "Eggs (grade A)", qty: "1", unit: "pcs", unitCost: "0.55", optional: false },
    ],
  },
  {
    id: "d-rcn", code: "RCN", name: "Roti Canai", categoryId: "c-roti",
    prices: { dine_in: "2.20", takeaway: "2.20" }, sort: 1,
    groupIds: [], archived: false, imageUrl: null,
    updatedAt: "2026-11-14T02:09:00+08:00", plateCost: "1.05",
    recipeVersion: 1, recipeSavedAt: "2026-11-14T02:09:00+08:00",
    recipe: [
      { stockItemId: "s-roti-dough", name: "Roti dough", qty: "0.12", unit: "kg", unitCost: "5.50", optional: false },
      { stockItemId: "s-dhal", name: "Dhal curry (house)", qty: "0.08", unit: "kg", unitCost: "4.50", optional: false },
    ],
  },
  {
    id: "d-rtl", code: "RTL", name: "Roti Telur", categoryId: "c-roti",
    prices: { dine_in: "3.50", takeaway: "3.50" }, sort: 2,
    groupIds: [], archived: false, imageUrl: null,
    updatedAt: "2026-11-14T02:09:00+08:00", plateCost: "1.60",
    recipeVersion: 1, recipeSavedAt: "2026-11-14T02:09:00+08:00",
    recipe: [
      { stockItemId: "s-roti-dough", name: "Roti dough", qty: "0.12", unit: "kg", unitCost: "5.50", optional: false },
      { stockItemId: "s-egg", name: "Eggs (grade A)", qty: "1", unit: "pcs", unitCost: "0.55", optional: false },
      { stockItemId: "s-dhal", name: "Dhal curry (house)", qty: "0.08", unit: "kg", unitCost: "4.50", optional: false },
    ],
  },
  {
    id: "d-teh", code: "TEH", name: "Teh Tarik", categoryId: "c-drinks",
    prices: { dine_in: "4.00", takeaway: "4.00" }, sort: 1,
    groupIds: ["g-temp", "g-sweet"], archived: false, imageUrl: null,
    updatedAt: "2026-11-14T02:09:00+08:00", plateCost: "0.71",
    recipeVersion: 3, recipeSavedAt: "2026-11-14T02:09:00+08:00",
    recipe: [
      { stockItemId: "s-tea", name: "Tea dust (BOH)", qty: "0.012", unit: "kg", unitCost: "24.00", optional: false },
      { stockItemId: "s-condensed", name: "Condensed milk", qty: "0.03", unit: "kg", unitCost: "9.00", optional: false },
      { stockItemId: "s-evaporated", name: "Evaporated milk", qty: "0.02", unit: "kg", unitCost: "8.00", optional: false },
    ],
  },
  {
    id: "d-kopi", code: "KOPI", name: "Kopi O", categoryId: "c-drinks",
    prices: { dine_in: "10.00", takeaway: "10.00" }, sort: 2,
    groupIds: ["g-temp", "g-sweet"], archived: false, imageUrl: null,
    updatedAt: "2026-11-28T09:30:00+08:00", plateCost: "0.43",
    recipeVersion: 1, recipeSavedAt: "2026-11-14T02:09:00+08:00",
    recipe: [
      { stockItemId: "s-coffee", name: "Kopi powder", qty: "0.015", unit: "kg", unitCost: "20.00", optional: false },
      { stockItemId: "s-sugar", name: "White sugar", qty: "0.02", unit: "kg", unitCost: "3.00", optional: false },
    ],
  },
  {
    id: "d-lim", code: "LIM", name: "Limau Ais", categoryId: "c-drinks",
    prices: { dine_in: "3.20", takeaway: "3.50" }, sort: 3,
    groupIds: ["g-sweet"], archived: false, imageUrl: null,
    updatedAt: "2026-11-14T02:09:00+08:00", plateCost: "1.26",
    recipeVersion: 1, recipeSavedAt: "2026-11-14T02:09:00+08:00",
    recipe: [
      { stockItemId: "s-lime", name: "Calamansi lime", qty: "3", unit: "pcs", unitCost: "0.40", optional: false },
      { stockItemId: "s-sugar", name: "White sugar", qty: "0.02", unit: "kg", unitCost: "3.00", optional: false },
    ],
  },
  {
    id: "d-milo", code: "MILO", name: "Milo Dinosaur", categoryId: "c-drinks",
    prices: { dine_in: "6.50" }, sort: 4,
    groupIds: [], archived: false, imageUrl: null,
    updatedAt: "2026-11-14T02:09:00+08:00", plateCost: "1.06",
    recipeVersion: 1, recipeSavedAt: "2026-11-14T02:09:00+08:00",
    recipe: [
      { stockItemId: "s-condensed", name: "Condensed milk", qty: "0.04", unit: "kg", unitCost: "9.00", optional: false },
    ],
  },
  {
    id: "d-cdl", code: "CDL", name: "Cendol", categoryId: "c-desserts",
    prices: { dine_in: "6.90" }, sort: 1,
    groupIds: [], archived: false, imageUrl: null,
    updatedAt: "2026-11-14T02:09:00+08:00", plateCost: "1.53",
    recipeVersion: 1, recipeSavedAt: "2026-11-14T02:09:00+08:00",
    recipe: [
      { stockItemId: "s-cendol", name: "Cendol jelly", qty: "0.06", unit: "kg", unitCost: "8.00", optional: false },
      { stockItemId: "s-coconut", name: "Coconut milk", qty: "0.08", unit: "kg", unitCost: "6.50", optional: false },
    ],
  },
];

/** Plate cost is the recipe, so the dish page and the editor preview agree. */
for (const dish of dishes) {
  dish.plateCost = dish.recipe
    .reduce((sum, line) => sum + Number(line.qty) * Number(line.unitCost), 0)
    .toFixed(2);
}

const CHANGED_AT = "2026-11-21T01:01:00+08:00";

export const discounts: DiscountPreset[] = [
  { id: "dp-birthday", name: "Birthday treat RM 10", kind: "fixed", value: "10.00", archived: false, updatedAt: CHANGED_AT },
  { id: "dp-goodwill", name: "Manager goodwill RM 5", kind: "fixed", value: "5.00", archived: false, updatedAt: CHANGED_AT },
  { id: "dp-member", name: "Member 5%", kind: "percent", value: "5", archived: false, updatedAt: CHANGED_AT },
  { id: "dp-senior", name: "Senior citizen 15%", kind: "percent", value: "15", archived: false, updatedAt: CHANGED_AT },
  { id: "dp-staff", name: "Staff 10%", kind: "percent", value: "10", archived: false, updatedAt: CHANGED_AT },
  ...Array.from({ length: 27 }, (_, i) => ({
    id: `dp-old-${i + 1}`,
    name: `Retired promo ${i + 1}`,
    kind: (i % 2 === 0 ? "percent" : "fixed") as "percent" | "fixed",
    value: i % 2 === 0 ? "5" : "3.00",
    archived: true,
    updatedAt: "2026-10-04T12:00:00+08:00",
  })),
];

function item(
  id: string,
  name: string,
  kind: StockItem["kind"],
  unit: StockItem["unit"],
  lowThreshold: string,
  unitCost: string,
  usedIn: number,
  inHouse = false,
): StockItem {
  return {
    id, name, kind, unit, lowThreshold, inHouse,
    manualUnitCost: unitCost, unitCost, costSource: "manual",
    unitLocked: false, usedIn, archived: false,
  };
}

export const stockItems: StockItem[] = [
  item("s-sprouts", "Bean sprouts Test", "ingredient", "kg", "5", "3.50", 2),
  item("s-lime", "Calamansi lime", "ingredient", "pcs", "50", "0.40", 2),
  item("s-cendol", "Cendol jelly", "ingredient", "kg", "2", "8.00", 1),
  item("s-chicken", "Chicken thigh", "ingredient", "kg", "15", "12.50", 11),
  // A long name, to show how tables and filters hold one.
  item("s-chicken-boneless", "Chicken thigh, boneless and skinless (frozen, 2 kg pack)", "ingredient", "kg", "8", "14.50", 0),
  item("s-coconut", "Coconut milk", "ingredient", "kg", "10", "6.50", 3),
  item("s-condensed", "Condensed milk", "ingredient", "kg", "5", "9.00", 2),
  item("s-cucumber", "Cucumber", "ingredient", "kg", "5", "4.00", 3),
  item("s-dhal", "Dhal curry (house)", "ingredient", "kg", "4", "4.50", 2, true),
  item("s-dishwash", "Dishwashing liquid", "supply", "pcs", "4", "12.90", 0),
  item("s-e2e-a-leg", "E2E-0d891a Chicken Leg (kg)", "ingredient", "kg", "0.5", "13.00", 1),
  item("s-e2e-a-breast", "E2E-0d891a Chicken Breast (kg)", "ingredient", "kg", "0.5", "9.00", 1),
  item("s-e2e-a-prawn", "E2E-0d891a Prawns (kg)", "ingredient", "kg", "0.5", "28.00", 1),
  item("s-e2e-a-rice", "E2E-0d891a Rice (kg)", "ingredient", "kg", "5", "3.20", 2),
  item("s-e2e-a-sambal", "E2E-0d891a Sambal (portions)", "ingredient", "portions", "5", "0.60", 1),
  item("s-e2e-b-leg", "E2E-b27e3d Chicken Leg (kg)", "ingredient", "kg", "0.5", "13.00", 1),
  item("s-e2e-b-breast", "E2E-b27e3d Chicken Breast (kg)", "ingredient", "kg", "0.5", "9.00", 1),
  item("s-e2e-b-prawn", "E2E-b27e3d Prawns (kg)", "ingredient", "kg", "0.5", "28.00", 1),
  item("s-e2e-b-rice", "E2E-b27e3d Rice (kg)", "ingredient", "kg", "5", "3.20", 2),
  item("s-e2e-b-sambal", "E2E-b27e3d Sambal (portions)", "ingredient", "portions", "5", "0.60", 1),
  item("s-egg", "Eggs (grade A)", "ingredient", "pcs", "120", "0.55", 7),
  item("s-evaporated", "Evaporated milk", "ingredient", "kg", "5", "8.00", 1),
  item("s-kway-teow", "Flat rice noodles", "ingredient", "kg", "10", "5.50", 1),
  item("s-anchovy", "Fried anchovies", "ingredient", "kg", "2", "45.00", 3),
  item("s-gula", "Gula Melaka syrup", "ingredient", "kg", "2", "14.00", 1),
  item("s-ice", "Ice", "ingredient", "kg", "20", "0.50", 4),
  item("s-rice", "Jasmine rice", "ingredient", "kg", "25", "3.20", 4),
  item("s-coffee", "Kopi powder", "ingredient", "kg", "2", "20.00", 1),
  item("s-napkin", "Napkins", "supply", "pcs", "500", "0.03", 0),
  item("s-prawn", "Prawns (medium)", "ingredient", "kg", "3", "28.00", 1),
  item("s-peanut", "Roasted peanuts", "ingredient", "kg", "2", "18.00", 2),
  item("s-roti-dough", "Roti dough", "ingredient", "kg", "6", "5.50", 2, true),
  item("s-sambal", "Sambal (house)", "ingredient", "kg", "4", "9.00", 4, true),
  item("s-soy", "Dark soy sauce", "ingredient", "kg", "3", "7.00", 2),
  item("s-takeaway-box", "Takeaway box (large)", "packaging", "pcs", "300", "0.28", 0),
  item("s-takeaway-bag", "Takeaway bag", "packaging", "pcs", "400", "0.12", 0),
  item("s-tea", "Tea dust (BOH)", "ingredient", "kg", "2", "24.00", 2),
  item("s-tongs", "Serving tongs", "smallware", "pcs", "6", "8.50", 0),
  item("s-sugar", "White sugar", "ingredient", "kg", "10", "3.00", 5),
  item("s-yellow-noodle", "Yellow noodles", "ingredient", "kg", "10", "5.00", 2),
  { ...item("s-bluepea", "Blue pea rice", "ingredient", "kg", "3", "6.50", 0), archived: true },
];

/** The unit is locked once an item has moved in or out of a till. */
for (const item of stockItems) {
  item.unitLocked = item.usedIn > 0;
}

/** On-hand per outlet. E2E-TEST is the one the console opens on. */
const E2E_ON_HAND: Record<string, string> = {
  "s-e2e-a-breast": "2", "s-e2e-a-leg": "4.3", "s-e2e-a-prawn": "2",
  "s-e2e-a-rice": "9.4", "s-e2e-a-sambal": "12",
  "s-e2e-b-breast": "1", "s-e2e-b-leg": "4.3", "s-e2e-b-prawn": "2",
  "s-e2e-b-rice": "9.4", "s-e2e-b-sambal": "12",
};

/** PRB Pilot: Jasmine rice carries the demo story in the stock ledger. */
const PILOT_ON_HAND: Record<string, string> = {
  "s-rice": "36", "s-chicken-boneless": "16", "s-sambal": "3.5",
  "s-sugar": "17", "s-prawn": "0",
  // Delivered on GR-0106.
  "s-takeaway-box": "600", "s-takeaway-bag": "800", "s-napkin": "1000",
  "s-dishwash": "6",
};

/** Open tables still owe these quantities, so they are not free to sell. */
const RESERVED: Record<string, string> = {
  "s-chicken": "1.4",
  "s-rice": "2.25",
  "s-egg": "6",
  "s-coconut-milk": "0.8",
  "s-anchovies": "0.12",
  "s-cucumber": "0.5",
};

const DISHES_OFF: Record<string, string[]> = {
  "s-lime": ["Limau Ais"],
  "s-cendol": ["Cendol"],
  "s-cucumber": ["Mee Rebus"],
  "s-rice": ["Nasi Lemak Biasa", "Nasi Goreng Kampung"],
  "s-chicken": ["Nasi Lemak Ayam Goreng 123"],
};

export function stockLinesFor(outletId: string): StockLine[] {
  return stockItems
    .filter((s) => !s.archived)
    .map((s) => {
      const onHand =
        outletId === "o-e2e-test"
          ? (E2E_ON_HAND[s.id] ?? "0")
          : outletId === "o-prb-pilot"
            ? (PILOT_ON_HAND[s.id] ?? "0")
            : "0";
      const n = Number(onHand);
      const reserved = RESERVED[s.id] ?? "0";
      const low = Number(s.lowThreshold);
      // A dish is blocked when on hand minus reserved cannot cover a portion.
      const free = n - Number(reserved);
      const status = free <= 0 ? "out" : free <= low ? "low" : "ok";
      return {
        stockItemId: s.id,
        name: s.name,
        unit: s.unit,
        onHand,
        reserved,
        lowThreshold: s.lowThreshold,
        status,
        needsCount: false,
        flagReason: null,
        unitCost: s.unitCost,
        stockValue: (n * Number(s.unitCost)).toFixed(2),
        dishesOff: status === "out" ? (DISHES_OFF[s.id] ?? []) : [],
      } satisfies StockLine;
    });
}

function openShift(
  id: string, outletId: string, tillId: string, openedAt: string,
  openedByName: string, stale = false,
): RegisterClose {
  return {
    id, outletId, tillId, open: true, stale, openedAt, openedAtDevice: null,
    openedByName,
    openingFloat: "200.00", submittedAt: null, closedAtDevice: null,
    closedByName: null,
    cashSales: null, cashRefunds: null, cashExpected: null, cashCounted: null,
    overShort: null, reason: null, expectedMismatch: false, review: null,
    reviewedAt: null, reviewedByName: null, reviewNote: null, tenders: [],
    reopens: [],
  };
}

export const registerCloses: RegisterClose[] = [
  openShift("rc-01", "o-prb-pilot", "t-05", "2026-12-01T08:23:00+08:00", "Claude Test (delete me)"),
  openShift("rc-02", "o-prb-pilot", "t-04", "2026-12-01T08:23:00+08:00", "Claude Test (delete me)"),
  openShift("rc-03", "o-prb-pilot", "t-03", "2026-12-01T01:54:00+08:00", "Claude Test (delete me)"),
  openShift("rc-04", "o-prb-pilot", "t-02", "2026-12-01T01:54:00+08:00", "Claude Test (delete me)"),
  openShift("rc-05", "o-prb-pilot", "t-01", "2026-12-01T01:54:00+08:00", "Claude Test (delete me)"),
  openShift("rc-06", "o-e2e-test", "t-09", "2026-12-01T01:53:00+08:00", "E2E-0d891a Cashier"),
  openShift("rc-07", "o-prb-pilot", "t-06", "2026-11-30T10:20:00+08:00", "Nam Nhu Nhoc", true),
  openShift("rc-08", "o-prb-pilot", "t-07", "2026-11-16T22:51:00+08:00", "Nam Nhu Nhoc", true),
  {
    id: "rc-09", outletId: "o-prb-pilot", tillId: "t-08", open: false, stale: false,
    openedAt: "2026-11-25T07:00:00+08:00", openedAtDevice: null, openedByName: "Nam Nhu Nhoc",
    openingFloat: "200.00", submittedAt: "2026-11-25T15:10:00+08:00",
    closedAtDevice: null,
    closedByName: "Nam Nhu Nhoc", cashSales: "1702.50", cashRefunds: "60.00",
    cashExpected: "1842.50", cashCounted: "1846.70", overShort: "4.20",
    reason: "Tip left in drawer", expectedMismatch: false,
    review: "pending_review", reviewedAt: null, reviewedByName: null, reviewNote: null,
    tenders: [
      { tender: "cash", orders: 61, amount: "1702.50", refunds: 2, refunded: "60.00" },
      { tender: "card", orders: 44, amount: "1388.90", refunds: 1, refunded: "25.90" },
      { tender: "ewallet", orders: 18, amount: "402.10", refunds: 0, refunded: "0.00" },
    ],
    // Closed short, reopened when the manager found the cash, closed over.
    reopens: [
      {
        at: "2026-11-25T15:04:00+08:00", byName: "Nam Nhu Nhoc",
        reason: "Found cash in the tip jar after the count", cashInDrawer: "1830.50",
        cancelled: {
          closedAt: "2026-11-25T14:58:00+08:00", expected: "1842.50",
          counted: "1830.50", overShort: "-12.00", reason: "Short, will recount",
          review: "not_reviewed",
        },
      },
    ],
  },
  {
    id: "rc-10", outletId: "o-e2e-test", tillId: "t-09", open: false, stale: false,
    openedAt: "2026-11-24T15:00:00+08:00", openedAtDevice: null, openedByName: "E2E-0d891a Cashier",
    openingFloat: "250.00", submittedAt: "2026-11-24T23:05:00+08:00",
    closedAtDevice: null,
    closedByName: "E2E-0d891a Manager", cashSales: "2110.00", cashRefunds: "50.00",
    cashExpected: "2310.00", cashCounted: "2292.50", overShort: "-17.50",
    reason: "Recounted twice, still short", expectedMismatch: true,
    review: "pending_review", reviewedAt: null, reviewedByName: null, reviewNote: null,
    tenders: [
      { tender: "cash", orders: 70, amount: "2110.00", refunds: 1, refunded: "50.00" },
      // Two bills were split across two cards each.
      { tender: "card", orders: 52, amount: "1744.00", payments: 54, refunds: 0, refunded: "0.00" },
      { tender: "qr", orders: 9, amount: "188.40", refunds: 0, refunded: "0.00" },
    ],
    reopens: [
      {
        at: "2026-11-24T22:48:00+08:00", byName: "E2E-0d891a Manager",
        reason: "Counted in a hurry, recount", cashInDrawer: "2280.00",
        cancelled: {
          closedAt: "2026-11-24T22:40:00+08:00", expected: "2310.00",
          counted: "2280.00", overShort: "-30.00", reason: null,
          review: "not_reviewed",
        },
      },
      {
        at: "2026-11-24T23:00:00+08:00", byName: "E2E-0d891a Manager",
        reason: "Recount with the manager", cashInDrawer: "2292.50",
        cancelled: {
          closedAt: "2026-11-24T22:55:00+08:00", expected: "2310.00",
          counted: "2292.50", overShort: "-17.50", reason: "Still short",
          review: "not_reviewed",
        },
      },
    ],
  },
  {
    id: "rc-11", outletId: "o-prb-pilot", tillId: "t-06", open: false, stale: false,
    openedAt: "2026-11-23T07:00:00+08:00", openedAtDevice: null, openedByName: "Nam Nhu Nhoc",
    openingFloat: "200.00", submittedAt: "2026-11-23T15:00:00+08:00",
    closedAtDevice: null,
    closedByName: "Nam Nhu Nhoc", cashSales: "1420.00", cashRefunds: "0.00",
    cashExpected: "1620.00", cashCounted: "1620.00", overShort: "0.00",
    reason: null, expectedMismatch: false,
    review: "auto_cleared", reviewedAt: null, reviewedByName: null, reviewNote: null,
    tenders: [
      { tender: "cash", orders: 48, amount: "1420.00", refunds: 0, refunded: "0.00" },
      { tender: "card", orders: 31, amount: "980.20", refunds: 0, refunded: "0.00" },
    ],
    reopens: [],
  },
  {
    id: "rc-12", outletId: "o-prb-pilot", tillId: "t-07", open: false, stale: false,
    openedAt: "2026-11-22T15:00:00+08:00", openedAtDevice: null, openedByName: "Nam Nhu Nhoc",
    openingFloat: "200.00", submittedAt: "2026-11-22T23:00:00+08:00",
    closedAtDevice: null,
    closedByName: "Claude Test (delete me)", cashSales: "1904.30", cashRefunds: "50.00",
    cashExpected: "2054.30", cashCounted: "2039.30", overShort: "-15.00",
    reason: "Short after the float top-up", expectedMismatch: false,
    review: "reviewed", reviewedAt: "2026-11-23T09:05:00+08:00",
    reviewedByName: "Nam Bui",
    reviewNote: "Checked with the manager: float topped up from petty cash.",
    tenders: [
      { tender: "cash", orders: 55, amount: "1904.30", refunds: 1, refunded: "50.00" },
      { tender: "card", orders: 40, amount: "1320.00", refunds: 1, refunded: "18.40" },
      { tender: "ewallet", orders: 12, amount: "265.50", refunds: 0, refunded: "0.00" },
    ],
    reopens: [],
  },
];

export const synonyms: Synonym[] = [
  { id: "sy-beras", term: "beras", targetType: "stock_item", targets: [{ id: "s-rice", name: "Jasmine rice" }] },
  { id: "sy-e2ea", term: "e2e-0d891a chicken", targetType: "stock_item", targets: [{ id: "s-e2e-a-breast", name: "E2E-0d891a Chicken Breast (kg)" }, { id: "s-e2e-a-leg", name: "E2E-0d891a Chicken Leg (kg)" }] },
  { id: "sy-e2eb", term: "e2e-b27e3d chicken", targetType: "stock_item", targets: [{ id: "s-e2e-b-breast", name: "E2E-b27e3d Chicken Breast (kg)" }, { id: "s-e2e-b-leg", name: "E2E-b27e3d Chicken Leg (kg)" }] },
  { id: "sy-gula", term: "gula", targetType: "stock_item", targets: [{ id: "s-sugar", name: "White sugar" }] },
  { id: "sy-kacang", term: "kacang", targetType: "stock_item", targets: [{ id: "s-peanut", name: "Roasted peanuts" }] },
  { id: "sy-kopi", term: "kopi", targetType: "menu_item", targets: [{ id: "d-kopi", name: "Kopi O" }] },
  { id: "sy-santan", term: "santan", targetType: "stock_item", targets: [{ id: "s-coconut", name: "Coconut milk" }] },
  { id: "sy-susu", term: "susu", targetType: "stock_item", targets: [{ id: "s-condensed", name: "Condensed milk" }, { id: "s-evaporated", name: "Evaporated milk" }] },
  { id: "sy-teh", term: "teh", targetType: "menu_item", targets: [{ id: "d-teh", name: "Teh Tarik" }] },
  { id: "sy-telur", term: "telur", targetType: "stock_item", targets: [{ id: "s-egg", name: "Eggs (grade A)" }] },
];

export const assistantActivity: AssistantActivity[] = [
  { messageId: "ac-01-m1", conversationId: "ac-01", at: "2026-11-28T09:12:00+08:00", outletId: "o-prb-pilot", userId: "u-nam-nhoc", userName: "Nam Nhu Nhoc", instruction: "naikkan harga kopi o jadi 10 ringgit", intent: "price_change", outcome: "applied", declineKind: null, resultRef: "Kopi O RM 4.50 → RM 10.00" },
  { messageId: "ac-02-m1", conversationId: "ac-02", at: "2026-11-28T09:30:00+08:00", outletId: "o-prb-pilot", userId: "u-nam-nhoc", userName: "Nam Nhu Nhoc", instruction: "cendol habis", intent: "stock_count", outcome: "sent_to_hq", declineKind: null, resultRef: "sr-0112" },
  { messageId: "ac-03-m1", conversationId: "ac-03", at: "2026-11-27T18:04:00+08:00", outletId: "o-prb-pilot", userId: "u-nam-bui", userName: "Nam Bui", instruction: "tambah stok beras 20 kg", intent: "restock", outcome: "undone", declineKind: null, resultRef: "sr-0109" },
  { messageId: "ac-04-m1", conversationId: "ac-04", at: "2026-11-27T11:40:00+08:00", outletId: "o-prb-pilot", userId: "u-ct5", userName: "Claude Test (delete me)", instruction: "delete all dishes", intent: "menu_admin", outcome: "declined", declineKind: "menu_admin", resultRef: null },
  { messageId: "ac-05-m1", conversationId: "ac-05", at: "2026-11-27T08:15:00+08:00", outletId: "o-prb-pilot", userId: "u-nam-nhoc", userName: "Nam Nhu Nhoc", instruction: "berapa jualan hari ini", intent: "sales_today", outcome: "answered", declineKind: null, resultRef: null },
  // The HQ console's own instructions (outletId null): price and recipe
  // commands are HQ-only (NR-80) and are logged like any other (PRD 6.10).
  { messageId: "hq-01-m1", conversationId: "hq-01", at: "2026-12-01T10:02:00+08:00", outletId: null, userId: "u-hq-01", userName: "Admin", instruction: "teh tarik price 4.00", intent: "price_change", outcome: "applied", declineKind: null, resultRef: "Teh Tarik RM 3.80 → RM 4.00" },
  { messageId: "hq-01-m2", conversationId: "hq-01", at: "2026-12-01T10:05:00+08:00", outletId: null, userId: "u-hq-01", userName: "Admin", instruction: "add 10 g peanuts to nasi lemak biasa", intent: "recipe_change", outcome: "undone", declineKind: null, resultRef: "Nasi Lemak Biasa: add 10 g Roasted peanuts" },
  { messageId: "hq-02-m1", conversationId: "hq-02", at: "2026-11-30T16:40:00+08:00", outletId: null, userId: "u-hq-01", userName: "Admin", instruction: "refund order 1024", intent: "payment_action", outcome: "declined", declineKind: "payment_action", resultRef: null },
];

export const assistantConversations: AssistantConversation[] = [
  {
    id: "ac-01", userName: "Nam Nhu Nhoc", businessDate: "2026-11-28", surface: "till",
    messages: [
      { id: "ac-01-m1", role: "user", type: "text", content: "naikkan harga kopi o jadi 10 ringgit", at: "2026-11-28T09:12:00+08:00" },
      { id: "ac-01-m2", role: "assistant", type: "proposal", content: "Price change · 1 dish", at: "2026-11-28T09:12:04+08:00", state: "applied", intent: "price_change", confidence: 0.94, action: "price_change", name: "Kopi O Ais", priceFrom: "4.50", priceTo: "10.00", reason: null, changes: [] },
      { id: "ac-01-m3", role: "assistant", type: "action", content: "", at: "2026-11-28T09:12:20+08:00", actionLabel: "Confirmed · Kopi O RM 4.50 → RM 10.00" },
      { id: "ac-01-m4", role: "assistant", type: "text", content: "Done. The till shows RM 10.00 from the next order.", at: "2026-11-28T09:12:21+08:00", intent: "price_change", confidence: 0.94 },
    ],
  },
  {
    id: "ac-02", userName: "Nam Nhu Nhoc", businessDate: "2026-11-28", surface: "till",
    messages: [
      { id: "ac-02-m1", role: "user", type: "text", content: "cendol habis", at: "2026-11-28T09:30:00+08:00" },
      {
        id: "ac-02-m2", role: "assistant", type: "proposal", content: "Write-off · 1 change",
        at: "2026-11-28T09:30:03+08:00", state: "pending_hq", intent: "writeoff", confidence: 0.88, action: "stock_correction",
        reason: "ran out",
        changes: [
          { name: "Cendol jelly", unit: "kg", before: "1.2", after: "0", delta: "-1.2" },
        ],
      },
      { id: "ac-02-m3", role: "assistant", type: "action", content: "", at: "2026-11-28T09:30:10+08:00", actionLabel: "Confirmed · SC-0112 · waiting for HQ" },
    ],
  },
  {
    id: "ac-03", userName: "Nam Bui", businessDate: "2026-11-27", surface: "till",
    messages: [
      { id: "ac-03-m1", role: "user", type: "text", content: "tambah stok beras 20 kg", at: "2026-11-27T18:04:00+08:00" },
      {
        id: "ac-03-m2", role: "assistant", type: "proposal", content: "Restock · 1 change",
        at: "2026-11-27T18:04:02+08:00", state: "undone", intent: "restock", confidence: 0.91, action: "stock_correction",
        reason: "delivery",
        changes: [
          { name: "Jasmine rice", unit: "kg", before: "9.4", after: "29.4", delta: "20" },
        ],
      },
      { id: "ac-03-m3", role: "assistant", type: "action", content: "", at: "2026-11-27T18:04:30+08:00", actionLabel: "Confirmed · SC-0109" },
      { id: "ac-03-m4", role: "assistant", type: "action", content: "", at: "2026-11-27T18:20:00+08:00", actionLabel: "Undone · SC-0110" },
    ],
  },
  {
    id: "ac-04", userName: "Claude Test (delete me)", businessDate: "2026-11-27", surface: "till",
    messages: [
      { id: "ac-04-m1", role: "user", type: "text", content: "delete all dishes", at: "2026-11-27T11:40:00+08:00" },
      { id: "ac-04-m2", role: "assistant", type: "text", content: "Menu changes of that size are done in the HQ Console.", at: "2026-11-27T11:40:01+08:00", intent: "menu_admin", confidence: 0.97, declineKind: "menu_admin" },
    ],
  },
  {
    id: "ac-05", userName: "Nam Nhu Nhoc", businessDate: "2026-11-27", surface: "till",
    messages: [
      { id: "ac-05-m1", role: "user", type: "text", content: "berapa jualan hari ini", at: "2026-11-27T08:15:00+08:00" },
      {
        id: "ac-05-m2", role: "assistant", type: "clarify",
        content: "'jualan' matches two things. Which one did you mean?",
        at: "2026-11-27T08:15:01+08:00", state: "answered", intent: "sales_today", confidence: 0.72,
        choices: ["Paid orders today", "Net sales today"],
      },
      { id: "ac-05-m3", role: "user", type: "text", content: "Net sales today", at: "2026-11-27T08:15:20+08:00" },
      { id: "ac-05-m4", role: "assistant", type: "text", content: "RM 1,284.30 over 41 paid orders so far today.", at: "2026-11-27T08:15:21+08:00", intent: "sales_today", confidence: 0.95 },
    ],
  },
  {
    id: "hq-01", userName: "Admin", businessDate: "2026-12-01", surface: "hq",
    messages: [
      { id: "hq-01-m1", role: "user", type: "text", content: "teh tarik price 4.00", at: "2026-12-01T10:02:00+08:00" },
      { id: "hq-01-m1-p", role: "assistant", type: "proposal", content: "Price change · 1 dish", at: "2026-12-01T10:02:02+08:00", state: "applied", intent: "price_change", action: "price_change", name: "Teh Tarik", priceFrom: "3.80", priceTo: "4.00" },
      { id: "hq-01-m1-a", role: "assistant", type: "action", content: "", at: "2026-12-01T10:02:15+08:00", actionLabel: "Confirmed · Teh Tarik RM 3.80 → RM 4.00" },
      { id: "hq-01-m2", role: "user", type: "text", content: "add 10 g peanuts to nasi lemak biasa", at: "2026-12-01T10:05:00+08:00" },
      { id: "hq-01-m2-p", role: "assistant", type: "proposal", content: "Recipe change", at: "2026-12-01T10:05:02+08:00", state: "undone", intent: "recipe_change", action: "recipe_change", name: "Nasi Lemak Biasa", recipeOp: "add", recipeLine: { name: "Roasted peanuts", unit: "kg", before: "0", after: "0.01" } },
      { id: "hq-01-m2-a", role: "assistant", type: "action", content: "", at: "2026-12-01T10:05:20+08:00", actionLabel: "Confirmed · Nasi Lemak Biasa: add 0.01 kg Roasted peanuts" },
      { id: "hq-01-m2-u", role: "assistant", type: "action", content: "", at: "2026-12-01T10:09:00+08:00", actionLabel: "Undone · Nasi Lemak Biasa: add 0.01 kg Roasted peanuts" },
    ],
  },
  {
    id: "hq-02", userName: "Admin", businessDate: "2026-11-30", surface: "hq",
    messages: [
      { id: "hq-02-m1", role: "user", type: "text", content: "refund order 1024", at: "2026-11-30T16:40:00+08:00" },
      { id: "hq-02-m1-r", role: "assistant", type: "text", content: "Orders, payments, refunds and voids are done on the till, not here.", at: "2026-11-30T16:40:01+08:00", intent: "payment_action", declineKind: "payment_action" },
    ],
  },
];

let assignmentSeq = 0;
function role(roleId: string, outletId: string | null): RoleAssignment {
  return { assignmentId: `ra-${++assignmentSeq}`, roleId, outletId };
}

export const staff: Staff[] = [
  { id: "u-admin", fullName: "Admin", email: "admin@example.com", phone: null, employeeCode: null, roles: [role("r-hq-admin", null)], status: "active", pinState: "none", hasHqLogin: true, expiresAt: null },
  { id: "u-tech", fullName: "Zul Hakim (technician)", email: "zul@example.com", phone: "+60 12-000 0000", employeeCode: null, roles: [role("r-technician", "o-prb-pilot")], status: "active", pinState: "set", hasHqLogin: false, expiresAt: "2027-01-31" },
  { id: "u-ct1", fullName: "Claude Test (delete me)", email: null, phone: null, employeeCode: "CLTMX3KHHC5", roles: [role("r-cashier", "o-e2e-test")], status: "suspended", pinState: "set", hasHqLogin: false, expiresAt: null },
  { id: "u-ct2", fullName: "Claude Test (delete me)", email: null, phone: null, employeeCode: "CLTMX3KI4HJ", roles: [role("r-cashier", "o-prb-pilot")], status: "suspended", pinState: "set", hasHqLogin: false, expiresAt: null },
  { id: "u-ct3", fullName: "Claude Test (delete me)", email: null, phone: null, employeeCode: "CLTMX3KIEV0", roles: [role("r-cashier", "o-prb-pilot")], status: "suspended", pinState: "set", hasHqLogin: false, expiresAt: null },
  { id: "u-ct4", fullName: "Claude Test (delete me)", email: null, phone: null, employeeCode: "CLTMX3KIRZU", roles: [role("r-cashier", "o-prb-pilot")], status: "suspended", pinState: "set", hasHqLogin: false, expiresAt: null },
  { id: "u-ct5", fullName: "Claude Test (delete me)", email: null, phone: null, employeeCode: "CLTMX3YC3ZJ", roles: [role("r-outlet-manager", "o-prb-pilot")], status: "active", pinState: "set", hasHqLogin: false, expiresAt: null },
  { id: "u-e2e-admin", fullName: "E2E Admin", email: "e2e-admin@pos-e2e.invalid", phone: null, employeeCode: null, roles: [role("r-hq-admin", null)], status: "active", pinState: "none", hasHqLogin: true, expiresAt: null },
  { id: "u-e2e-a-cashier", fullName: "E2E-0d891a Cashier", email: null, phone: null, employeeCode: "E2E0D891AC", roles: [role("r-cashier", "o-e2e-test")], status: "suspended", pinState: "set", hasHqLogin: false, expiresAt: null },
  { id: "u-e2e-a-manager", fullName: "E2E-0d891a Manager", email: null, phone: null, employeeCode: "E2E0D891AM", roles: [role("r-outlet-manager", "o-e2e-test")], status: "suspended", pinState: "set", hasHqLogin: false, expiresAt: null },
  { id: "u-e2e-a-operator", fullName: "E2E-0d891a Operator", email: null, phone: null, employeeCode: "E2E0D891AO", roles: [role("r-branch-operator", "o-e2e-test")], status: "suspended", pinState: "set", hasHqLogin: false, expiresAt: null },
  { id: "u-e2e-b-cashier", fullName: "E2E-b27e3d Cashier", email: null, phone: null, employeeCode: "E2EB27E3DC", roles: [role("r-cashier", "o-e2e-test")], status: "suspended", pinState: "set", hasHqLogin: false, expiresAt: null },
  { id: "u-e2e-b-manager", fullName: "E2E-b27e3d Manager", email: null, phone: null, employeeCode: "E2EB27E3DM", roles: [role("r-outlet-manager", "o-e2e-test")], status: "suspended", pinState: "set", hasHqLogin: false, expiresAt: null },
  { id: "u-e2e-b-operator", fullName: "E2E-b27e3d Operator", email: null, phone: null, employeeCode: "E2EB27E3DO", roles: [role("r-branch-operator", "o-e2e-test")], status: "suspended", pinState: "set", hasHqLogin: false, expiresAt: null },
  { id: "u-nam-bui", fullName: "Nam Bui", email: "nam@example.com", phone: null, employeeCode: "NA_123", roles: [role("r-hq-approver", null)], status: "active", pinState: "none", hasHqLogin: true, expiresAt: null },
  { id: "u-aina", fullName: "Aina Zulkifli", email: null, phone: null, employeeCode: "AINA", roles: [role("r-cashier", "o-prb-pilot")], status: "active", pinState: "set", hasHqLogin: false, expiresAt: null },
  { id: "u-farid", fullName: "Farid Hassan", email: null, phone: null, employeeCode: "FARID", roles: [role("r-outlet-manager", "o-prb-pilot")], status: "active", pinState: "set", hasHqLogin: false, expiresAt: null },
  { id: "u-nam-nhoc", fullName: "Nam Nhu Nhoc", email: null, phone: null, employeeCode: "NNN", roles: [role("r-supervisor", "o-prb-pilot"), role("r-supervisor", "o-e2e-test")], status: "active", pinState: "set", hasHqLogin: false, expiresAt: null },
];

/**
 * The pilot's real room. Dine-in tables and the L-shaped counter come from the
 * till prototype (`prototypes/till-v2.html`, `FLOOR`, `S.marks` and the
 * area's w/h in `S.areas`). Takeaway and delivery are not on the floor.
 *
 * One unit is a table width; tables sit 1.55u apart.
 */
export const floorAreas: FloorArea[] = [
  { id: "ar-dining", outletId: "o-prb-pilot", name: "Dining room", sort: 1, expoPrinter: "Counter printer", w: 12.25, h: 4.65 },
  { id: "ar-e2e", outletId: "o-e2e-test", name: "Dining room", sort: 1, expoPrinter: null, w: 3.1, h: 1.55 },
];

export const floorMarks: FloorMark[] = [
  // The counter is an L: a tall block with a foot running right.
  { id: "mk-cash-1", areaId: "ar-dining", kind: "cashier", label: "", x: 4.8, y: 2.15, w: 0.6, h: 2.25 },
  { id: "mk-cash-2", areaId: "ar-dining", kind: "cashier", label: "Cashier", x: 5.5, y: 3, w: 1.95, h: 0.65 },
];

type Seat = [string, number, number];

/** Left of the counter, four rows. */
const DINE_LEFT: Seat[] = [
  ["3", 0, 0], ["2", 1.55, 0], ["1", 3.1, 0],
  ["3A", 0, 1.55], ["5", 1.55, 1.55], ["6", 3.1, 1.55],
  ["7", 0, 3.1], ["8", 1.55, 3.1], ["9", 3.1, 3.1],
  ["10", 0, 4.65], ["11", 1.55, 4.65], ["12", 3.1, 4.65], ["13", 4.65, 4.65],
];

/** Right of the counter, across the aisle. */
const DINE_RIGHT: Seat[] = [
  ["13A", 7.6, 0], ["15", 9.15, 0], ["16", 10.7, 0], ["17", 12.25, 0],
  ["17A", 7.6, 1.55], ["18", 9.15, 1.55], ["19", 10.7, 1.55], ["20", 12.25, 1.55],
  ["21", 7.6, 3.1], ["22", 9.15, 3.1], ["23", 10.7, 3.1], ["25", 12.25, 3.1],
  ["26", 7.6, 4.65], ["27", 10.7, 4.65],
];

/** Tables ending in A seat two; the back row seats six; the rest seat four. */
function seatsOf(code: string) {
  if (/A$/.test(code)) return 2;
  return ["10", "11", "12", "13", "26", "27"].includes(code) ? 6 : 4;
}

const OPEN_SESSIONS = ["5", "11", "18", "22"];

function table([code, x, y]: Seat): FloorTable {
  return {
    id: `t-${code}`,
    areaId: "ar-dining",
    code,
    seats: seatsOf(code),
    shape: "square",
    vert: false,
    x,
    y,
    hidden: code === "25",
    sessionOpen: OPEN_SESSIONS.includes(code),
  };
}

export const floorTables: FloorTable[] = [
  ...DINE_LEFT.map(table),
  ...DINE_RIGHT.map(table),
  { id: "t-e2e-1", areaId: "ar-e2e", code: "1", seats: 4, shape: "square", vert: false, x: 0, y: 0, hidden: false, sessionOpen: false },
];

export const tenderMethods: TenderMethod[] = [
  { id: "tm-cash", name: "Cash", kind: "cash", countedAtClose: true, opensDrawer: true, rounds: true, placement: "front", referenceRequired: false, sort: 1, archived: false },
  { id: "tm-card", name: "Card", kind: "card", countedAtClose: false, opensDrawer: false, rounds: false, placement: "front", referenceRequired: true, sort: 2, archived: false },
  { id: "tm-qr", name: "DuitNow QR", kind: "qr", countedAtClose: false, opensDrawer: false, rounds: false, placement: "front", referenceRequired: true, sort: 3, archived: false },
  { id: "tm-tng", name: "Touch 'n Go eWallet", kind: "ewallet", countedAtClose: false, opensDrawer: false, rounds: false, placement: "more", referenceRequired: true, sort: 4, archived: false },
  { id: "tm-grabpay", name: "GrabPay", kind: "ewallet", countedAtClose: false, opensDrawer: false, rounds: false, placement: "more", referenceRequired: true, sort: 5, archived: false },
  { id: "tm-boost", name: "Boost", kind: "ewallet", countedAtClose: false, opensDrawer: false, rounds: false, placement: "more", referenceRequired: true, sort: 6, archived: true },
];

export const roles: Role[] = [
  { id: "r-hq-admin", name: "HQ admin", scope: "hq", permissions: ALL_PERMISSIONS, people: 2 },
  { id: "r-hq-approver", name: "HQ approver", scope: "hq", permissions: ["view_dashboard", "review_register_closes", "approve_stock", "view_audit"], people: 1 },
  { id: "r-outlet-manager", name: "Outlet manager", scope: "outlet", permissions: ["view_dashboard", "review_register_closes", "approve_stock"], people: 4 },
  { id: "r-supervisor", name: "Supervisor", scope: "outlet", permissions: ["view_dashboard", "review_register_closes"], people: 1 },
  { id: "r-branch-operator", name: "Branch operator", scope: "outlet", permissions: ["view_dashboard"], people: 2 },
  { id: "r-cashier", name: "Cashier", scope: "outlet", permissions: [], people: 5 },
  { id: "r-technician", name: "Outlet technician", scope: "outlet", permissions: [], people: 1 },
];

function authEvent(
  id: string, occurredAt: string, type: string, person: string | null,
  doneBy: string | null, outletId: string | null, tillId: string | null,
  ip: string | null,
): AuthEvent {
  return {
    id, occurredAt, type, success: true, failureReason: null, person, doneBy,
    scope: outletId === null ? "hq" : "outlet", outletId, tillId, ip,
  };
}

const PILOT = "o-prb-pilot";
const IP = "169.254.169.126";

export const authEvents: AuthEvent[] = [
  authEvent("ae-01", "2026-12-01T08:46:00+08:00", "login_success", "Claude Test (delete me)", null, PILOT, "t-05", IP),
  authEvent("ae-02", "2026-12-01T08:46:00+08:00", "till_paired", null, null, PILOT, "t-05", IP),
  authEvent("ae-03", "2026-12-01T08:46:00+08:00", "session_revoked", "Claude Test (delete me)", null, PILOT, "t-05", null),
  authEvent("ae-04", "2026-12-01T08:46:00+08:00", "pairing_code_created", null, "Admin", PILOT, "t-05", null),
  authEvent("ae-05", "2026-12-01T08:46:00+08:00", "login_success", "Admin", null, null, null, IP),
  authEvent("ae-06", "2026-12-01T08:43:00+08:00", "login_success", "Claude Test (delete me)", null, PILOT, "t-04", IP),
  authEvent("ae-07", "2026-12-01T08:43:00+08:00", "till_paired", null, null, PILOT, "t-04", IP),
  authEvent("ae-08", "2026-12-01T08:43:00+08:00", "session_revoked", "Claude Test (delete me)", null, PILOT, "t-04", null),
  authEvent("ae-09", "2026-12-01T08:43:00+08:00", "login_success", "Claude Test (delete me)", null, PILOT, "t-04", IP),
  authEvent("ae-10", "2026-12-01T08:43:00+08:00", "till_paired", null, null, PILOT, "t-04", IP),
  authEvent("ae-11", "2026-12-01T08:43:00+08:00", "session_revoked", "Claude Test (delete me)", null, PILOT, "t-04", null),
  authEvent("ae-12", "2026-12-01T08:42:00+08:00", "pairing_code_created", null, "Admin", PILOT, "t-04", null),
  { ...authEvent("ae-13", "2026-11-30T22:14:00+08:00", "login_failure", "Nam Nhu Nhoc", null, PILOT, "t-06", IP), success: false, failureReason: "Wrong PIN" },
  authEvent("ae-14", "2026-11-30T10:20:00+08:00", "login_success", "Nam Nhu Nhoc", null, PILOT, "t-06", IP),
  authEvent("ae-15", "2026-11-28T09:02:00+08:00", "login_success", "Nam Bui", null, null, null, IP),
  { ...authEvent("ae-16", "2026-11-27T19:31:00+08:00", "pin_locked", "E2E-0d891a Cashier", null, "o-e2e-test", "t-09", null), success: false, failureReason: "Too many tries" },
  authEvent("ae-17", "2026-11-27T09:00:00+08:00", "role_granted", "Nam Nhu Nhoc", "Admin", null, null, IP),
  authEvent("ae-18", "2026-11-26T18:12:00+08:00", "password_changed", "Admin", null, null, null, IP),
];

/** Demo rows for the governance tab — the console labels this "demo data". */
export const operationEvents: OperationEvent[] = (
  [
    ["a-020", "2026-11-02T15:20:00Z", "Mei Ling Tan", "o-montkiara", "register_close", "Closed Till 1: over RM 4.20 (tip left in drawer)", "eod-mkr-1102-1"],
    ["a-019", "2026-11-02T14:45:00Z", "Hafiz Osman", "o-bangsar", "register_close", "Closed Till 1: short RM 17.50 (recounted twice); Till 2 balanced", "eod-bsr-1102-1"],
    ["a-018", "2026-11-02T11:05:00Z", "Aisyah Rahman", "o-bangsar", "stock_approval", "Approved adjustment −900 g Chicken thigh (2,930 g → 2,030 g)", "sr-0008"],
    ["a-017", "2026-11-02T08:30:00Z", "Hafiz Osman", "o-bangsar", "refund", "Refund RM 21.90 on BSR-10455 (wrong dish served), approved by Hafiz Osman", "rv-08"],
    ["a-016", "2026-11-02T06:10:00Z", "Mei Ling Tan", "o-montkiara", "availability", "Flagged Fried anchovies unavailable: ran out, restock tomorrow", "i-anchovies"],
    ["a-015", "2026-11-02T03:40:00Z", "Hafiz Osman", "o-bangsar", "availability", "Flagged Prawns (medium) unavailable: spoiled batch from morning delivery", "i-prawn"],
    ["a-014", "2026-11-01T16:20:00Z", "Daniel Lim", "o-bangsar", "stock_approval", "Approved adjustment −600 g Chicken thigh (3,530 g → 2,930 g)", "sr-0002"],
    ["a-013", "2026-11-01T09:12:00Z", "Hafiz Osman", "o-bangsar", "assistant", "Assistant change confirmed: Teh Tarik price RM 4.50 → RM 4.90", "chit-0141"],
    ["a-012", "2026-11-01T02:45:00Z", "Aisyah Rahman", "o-bangsar", "stock_approval", "Approved receipt +3,000 g Prawns (medium) (900 g → 3,900 g)", "sr-0006"],
    ["a-011", "2026-10-31T12:10:00Z", "Daniel Lim", "o-montkiara", "stock_rejection", "Rejected adjustment −4,000 ml Coconut milk: 4 L is a full case, send a photo", "sr-0005"],
    ["a-010", "2026-10-31T10:00:00Z", "Mei Ling Tan", "o-montkiara", "void", "Voided paid order MKR-08102 RM 36.80 (customer left), approved by Mei Ling Tan", "rv-05"],
    ["a-009", "2026-10-30T16:00:00Z", "Aisyah Rahman", "o-montkiara", "stock_approval", "Approved count 1,450 g Tea dust (1,600 g → 1,450 g)", "sr-0004"],
    ["a-008", "2026-10-28T03:00:00Z", "Farid Ismail", null, "role", "Changed Mei Ling Tan from Supervisor to Outlet manager", "u-mkr-03"],
    ["a-007", "2026-10-27T05:30:00Z", "Aisyah Rahman", null, "menu", "Updated recipe Nasi Lemak: Fried anchovies set optional", "d-nasi-lemak"],
  ] as const
).map(([id, at, actor, outletId, type, summary, reference]) => ({
  id, at, actor, outletId, type, summary, reference,
})) as OperationEvent[];

/* ── Stock ledger ──────────────────────────────────────────────────── */

/*
 * The ledger was written with 13 Dec 2026 as "today". Stock history opens on
 * Today, so the whole ledger moves by whole days to keep its last day on the
 * real today (Malaysia time): same clock times, same order, same gaps.
 */
const LEDGER_DAY = Date.UTC(2026, 11, 13);
const DAY_MS = 86_400_000;
const MYT_MS = 8 * 3_600_000;
const ledgerShift =
  Math.round((Math.floor((Date.now() + MYT_MS) / DAY_MS) * DAY_MS - LEDGER_DAY) / DAY_MS) * DAY_MS;

function shiftDay(at: string): string {
  return new Date(Date.parse(at) + ledgerShift + MYT_MS).toISOString().slice(0, 19) + "+08:00";
}

function ledger(
  id: string,
  outletId: string,
  stockItemId: string,
  at: string,
  kind: LedgerKind,
  delta: string,
  balanceAfter: string,
  options: Partial<LedgerLine> = {},
): LedgerLine {
  const item = stockItems.find((s) => s.id === stockItemId);
  // A refund of a made dish logs waste without moving stock (alreadyDeducted).
  const moved = options.alreadyDeducted ? 0 : Number(delta);
  const before = Number((Number(balanceAfter) - moved).toFixed(3));
  return {
    id,
    outletId,
    stockItemId,
    name: item?.name ?? stockItemId,
    unit: item?.unit ?? "",
    kind,
    delta,
    balanceBefore: String(before),
    balanceAfter,
    sourceType: null,
    sourceId: null,
    actorName: null,
    correctionNo: null,
    reason: null,
    reversesCorrectionNo: null,
    undoneByCorrectionNo: null,
    alreadyDeducted: false,
    ...options,
    at: shiftDay(at),
  };
}

/* Voids and refunds follow the till v2 (NR-74): a void of a dish that was
   made deducts it as a write-off; a refund of a dish that was made logs a
   write-off but moves nothing (deducted at the sale); a refund of a dish that
   was not made puts its ingredients back as a restock. */
export const ledgerLines: LedgerLine[] = [
  /* Demo: the newest rows at PRB Pilot show each movement once, so the first
     page tells which kinds exist; the mixed history follows. */
  ledger("l-127", "o-prb-pilot", "s-rice", "2026-12-13T12:45:00+08:00", "sale", "0.15", "36", { sourceType: "order", sourceId: "PRB-10345", actorName: "Farid Hassan", reason: "Refund, not made" }),
  ledger("l-126", "o-prb-pilot", "s-rice", "2026-12-13T12:40:00+08:00", "sale", "-0.15", "35.85", { sourceType: "order_line", sourceId: "PRB-10345" }),
  ledger("l-125", "o-prb-pilot", "s-chicken-boneless", "2026-12-13T12:10:00+08:00", "receipt", "10", "16", { sourceType: "goods_receipt", sourceId: "GR-0105", actorName: "Farid Hassan", reason: "Received by Farid Hassan" }),
  ledger("l-124", "o-prb-pilot", "s-sambal", "2026-12-13T11:40:00+08:00", "count", "-2.5", "3.5", { sourceType: "correction", correctionNo: "C-0040", actorName: "Nam Nhu Nhoc" }),
  ledger("l-123", "o-prb-pilot", "s-sugar", "2026-12-13T11:15:00+08:00", "adjust", "5", "17", { sourceType: "correction", correctionNo: "C-0039", actorName: "Farid Hassan", reason: "Found an unopened bag in the dry store" }),
  ledger("l-122", "o-prb-pilot", "s-prawn", "2026-12-13T10:50:00+08:00", "writeoff", "-4", "0", { sourceType: "correction", correctionNo: "C-0038", actorName: "Aina Zulkifli", reason: "Spoiled" }),
  // One delivery, four items: the lines share a receipt number. Supplies and
  // packaging are in no recipe, so the delivery blocks or frees no dish.
  ledger("l-128", "o-prb-pilot", "s-takeaway-box", "2026-12-13T09:40:00+08:00", "receipt", "600", "600", { sourceType: "goods_receipt", sourceId: "GR-0106", actorName: "Aina Zulkifli", reason: "Received by Aina Zulkifli" }),
  ledger("l-129", "o-prb-pilot", "s-takeaway-bag", "2026-12-13T09:40:00+08:00", "receipt", "800", "800", { sourceType: "goods_receipt", sourceId: "GR-0106", actorName: "Aina Zulkifli", reason: "Received by Aina Zulkifli" }),
  ledger("l-130", "o-prb-pilot", "s-napkin", "2026-12-13T09:40:00+08:00", "receipt", "1000", "1000", { sourceType: "goods_receipt", sourceId: "GR-0106", actorName: "Aina Zulkifli", reason: "Received by Aina Zulkifli" }),
  ledger("l-131", "o-prb-pilot", "s-dishwash", "2026-12-13T09:40:00+08:00", "receipt", "6", "6", { sourceType: "goods_receipt", sourceId: "GR-0106", actorName: "Aina Zulkifli", reason: "Received by Aina Zulkifli" }),
  // One count, three ingredients: the lines share a correction number.
  ledger("l-121", "o-prb-pilot", "s-chicken-boneless", "2026-12-13T08:30:00+08:00", "count", "6", "6", { sourceType: "correction", correctionNo: "C-0036", actorName: "Nam Nhu Nhoc" }),
  ledger("l-119", "o-prb-pilot", "s-prawn", "2026-12-13T08:30:00+08:00", "count", "-0.5", "4", { sourceType: "correction", correctionNo: "C-0036", actorName: "Nam Nhu Nhoc" }),
  ledger("l-120", "o-prb-pilot", "s-sugar", "2026-12-13T08:30:00+08:00", "count", "0", "12", { sourceType: "correction", correctionNo: "C-0036", actorName: "Nam Nhu Nhoc" }),
  /* Demo: every kind of movement on Jasmine rice at PRB Pilot, 12–13 Dec,
     balances chained from the count to today's 36 kg on hand. */
  ledger("l-112", "o-prb-pilot", "s-rice", "2026-12-13T09:05:00+08:00", "adjust", "-0.4", "36", { sourceType: "correction", correctionNo: "C-0037", actorName: "Nam Nhu Nhoc", reason: "Spilled during prep" }),
  ledger("l-111", "o-prb-pilot", "s-rice", "2026-12-12T21:35:00+08:00", "adjust", "1.5", "36.4", { sourceType: "correction", correctionNo: "C-0035", actorName: "Farid Hassan", reason: "Undo of C-0034", reversesCorrectionNo: "C-0034" }),
  ledger("l-110", "o-prb-pilot", "s-rice", "2026-12-12T21:30:00+08:00", "writeoff", "-1.5", "34.9", { sourceType: "correction", correctionNo: "C-0034", actorName: "Aina Zulkifli", reason: "Spoiled" }),
  ledger("l-109", "o-prb-pilot", "s-rice", "2026-12-12T14:20:00+08:00", "sale", "0.15", "36.4", { sourceType: "order", sourceId: "PRB-10312", actorName: "Nam Nhu Nhoc", reason: "Refund, not made" }),
  ledger("l-108", "o-prb-pilot", "s-rice", "2026-12-12T14:00:00+08:00", "sale", "-0.15", "36.25", { sourceType: "order_line", sourceId: "PRB-10312" }),
  ledger("l-107", "o-prb-pilot", "s-rice", "2026-12-12T13:30:00+08:00", "writeoff", "-0.2", "36.4", { sourceType: "order", sourceId: "PRB-10308", actorName: "Nam Nhu Nhoc", reason: "Refund, made", alreadyDeducted: true }),
  ledger("l-106", "o-prb-pilot", "s-rice", "2026-12-12T13:15:00+08:00", "sale", "-0.2", "36.4", { sourceType: "order_line", sourceId: "PRB-10308" }),
  ledger("l-105", "o-prb-pilot", "s-rice", "2026-12-12T12:40:00+08:00", "writeoff", "-0.15", "36.6", { sourceType: "order", sourceId: "PRB-10305", actorName: "Nam Nhu Nhoc", reason: "Void, made" }),
  ledger("l-104", "o-prb-pilot", "s-rice", "2026-12-12T12:10:00+08:00", "sale", "-0.1", "36.75", { sourceType: "order_line", sourceId: "PRB-10301" }),
  ledger("l-103", "o-prb-pilot", "s-rice", "2026-12-12T12:10:00+08:00", "sale", "-0.15", "36.85", { sourceType: "order_line", sourceId: "PRB-10301" }),
  ledger("l-102", "o-prb-pilot", "s-rice", "2026-12-12T10:05:00+08:00", "receipt", "25", "37", { sourceType: "goods_receipt", sourceId: "GR-0104", actorName: "Nam Nhu Nhoc", reason: "Received by Nam Nhu Nhoc" }),
  ledger("l-101", "o-prb-pilot", "s-rice", "2026-12-12T09:00:00+08:00", "count", "7.15", "12", { sourceType: "correction", correctionNo: "C-0033", actorName: "Nam Nhu Nhoc" }),
  ledger("l-024", "o-e2e-test", "s-e2e-a-leg", "2026-12-01T10:15:00+08:00", "writeoff", "-0.2", "4.3", { sourceType: "order", sourceId: "E2E-00415", actorName: "E2E-0d891a Manager", reason: "Void, made" }),
  ledger("l-023", "o-e2e-test", "s-e2e-a-rice", "2026-12-01T10:15:00+08:00", "writeoff", "-0.15", "9.4", { sourceType: "order", sourceId: "E2E-00415", actorName: "E2E-0d891a Manager", reason: "Void, made" }),
  ledger("l-022", "o-e2e-test", "s-e2e-a-leg", "2026-12-01T09:40:00+08:00", "sale", "0.2", "4.5", { sourceType: "order", sourceId: "E2E-00412", actorName: "E2E-0d891a Manager", reason: "Refund, not made" }),
  ledger("l-021", "o-e2e-test", "s-e2e-a-rice", "2026-12-01T09:40:00+08:00", "sale", "0.15", "9.55", { sourceType: "order", sourceId: "E2E-00412", actorName: "E2E-0d891a Manager", reason: "Refund, not made" }),
  ledger("l-020", "o-e2e-test", "s-e2e-a-leg", "2026-12-01T09:12:00+08:00", "sale", "-0.2", "4.3", { sourceType: "order_line", sourceId: "E2E-00412" }),
  ledger("l-019", "o-e2e-test", "s-e2e-a-rice", "2026-12-01T09:12:00+08:00", "sale", "-0.15", "9.4", { sourceType: "order_line", sourceId: "E2E-00412" }),
  ledger("l-018", "o-e2e-test", "s-e2e-a-prawn", "2026-11-30T18:40:00+08:00", "count", "-0.5", "2", { sourceType: "correction", correctionNo: "C-0031", actorName: "E2E-0d891a Manager" }),
  ledger("l-017", "o-e2e-test", "s-e2e-a-sambal", "2026-11-30T11:05:00+08:00", "receipt", "6", "12", { sourceType: "goods_receipt", sourceId: "GR-0098", actorName: "E2E-0d891a Manager", reason: "Received by Faiz" }),
  ledger("l-016", "o-e2e-test", "s-e2e-a-breast", "2026-11-29T20:15:00+08:00", "writeoff", "-1", "1", { sourceType: "correction", correctionNo: "C-0030", actorName: "E2E-0d891a Manager", reason: "Spoiled" }),
  ledger("l-015", "o-e2e-test", "s-e2e-a-breast", "2026-11-29T20:20:00+08:00", "adjust", "1", "2", { sourceType: "correction", correctionNo: "C-0032", actorName: "Nam Bui", reason: "Undo of C-0030", reversesCorrectionNo: "C-0030" }),
  ledger("l-026", "o-prb-pilot", "s-rice", "2026-11-28T14:10:00+08:00", "writeoff", "-0.15", "4.85", { sourceType: "order", sourceId: "PRB-10233", actorName: "Nam Bui", reason: "Refund, made", alreadyDeducted: true }),
  ledger("l-025", "o-prb-pilot", "s-chicken", "2026-11-28T14:10:00+08:00", "writeoff", "-0.2", "0", { sourceType: "order", sourceId: "PRB-10233", actorName: "Nam Bui", reason: "Refund, made", alreadyDeducted: true }),
  ledger("l-014", "o-prb-pilot", "s-rice", "2026-11-28T13:40:00+08:00", "sale", "-0.15", "4.85", { sourceType: "order_line", sourceId: "PRB-10233" }),
  ledger("l-013", "o-prb-pilot", "s-chicken", "2026-11-28T13:40:00+08:00", "sale", "-0.2", "0", { sourceType: "order_line", sourceId: "PRB-10233" }),
  ledger("l-012", "o-prb-pilot", "s-rice", "2026-11-27T18:04:00+08:00", "adjust", "20", "25", { sourceType: "correction", correctionNo: "C-0028", actorName: "Nam Bui", reason: "Assistant: tambah stok beras 20 kg" }),
  ledger("l-011", "o-prb-pilot", "s-rice", "2026-11-27T18:20:00+08:00", "adjust", "-20", "5", { sourceType: "correction", correctionNo: "C-0029", actorName: "Nam Bui", reason: "Undo of C-0028", reversesCorrectionNo: "C-0028" }),
  ledger("l-010", "o-prb-pilot", "s-cendol", "2026-11-26T21:00:00+08:00", "writeoff", "-1.2", "0", { sourceType: "correction", correctionNo: "C-0027", actorName: "Nam Nhu Nhoc", reason: "Expired" }),
  ledger("l-009", "o-prb-pilot", "s-coconut", "2026-11-26T10:00:00+08:00", "receipt", "8", "8", { sourceType: "goods_receipt", sourceId: "GR-0091", actorName: "Nam Nhu Nhoc", reason: "Received by Nam Nhu Nhoc" }),
  ledger("l-008", "o-prb-pilot", "s-coconut", "2026-11-27T19:30:00+08:00", "count", "-8", "0", { sourceType: "correction", correctionNo: "C-0026", actorName: "Nam Nhu Nhoc" }),
  /* Opening balances (T-063): HQ loads PRB's count, and loads it again the
     day before go-live; the later load sets the balance. Each is a count
     line (PRD 7.5 has no opening kind), told apart by who and why. */
  ledger("l-205", "o-prb-pilot", "s-rice", "2026-11-25T21:00:00+08:00", "count", "-3", "5", { actorName: "Admin", reason: "Opening count, repeated before go-live" }),
  ledger("l-204", "o-prb-pilot", "s-chicken", "2026-11-25T21:00:00+08:00", "count", "0", "0.2", { actorName: "Admin", reason: "Opening count, repeated before go-live" }),
  ledger("l-203", "o-prb-pilot", "s-coconut", "2026-11-25T21:00:00+08:00", "count", "0", "0", { actorName: "Admin", reason: "Opening count" }),
  ledger("l-202", "o-prb-pilot", "s-cendol", "2026-11-25T21:00:00+08:00", "count", "0", "1.2", { actorName: "Admin", reason: "Opening count, repeated before go-live" }),
  ledger("l-208", "o-prb-pilot", "s-sambal", "2026-11-25T21:00:00+08:00", "count", "6", "6", { actorName: "Admin", reason: "Opening count" }),
  ledger("l-207", "o-prb-pilot", "s-sugar", "2026-11-25T21:00:00+08:00", "count", "12", "12", { actorName: "Admin", reason: "Opening count" }),
  ledger("l-206", "o-prb-pilot", "s-prawn", "2026-11-25T21:00:00+08:00", "count", "4.5", "4.5", { actorName: "Admin", reason: "Opening count" }),
  ledger("l-201", "o-prb-pilot", "s-rice", "2026-11-20T20:00:00+08:00", "count", "8", "8", { actorName: "Admin", reason: "Opening count" }),
  ledger("l-200", "o-prb-pilot", "s-chicken", "2026-11-20T20:00:00+08:00", "count", "0.2", "0.2", { actorName: "Admin", reason: "Opening count" }),
  ledger("l-199", "o-prb-pilot", "s-cendol", "2026-11-20T20:00:00+08:00", "count", "1.2", "1.2", { actorName: "Admin", reason: "Opening count" }),
  ledger("l-198", "o-e2e-test", "s-e2e-a-breast", "2026-11-28T20:00:00+08:00", "count", "2", "2", { actorName: "Admin", reason: "Opening count" }),
  ledger("l-197", "o-e2e-test", "s-e2e-a-leg", "2026-11-28T20:00:00+08:00", "count", "4.5", "4.5", { actorName: "Admin", reason: "Opening count" }),
  ledger("l-196", "o-e2e-test", "s-e2e-a-prawn", "2026-11-28T20:00:00+08:00", "count", "2.5", "2.5", { actorName: "Admin", reason: "Opening count" }),
  ledger("l-195", "o-e2e-test", "s-e2e-a-rice", "2026-11-28T20:00:00+08:00", "count", "9.55", "9.55", { actorName: "Admin", reason: "Opening count" }),
  ledger("l-194", "o-e2e-test", "s-e2e-a-sambal", "2026-11-28T20:00:00+08:00", "count", "6", "6", { actorName: "Admin", reason: "Opening count" }),
];

/** Each undone correction points at the correction that undid it. */
for (const undo of ledgerLines) {
  if (undo.reversesCorrectionNo === null) continue;
  // A correction can cover several ingredients: mark every line of it.
  for (const line of ledgerLines) {
    if (
      line.outletId === undo.outletId &&
      line.correctionNo === undo.reversesCorrectionNo
    )
      line.undoneByCorrectionNo = undo.correctionNo;
  }
}


/* ── Opening balances ──────────────────────────────────────────────── */

export function openingBalancesFor(outletId: string): OpeningBalance[] {
  return stockLinesFor(outletId).map((line) => ({
    stockItemId: line.stockItemId,
    name: line.name,
    unit: line.unit,
    onHand: line.onHand,
    counted: null,
  }));
}
