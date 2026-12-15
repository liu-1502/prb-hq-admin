import { Combobox } from "@base-ui-components/react/combobox";
import { CheckIcon, ChevronDownIcon, SearchIcon } from "lucide-react";
import { cn } from "~/lib/cn";
import { INPUT_CLASSES } from "~/components/ui/input";
import type { SelectOption } from "~/components/ui/select";

/**
 * The filter-bar select with a search field at the top of its list, for
 * long lists (stock items). Looks as `Select` does: same trigger, same
 * popup, same rows. Typing narrows the list; arrows and Enter pick.
 * The DS has no searchable select: this composes its Select and Input.
 */
export function SearchSelect({
  value,
  onChange,
  options,
  label,
  showLabel = false,
  searchPlaceholder = "Search",
  className,
}: {
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  label: string;
  /** Print the label inside the trigger, quieter than the value ("Stock item: All"). */
  showLabel?: boolean;
  searchPlaceholder?: string;
  className?: string;
}) {
  const selected = options.find((o) => o.value === value) ?? null;
  return (
    <Combobox.Root
      items={options}
      value={selected}
      onValueChange={(next) => next !== null && onChange(next.value)}
      isItemEqualToValue={(a, b) => a?.value === b?.value}
      autoHighlight
    >
      <Combobox.Trigger
        aria-label={label}
        className={cn(
          // As SelectTrigger: the DS Input field, Size=40px.
          "group/trigger flex h-10 w-full cursor-pointer items-center justify-between gap-2 rounded-xl border border-line-input bg-surface px-3 py-2 font-sans text-sm text-ink transition-control outline-none select-none not-data-popup-open:hover:border-line-input-hover focus-visible:border-accent-500 data-popup-open:border-accent-500",
          className,
        )}
      >
        <span className="flex min-w-0 flex-1 items-center gap-1 text-left">
          {showLabel && (
            <span className="shrink-0 text-ink-secondary">{label}:</span>
          )}
          <span className="block truncate">{selected?.label ?? ""}</span>
        </span>
        <ChevronDownIcon
          size={16}
          aria-hidden="true"
          className="shrink-0 text-ink-secondary transition-transform duration-150 ease-out group-data-popup-open/trigger:rotate-180"
        />
      </Combobox.Trigger>
      <Combobox.Portal>
        <Combobox.Positioner
          side="bottom"
          sideOffset={8}
          align="start"
          className="isolate z-50"
        >
          <Combobox.Popup
            data-slot="select-content"
            className="flex max-h-[min(var(--available-height),24rem)] w-(--anchor-width) min-w-64 origin-(--transform-origin) flex-col popup transition-[opacity,transform] duration-100 outline-none data-ending-style:opacity-0 data-starting-style:scale-[0.98] data-starting-style:opacity-0"
          >
            <div className="relative shrink-0 p-1 pb-0">
              <SearchIcon
                size={16}
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 translate-y-[calc(-50%+2px)] text-ink-muted"
              />
              <Combobox.Input
                placeholder={searchPlaceholder}
                aria-label={`Search ${label.toLowerCase()}`}
                className={cn(INPUT_CLASSES, "pl-9")}
              />
            </div>
            <Combobox.Empty className="px-3 py-3 font-sans text-sm text-ink-muted empty:hidden">
              No matches.
            </Combobox.Empty>
            <Combobox.List className="min-h-0 flex-1 overflow-y-auto p-1 empty:hidden">
              {(option: SelectOption) => (
                <Combobox.Item
                  key={option.value}
                  value={option}
                  className="group/item flex h-10 cursor-pointer items-center justify-between rounded-lg px-2 font-sans text-sm text-ink transition-[background-color] duration-100 ease-in outline-none select-none data-highlighted:bg-fill-menu"
                >
                  <span className="flex-1 truncate">{option.label}</span>
                  <Combobox.ItemIndicator className="ml-2 flex shrink-0 items-center text-accent-500">
                    <CheckIcon size={16} strokeWidth={3} aria-hidden="true" />
                  </Combobox.ItemIndicator>
                </Combobox.Item>
              )}
            </Combobox.List>
          </Combobox.Popup>
        </Combobox.Positioner>
      </Combobox.Portal>
    </Combobox.Root>
  );
}
