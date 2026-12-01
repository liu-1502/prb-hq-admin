import { useId } from "react";

import { cn } from "~/lib/cn";

/*
 * Outlet setup, built the way the till builds its own Outlet setup screen
 * (prototypes/till-v2.html, `.su-*`): a page of sections, each a heading with
 * a note and an action on its right, over one bordered block of rows — the
 * label on the left, its value or control on the right, a rule between rows.
 * The controls stay the console's own, so the page matches the rest of HQ.
 */

/** The page column, centred — the till's `.su-wrap`. */
export function SetupPage({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div className={cn("mx-auto w-full max-w-[860px]", className)} {...props} />
  );
}

/** A heading, a note under it and an action on its right — `.su-h`. */
export function SetupSection({
  title,
  note = null,
  action = null,
  children,
}: {
  title: React.ReactNode;
  note?: React.ReactNode;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="mt-7 first:mt-0">
      <div className="mb-2.5 flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
        <div className="flex min-w-0 flex-[1_1_320px] flex-col gap-0.5">
          <h2 className="text-base leading-6 font-semibold text-ink-heading">
            {title}
          </h2>
          {note !== null && (
            <p className="text-sm text-ink-muted">{note}</p>
          )}
        </div>
        {action !== null && action !== false && (
          <div className="flex flex-none items-center gap-2">{action}</div>
        )}
      </div>
      {children}
    </section>
  );
}

/** One bordered block of rows with a rule between them — `.su-rt`. */
export function SetupBlock({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      className={cn(
        "divide-y divide-line-hair rounded-2xl border border-line-hair bg-surface px-4",
        className,
      )}
      {...props}
    />
  );
}

const ROW =
  "flex min-h-14 flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-6";

function RowLabel({
  label,
  hint,
  htmlFor,
  hintId,
}: {
  label: React.ReactNode;
  hint: React.ReactNode;
  htmlFor?: string;
  hintId?: string;
}) {
  const Tag = htmlFor === undefined ? "div" : "label";
  return (
    <div className="min-w-0 sm:max-w-[44ch]">
      <Tag htmlFor={htmlFor} className="block text-sm font-medium text-ink-strong">
        {label}
      </Tag>
      {hint !== null && (
        <p id={hintId} className="mt-0.5 text-sm text-ink-muted">
          {hint}
        </p>
      )}
    </div>
  );
}

/** A row that shows a value, or holds a button — `.su-r`. */
export function SetupRow({
  label,
  hint = null,
  children,
}: {
  label: React.ReactNode;
  hint?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className={ROW}>
      <RowLabel label={label} hint={hint} />
      <div className="flex flex-none flex-wrap items-center gap-2 text-sm text-ink sm:justify-end">
        {children}
      </div>
    </div>
  );
}

type Render = (props: {
  id: string;
  describedBy: string | undefined;
  invalid: boolean;
}) => React.ReactNode;

/** A form row: label and hint on the left, the control and its error on the right. */
export function SetupField({
  label,
  hint = null,
  error = null,
  children,
}: {
  label: React.ReactNode;
  hint?: React.ReactNode;
  error?: string | null;
  children: Render;
}) {
  const id = useId();
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const describedBy =
    [hint === null ? null : hintId, error === null ? null : errorId]
      .filter(Boolean)
      .join(" ") || undefined;
  return (
    <div className={ROW}>
      <RowLabel label={label} hint={hint} htmlFor={id} hintId={hintId} />
      {/* One width for every control, so their edges line up down the page. */}
      <div className="flex w-full flex-none flex-col gap-1.5 sm:w-80">
        {children({ id, describedBy, invalid: error !== null })}
        {error !== null && (
          <p id={errorId} className="text-xs font-medium text-error-text">
            {error}
          </p>
        )}
      </div>
    </div>
  );
}

/** Connected / disconnected as a dot and words — the till's `.su-hub`. */
export function StatusDot({
  tone,
  children,
}: {
  tone: "success" | "error" | "muted";
  children: React.ReactNode;
}) {
  return (
    <span className="inline-flex items-baseline gap-2.5">
      <i
        aria-hidden="true"
        className={cn(
          "size-2 flex-none translate-y-[-1px] rounded-full",
          tone === "success" && "bg-success",
          tone === "error" && "bg-error",
          tone === "muted" && "bg-line-dashed",
        )}
      />
      {/* One block of words, so a long status wraps as a sentence. */}
      <span>{children}</span>
    </span>
  );
}

/**
 * Two or three mutually exclusive choices side by side — the till's `.pseg`,
 * as on its Routing rows. Drawn like the console's segmented tabs.
 */
export function SetupSegmented<T extends string>({
  label,
  value,
  options,
  disabled = false,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  disabled?: boolean;
  onChange: (next: T) => void;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className="inline-flex gap-2"
    >
      {options.map((option) => {
        const on = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={on}
            disabled={disabled && !on}
            onClick={() => !on && onChange(option.value)}
            className={cn(
              // The DS's tab_item Type=Inpage, as the segmented tabs.
              "h-8 cursor-pointer rounded-full border px-6 font-sans text-sm leading-6 font-semibold outline-none focus-visible:focus-ring disabled:cursor-not-allowed",
              on
                ? "cursor-default border-accent-500 bg-accent-tint-95 text-ink"
                : "border-line-control bg-fill-hover text-ink-muted hover:text-ink disabled:text-ink-disabled disabled:hover:text-ink-disabled",
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
