import { asset } from "~/lib/asset";
import { useEffect, useState, useSyncExternalStore } from "react";
import { HeaderSlot } from "~/lib/header-slot";
import { Link, NavLink, Outlet, redirect, useNavigate } from "react-router";
import {
  ChevronRightIcon,
  KeyRoundIcon,
  LogOutIcon,
  MenuIcon,
  PanelLeftCloseIcon,
  PanelLeftOpenIcon,
  XIcon,
} from "lucide-react";

import { cn } from "~/lib/cn";
import { useShellNav } from "~/lib/shell-store";
import { useAuth } from "~/lib/auth-store";
import { needsReview } from "~/lib/closes";
import { useMe, useRegisterCloses } from "~/mock/queries";
import { ASSISTANT_NAV, NAV, type NavItem } from "./nav";
import { useAssistantUsage } from "~/lib/assistant-usage";
import { formatPercent } from "~/lib/format";
import { Avatar, AvatarFallback, initials } from "~/components/avatar";
import { Menu, MenuContent, MenuItem, MenuTrigger } from "~/components/ui/menu";
import { ChangePasswordDialog } from "./change-password";

/** The account, at the foot of the sidebar; its menu opens to the right. */
function AccountMenu({ collapsed }: { collapsed: boolean }) {
  const me = useMe();
  const navigate = useNavigate();
  const signOut = useAuth((s) => s.signOut);
  const [changing, setChanging] = useState(false);
  const name = me.data?.fullName ?? "";

  return (
    <>
      <Menu>
        <MenuTrigger
          aria-label="Account"
          title={collapsed ? name : undefined}
          className={cn(
            // The ringed pill the account had in the top bar: 44 tall, 1px.
            "group flex h-11 w-full cursor-pointer items-center gap-2 rounded-full bg-surface pr-3 pl-[5px] text-left whitespace-nowrap ring-1 ring-line-control ring-inset transition-[background-color] duration-[120ms] ease-in hover:bg-accent-tint-96 focus-visible:focus-ring data-popup-open:bg-accent-tint-96",
            collapsed && "mx-auto w-11 justify-center px-0",
          )}
        >
          <Avatar
            tone="tint"
            className="size-[34px] bg-accent-500 text-sm text-on-accent"
          >
            <AvatarFallback>{initials(name)}</AvatarFallback>
          </Avatar>
          {!collapsed && (
            <>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-sm leading-4 font-semibold text-ink-strong">
                  {me.isError ? "Could not load account" : name}
                </span>
                <span className="truncate text-xs leading-4 text-ink-muted">
                  {me.data?.email ?? ""}
                </span>
              </span>
              <ChevronRightIcon
                size={16}
                strokeWidth={2.25}
                aria-hidden="true"
                className="flex-none text-ink-muted"
              />
            </>
          )}
        </MenuTrigger>
        <MenuContent side="right" align="end" sideOffset={12}>
          <MenuItem onClick={() => setChanging(true)}>
            <KeyRoundIcon />
            Change password
          </MenuItem>
          <MenuItem
            onClick={() => {
              signOut();
              navigate("/login", { replace: true });
            }}
          >
            <LogOutIcon />
            Sign out
          </MenuItem>
        </MenuContent>
      </Menu>
      {changing && <ChangePasswordDialog onClose={() => setChanging(false)} />}
    </>
  );
}

/** From this share of HQ's monthly cap the sidebar says how much is used. */
const CAP_WARN_AT = 0.8;

/**
 * The assistant's own row above the account: its avatar from the till's
 * assistant sets it apart from the list pages. It says how much of HQ's
 * monthly cap is spent (PRD T-088) only once that is close; until then it is
 * one line. Collapsed, the avatar alone.
 */
function AssistantEntry({
  collapsed,
  showUsage,
  onNavigate,
}: {
  collapsed: boolean;
  showUsage: boolean;
  onNavigate: () => void;
}) {
  const spend = useAssistantUsage((u) => u.spend);
  const cap = useAssistantUsage((u) => u.cap);
  const used = cap > 0 ? Math.min(1, spend / cap) : 0;
  const percent = formatPercent(used, { maximumFractionDigits: 0 });
  // The cap only matters when it is close: say nothing until then.
  const nearCap = showUsage && used >= CAP_WARN_AT;
  const said = nearCap
    ? `${ASSISTANT_NAV.label}, ${percent} of the monthly cap used`
    : ASSISTANT_NAV.label;

  return (
    <NavLink
      to={ASSISTANT_NAV.to}
      end
      onClick={onNavigate}
      aria-label={said}
      title={collapsed ? said : undefined}
      className={cn(
        // The till's assistant button as a row: a pill in the assistant's own
        // tint inside the till's gradient ring, still until hovered; selected
        // like a menu item on its own page (app.css .ai-entry). No chevron:
        // it opens a page, as the menu items do.
        "ai-entry group flex h-11 w-full items-center gap-2 rounded-full pr-3 pl-1 transition-[background] duration-[120ms] ease-in focus-visible:focus-ring",
        collapsed && "mx-auto w-11 justify-center px-0",
      )}
    >
      <span aria-hidden="true" className="aiimg size-[34px]">
        <i className="ai-lid" />
        <i className="ai-s" />
      </span>
      {!collapsed && (
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-sm leading-4 font-semibold text-ink-strong group-aria-[current=page]:text-accent-700">
            {ASSISTANT_NAV.label}
          </span>
          {nearCap && (
            <span className="truncate text-xs leading-4 text-warning-text tabular-nums">
              {percent} of monthly cap
            </span>
          )}
        </span>
      )}
    </NavLink>
  );
}

/** The top bar holds the page's own header (PageHeader portals into it). */
function TopBar({
  slotRef,
  barRef,
}: {
  slotRef: (el: HTMLDivElement | null) => void;
  barRef: (el: HTMLElement | null) => void;
}) {
  const drawerOpen = useShellNav((s) => s.drawerOpen);
  const setDrawerOpen = useShellNav((s) => s.setDrawerOpen);
  return (
    // At least as tall as a title with its description (24 + 20 + 16 padding +
    // 1 rule), so pages without a description don't make the bar jump.
    <header
      ref={barRef}
      className="flex min-h-[61px] shrink-0 items-center gap-3 max-sm:items-start border-b border-line-hair bg-surface px-4 py-2 md:px-6"
    >
      <button
        type="button"
        onClick={() => setDrawerOpen(true)}
        aria-label="Open menu"
        aria-controls="shell-nav"
        aria-expanded={drawerOpen}
        className="inline-flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-xl text-ink-secondary hover:bg-fill-hover focus-visible:focus-ring md:hidden"
      >
        <MenuIcon size={20} />
      </button>
      <div ref={slotRef} className="flex min-w-0 flex-1" />
    </header>
  );
}

/**
 * Work waiting on HQ, by route — shown as a count beside the entry. Phase 1
 * has one such queue: register closes whose difference needs a review (7.8).
 * Stock approvals and supplier orders join it in phase 2.
 */
function useNavCounts(): Record<string, { count: number; noun: string }> {
  const closes = useRegisterCloses();
  return {
    "/closes": {
      count: (closes.data ?? []).filter(needsReview).length,
      noun: "need review",
    },
  };
}

function NavRow({
  item,
  collapsed,
  onNavigate,
  pending = null,
}: {
  item: NavItem;
  collapsed: boolean;
  onNavigate: () => void;
  pending?: { count: number; noun: string } | null;
}) {
  const { to, label, icon: Icon, end } = item;
  const count = pending?.count ?? 0;
  const said = count > 0 ? `${label}, ${count} ${pending?.noun}` : label;
  return (
    <NavLink
      to={to}
      end={end}
      onClick={onNavigate}
      aria-label={count > 0 ? said : undefined}
      title={collapsed ? said : undefined}
      className={({ isActive }) =>
        cn(
          // The light sidebar of the original console, kept by decision —
          // the DS's sidebar is dark.
          "group flex h-9 shrink-0 items-center gap-3 rounded-[10px] px-3 text-sm font-medium text-ink-nav transition-control hover:bg-fill-hover hover:text-ink focus-visible:focus-ring",
          isActive &&
            "bg-accent-tint-95 text-accent-700 hover:bg-accent-tint-93 hover:text-accent-700",
        )
      }
    >
      <span className="relative shrink-0">
        <Icon size={20} />
        {collapsed && count > 0 && (
          <span
            aria-hidden="true"
            className="absolute -top-0.5 -right-0.5 size-2 rounded-full bg-accent-500 ring-2 ring-surface group-aria-[current=page]:ring-accent-tint-95"
          />
        )}
      </span>
      {!collapsed && <span className="truncate">{label}</span>}
      {!collapsed && count > 0 && (
        <span
          aria-hidden="true"
          className="ml-auto inline-flex h-5 min-w-5 flex-none items-center justify-center rounded-full bg-fill-active px-1.5 text-xs font-semibold text-ink-strong tabular-nums group-aria-[current=page]:bg-surface"
        >
          {count}
        </span>
      )}
    </NavLink>
  );
}

const MOBILE = "(max-width: 767px)";

function subscribe(onChange: () => void) {
  const mql = window.matchMedia(MOBILE);
  mql.addEventListener("change", onChange);
  return () => mql.removeEventListener("change", onChange);
}

function useIsMobile() {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(MOBILE).matches,
    () => false,
  );
}

function Sidebar() {
  const isMobile = useIsMobile();
  const collapsedPref = useShellNav((s) => s.collapsed);
  const toggle = useShellNav((s) => s.toggle);
  const drawerOpen = useShellNav((s) => s.drawerOpen);
  const setDrawerOpen = useShellNav((s) => s.setDrawerOpen);

  const counts = useNavCounts();

  const collapsed = collapsedPref && !isMobile;
  const drawer = isMobile && drawerOpen;

  const me = useMe();
  const permissions = me.data?.permissions ?? [];
  const sections = (me.isPending ? [] : NAV)
    .map((section) => ({
      ...section,
      items: section.items.filter(
        (item) =>
          item.live &&
          (item.permission === null || permissions.includes(item.permission)),
      ),
    }))
    .filter((section) => section.items.length > 0);

  const ToggleIcon = isMobile
    ? XIcon
    : collapsed
      ? PanelLeftOpenIcon
      : PanelLeftCloseIcon;
  const toggleLabel = isMobile
    ? "Close menu"
    : collapsed
      ? "Expand sidebar"
      : "Collapse sidebar";

  useEffect(() => {
    if (!drawer) return;
    const onKey = (e: KeyboardEvent) =>
      e.key === "Escape" && setDrawerOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [drawer, setDrawerOpen]);

  return (
    <>
      {drawer && (
        <div
          aria-hidden="true"
          className="fixed inset-0 z-30 bg-black/40 md:hidden"
          onClick={() => setDrawerOpen(false)}
        />
      )}
      <aside
        id="shell-nav"
        inert={isMobile && !drawer}
        className={cn(
          "flex h-svh shrink-0 flex-col border-r border-line-hair bg-surface max-md:fixed max-md:inset-y-0 max-md:left-0 max-md:z-40 max-md:w-64 max-md:shadow-xl max-md:transition-transform max-md:duration-200 md:transition-[width] md:duration-200",
          drawer ? "" : "max-md:-translate-x-full max-md:shadow-none",
          collapsed ? "md:w-16" : "md:w-60",
        )}
      >
        {/* As tall as the top bar, which grows with the page header, so the two
            rules meet in one line. */}
        <div className="flex h-(--topbar-h,60px) shrink-0 items-center justify-between gap-2 border-b border-line-hair px-3">
          {collapsed && !isMobile ? (
            // Collapsed, the brand's mark stands in for the expand button and
            // turns into it on hover or keyboard focus.
            <button
              type="button"
              onClick={toggle}
              aria-label={toggleLabel}
              title={toggleLabel}
              className="group/brand inline-flex size-10 cursor-pointer items-center justify-center rounded-[10px] text-ink-secondary hover:bg-fill-hover focus-visible:focus-ring"
            >
              <img
                src={asset("img/brand-logo.png")}
                alt=""
                width={32}
                height={32}
                className="size-8 object-contain group-hover/brand:hidden group-focus-visible/brand:hidden"
              />
              <ToggleIcon
                size={20}
                className="hidden group-hover/brand:block group-focus-visible/brand:block"
              />
            </button>
          ) : (
            <>
              {/* The brand's mark and name, as on the till's rail. The mark is
                  centred on the menu's icon column and keeps the menu's 12px
                  icon-to-label gap; the name is set like the page title
                  across the rule. The console's name stays in the tab title. */}
              <Link
                to="/"
                // The mark and name lead home, as a logo does everywhere.
                aria-label="PappaRich, home"
                onClick={() => setDrawerOpen(false)}
                className="flex min-w-0 items-center gap-3 rounded-[10px] py-1 pr-2 pl-1.5 outline-none focus-visible:focus-ring"
              >
                <img
                  src={asset("img/brand-logo.png")}
                  alt=""
                  width={32}
                  height={32}
                  className="size-8 shrink-0 object-contain"
                />
                <span className="truncate text-lg leading-6 font-semibold tracking-tight text-ink-heading">
                  PappaRich
                </span>
              </Link>
              <button
                type="button"
                onClick={isMobile ? () => setDrawerOpen(false) : toggle}
                aria-label={toggleLabel}
                title={toggleLabel}
                className="inline-flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-[10px] text-ink-secondary hover:bg-fill-hover focus-visible:focus-ring"
              >
                <ToggleIcon size={20} />
              </button>
            </>
          )}
        </div>
        <nav className="flex flex-1 flex-col gap-1 overflow-y-auto p-3">
          {sections.map((section, index) => (
            <div key={section.label} className="flex flex-col gap-1">
              {collapsed ? (
                index > 0 && <hr className="my-2 border-line-hair" />
              ) : (
                <p
                  className={cn(
                    "px-3 pb-1 text-xs font-normal tracking-wide text-ink-muted uppercase",
                    index === 0 ? "" : "pt-4",
                  )}
                >
                  {section.label}
                </p>
              )}
              {section.items.map((item) => (
                <NavRow
                  key={item.to}
                  item={item}
                  collapsed={collapsed}
                  onNavigate={() => setDrawerOpen(false)}
                  pending={counts[item.to] ?? null}
                />
              ))}
            </div>
          ))}
        </nav>
        <div className="flex shrink-0 flex-col gap-2 p-3">
          {!me.isPending && permissions.includes(ASSISTANT_NAV.permission) && (
            <AssistantEntry
              collapsed={collapsed}
              showUsage={permissions.includes("edit_menu")}
              onNavigate={() => setDrawerOpen(false)}
            />
          )}
          <AccountMenu collapsed={collapsed} />
        </div>
      </aside>
    </>
  );
}

export function clientLoader() {
  if (!useAuth.getState().signedIn) throw redirect("/login");
  return null;
}

export default function ShellLayout() {
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  const [bar, setBar] = useState<HTMLElement | null>(null);
  const [barHeight, setBarHeight] = useState(60);
  useEffect(() => {
    if (bar === null) return;
    const observer = new ResizeObserver(() => setBarHeight(bar.offsetHeight));
    observer.observe(bar);
    return () => observer.disconnect();
  }, [bar]);
  return (
    <div
      className="flex min-h-svh"
      style={{ "--topbar-h": `${barHeight}px` } as React.CSSProperties}
    >
      <Sidebar />
      <div className="flex h-svh min-w-0 flex-1 flex-col">
        <TopBar slotRef={setSlot} barRef={setBar} />
        <main className="min-w-0 flex-1 overflow-y-auto px-4 py-5 md:px-6 md:py-6">
          <HeaderSlot.Provider value={slot}>
            <Outlet />
          </HeaderSlot.Provider>
        </main>
      </div>
    </div>
  );
}
