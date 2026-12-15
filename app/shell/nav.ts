import {
  BanknoteIcon,
  BotMessageSquareIcon,
  BoxesIcon,
  CirclePercentIcon,
  CreditCardIcon,
  LanguagesIcon,
  LayoutDashboardIcon,
  LayoutPanelLeftIcon,
  ListChecksIcon,
  type LucideIcon,
  MonitorSmartphoneIcon,
  ReceiptIcon,
  SaladIcon,
  ScrollTextIcon,
  TagIcon,
  TruckIcon,
  Undo2Icon,
  UsersIcon,
  UtensilsIcon,
} from "lucide-react";

export type NavItem = {
  to: string;
  label: string;
  icon: LucideIcon;
  end: boolean;
  permission: string | null;
  /** Screens still on demo data stay out of the sidebar, as in the original. */
  live: boolean;
};

export type NavSection = { label: string; items: NavItem[] };

/*
 * Ordered by how often HQ comes here, top to bottom — not by module, as the
 * original console has it: the daily queues first, the catalogue HQ edits by
 * the week, then what is set up once. Within a group the same rule holds.
 * Hidden screens (`live: false`) sit in the group they would join.
 */
export const NAV: NavSection[] = [
  {
    label: "Overview",
    items: [
      { to: "/", label: "Dashboard", icon: LayoutDashboardIcon, end: true, permission: null, live: false },
    ],
  },
  {
    // What the outlets did, for HQ to read or review. Daily.
    label: "Review",
    items: [
      { to: "/closes", label: "Register closes", icon: BanknoteIcon, end: false, permission: "review_register_closes", live: true },
      { to: "/stock", label: "Stock levels", icon: BoxesIcon, end: false, permission: null, live: true },
      // What was typed to the assistant, at HQ and at the outlets, and what
      // came of it; HQ undoes its own changes here. Also opened from the
      // Activity button on the Assistant panel.
      { to: "/assistant/activity", label: "Assistant activity", icon: BotMessageSquareIcon, end: false, permission: "view_audit", live: true },
      { to: "/stock/requests", label: "Requests", icon: ListChecksIcon, end: false, permission: null, live: false },
      { to: "/sales", label: "Daily sales", icon: ReceiptIcon, end: true, permission: null, live: false },
      { to: "/sales/voids", label: "Refunds & voids", icon: Undo2Icon, end: false, permission: null, live: false },
    ],
  },
  {
    // Master data, written at HQ (NR-02). Weekly.
    label: "Catalogue",
    items: [
      { to: "/menu", label: "Menu", icon: UtensilsIcon, end: false, permission: "edit_menu", live: true },
      { to: "/ingredients", label: "Stock items", icon: SaladIcon, end: false, permission: null, live: true },
      { to: "/discounts", label: "Discounts", icon: CirclePercentIcon, end: false, permission: "manage_suppliers_promotions", live: true },
      // Phase 2 (PRD T-085, T-086: the dictionary is tuned from pilot
      // transcripts), so hidden for the pilot like the other phase 2 screens.
      { to: "/assistant/synonyms", label: "Synonyms", icon: LanguagesIcon, end: false, permission: "edit_menu", live: false },
      { to: "/promotions", label: "Promotions", icon: TagIcon, end: false, permission: null, live: false },
      { to: "/suppliers", label: "Suppliers", icon: TruckIcon, end: false, permission: null, live: false },
    ],
  },
  {
    // Set up once per outlet, then rarely touched.
    label: "Outlets",
    items: [
      // Devices, for what is set up inside each outlet: its hub. Tills are
      // paired on the till itself (technician setup, PRD NR-06).
      // A shop front read as running the business; a cog as general settings.
      { to: "/outlets", label: "Outlets", icon: MonitorSmartphoneIcon, end: false, permission: null, live: true },
      // A room with walls — the till draws its Floor plan entry with this same shape.
      { to: "/floor-plan", label: "Floor plan", icon: LayoutPanelLeftIcon, end: false, permission: null, live: true },
      { to: "/tenders", label: "Tenders", icon: CreditCardIcon, end: false, permission: "manage_outlets", live: true },
    ],
  },
  {
    label: "Team",
    items: [
      { to: "/staff", label: "Staff & roles", icon: UsersIcon, end: false, permission: "manage_users", live: true },
      // A scroll of lines: a record of what happened, not a security badge.
      { to: "/audit", label: "Audit log", icon: ScrollTextIcon, end: false, permission: "view_audit", live: true },
    ],
  },
];

/**
 * The assistant is a tool you talk to, not a list to read, so it sits apart
 * from the groups: its own row at the foot of the sidebar, as the till keeps
 * it apart on a floating button. The page is "AI assistant": the HQ chat for
 * prices and recipes, then the activity log.
 */
export const ASSISTANT_NAV = {
  to: "/assistant",
  label: "Assistant",
  permission: "view_dashboard",
} as const;
