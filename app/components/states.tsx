import {
  InboxIcon,
  TriangleAlertIcon,
} from "lucide-react";
import { ChevronRightIcon } from "lucide-react";
import { createPortal } from "react-dom";
import { Link } from "react-router";
import { Button } from "~/components/ui/button";
import { useHeaderSlot } from "~/lib/header-slot";

export function PageHeader({
  title,
  description = null,
  actions = null,
  parent = null,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  /**
   * The page this one sits under. It leads the title on the same line —
   * "Outlets › PRB Pilot 123" — instead of a breadcrumb row above that would
   * repeat the title.
   */
  parent?: { to: string; label: string } | null;
}) {
  const slot = useHeaderSlot();
  const heading = (
    <h1 className="truncate text-lg leading-6 font-semibold tracking-tight text-ink-heading">
      {title}
    </h1>
  );
  const header = (
    <div
      className={
        slot === null
          ? "mb-6 flex items-center justify-between gap-4"
          : "flex min-w-0 flex-1 items-center justify-between gap-4 max-sm:flex-wrap max-sm:gap-y-2"
      }
    >
      {/* On a phone the title keeps its natural width and the actions wrap
          under it when both don't fit, rather than the title being cut. */}
      <div className="min-w-0 flex-1 max-sm:flex max-sm:min-h-10 max-sm:max-w-full max-sm:flex-none max-sm:flex-col max-sm:justify-center">
        {parent === null ? (
          heading
        ) : (
          <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1.5">
            <Link
              to={parent.to}
              // Regular weight: grey at the title's weight read as disabled.
              className="shrink-0 rounded-md text-lg leading-6 font-normal tracking-tight text-ink-muted transition-control outline-none hover:text-ink hover:underline focus-visible:focus-ring"
            >
              {parent.label}
            </Link>
            <ChevronRightIcon
              aria-hidden="true"
              size={18}
              className="shrink-0 text-ink-muted"
            />
            {heading}
          </nav>
        )}
        {description !== null && (
          // One line always, so the bar keeps one height on every page; the
          // whole sentence is there on hover if the window is too narrow.
          <p
            className="truncate text-sm leading-5 text-ink-secondary"
            title={typeof description === "string" ? description : undefined}
          >
            {description}
          </p>
        )}
      </div>
      {/* Actions always sit at the right end of the bar. */}
      {actions !== null && (
        // On a phone a row of buttons wider than the bar wraps, right-aligned,
        // instead of spilling past the edge.
        <div className="ml-auto flex shrink-0 items-center gap-2 max-sm:max-w-full max-sm:flex-wrap max-sm:justify-end max-sm:[&>*]:flex-wrap max-sm:[&>*]:justify-end">
          {actions}
        </div>
      )}
    </div>
  );
  // Inside the shell the header sits in the top bar, so its actions stay in
  // view however far the page scrolls.
  return slot === null ? header : createPortal(header, slot);
}

export function ErrorState({
  title,
  onRetry = null,
}: {
  title: React.ReactNode;
  onRetry?: (() => void) | null;
}) {
  return (
    <div
      role="alert"
      className="flex flex-wrap items-center gap-3 rounded-2xl border border-error-line bg-error-bg-soft px-4 py-3 text-sm text-error-text"
    >
      <TriangleAlertIcon size={18} aria-hidden="true" />
      <span className="flex-1">{title}</span>
      {onRetry !== null && (
        <Button variant="plain" size="compact" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
}

export function LoadingRows({
  label,
  rows = 5,
}: {
  label: string;
  rows?: number;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className="flex flex-col gap-2"
    >
      <span className="sr-only">{label}</span>
      {Array.from({ length: rows }, (_, i) => (
        <div
          key={i}
          aria-hidden="true"
          className="h-10 animate-pulse rounded-xl bg-fill-hover"
        />
      ))}
    </div>
  );
}

export function EmptyState({
  title,
  description = null,
  action = null,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-line-dashed px-6 py-12 text-center">
      <InboxIcon size={28} className="text-ink-muted" aria-hidden="true" />
      <p className="font-medium text-ink-strong">{title}</p>
      {description !== null && (
        <p className="max-w-sm text-sm text-ink-secondary">{description}</p>
      )}
      {action}
    </div>
  );
}
