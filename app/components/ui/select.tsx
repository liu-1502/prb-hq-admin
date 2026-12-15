import { CheckIcon, ChevronDownIcon } from "lucide-react";
import { Select as BaseSelect } from "@base-ui-components/react/select";
import { cn } from "~/lib/cn";

export function SelectRoot(
  props: React.ComponentProps<typeof BaseSelect.Root>,
) {
  return <BaseSelect.Root {...props} />;
}

export function SelectTrigger({
  className,
  children,
  ...props
}: React.ComponentProps<typeof BaseSelect.Trigger>) {
  return (
    <BaseSelect.Trigger
      data-slot="select-trigger"
      className={cn(
        // Drawn as the DS Input field (Size=40px): r12, 16/24, border_neutral,
        // border_brand while open, border_error on error, bg_neutral_50 disabled.
        "group/trigger flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl border border-line-input bg-surface px-3 font-sans text-sm text-ink transition-control outline-none select-none not-data-popup-open:hover:border-line-input-hover focus-visible:border-accent-500 aria-invalid:border-error data-disabled:cursor-not-allowed data-disabled:border-disabled-line data-disabled:bg-fill-hover data-disabled:text-ink-disabled data-popup-open:border-accent-500",
        "h-10 py-2",
        className,
      )}
      {...props}
    >
      {children}
      <BaseSelect.Icon className="shrink-0 text-ink-secondary transition-transform duration-150 ease-out group-data-disabled/trigger:text-ink-disabled group-data-popup-open/trigger:rotate-180">
        <ChevronDownIcon size={16} aria-hidden="true" />
      </BaseSelect.Icon>
    </BaseSelect.Trigger>
  );
}

export function SelectValue({
  className,
  ...props
}: React.ComponentProps<typeof BaseSelect.Value>) {
  return (
    <BaseSelect.Value
      data-slot="select-value"
      className={cn(
        "flex min-w-0 flex-1 flex-wrap items-center gap-1 text-left data-placeholder:text-ink-muted",
        className,
      )}
      {...props}
    />
  );
}

export function SelectContent({
  className,
  children,
  side = "bottom",
  sideOffset = 8,
  align = "start",
  ...props
}: React.ComponentProps<typeof BaseSelect.Popup> & {
  side?: "top" | "bottom" | "left" | "right";
  sideOffset?: number;
  align?: "start" | "center" | "end";
}) {
  return (
    <BaseSelect.Portal>
      <BaseSelect.Positioner
        side={side}
        sideOffset={sideOffset}
        align={align}
        alignItemWithTrigger={false}
        className="isolate z-50"
      >
        <BaseSelect.Popup
          data-slot="select-content"
          className={cn(
            "max-h-(--available-height) w-(--anchor-width) min-w-40 origin-(--transform-origin) overflow-y-auto popup p-1 transition-[opacity,transform] duration-100 outline-none data-ending-style:opacity-0 data-starting-style:scale-[0.98] data-starting-style:opacity-0",
            className,
          )}
          {...props}
        >
          {children}
        </BaseSelect.Popup>
      </BaseSelect.Positioner>
    </BaseSelect.Portal>
  );
}

export function SelectItem({
  className,
  children,
  ...props
}: React.ComponentProps<typeof BaseSelect.Item>) {
  return (
    <BaseSelect.Item
      data-slot="select-item"
      className={cn(
        "group/item flex h-10 cursor-pointer items-center rounded-lg px-2 font-sans text-sm text-ink transition-[background-color] duration-100 ease-in outline-none select-none data-disabled:cursor-not-allowed data-disabled:text-ink-disabled data-highlighted:bg-fill-menu data-disabled:data-highlighted:bg-transparent",
        // DS select, Select=Yes: text_dark, regular; the brand check marks it.
        "justify-between data-[selected]:text-ink",
        className,
      )}
      {...props}
    >
      <BaseSelect.ItemText className="flex-1 truncate">
        {children}
      </BaseSelect.ItemText>
      <BaseSelect.ItemIndicator className="ml-2 flex shrink-0 items-center text-accent-500">
        <CheckIcon size={16} strokeWidth={3} aria-hidden="true" />
      </BaseSelect.ItemIndicator>
    </BaseSelect.Item>
  );
}

export type SelectOption = { value: string; label: string };

/** The one-line select used by every filter bar in the console. */
export function Select({
  value,
  onChange,
  options,
  id,
  label,
  showLabel = false,
  invalid = false,
  describedBy,
  className,
}: {
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  id?: string;
  label?: string;
  /** Print the label inside the trigger, quieter than the value ("Outlet: All"). */
  showLabel?: boolean;
  invalid?: boolean;
  describedBy?: string;
  className?: string;
}) {
  const items = Object.fromEntries(options.map((o) => [o.value, o.label]));
  return (
    <SelectRoot
      value={value}
      onValueChange={(next) => next !== null && onChange(String(next))}
      items={items}
    >
      <SelectTrigger
        id={id}
        aria-label={label}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        className={cn("w-full", className)}
      >
        {showLabel && label ? (
          <span className="flex min-w-0 flex-1 items-center gap-1">
            <span className="shrink-0 text-ink-secondary">{label}:</span>
            <SelectValue className="block truncate" />
          </span>
        ) : (
          <SelectValue />
        )}
      </SelectTrigger>
      <SelectContent>
        {options.map((o) => (
          <SelectItem key={o.value} value={o.value}>
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
    </SelectRoot>
  );
}
