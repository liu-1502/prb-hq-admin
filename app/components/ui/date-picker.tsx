import { Popover } from "@base-ui-components/react/popover";
import {
  CalendarIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  XIcon,
} from "lucide-react";
import { useLayoutEffect, useRef, useState } from "react";
import { TIMEZONE } from "~/lib/format";
import { cn } from "~/lib/cn";

/*
 * 02_Whitelabel Base › Date picker menu (Type=Date) and Calendar cell.
 *   Menu: 328 wide, gap 16 between the month row and the dates; no padding,
 *   border or shadow of its own, so the popup gives it 12px (derived) and the DS popup
 *   shadow (derived: the DS draws the menu alone, not where it opens).
 *   Month row: 28px round icon buttons (bg_light, border_neutral, pad 6) at
 *   either end, the month 16/24 semibold #414651 between.
 *   Dates: 7 × 40px cells, no gap across, 4px between rows; the weekday row is
 *   the same Default cell. Monday first.
 *   Cell: r20 · Default text_neutral 14 regular · Hover bg_neutral_50 +
 *   text_dark medium · Today bg_brand-light + #414651 medium · Selected
 *   bg_brand + text_light medium · Active (in a range) surface_brand-light
 *   joined to its neighbours · Disabled bg_disable + text_disable.
 * Brand → the console's accent (bg_brand → accent-500, bg_brand-light →
 * accent-tint-90, surface_brand-light → accent-tint-96), as everywhere else.
 */

const LOCALE = "en-MY";
const WEEKDAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];
const TITLE_INK = "text-[#414651]"; // the DS's own value; it has no token

const dayKey = new Intl.DateTimeFormat("en-CA", { timeZone: TIMEZONE });
const shown = new Intl.DateTimeFormat(LOCALE, {
  dateStyle: "medium",
  timeZone: "UTC",
});
const monthTitle = new Intl.DateTimeFormat("en-GB", {
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});
const spoken = new Intl.DateTimeFormat("en-GB", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

/** "2026-12-03" → a UTC midnight Date; anything else → null. */
function parse(iso: string | undefined): Date | null {
  if (iso === undefined || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const d = new Date(`${iso}T00:00:00Z`);
  return Number.isNaN(d.getTime()) ? null : d;
}
function iso(d: Date): string {
  return d.toISOString().slice(0, 10);
}
function addDays(d: Date, n: number): Date {
  return new Date(d.getTime() + n * 86_400_000);
}
function addMonths(d: Date, n: number): Date {
  const next = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + n, 1));
  const last = new Date(
    Date.UTC(next.getUTCFullYear(), next.getUTCMonth() + 1, 0),
  ).getUTCDate();
  next.setUTCDate(Math.min(d.getUTCDate(), last));
  return next;
}
function monthStart(d: Date): Date {
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1));
}
/** Today in Malaysia time, as the tables count days. */
function today(): string {
  return dayKey.format(new Date());
}

/** An ISO day ("2026-12-13") `offset` days from today, Malaysia time. */
export function dayFromToday(offset: number): string {
  const [y, m, d] = today().split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + offset)).toISOString().slice(0, 10);
}

/**
 * A date field: shows the day as the tables do ("3 Dec 2026") and opens the
 * DS calendar under it. The value is an ISO day ("2026-12-03") or "" for none,
 * as `<input type="date">` gave, so forms and URL filters keep their shape.
 * `rangeStart`/`rangeEnd` shade the days between a From and a To pair, in
 * both fields' calendars.
 */
export function DatePicker({
  value,
  onChange,
  min,
  max,
  rangeStart,
  rangeEnd,
  placeholder = "Pick a date",
  clearable = true,
  id,
  className,
  disabled,
  "aria-label": ariaLabel,
  "aria-invalid": ariaInvalid,
  "aria-describedby": ariaDescribedBy,
}: {
  value: string;
  onChange: (value: string) => void;
  min?: string;
  max?: string;
  rangeStart?: string;
  rangeEnd?: string;
  placeholder?: string;
  /** False for a field that must keep a date. */
  clearable?: boolean;
  id?: string;
  className?: string;
  disabled?: boolean;
  "aria-label"?: string;
  "aria-invalid"?: boolean;
  "aria-describedby"?: string;
}) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement | null>(null);
  const day = useRef<HTMLButtonElement | null>(null);
  const selected = parse(value);
  const canClear = clearable && selected !== null && disabled !== true;

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <span
        data-slot="date-picker"
        className={cn("group/date relative flex w-full min-w-0", className)}
      >
        <Popover.Trigger
          ref={trigger}
          id={id}
          disabled={disabled}
          aria-label={
            ariaLabel === undefined
              ? undefined
              : `${ariaLabel}: ${selected === null ? "no date" : spoken.format(selected)}`
          }
          aria-invalid={ariaInvalid}
          aria-describedby={ariaDescribedBy}
          onKeyDown={(event) => {
            // Backspace or Delete empties it, as in a text field.
            if (
              canClear &&
              (event.key === "Backspace" || event.key === "Delete")
            ) {
              event.preventDefault();
              onChange("");
            }
          }}
          className={cn(
            // The DS Input field (Size=40px), as the select is drawn.
            "control flex w-full min-w-0 cursor-pointer items-center gap-2 border border-line-input bg-surface text-left font-sans text-ink transition-control outline-none not-data-popup-open:hover:border-line-input-hover focus-visible:border-accent-500 aria-invalid:border-error disabled:cursor-not-allowed disabled:border-disabled-line disabled:bg-fill-hover disabled:text-ink-disabled data-popup-open:border-accent-500",
          )}
        >
          <span
            className={cn(
              "min-w-0 flex-1 truncate",
              selected === null && "text-ink-muted",
            )}
          >
            {selected === null ? placeholder : shown.format(selected)}
          </span>
          <CalendarIcon
            size={16}
            aria-hidden="true"
            className={cn(
              "shrink-0 text-ink-secondary",
              canClear &&
                "group-focus-within/date:invisible group-hover/date:invisible",
            )}
          />
        </Popover.Trigger>
        {canClear && (
          <button
            type="button"
            tabIndex={-1}
            aria-label="Clear date"
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => {
              onChange("");
              trigger.current?.focus();
            }}
            className="absolute top-1/2 right-2 hidden size-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-ink-muted transition-control group-focus-within/date:flex group-hover/date:flex hover:bg-fill-active hover:text-ink"
          >
            <XIcon size={16} aria-hidden="true" />
          </button>
        )}
      </span>
      <Popover.Portal>
        <Popover.Positioner
          side="bottom"
          align="start"
          sideOffset={8}
          collisionPadding={8}
          className="isolate z-50 outline-none"
        >
          <Popover.Popup
            // Opens on the chosen day (or today), ready for the arrow keys.
            initialFocus={day}
            className="origin-(--transform-origin) rounded-xl bg-surface p-3 shadow-modal transition-[opacity,transform] duration-100 outline-none data-ending-style:opacity-0 data-starting-style:scale-[0.98] data-starting-style:opacity-0"
          >
            <Calendar
              dayRef={day}
              value={value}
              min={min}
              max={max}
              rangeStart={rangeStart}
              rangeEnd={rangeEnd}
              onPick={(next) => {
                onChange(next);
                setOpen(false);
              }}
            />
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}

function Calendar({
  value,
  min,
  max,
  rangeStart,
  rangeEnd,
  onPick,
  dayRef,
}: {
  dayRef: React.RefObject<HTMLButtonElement | null>;
  value: string;
  min?: string;
  max?: string;
  rangeStart?: string;
  rangeEnd?: string;
  onPick: (value: string) => void;
}) {
  const now = today();
  const lo = parse(min);
  const hi = parse(max);
  // Opens on the chosen day, else today, kept inside min/max.
  const start = (() => {
    let d = parse(value) ?? parse(now)!;
    if (lo !== null && d < lo) d = lo;
    if (hi !== null && d > hi) d = hi;
    return d;
  })();
  const [focus, setFocus] = useState<Date>(start);
  const grid = useRef<HTMLDivElement | null>(null);

  const month = monthStart(focus);
  // Six weeks from the Monday on or before the 1st: the menu never changes
  // height between months.
  const first = addDays(month, -((month.getUTCDay() + 6) % 7));
  const days = Array.from({ length: 42 }, (_, i) => addDays(first, i));

  const from = parse(rangeStart);
  const to = parse(rangeEnd);
  const ranged = from !== null && to !== null && from < to;

  const off = (d: Date) => (lo !== null && d < lo) || (hi !== null && d > hi);
  const prevOff = lo !== null && addDays(month, -1) < lo;
  const nextOff = hi !== null && monthStart(addMonths(month, 1)) > hi;

  // After an arrow key, focus follows the day once it is drawn (it may be in
  // another month).
  const moved = useRef(false);
  useLayoutEffect(() => {
    if (!moved.current) return;
    moved.current = false;
    grid.current?.querySelector<HTMLButtonElement>('[tabindex="0"]')?.focus();
  });
  const move = (d: Date) => {
    if (lo !== null && d < lo) d = lo;
    if (hi !== null && d > hi) d = hi;
    moved.current = true;
    setFocus(d);
  };

  const onKeyDown = (event: React.KeyboardEvent) => {
    const step: Record<string, () => Date> = {
      ArrowLeft: () => addDays(focus, -1),
      ArrowRight: () => addDays(focus, 1),
      ArrowUp: () => addDays(focus, -7),
      ArrowDown: () => addDays(focus, 7),
      Home: () => addDays(focus, -((focus.getUTCDay() + 6) % 7)),
      End: () => addDays(focus, 6 - ((focus.getUTCDay() + 6) % 7)),
      PageUp: () => addMonths(focus, event.shiftKey ? -12 : -1),
      PageDown: () => addMonths(focus, event.shiftKey ? 12 : 1),
    };
    const next = step[event.key];
    if (next === undefined) return;
    event.preventDefault();
    move(next());
  };

  return (
    <div className="flex w-[328px] flex-col gap-4">
      <div className="flex h-7 items-center justify-between">
        <MonthButton
          label="Previous month"
          disabled={prevOff}
          onClick={() => setFocus(addMonths(focus, -1))}
        >
          <ChevronLeftIcon size={16} aria-hidden="true" />
        </MonthButton>
        <h2
          aria-live="polite"
          className={cn("text-base leading-6 font-semibold", TITLE_INK)}
        >
          {monthTitle.format(month)}
        </h2>
        <MonthButton
          label="Next month"
          disabled={nextOff}
          onClick={() => setFocus(addMonths(focus, 1))}
        >
          <ChevronRightIcon size={16} aria-hidden="true" />
        </MonthButton>
      </div>
      <div
        ref={grid}
        role="grid"
        aria-label={monthTitle.format(month)}
        onKeyDown={onKeyDown}
        className="mx-auto flex w-[280px] flex-col gap-1"
      >
        <div role="row" className="grid grid-cols-7">
          {WEEKDAYS.map((w) => (
            <span
              key={w}
              role="columnheader"
              className="flex size-10 items-center justify-center font-sans text-sm text-ink-muted"
            >
              {w}
            </span>
          ))}
        </div>
        {[0, 1, 2, 3, 4, 5].map((week) => (
          <div key={week} role="row" className="grid grid-cols-7">
            {days.slice(week * 7, week * 7 + 7).map((d, col) => {
              const key = iso(d);
              const isSelected = key === value;
              const isEnd = ranged && (key === rangeStart || key === rangeEnd);
              const inside = ranged && d > from! && d < to!;
              const isToday = key === now;
              const disabled = off(d);
              return (
                <div
                  // By place, not by day: the buttons stay put between
                  // months, so the one with focus keeps it.
                  key={col}
                  role="gridcell"
                  aria-selected={isSelected || undefined}
                  className={cn(
                    "relative flex size-10 items-center justify-center",
                    // The band joining a range: half a cell out of each end,
                    // rounded where a week starts or ends.
                    inside && "bg-accent-tint-96",
                    inside && col === 0 && "rounded-l-full",
                    inside && col === 6 && "rounded-r-full",
                    isEnd &&
                      key === rangeStart &&
                      col < 6 &&
                      "bg-[linear-gradient(to_right,transparent_50%,var(--accent-tint-96)_50%)]",
                    isEnd &&
                      key === rangeEnd &&
                      col > 0 &&
                      "bg-[linear-gradient(to_left,transparent_50%,var(--accent-tint-96)_50%)]",
                  )}
                >
                  <button
                    type="button"
                    data-day={key}
                    ref={key === iso(focus) ? dayRef : undefined}
                    tabIndex={key === iso(focus) ? 0 : -1}
                    disabled={disabled}
                    aria-label={`${spoken.format(d)}${isToday ? ", today" : ""}`}
                    aria-current={isToday ? "date" : undefined}
                    onClick={() => onPick(key)}
                    className={cn(
                      "size-10 cursor-pointer rounded-full font-sans text-sm transition-[background-color,color] duration-100 ease-in outline-none focus-visible:focus-ring",
                      disabled
                        ? "cursor-not-allowed bg-disabled-bg text-ink-disabled"
                        : isSelected || isEnd
                          ? "bg-accent-500 font-medium text-on-accent"
                          : inside
                            ? "font-medium text-ink hover:bg-fill-hover"
                            : isToday
                              ? cn("bg-accent-tint-90 font-medium", TITLE_INK)
                              : "text-ink-muted hover:bg-fill-hover hover:font-medium hover:text-ink",
                    )}
                  >
                    {d.getUTCDate()}
                  </button>
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}

function MonthButton({
  label,
  disabled,
  onClick,
  children,
}: {
  label: string;
  disabled: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="flex size-7 cursor-pointer items-center justify-center rounded-full border border-line-control bg-surface text-ink transition-control outline-none hover:bg-fill-hover focus-visible:focus-ring disabled:cursor-not-allowed disabled:text-ink-disabled disabled:hover:bg-surface"
    >
      {children}
    </button>
  );
}
