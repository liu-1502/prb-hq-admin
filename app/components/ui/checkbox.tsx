import { CheckIcon } from "lucide-react";
import { Checkbox as BaseCheckbox } from "@base-ui-components/react/checkbox";
import { cn } from "~/lib/cn";

export function Checkbox({
  className,
  size = "default",
  ...props
}: React.ComponentProps<typeof BaseCheckbox.Root> & {
  size?: "default" | "sm";
}) {
  const tick = 12;
  return (
    <BaseCheckbox.Root
      data-slot="checkbox"
      data-size={size}
      className={cn(
        // 02_Whitelabel Base › checkbox, Size=16px: r4, 1px border_neutral, hover
        // border_brand, checked bg_brand with no border, disabled bg_disable.
        "peer flex size-4 shrink-0 cursor-pointer items-center justify-center rounded-[4px] border border-line-control bg-surface transition-control outline-none hover:border-accent-500 focus-visible:focus-ring data-checked:border-transparent data-checked:bg-accent-500 data-disabled:cursor-not-allowed data-disabled:border-disabled-line data-disabled:bg-disabled-bg data-indeterminate:border-transparent data-indeterminate:bg-accent-500",
        className,
      )}
      {...props}
    >
      <BaseCheckbox.Indicator
        data-slot="checkbox-indicator"
        className="group/indicator flex items-center justify-center text-on-accent data-disabled:text-ink-muted"
      >
        <CheckIcon
          size={tick}
          strokeWidth={3.5}
          aria-hidden="true"
          className="group-data-indeterminate/indicator:hidden"
        />
        <span
          data-slot="checkbox-dash"
          className={cn(
            "hidden rounded-full bg-current group-data-indeterminate/indicator:block",
            "h-0.5 w-2",
          )}
        />
      </BaseCheckbox.Indicator>
    </BaseCheckbox.Root>
  );
}
