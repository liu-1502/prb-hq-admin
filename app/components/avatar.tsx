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

/* Written out whole so Tailwind finds every class. */
const FILLS = [
  "bg-avatar-1",
  "bg-avatar-2",
  "bg-avatar-3",
  "bg-avatar-4",
  "bg-avatar-5",
] as const;

/** The signed-in account's own colour: brand, as in the sidebar. */
export const OWN_FILL = "bg-accent-500 text-on-accent";

/** A filled avatar's colour, from the person's name: one person, one colour.
    Pass the signed-in account's name so it keeps the sidebar's brand green. */
export function avatarFill(name: string, ownName?: string) {
  if (ownName !== undefined && name === ownName) return OWN_FILL;
  let hash = 0;
  for (const ch of name) hash = (hash * 17 + ch.charCodeAt(0)) >>> 0;
  return cn(FILLS[hash % FILLS.length], "text-on-accent");
}
