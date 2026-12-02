import { AiSparkle } from "~/components/ai-sparkle";
import { asset } from "~/lib/asset";
import { useEffect, useState, useSyncExternalStore } from "react";
import { HeaderSlot } from "~/lib/header-slot";
import {
  Link,
  NavLink,
  Outlet,
  redirect,
  useNavigate,
  useSearchParams,
} from "react-router";
import {
  CheckIcon,
  ChevronRightIcon,
  KeyRoundIcon,
  LogOutIcon,
  MenuIcon,
  PanelLeftCloseIcon,
  PanelLeftOpenIcon,
  XIcon,
} from "lucide-react";
import { buttonClasses } from "~/components/ui/button";
import { Tooltip } from "~/components/ui/tooltip";

import { cn } from "~/lib/cn";
import { useShellNav } from "~/lib/shell-store";
import { useAuth } from "~/lib/auth-store";
import { needsReview } from "~/lib/closes";
import { useMe, useRegisterCloses } from "~/mock/queries";
import { ASSISTANT_NAV, NAV, type NavItem } from "./nav";
import { useAssistantUsage } from "~/lib/assistant-usage";
import { useAssistantPanel } from "~/lib/assistant-panel";
import { AssistantPanelBody } from "~/components/assistant-panel";
import { formatPercent } from "~/lib/format";
import { Avatar, AvatarFallback, initials } from "~/components/avatar";
import {
  Menu,
  MenuContent,
  MenuItem,
  MenuSeparator,
  MenuTrigger,
} from "~/components/ui/menu";
import { ChangePasswordDialog } from "./change-password";

/** The account, at the foot of the sidebar; its menu opens to the right. */
function AccountMenu({ collapsed }: { collapsed: boolean }) {
  const me = useMe();
  const navigate = useNavigate();
  const signOut = useAuth((s) => s.signOut);
  const [changing, setChanging] = useState(false);
  const name = me.data?.fullName ?? "";
  const spend = useAssistantUsage((u) => u.spend);
  const cap = useAssistantUsage((u) => u.cap);
  const demoUsage = useAssistantUsage((u) => u.demo);
  const used = cap > 0 ? spend / cap : 0;
  const level = used >= 1 ? "cap" : used >= 0.8 ? "warn" : "ok";

  return (
    <>
      <Menu>
        <MenuTrigger
          aria-label="Account"
          title={collapsed ? name : undefined}
          className={cn(
            // 44 tall, no ring of its own: the rule over the sidebar's foot
            // sets it apart. Rounded as the nav rows are, on hover.
            "group flex h-11 w-full cursor-pointer items-center gap-2 rounded-[10px] bg-surface pr-3 pl-[5px] text-left whitespace-nowrap transition-[background-color] duration-[120ms] ease-in hover:bg-accent-tint-96 focus-visible:focus-ring data-popup-open:bg-accent-tint-96",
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
          {/* DEMO ONLY, not for the build: puts this month's assistant spend
              at a level so the panel's warning band and its locked state can
              be shown. Same as `?usage=` on the URL. */}
          <MenuSeparator />
          <div className="px-2 pt-1 pb-1 text-xs leading-4 font-medium text-ink-muted">
            Demo · Assistant spend
          </div>
          {(
            [
              ["ok", "Normal"],
              ["warn", "Near the cap · 84%"],
              ["cap", "Cap reached · 100%"],
            ] as const
          ).map(([value, label]) => (
            <MenuItem key={value} onClick={() => demoUsage(value)}>
              <CheckIcon className={level === value ? undefined : "invisible"} />
              {label}
            </MenuItem>
          ))}
        </MenuContent>
      </Menu>
      {changing && <ChangePasswordDialog onClose={() => setChanging(false)} />}
    </>
  );
}

/** From this share of HQ's monthly cap the launcher shows a warning dot. */
const CAP_WARN_AT = 0.8;

const isMac = () =>
  typeof navigator !== "undefined" &&
  /Mac|iPhone|iPad/.test(navigator.platform);

/**
 * "Ask assistant", at the foot of the sidebar over the account: always in
 * view, in the same place on every page. A pill ringed in the AI gradient
 * (brand green to the gold of the assistant's star) with a sparkle in the
 * same gradient, set apart from the plain nav rows. It opens the Assistant panel over the page
 * you are on (⌘J / Ctrl+J too). From 80% of HQ's monthly cap (T-088) a
 * warning dot sits on the sparkle. Collapsed, a circle with the sparkle.
 */
function AssistantLauncher({
  collapsed,
  showUsage,
  onOpen,
}: {
  collapsed: boolean;
  showUsage: boolean;
  onOpen: () => void;
}) {
  const open = useAssistantPanel((s) => s.open);
  const spend = useAssistantUsage((u) => u.spend);
  const cap = useAssistantUsage((u) => u.cap);
  const used = cap > 0 ? Math.min(1, spend / cap) : 0;
  const nearCap = showUsage && used >= CAP_WARN_AT;
  const shortcut = isMac() ? "⌘J" : "Ctrl+J";
  const said = nearCap
    ? `Ask assistant, ${formatPercent(used, { maximumFractionDigits: 0 })} of the monthly cap used`
    : "Ask assistant";

  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={said}
      aria-expanded={open}
      aria-controls="assistant-panel"
      aria-keyshortcuts="Meta+J Control+J"
      title={collapsed ? `${said} (${shortcut})` : undefined}
      className={cn(
        "ai-launch group flex h-10 w-full cursor-pointer items-center gap-2 rounded-full pr-2 pl-3 text-left transition-control focus-visible:focus-ring",
        collapsed && "mx-auto w-10 justify-center px-0",
      )}
    >
      <span aria-hidden="true" className="relative flex-none">
        <AiSparkle />
        {nearCap && (
          <span className="absolute -top-1 -right-1 size-2.5 rounded-full bg-warning ring-2 ring-surface" />
        )}
      </span>
      {!collapsed && (
        <>
          <span className="min-w-0 flex-1 truncate text-sm font-medium text-ink">
            Ask assistant
          </span>
          <kbd className="flex-none rounded-md border border-line-control bg-surface px-1.5 font-sans text-xs leading-5 text-ink-muted">
            {shortcut}
          </kbd>
        </>
      )}
    </button>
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
  const showAssistant = useAssistantPanel((s) => s.show);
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
        {/* "Ask assistant" sits at the foot of the menu, just over the rule
            that sets the account apart: in the same place on every page,
            as a chat launcher is, and out of the way of the page list. */}
        {!me.isPending && permissions.includes(ASSISTANT_NAV.permission) && (
          <div className="shrink-0 px-3 pb-3">
            <AssistantLauncher
              collapsed={collapsed}
              showUsage={permissions.includes("edit_menu")}
              onOpen={() => {
                setDrawerOpen(false);
                showAssistant();
              }}
            />
          </div>
        )}
        <div className="flex shrink-0 flex-col gap-2 border-t border-line-hair p-3">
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

/**
 * The Assistant is a chat card floating over the right of the page rather
 * than narrowing it: docked, a 360px panel pushed Register closes and Stock
 * into cards even at 1440px. Its proposal card already shows the current and
 * new value (T-073), so the table need not stay in view. Not modal: the page
 * behind still scrolls and clicks, and only ×, Esc or ⌘J close it, so a
 * half-typed command survives a click on the page. Full screen on a phone.
 *
 * Sized as a chat widget is, not the screen: it sits bottom right, 640px
 * tall at most, and stops 12px under the top bar so the page title stays in
 * view. Its top fades from the brand tint into white, behind a header with
 * this month's spend against the cap under the name, an Activity button to
 * the log (its own page, /assistant/activity) and Close. The chat is kept for the session
 * (lib/assistant-chat.ts), so closing the card does not drop it.
 */
const PANEL_ICON_BUTTON =
  "inline-flex size-9 cursor-pointer items-center justify-center rounded-[10px] text-ink-secondary transition-control hover:bg-fill-hover hover:text-ink focus-visible:focus-ring";
/** Stroked, as the row actions in a table are (plain, compact, 32px). */
const PANEL_TEXT_BUTTON = buttonClasses(
  "plain",
  "compact",
  "px-2.5 hover:bg-accent-tint-97 active:bg-accent-tint-95",
);

function AssistantPanel() {
  const open = useAssistantPanel((s) => s.open);
  const close = useAssistantPanel((s) => s.close);
  const me = useMe();
  // Spend against the cap (T-088) for those who command it; the scope for
  // anyone else.
  const canCommand = me.data?.permissions.includes("edit_menu") ?? false;
  const canSeeLog = me.data?.permissions.includes("view_audit") ?? false;
  if (!open) return null;
  return (
    <aside
      id="assistant-panel"
      aria-label="Assistant"
      className="fixed right-3 bottom-3 z-40 flex h-[min(640px,calc(100svh_-_var(--topbar-h,61px)_-_24px))] w-[380px] flex-col overflow-hidden rounded-2xl border border-line-hair bg-[linear-gradient(to_bottom,var(--accent-tint-95),var(--surface)_280px)] shadow-modal max-md:inset-0 max-md:z-50 max-md:h-auto max-md:w-full max-md:rounded-none max-md:border-0 max-md:shadow-none"
      onKeyDown={(event) => event.key === "Escape" && close()}
    >
      <div className="flex shrink-0 items-center gap-2 px-4 pt-4 pb-3">
        {/* The same sparkle as "Ask assistant" in the sidebar, at the same
            size: the panel reads as what that button opened. The robot
            greets you below. */}
        <AiSparkle />
        <div className="flex min-w-0 flex-1 flex-col">
          <h2 className="text-base leading-6 font-semibold text-ink-heading">
            Assistant
          </h2>
          {/* The meter below speaks for those who command it; the rest get
              a line on what the assistant is for. */}
          {!canCommand && (
            <p className="truncate text-sm leading-5 text-ink-secondary">
              Changes prices and recipes
            </p>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-1">
          {canSeeLog && (
            // The log of what was typed here and at the outlets is a page.
            // Named, not an icon: a clock says "history" to few, and this is
            // the one way to the log. Text alone, so the spend under the name
            // keeps its full width.
            <Link
              to="/assistant/activity?outlet=hq"
              onClick={close}
              className={PANEL_TEXT_BUTTON}
            >
              Activity
            </Link>
          )}
          <Tooltip content="Close" side="bottom">
            <button
              type="button"
              onClick={close}
              aria-label="Close the assistant"
              className={PANEL_ICON_BUTTON}
            >
              <XIcon size={20} aria-hidden="true" />
            </button>
          </Tooltip>
        </div>
      </div>
      <AssistantPanelBody />
    </aside>
  );
}

export default function ShellLayout() {
  const toggleAssistant = useAssistantPanel((s) => s.toggle);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "j") {
        event.preventDefault();
        toggleAssistant();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [toggleAssistant]);
  // DEMO ONLY, not for the build: `?usage=warn` (84% of the cap), `cap`
  // (100%) or `ok` on any page sets this month's assistant spend, to show the
  // panel's warning band and its locked state. Nothing reports spend yet.
  const usageDemo = useSearchParams()[0].get("usage");
  const demoUsage = useAssistantUsage((u) => u.demo);
  useEffect(() => {
    if (usageDemo === "warn" || usageDemo === "cap" || usageDemo === "ok")
      demoUsage(usageDemo);
  }, [usageDemo, demoUsage]);
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  const [bar, setBar] = useState<HTMLElement | null>(null);
  const [barHeight, setBarHeight] = useState(60);
  useEffect(() => {
    if (bar === null) return;
    const observer = new ResizeObserver(() => setBarHeight(bar.offsetHeight));
    // The border box: the bar's rule is part of the height the rows match.
    observer.observe(bar, { box: "border-box" });
    setBarHeight(bar.offsetHeight);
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
      <AssistantPanel />
    </div>
  );
}
