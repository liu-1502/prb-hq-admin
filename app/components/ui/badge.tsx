import { cn } from "~/lib/cn";

export type BadgeVariant =
  | "neutral"
  | "info"
  | "success"
  | "warning"
  | "error"
  | "outline";

const variants: Record<BadgeVariant, string> = {
  neutral: "border-neutral-line bg-neutral-bg text-neutral-text",
  // Informative is its own blue in the DS, never the brand.
  info: "border-info bg-info-bg text-info",
  success: "border-success-line bg-success-bg text-success-text",
  warning: "border-warning-line bg-warning-bg text-warning-text",
  error: "border-error-line bg-error-bg text-error-badge-text",
  // Not in the DS: the Neutral badge on a white surface (derived).
  outline: "border-line-control bg-surface text-ink",
};

/*
 * 02_Whitelabel Base › badge, Style=Round, Boder=Yes: one surface, a 1px
 * border and text in the state colour (Neutral: border_neutral, text_dark).
 * Size=24px is pad 4/6 with 12/16 regular; Size=32px is pad 4/8.
 */
const sizes = {
  default: "h-8 px-2 text-sm",
  sm: "h-6 px-1.5 text-xs",
} as const;

export function Badge({
  className,
  variant = "neutral",
  size = "default",
  ...props
}: React.ComponentProps<"span"> & {
  variant?: BadgeVariant;
  size?: keyof typeof sizes;
}) {
  return (
    <span
      data-slot="badge"
      data-variant={variant}
      data-size={size}
      className={cn(
        "inline-flex items-center gap-2 rounded-full border font-sans font-normal whitespace-nowrap",
        variants[variant],
        sizes[size],
        className,
      )}
      {...props}
    />
  );
}

/** The small badge used inside tables. */
export function StatusBadge({
  tone,
  children,
}: {
  tone: BadgeVariant;
  children: React.ReactNode;
}) {
  return (
    <Badge variant={tone} size="sm">
      {children}
    </Badge>
  );
}
