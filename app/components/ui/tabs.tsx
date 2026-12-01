import { createContext, useContext } from "react";
import { Tabs as BaseTabs } from "@base-ui-components/react/tabs";
import { cn } from "~/lib/cn";

type Variant = "segmented" | "underline";

const VariantContext = createContext<Variant>("segmented");

export function Tabs({
  className,
  variant = "segmented",
  ...props
}: React.ComponentProps<typeof BaseTabs.Root> & { variant?: Variant }) {
  return (
    <VariantContext.Provider value={variant}>
      <BaseTabs.Root
        data-slot="tabs"
        data-variant={variant}
        className={cn("flex flex-col gap-4", className)}
        {...props}
      />
    </VariantContext.Provider>
  );
}

export function TabsList({
  className,
  ...props
}: React.ComponentProps<typeof BaseTabs.List>) {
  const variant = useContext(VariantContext);
  return (
    <BaseTabs.List
      data-slot="tabs-list"
      data-variant={variant}
      className={cn(
        variant === "segmented"
          ? // tab_item Type=Inpage: separate pills, 8px apart (derived).
            "inline-flex w-fit flex-wrap gap-2"
          : // tab_item Type=Page; the rule under them runs the full width.
            "flex w-full gap-6 border-b border-line-control",
        className,
      )}
      {...props}
    />
  );
}

export function TabsTab({
  className,
  ...props
}: React.ComponentProps<typeof BaseTabs.Tab>) {
  const variant = useContext(VariantContext);
  return (
    <BaseTabs.Tab
      data-slot="tabs-tab"
      className={cn(
        "cursor-pointer font-sans font-semibold text-ink-muted outline-none select-none focus-visible:focus-ring data-disabled:cursor-not-allowed data-disabled:text-ink-disabled",
        variant === "segmented"
          ? // Inpage: 32 tall, pad 8/24, r40. Off: surface_neutral, border_neutral,
            // text_neutral. On: brand-light surface, border_brand, text_dark.
            "h-8 rounded-full border border-line-control bg-fill-hover px-6 text-sm leading-6 transition-[background-color,color,border-color] duration-[120ms] ease-in not-data-active:not-data-disabled:hover:text-ink data-active:border-accent-500 data-active:bg-accent-tint-95 data-active:text-ink"
          : // Page: 40 tall, 14/20 semibold; text_neutral, or text_dark with a
            // 3px border_brand underline when active.
            "relative h-10 px-0 text-sm leading-5 font-semibold transition-colors duration-[120ms] ease-in after:absolute after:inset-x-0 after:-bottom-px after:h-[3px] after:origin-left after:scale-x-0 after:bg-accent-500 after:transition-transform after:duration-150 after:ease-out not-data-disabled:hover:text-ink focus-visible:rounded-xs data-active:text-ink data-active:after:scale-x-100",
        className,
      )}
      {...props}
    />
  );
}

export function TabsPanel({
  className,
  ...props
}: React.ComponentProps<typeof BaseTabs.Panel>) {
  return (
    <BaseTabs.Panel
      data-slot="tabs-panel"
      className={cn("outline-none", className)}
      {...props}
    />
  );
}
