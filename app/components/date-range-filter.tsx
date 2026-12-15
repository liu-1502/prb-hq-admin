import { Popover } from "@base-ui-components/react/popover";
import { CheckIcon, ChevronDownIcon } from "lucide-react";
import { DatePicker } from "~/components/ui/date-picker";
import { formatDate } from "~/lib/format";
import { cn } from "~/lib/cn";

/** "10–13 Dec 2026", "28 Nov – 3 Dec 2026", or both days whole across years. */
function spanLabel(from: string, to: string) {
  if (from === to) return formatDate(from);
  const [d1, m1, y1] = formatDate(from).split(" ");
  const whole = formatDate(to);
  const [, m2, y2] = whole.split(" ");
  if (y1 !== y2) return `${formatDate(from)} – ${whole}`;
  if (m1 !== m2) return `${d1} ${m1} – ${whole}`;
  return `${d1}–${whole}`;
}

export type DateRangeOption = { value: string; label: string };

/** "All" in the Date dropdown: no dates set. */
export const ALL_DATES = "all";

/** The quick ranges every list offers, as on Stock history. */
const PRESETS = [
  { value: "today", label: "Today", from: 0, to: 0 },
  { value: "yesterday", label: "Yesterday", from: -1, to: -1 },
  { value: "7d", label: "Last 7 days", from: -6, to: 0 },
] as const;

function addDays(day: string, offset: number) {
  return new Date(Date.parse(`${day}T00:00:00Z`) + offset * 864e5)
    .toISOString()
    .slice(0, 10);
}

/** A quick range's days, counted back from `today` (the list's own day). */
export function presetRange(value: string, today: string) {
  const p = PRESETS.find((x) => x.value === value);
  return p === undefined
    ? { from: "", to: "" }
    : { from: addDays(today, p.from), to: addDays(today, p.to) };
}

/** The options for the dropdown; `all` adds All at the top. */
export function dateOptions(all: boolean): DateRangeOption[] {
  return [
    ...(all ? [{ value: ALL_DATES, label: "All" }] : []),
    ...PRESETS.map(({ value, label }) => ({ value, label })),
  ];
}

/** Which option the days match: All, a quick range, or "" (set by hand). */
export function dateChoiceOf(from: string, to: string, today: string) {
  if (from === "" && to === "") return ALL_DATES;
  const p = PRESETS.find(
    (x) => addDays(today, x.from) === from && addDays(today, x.to) === to,
  );
  return p?.value ?? "";
}

/**
 * The filter bar's Date dropdown: quick ranges on top, then a rule, then the
 * From and To fields, all in one popup. The trigger reads as the console's
 * select ("Date: Today"); a range typed by hand names its days.
 * Not in the DS: composed from its Select (trigger, rows) and Date picker.
 */
export function DateRangeFilter({
  choice,
  options,
  onPick,
  from,
  to,
  onFrom,
  onTo,
  required = false,
  max,
  className,
}: {
  /** The option the range matches, or "" when the days were set by hand. */
  choice: string;
  options: DateRangeOption[];
  onPick: (value: string) => void;
  from: string;
  to: string;
  onFrom: (day: string) => void;
  onTo: (day: string) => void;
  /** Both days always set (a list that must have a range): no clearing. */
  required?: boolean;
  /** The last day that can be picked, e.g. today. */
  max?: string;
  className?: string;
}) {
  const picked = options.find((o) => o.value === choice);
  const shown =
    picked?.label ??
    (from !== "" && to !== ""
      ? spanLabel(from, to)
      : from !== ""
        ? `From ${formatDate(from)}`
        : `Until ${formatDate(to)}`);

  return (
    <Popover.Root>
      <Popover.Trigger
        aria-label="Date"
        title={picked === undefined ? shown : undefined}
        className={cn(
          // As SelectTrigger: the DS Input field, Size=40px.
          "group/trigger flex h-10 w-full cursor-pointer items-center justify-between gap-2 rounded-xl border border-line-input bg-surface px-3 py-2 font-sans text-sm text-ink transition-control outline-none select-none not-data-popup-open:hover:border-line-input-hover focus-visible:border-accent-500 data-popup-open:border-accent-500",
          className,
        )}
      >
        <span className="flex min-w-0 flex-1 items-center gap-1 text-left">
          <span className="shrink-0 text-ink-secondary">Date:</span>
          <span className="block truncate">{shown}</span>
        </span>
        <ChevronDownIcon
          size={16}
          aria-hidden="true"
          className="shrink-0 text-ink-secondary transition-transform duration-150 ease-out group-data-popup-open/trigger:rotate-180"
        />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner
          side="bottom"
          align="start"
          sideOffset={8}
          collisionPadding={8}
          className="isolate z-50 outline-none"
        >
          <Popover.Popup className="w-80 origin-(--transform-origin) popup p-1 transition-[opacity,transform] duration-100 outline-none data-ending-style:opacity-0 data-starting-style:scale-[0.98] data-starting-style:opacity-0">
            <div role="group" aria-label="Quick ranges">
              {options.map((o) => (
                <Popover.Close
                  key={o.value}
                  aria-pressed={o.value === choice}
                  onClick={() => onPick(o.value)}
                  className="flex h-10 w-full cursor-pointer items-center justify-between rounded-lg px-2 text-left font-sans text-sm text-ink transition-[background-color] duration-100 ease-in outline-none select-none hover:bg-fill-menu focus-visible:bg-fill-menu"
                >
                  <span className="flex-1 truncate">{o.label}</span>
                  {o.value === choice && (
                    <CheckIcon
                      size={16}
                      strokeWidth={3}
                      aria-hidden="true"
                      className="ml-2 shrink-0 text-accent-500"
                    />
                  )}
                </Popover.Close>
              ))}
            </div>
            <div role="separator" className="-mx-1 my-1 h-px bg-line-hair" />
            <div className="grid grid-cols-2 gap-2 p-2">
              <label className="flex min-w-0 flex-col gap-1 font-sans text-xs text-ink-secondary">
                From
                <DatePicker
                  placeholder="Any date"
                  aria-label="From"
                  clearable={!required}
                  value={from}
                  rangeStart={from}
                  rangeEnd={to}
                  max={to || max}
                  onChange={onFrom}
                />
              </label>
              <label className="flex min-w-0 flex-col gap-1 font-sans text-xs text-ink-secondary">
                To
                <DatePicker
                  placeholder="Any date"
                  aria-label="To"
                  clearable={!required}
                  value={to}
                  rangeStart={from}
                  rangeEnd={to}
                  min={from || undefined}
                  max={max}
                  onChange={onTo}
                />
              </label>
            </div>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}
