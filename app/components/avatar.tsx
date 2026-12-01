import { cn } from "~/lib/cn";

export function Avatar({
  className,
  tone = "tint",
  size = "default",
  ...props
}: React.ComponentProps<"span"> & {
  tone?: "tint" | "warm";
  size?: "default" | "sm";
}) {
  return (
    <span
      data-slot="avatar"
      className={cn(
        "relative flex shrink-0 items-center justify-center overflow-hidden rounded-full font-sans text-xs font-semibold select-none",
        size === "default" ? "size-6" : "size-5",
        tone === "warm"
          ? "bg-neutral-bg text-neutral-text"
          : "bg-accent-tint-94 text-accent-deep",
        className,
      )}
      {...props}
    />
  );
}

export function AvatarFallback({
  className,
  ...props
}: React.ComponentProps<"span">) {
  return (
    <span
      data-slot="avatar-fallback"
      className={cn("flex size-full items-center justify-center", className)}
      {...props}
    />
  );
}

export function initials(name: string) {
  return name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2);
}
