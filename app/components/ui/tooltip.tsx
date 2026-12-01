import { Tooltip as BaseTooltip } from "@base-ui-components/react/tooltip";
import { cn } from "~/lib/cn";

/**
 * 02_Whitelabel Base › Tooltip (1624:27681), Style=Dark: #262626, radius 8,
 * padding 8, white 14px regular text, a 10×6 arrow, the DS's 0 0 8 shadow.
 * Wraps one element that already has an accessible name (aria-label); the
 * tooltip repeats that name for sighted mouse users.
 */
export function TooltipProvider({ children }: { children: React.ReactNode }) {
  return <BaseTooltip.Provider delay={300}>{children}</BaseTooltip.Provider>;
}

export function Tooltip({
  content,
  side = "top",
  children,
}: {
  content: React.ReactNode;
  side?: "top" | "bottom" | "left" | "right";
  children: React.ReactElement<Record<string, unknown>>;
}) {
  return (
    <BaseTooltip.Root>
      <BaseTooltip.Trigger render={children} />
      <BaseTooltip.Portal>
        <BaseTooltip.Positioner side={side} sideOffset={8} className="z-50">
          <BaseTooltip.Popup
            className={cn(
              "rounded-lg bg-ink p-2 text-sm leading-6 font-normal whitespace-nowrap text-on-accent shadow-modal",
              "origin-(--transform-origin) transition-[opacity,scale] duration-100 ease-out data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0",
            )}
          >
            {content}
            <BaseTooltip.Arrow className="data-[side=bottom]:-top-1.5 data-[side=left]:-right-2.5 data-[side=left]:rotate-90 data-[side=right]:-left-2.5 data-[side=right]:-rotate-90 data-[side=top]:-bottom-1.5 data-[side=top]:rotate-180">
              <svg width="10" height="6" viewBox="0 0 10 6" aria-hidden="true">
                <path d="M4.2.9a1 1 0 0 1 1.6 0L10 6H0z" className="fill-ink" />
              </svg>
            </BaseTooltip.Arrow>
          </BaseTooltip.Popup>
        </BaseTooltip.Positioner>
      </BaseTooltip.Portal>
    </BaseTooltip.Root>
  );
}
