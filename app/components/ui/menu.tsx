import { Menu as BaseMenu } from "@base-ui-components/react/menu";
import { cn } from "~/lib/cn";

export function Menu(props: React.ComponentProps<typeof BaseMenu.Root>) {
  return <BaseMenu.Root {...props} />;
}

export function MenuTrigger(
  props: React.ComponentProps<typeof BaseMenu.Trigger>,
) {
  return <BaseMenu.Trigger data-slot="menu-trigger" {...props} />;
}

export function MenuContent({
  className,
  side = "bottom",
  sideOffset = 8,
  align = "start",
  ...props
}: React.ComponentProps<typeof BaseMenu.Popup> & {
  side?: "top" | "bottom" | "left" | "right";
  sideOffset?: number;
  align?: "start" | "center" | "end";
}) {
  return (
    <BaseMenu.Portal>
      <BaseMenu.Positioner
        side={side}
        sideOffset={sideOffset}
        align={align}
        className="isolate z-50 outline-none"
      >
        <BaseMenu.Popup
          data-slot="menu-content"
          className={cn(
            "w-[220px] max-w-(--available-width) origin-(--transform-origin) popup p-1 transition-[opacity,transform] duration-100 outline-none data-ending-style:opacity-0 data-starting-style:scale-[0.98] data-starting-style:opacity-0",
            className,
          )}
          {...props}
        />
      </BaseMenu.Positioner>
    </BaseMenu.Portal>
  );
}

export function MenuItem({
  className,
  variant = "default",
  ...props
}: React.ComponentProps<typeof BaseMenu.Item> & {
  variant?: "default" | "danger";
}) {
  return (
    <BaseMenu.Item
      data-slot="menu-item"
      data-variant={variant}
      className={cn(
        "flex h-10 cursor-pointer items-center gap-3 rounded-lg px-2 font-sans text-sm text-ink transition-[background-color] duration-100 ease-in outline-none select-none data-disabled:cursor-not-allowed data-disabled:text-ink-disabled data-highlighted:bg-fill-menu data-[variant=danger]:text-error-text data-[variant=danger]:data-highlighted:bg-error-bg-soft [&>svg]:size-4 [&>svg]:shrink-0",
        className,
      )}
      {...props}
    />
  );
}

export function MenuSeparator({
  className,
  ...props
}: React.ComponentProps<typeof BaseMenu.Separator>) {
  return (
    <BaseMenu.Separator
      data-slot="menu-separator"
      className={cn("mx-2 my-1 h-px bg-line-hair", className)}
      {...props}
    />
  );
}
