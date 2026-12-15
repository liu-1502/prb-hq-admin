/** Domain shapes, named as the original console names them after mapping. */

export type Outlet = {
  id: string;
  name: string;
  timezone: string;
  sstRegistrationNo: string | null;
  address: string;
  sstRate: string;
  serviceChargeRate: string;
  /**
   * A fully paid dine-in table with no new round for this many hours closes by
   * itself (NR-27). Set at HQ — the PO's answer, as NR-27 names no owner.
   */
  paidTableCloseHours: string;
  archived: boolean;
  /**
   * Which side may write the outlet's operational data (PRD NR-04). While it
   * is "hub", the main server refuses direct writes from the outlet's devices.
   */
  writeAuthority: "hub" | "cloud";
  /** null until a technician has entered an enrolment code on the hub. */
  hubEnrolledAt: string | null;
  /** The hub reports every 10s; 30s of silence counts as disconnected. */
  hubLastReportAt: string | null;
};

/**
 * Floor plan (PRD 6.4). It is edited at the outlet on a device connected to
 * the hub; HQ reads it and does not edit it (NR-24).
 *
 * Geometry follows the till: one unit `u` is the width of a table, positions
 * are the centre of a thing, and an area's w/h is the bounding box of those
 * centres.
 */
export type FloorArea = {
  id: string;
  outletId: string;
  name: string;
  sort: number;
  /** Each area names the expo printer that serves it (NR-20). */
  expoPrinter: string | null;
  w: number;
  h: number;
};

export type TableShape = "square" | "round" | "long";

export type FloorTable = {
  id: string;
  areaId: string;
  /**
   * 1 to 28, 3A … Dine-in only. NR-21 also lists takeaway and delivery slots
   * (TA1, GF1); they are left out on purpose: those orders have no limit, so a
   * fixed set of slots would cap them. The till runs them as open lists.
   */
  code: string;
  seats: number;
  shape: TableShape;
  /** A long table standing on its end. */
  vert: boolean;
  x: number;
  y: number;
  hidden: boolean;
  /** A table with an open session cannot be removed (NR-24). */
  sessionOpen: boolean;
};

/** Anything in the room that is not a table: the counter, a wall, a door. */
export type FloorMarkKind =
  "cashier" | "bar" | "kitchen" | "door" | "stairs" | "wc" | "wall" | "other";

export type FloorMark = {
  id: string;
  areaId: string;
  kind: FloorMarkKind;
  label: string;
  x: number;
  y: number;
  w: number;
  h: number;
};

export type TillState = "paired" | "unpaired" | "archived";

export type Till = {
  id: string;
  outletId: string;
  name: string;
  state: TillState;
  pairedAt: string | null;
};

export type Channel = "dine_in" | "takeaway";

export type Category = {
  id: string;
  name: string;
  sort: number;
  archived: boolean;
};

export type ModifierOption = {
  id: string;
  label: string;
  priceDeltas: Partial<Record<Channel, string>>;
  isDefault: boolean;
  showOnTicket: boolean;
  sort: number;
  extraCost: string;
  /** Stock this option adds to a portion; empty when it only changes prep. */
  recipe: RecipeLine[];
};

export type ModifierGroup = {
  id: string;
  name: string;
  minPicks: number;
  maxPicks: number;
  sort: number;
  options: ModifierOption[];
  archived: boolean;
};

export type Dish = {
  id: string;
  code: string;
  name: string;
  categoryId: string;
  prices: Partial<Record<Channel, string>>;
  sort: number;
  groupIds: string[];
  archived: boolean;
  imageUrl: string | null;
  updatedAt: string | null;
  plateCost: string;
  recipe: RecipeLine[];
  recipeVersion: number;
  recipeSavedAt: string;
};

export type RecipeLine = {
  stockItemId: string;
  name: string;
  qty: string;
  unit: string;
  unitCost: string;
  optional: boolean;
};

export type DiscountPreset = {
  id: string;
  name: string;
  kind: "percent" | "fixed";
  value: string;
  archived: boolean;
  updatedAt: string;
};

export type StockItemKind = "ingredient" | "packaging" | "supply" | "smallware";
export type StockUnit = "kg" | "pcs" | "portions";

export type StockItem = {
  id: string;
  name: string;
  kind: StockItemKind;
  unit: StockUnit;
  lowThreshold: string;
  inHouse: boolean;
  manualUnitCost: string | null;
  unitCost: string;
  costSource: "quote" | "manual" | "none";
  unitLocked: boolean;
  usedIn: number;
  archived: boolean;
};

export type StockStatus = "ok" | "low" | "out";

export type StockLine = {
  stockItemId: string;
  name: string;
  unit: string;
  onHand: string;
  /** What the unpaid lines at this outlet already need (PRD 7.3). */
  reserved: string;
  lowThreshold: string;
  status: StockStatus;
  needsCount: boolean;
  flagReason: string | null;
  unitCost: string;
  stockValue: string;
  dishesOff: string[];
};

export type StockTotals = {
  stockValue: string;
  out: number;
  low: number;
  dishesOff: number;
  dishesTotal: number;
};

export type Tender = "cash" | "card" | "ewallet" | "qr";

/**
 * One tender's share of a shift. `amount` is what was taken; refunds go back
 * to the tender they were paid with (T-054), so Net = amount − refunded.
 * `payments` is set when it differs from `orders` (a bill split across
 * several payments of the same tender).
 */
export type TenderLine = {
  tender: Tender;
  orders: number;
  amount: string;
  payments?: number;
  refunds?: number;
  refunded?: string;
};

/**
 * A close the till cancelled by reopening the shift. Each reopen keeps the
 * close it undid, so HQ can see what was counted before and why it reopened.
 */
export type CloseReopen = {
  at: string;
  byName: string;
  reason: string;
  /** What the drawer held when the shift was reopened. */
  cashInDrawer: string;
  cancelled: {
    closedAt: string;
    expected: string;
    counted: string;
    overShort: string;
    reason: string | null;
    /** A balanced close needed no review; one with a difference had none yet. */
    review: "auto_cleared" | "not_reviewed";
  };
};

/** One order in a shift, as the close's Orders tab lists it. */
export type CloseOrder = {
  number: string;
  channel: "dine_in" | "takeaway";
  table: string | null;
  status: "paid" | "open" | "cancelled";
  /** Paid, but the table is still seated (closed later by staff or the shift close). */
  tableOpen: boolean;
  tender: Tender | null;
  /** This shift's payments only. */
  amount: string;
  refunded: string | null;
};

export type CloseSales = {
  paidOrders: number;
  sales: string;
  averageOrder: string;
  cancelled: number;
  leftOpen: number;
  subtotal: string;
  service: string;
  sst: string;
  rounding: string;
  channels: {
    channel: "dine_in" | "takeaway";
    orders: number;
    amount: string;
  }[];
  voids: {
    at: string;
    item: string;
    qty: number;
    reason: string;
    byName: string;
  }[];
  topItems: { name: string; qty: number; net: string }[];
};

/** Outlet stock across the shift (stock is counted per outlet, not per till). */
export type CloseStockLine = {
  stockItemId: string;
  name: string;
  unit: string;
  atOpen: string;
  sold: string;
  /** Other tills, receipts, counts and sales synced after the close. */
  other: string;
  atClose: string;
};

export type CloseDetail = {
  orders: CloseOrder[];
  sales: CloseSales;
  stock: CloseStockLine[];
};

/**
 * The list HQ configures for the tills (PRD §1, §4: "HQ owns … tenders",
 * "A list HQ configures, e-wallets included").
 */
export type TenderMethod = {
  id: string;
  name: string;
  kind: Tender;
  /** Cash is counted at the register close and rounds to the nearest 5 sen. */
  countedAtClose: boolean;
  opensDrawer: boolean;
  rounds: boolean;
  /** PRD NR-51: on the payment screen itself, or under More. */
  placement: "front" | "more";
  /** PRD NR-51, T-051: the cashier must type the terminal's reference. */
  referenceRequired: boolean;
  sort: number;
  archived: boolean;
};

export type RegisterClose = {
  id: string;
  outletId: string;
  tillId: string;
  open: boolean;
  /** Open far longer than a shift — the console flags these in red. */
  stale: boolean;
  openedAt: string | null;
  /** The tablet's own clock, when it differs from the server's. */
  openedAtDevice: string | null;
  openedByName: string | null;
  openingFloat: string;
  submittedAt: string | null;
  closedAtDevice: string | null;
  closedByName: string | null;
  cashSales: string | null;
  cashRefunds: string | null;
  cashExpected: string | null;
  cashCounted: string | null;
  overShort: string | null;
  reason: string | null;
  expectedMismatch: boolean;
  review: "auto_cleared" | "pending_review" | "reviewed" | null;
  reviewedAt: string | null;
  reviewedByName: string | null;
  reviewNote: string | null;
  tenders: TenderLine[];
  /** Earlier closes of this shift that a reopen cancelled, oldest first. */
  reopens: CloseReopen[];
};

export type SynonymTarget = { id: string; name: string };

export type Synonym = {
  id: string;
  term: string;
  targetType: "stock_item" | "menu_item";
  targets: SynonymTarget[];
};

export type AssistantOutcome =
  | "applied"
  | "clarified_applied"
  | "sent_to_hq"
  | "undone"
  | "cancelled"
  | "pending"
  | "answered"
  | "declined"
  | "unanswered";

export type AssistantActivity = {
  messageId: string;
  conversationId: string;
  at: string;
  /** Null for an instruction typed in the HQ console. */
  outletId: string | null;
  userId: string;
  userName: string;
  instruction: string;
  intent: string | null;
  outcome: AssistantOutcome;
  declineKind: string | null;
  resultRef: string | null;
};

export type ProposalState =
  "pending" | "applied" | "pending_hq" | "cancelled" | "expired" | "undone";

export type ClarifyState = "pending" | "answered" | "expired";

export type StockChange = {
  name: string;
  unit: string;
  before: string;
  after: string;
  delta: string;
};

export type AssistantMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  at: string;
  /** How the bubble is drawn, as the till's chat records it. */
  type: "text" | "proposal" | "clarify" | "action";
  intent?: string | null;
  confidence?: number | null;
  declineKind?: string | null;
  state?: ProposalState | ClarifyState | null;
  /** proposal: which payload the card draws */
  action?: "stock_correction" | "price_change" | "recipe_change";
  changes?: StockChange[];
  reason?: string | null;
  warn?: string | null;
  /** price_change */
  name?: string | null;
  priceFrom?: string | null;
  priceTo?: string | null;
  /** recipe_change */
  recipeOp?: "add" | "remove" | "change";
  recipeLine?: { name: string; unit: string; before: string; after: string };
  plateCostBefore?: string | null;
  plateCostAfter?: string | null;
  costIncomplete?: boolean;
  /** clarify */
  choices?: string[];
  /** action */
  actionLabel?: string;
};

export type AssistantConversation = {
  id: string;
  userName: string;
  businessDate: string;
  surface: "till" | "hq";
  messages: AssistantMessage[];
};

export type RoleAssignment = {
  assignmentId: string;
  roleId: string;
  outletId: string | null;
};

export type PinState = "set" | "reset_required" | "locked" | "none";

export type Staff = {
  id: string;
  fullName: string;
  email: string | null;
  phone: string | null;
  employeeCode: string | null;
  roles: RoleAssignment[];
  status: "active" | "suspended";
  pinState: PinState;
  hasHqLogin: boolean;
  /** Technician accounts are temporary and carry the day they stop working. */
  expiresAt: string | null;
};

export type Role = {
  id: string;
  name: string;
  scope: "hq" | "outlet";
  permissions: string[];
  people: number;
};

export type AuthEvent = {
  id: string;
  occurredAt: string;
  /** Raw event type, e.g. login_failure — the filter matches on this. */
  type: string;
  success: boolean;
  failureReason: string | null;
  person: string | null;
  doneBy: string | null;
  scope: "hq" | "outlet";
  outletId: string | null;
  tillId: string | null;
  ip: string | null;
};

export type OperationEvent = {
  id: string;
  at: string;
  actor: string;
  outletId: string | null;
  type:
    | "register_close"
    | "stock_approval"
    | "stock_rejection"
    | "refund"
    | "void"
    | "availability"
    | "assistant"
    | "role"
    | "menu";
  summary: string;
  reference: string;
};

/** One line of a document's effect on stock. */
export type StockDocumentLine = {
  stockItemId: string;
  name: string;
  unit: string;
  delta: string;
  /** The balance on each side of the line. Null where the mock has no
      ledger line behind it (an order read from a register close). On a
      stock count these are what the book said and what was counted. */
  balanceBefore: string | null;
  balanceAfter: string | null;
  /** Logged for the waste figures without moving the balance (NR-74). */
  alreadyDeducted: boolean;
};

/** One thing a document did: a dish it sold, a refund, the delivery itself. */
export type StockDocumentPart = {
  /** "dish": a dish of the order, with its plates. "event": a refund or
      void after it. "lines": a receipt or correction, which has no dishes. */
  kind: "dish" | "event" | "lines";
  title: string;
  qty: number | null;
  note: string | null;
  at: string | null;
  actorName: string | null;
  lines: StockDocumentLine[];
};

/**
 * Everything one document did to stock: an order (what each dish took, and
 * what a refund or void did after), a goods receipt, or a correction.
 * Read-only; the lines are the ledger's.
 */
export type StockDocument = {
  reference: string;
  kind: "order" | "receipt" | "count" | "adjust" | "writeoff";
  outletId: string;
  at: string | null;
  actorName: string | null;
  reason: string | null;
  order: {
    channel: "dine_in" | "takeaway" | null;
    table: string | null;
    status: "paid" | "open" | "cancelled";
    /** Opened from a register close: that shift, which dates the order. */
    shift: "open" | "closed" | null;
  } | null;
  parts: StockDocumentPart[];
};

/** The four stock changes of PRD 7.5, plus the sale. An opening balance
    (T-063) is a count: HQ loads PRB's counted figures. */
export type LedgerKind = "sale" | "receipt" | "count" | "adjust" | "writeoff";

export type LedgerLine = {
  id: string;
  outletId: string;
  stockItemId: string;
  name: string;
  unit: string;
  kind: LedgerKind | null;
  delta: string;
  /** Stock lines are append-only and keep both balances (PRD, Audit). */
  balanceBefore: string;
  balanceAfter: string;
  sourceType: "order_line" | "order" | "goods_receipt" | "correction" | null;
  sourceId: string | null;
  actorName: string | null;
  at: string;
  correctionNo: string | null;
  reason: string | null;
  reversesCorrectionNo: string | null;
  /** Refund of a dish that was made (till v2, NR-74): logged as a write-off
      for the waste figures, but the stock was already deducted at the sale,
      so the balance does not move. */
  alreadyDeducted: boolean;
  /** The correction that undid this one (PRD 7.5), so a reader of this line
      alone knows it no longer stands. */
  undoneByCorrectionNo: string | null;
};

export type OpeningBalance = {
  stockItemId: string;
  name: string;
  unit: string;
  onHand: string;
  counted: string | null;
};
