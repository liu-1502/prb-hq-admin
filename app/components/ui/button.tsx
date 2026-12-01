import { useRender } from "@base-ui-components/react/use-render";
import { Button as BaseButton } from "@base-ui-components/react/button";
import { cn } from "~/lib/cn";

export type ButtonVariant =
  | "primary"
  | "secondary"
  | "outline"
  | "ghost"
  | "plain"
  | "destructive";
export type ButtonSize = "default" | "compact";

/*
 * The button keeps the original console's look — borders, the raised bevel —
 * on the DS colours, with 14px text, by decision. Only its radius follows the
 * DS: 12px, the same as the input fields.
 */
const base =
  "group/button inline-flex shrink-0 cursor-pointer items-center justify-center border font-sans font-medium whitespace-nowrap transition-control outline-none select-none focus-visible:focus-ring data-disabled:cursor-not-allowed [&_svg]:pointer-events-none [&_svg]:shrink-0";

const variants: Record<ButtonVariant, string> = {
  primary:
    "border-accent-600 bg-accent-500 text-on-accent hover:border-accent-active hover:bg-accent-hover active:border-accent-600 active:bg-accent-active data-disabled:border-accent-disabled data-disabled:bg-accent-disabled data-disabled:text-accent-disabled-ink",
  secondary:
    "border-line-control bg-secondary-fill text-ink-strong hover:bg-fill-active active:bg-fill-active data-disabled:border-disabled-line data-disabled:bg-disabled-bg data-disabled:text-ink-disabled data-popup-open:bg-fill-active",
  outline:
    "border-line-control bg-surface text-accent-700 hover:border-accent-line-hover hover:bg-accent-tint-97 active:border-accent-line-active active:bg-accent-tint-93 active:text-accent-800 data-disabled:border-disabled-fill data-disabled:bg-surface data-disabled:text-ink-disabled",
  ghost:
    "border-transparent bg-transparent text-accent-700 hover:bg-accent-tint-95 active:bg-accent-tint-90 active:text-accent-800 data-disabled:bg-transparent data-disabled:text-ink-disabled",
  plain:
    "border-line-control bg-surface text-ink-strong hover:bg-fill-hover active:bg-fill-active data-disabled:border-disabled-line data-disabled:bg-surface data-disabled:text-ink-disabled",
  destructive:
    "border-destructive-line bg-destructive text-on-accent hover:bg-destructive-hover data-disabled:border-destructive-disabled data-disabled:bg-destructive-disabled data-disabled:text-destructive-disabled-ink",
};

const sizes: Record<ButtonSize, string> = {
  default:
    "h-10 rounded-xl px-4 py-2 text-sm leading-[1.25] has-[[data-slot=button-arrow]]:pr-2 has-[[data-slot=button-arrow]]:pl-3",
  compact: "h-8 rounded-xl px-3 text-sm leading-[1.25]",
};

/** The raised look only applies at the default size. */
const bevels: Partial<Record<ButtonVariant, string>> = {
  primary:
    "bevel-primary text-shadow-button hover:shadow-flat active:bevel-primary-active data-disabled:shadow-flat data-disabled:text-shadow-none",
  secondary:
    "bevel-secondary hover:shadow-flat active:shadow-flat data-disabled:shadow-flat data-popup-open:shadow-flat",
  outline:
    "bevel-outline hover:shadow-flat active:bevel-outline-active data-disabled:shadow-flat",
  destructive:
    "bevel-destructive text-shadow-destructive hover:shadow-flat data-disabled:shadow-flat data-disabled:text-shadow-none",
};

export function buttonClasses(
  variant: ButtonVariant = "primary",
  size: ButtonSize = "default",
  className?: string,
) {
  return cn(
    base,
    variants[variant],
    sizes[size],
    size === "default" && bevels[variant],
    className,
  );
}

export type ButtonProps = React.ComponentProps<typeof BaseButton> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
};

export function Button({
  className,
  variant = "primary",
  size = "default",
  ...props
}: ButtonProps) {
  return (
    <BaseButton
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={buttonClasses(
        variant,
        size,
        typeof className === "string" ? className : undefined,
      )}
      {...props}
    />
  );
}

export { useRender };
